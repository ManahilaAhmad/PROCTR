import pool from '../db.js';
import { callService, cheatingDetectionConfigured } from '../cheatingDetection/client.js';
import { servicePathId } from '../cheatingDetection/jobTracker.js';
import { studentIntegrity, summarizeViolations } from '../examChecking/integrity.js';

// Loads the evidence for the fuzzy integrity score (examChecking/integrity.js):
// desktop security logs, the typing/paste fuzzy sensor and the latest MOSS results.

/** Security-log violations and fuzzy behaviour events per student for one exam. */
async function loadViolations(examId) {
  const byStudent = new Map();
  const add = (studentId, item) => {
    const key = Number(studentId);
    if (!byStudent.has(key)) byStudent.set(key, []);
    byStudent.get(key).push(item);
  };
  const logs = await pool.query(`
    SELECT dvl.student_id, dvl.violation_code AS code, dvl.title, dvl.description
    FROM desktop_violation_log dvl
    JOIN live_exam_session les ON les.live_session_id = dvl.session_id
    WHERE les.exam_id = $1 AND dvl.student_id IS NOT NULL
  `, [examId]).catch(error => {
    if (error.code === '42P01') return { rows: [] }; // no violation has ever been logged
    throw error;
  });
  for (const row of logs.rows) add(row.student_id, row);
  const fuzzy = await pool.query(`
    SELECT student_id, event_type AS code, event_type AS title, description
    FROM proctoring_event WHERE exam_id = $1 AND event_type LIKE 'FUZZY_%'
  `, [examId]).catch(() => ({ rows: [] }));
  for (const row of fuzzy.rows) add(row.student_id, row);
  return byStudent;
}

/**
 * Highest MOSS similarity per student (keyed by registration number), for the whole exam and
 * per question. Pairs the teacher marked "similarity explained" are left out; confirmed
 * misconduct counts as at least 90%. Returns { available: false } if MOSS has not run.
 */
async function loadSimilarity(examId) {
  if (!cheatingDetectionConfigured()) return { available: false, reason: 'Cheating detection is not configured.' };
  const link = await pool.query('SELECT service_exam_id FROM cheating_detection_exam WHERE exam_id=$1', [examId]).catch(() => ({ rows: [] }));
  const serviceExamId = link.rows[0]?.service_exam_id;
  if (!serviceExamId) return { available: false, reason: 'MOSS has not been run for this exam.' };
  let pairs;
  let questionRows;
  try {
    const id = servicePathId(serviceExamId);
    [pairs, questionRows] = await Promise.all([
      callService(`/api/v1/examinations/${id}/detection/results/overall`),
      callService(`/api/v1/examinations/${id}/detection/results/questions`),
    ]);
  } catch (error) {
    return { available: false, reason: `MOSS results could not be loaded: ${error.message}` };
  }
  pairs = (pairs || []).filter(pair => pair.is_current !== false);
  questionRows = (questionRows || []).filter(row => row.is_current !== false);
  if (!pairs.length && !questionRows.length) {
    // A completed run with no matches still means "MOSS found nothing", not "unknown".
    const status = await callService(`/api/v1/examinations/${servicePathId(serviceExamId)}/detection/status`).catch(() => null);
    if (status?.latest_job?.status !== 'SUCCEEDED') return { available: false, reason: 'MOSS has not finished a run for this exam.' };
  }

  const identifierById = new Map();
  const decisionByPair = new Map();
  for (const pair of pairs) {
    identifierById.set(pair.student_a_id, pair.student_a_identifier);
    identifierById.set(pair.student_b_id, pair.student_b_identifier);
    decisionByPair.set(pair.id, pair.final_decision || null);
  }
  const adjusted = (pct, decision) => {
    if (decision === 'NO_ACTION_SIMILARITY_EXPLAINED') return null;
    const value = Number(pct) || 0;
    return decision === 'CONFIRMED_ACADEMIC_MISCONDUCT' ? Math.max(value, 90) : value;
  };
  const students = new Map();
  const entry = identifier => {
    if (!students.has(identifier)) students.set(identifier, { exam: 0, questions: {} });
    return students.get(identifier);
  };
  for (const pair of pairs) {
    for (const [identifier, pct] of [[pair.student_a_identifier, pair.exam_wide_pct_a ?? pair.overall_similarity_pct], [pair.student_b_identifier, pair.exam_wide_pct_b ?? pair.overall_similarity_pct]]) {
      const value = adjusted(pct, pair.final_decision);
      if (identifier && value !== null) entry(identifier).exam = Math.max(entry(identifier).exam, value);
    }
  }
  for (const row of questionRows) {
    const number = Number(row.question_number);
    if (!Number.isFinite(number)) continue;
    const decision = decisionByPair.get(row.pair_comparison_id) || null;
    for (const [id, pct] of [[row.student_a_id, row.student_a_pct], [row.student_b_id, row.student_b_pct]]) {
      const identifier = identifierById.get(id);
      const value = adjusted(pct, decision);
      if (!identifier || value === null) continue;
      const student = entry(identifier);
      student.questions[number] = Math.max(student.questions[number] || 0, value);
      student.exam = Math.max(student.exam, value);
    }
  }
  return { available: true, students };
}

/**
 * Integrity results for every submission of an exam, keyed by student_id.
 * @param examId
 * @param rows  [{ student_id, registration_no, question_results }]
 */
export async function examIntegrity(examId, rows) {
  const [violations, similarity] = await Promise.all([loadViolations(examId), loadSimilarity(examId)]);
  const results = new Map();
  for (const row of rows) {
    const mine = similarity.available ? (similarity.students.get(row.registration_no) || { exam: 0, questions: {} }) : null;
    results.set(Number(row.student_id), studentIntegrity({
      violations: violations.get(Number(row.student_id)) || [],
      similarity: mine ? { available: true, ...mine } : { available: false },
      questionResults: row.question_results || [],
    }));
  }
  return { results, moss_available: similarity.available, moss_note: similarity.reason || null };
}

/** Summarized security log of one student in one exam (results released before the summary existed). */
export async function studentLogSummary(examId, studentId) {
  const byStudent = await loadViolations(examId);
  return summarizeViolations(byStudent.get(Number(studentId)) || []);
}
