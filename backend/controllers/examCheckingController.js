import pool from '../db.js';
import { readSubmissionAsset } from '../service/submissionStorage.js';
import { gradeSubmission, COMPARISON_MODES } from '../examChecking/grader.js';
import { LANGUAGES, judge0Host, judge0Settings } from '../examChecking/judge0Client.js';
import { aiAvailable, aiSettings } from '../examChecking/aiChecker.js';
import { mergeQuestionSets, questionsFromFiles, suggestMarks } from '../examChecking/questionExtractor.js';
import { expandSubmissionFiles } from '../examChecking/grader.js';
import { INTEGRITY_DECISIONS } from '../examChecking/integrity.js';
import { examIntegrity, studentLogSummary } from '../service/integrityService.js';

// Exam checking. Teachers define questions with hidden stdin/stdout test cases;
// submissions are compiled and run on Judge0, and marks follow the weighted pass rate.
// Teachers can switch on AI help per exam. Coding questions then go through
// test cases -> Judge0 -> AI, where the AI checks that the requirements are met, and
// questions without test cases are marked by AI against the teacher's marking guide.
// Marks given by AI, unmet requirements and failed AI checks need teacher review.

const TOTAL_SUBMISSION_LIMIT = 40 * 1024 * 1024;
const QUESTION_COLUMNS = 'question_id,question_number,question_text,max_marks,programming_language,entry_file,test_cases,marking_guide';
const EVALUATION_COLUMNS = `evaluation_id,submission_id,exam_id,total_awarded_marks,total_max_marks,overall_feedback,
  question_results,review_required,is_finalized,status,evaluated_at,finalized_at`;

function fail(status, message) {
  return Object.assign(new Error(message), { status });
}

/** Optional course restriction: EXAM_CHECKING_COURSE_CODES=CS101,CS-211 (empty = all courses). */
function allowedCourseCodes() {
  return String(process.env.EXAM_CHECKING_COURSE_CODES || '')
    .split(',').map(code => code.trim().toUpperCase()).filter(Boolean);
}

function courseAllowed(code) {
  const allowed = allowedCourseCodes();
  return !allowed.length || allowed.includes(String(code || '').trim().toUpperCase());
}

export function examCheckingFeatures(req, res) {
  const ai = aiSettings();
  res.json({
    status: 'success',
    runner: 'judge0',
    judge0_host: judge0Host(judge0Settings()),
    ai_available: aiAvailable(ai),
    ai_provider: ai.provider,
    ai_model: ai.model,
    languages: Object.entries(LANGUAGES).map(([id, item]) => ({ id, label: item.label, default_entry: item.defaultEntry })),
    comparison_modes: Object.entries(COMPARISON_MODES).map(([id, label]) => ({ id, label })),
    course_codes: allowedCourseCodes(),
  });
}

async function getExam(examId) {
  const result = await pool.query(`
    SELECT e.exam_id, e.exam_type, e.total_marks, e.teacher_id, e.course_offering_id,
           c.course_code, c.course_title
    FROM exam e
    JOIN course_offering co ON co.course_offering_id=e.course_offering_id
    JOIN course c ON c.course_id=co.course_id
    WHERE e.exam_id=$1
  `, [examId]);
  if (!result.rowCount) throw fail(404, 'Exam was not found.');
  const exam = result.rows[0];
  if (!courseAllowed(exam.course_code)) throw fail(403, 'Exam checking is not enabled for this course.');
  return exam;
}

/** Only the exam's own teacher (or an admin) may configure or grade it. Returns the teacher_id. */
async function requireExamOwner(req, exam) {
  if (req.sessionUser.role === 'admin') return Number(exam.teacher_id);
  const result = await pool.query('SELECT teacher_id FROM teacher WHERE user_id=$1', [req.sessionUser.sub]);
  const teacherId = result.rows[0]?.teacher_id;
  if (req.sessionUser.role !== 'teacher' || !teacherId || Number(teacherId) !== Number(exam.teacher_id)) {
    throw fail(403, 'Only the teacher who owns this exam can check it.');
  }
  return Number(teacherId);
}

/** Loads req.params.examId and checks the caller owns it. Also used by cheating detection. */
export async function loadOwnedExam(req) {
  const exam = await getExam(req.params.examId);
  const teacherId = await requireExamOwner(req, exam);
  return { exam, teacherId };
}

function validEntryFile(entryFile, language) {
  if (!entryFile || entryFile.length > 255 || entryFile.startsWith('/')) return false;
  if (entryFile.split('/').some(part => !part || part === '.' || part === '..' || /[\0<>:"|?*]/.test(part))) return false;
  return LANGUAGES[language].sources.includes(entryFile.slice(entryFile.lastIndexOf('.')).toLowerCase());
}

function validateQuestions(input, exam) {
  if (!Array.isArray(input) || input.length < 1 || input.length > 50) throw fail(400, 'Add between 1 and 50 questions.');
  const seen = new Set();
  let totalMarks = 0;
  const questions = input.map((raw, index) => {
    const number = Number(raw?.question_number ?? index + 1);
    const text = String(raw?.question_text || '').trim();
    const maxMarks = Number(raw?.max_marks);
    if (!Number.isInteger(number) || number < 1 || seen.has(number)) throw fail(400, 'Question numbers must be unique positive whole numbers.');
    seen.add(number);
    if (!text || text.length > 12000) throw fail(400, `Question ${number} needs question text.`);
    if (!Number.isFinite(maxMarks) || maxMarks <= 0) throw fail(400, `Question ${number} needs positive marks.`);
    totalMarks += maxMarks;

    const testCases = Array.isArray(raw.test_cases) ? raw.test_cases : [];
    if (testCases.length > 30) throw fail(400, `Question ${number} can have at most 30 test cases.`);
    let language = null;
    let entryFile = null;
    if (testCases.length) {
      language = String(raw.programming_language || '').toLowerCase();
      entryFile = String(raw.entry_file || '').trim().replace(/\\/g, '/');
      if (!LANGUAGES[language]) throw fail(400, `Question ${number}: choose a programming language.`);
      if (!validEntryFile(entryFile, language)) throw fail(400, `Question ${number}: the entry file must be a relative path ending in ${LANGUAGES[language].sources.join(' or ')}.`);
    }

    const markingGuide = String(raw.marking_guide ?? '').trim();
    if (markingGuide.length > 8000) throw fail(400, `Question ${number}: the marking guide must be under 8,000 characters.`);

    const cleanCases = testCases.map((item, testIndex) => {
      const name = String(item?.name || `Test ${testIndex + 1}`).trim().slice(0, 80);
      const stdin = String(item?.stdin ?? '');
      const expected = String(item?.expected_stdout ?? '');
      const weight = Number(item?.weight ?? 1);
      const comparison = COMPARISON_MODES[item?.comparison] ? item.comparison : 'exact';
      if (stdin.length > 20000 || expected.length > 20000) throw fail(400, `Question ${number}, test ${testIndex + 1}: input and expected output must be under 20,000 characters.`);
      if (!expected.trim()) throw fail(400, `Question ${number}, test ${testIndex + 1}: enter the expected output.`);
      if (!Number.isFinite(weight) || weight <= 0 || weight > 1000) throw fail(400, `Question ${number}, test ${testIndex + 1}: weight must be between 0 and 1000.`);
      return { name, stdin, expected_stdout: expected, weight, comparison };
    });

    return {
      question_id: raw.question_id ? Number(raw.question_id) : null,
      question_number: number,
      question_text: text,
      max_marks: maxMarks,
      programming_language: language,
      entry_file: entryFile,
      test_cases: cleanCases,
      marking_guide: markingGuide || null,
    };
  });
  if (Math.abs(totalMarks - Number(exam.total_marks)) > 0.01) {
    throw fail(400, `Question marks add up to ${totalMarks}, but this exam is out of ${exam.total_marks}.`);
  }
  return questions;
}

/** Per-exam switches. Defaults: AI-checking off, Judge0-checking on. */
async function loadExamSettings(examId) {
  const result = await pool.query('SELECT ai_enabled, judge0_enabled FROM exam_checking_settings WHERE exam_id=$1', [examId]);
  const row = result.rows[0];
  return { ai_enabled: Boolean(row?.ai_enabled), judge0_enabled: row ? Boolean(row.judge0_enabled) : true };
}

async function loadQuestions(examId) {
  const result = await pool.query(`SELECT ${QUESTION_COLUMNS} FROM exam_checking_question WHERE exam_id=$1 ORDER BY question_number`, [examId]);
  return result.rows.map(row => ({
    ...row,
    question_id: Number(row.question_id),
    max_marks: Number(row.max_marks),
    test_cases: Array.isArray(row.test_cases) ? row.test_cases : [],
  }));
}

export async function listTeacherExams(req, res, next) {
  try {
    const parameters = [];
    const filters = [];
    if (req.sessionUser.role !== 'admin') {
      parameters.push(req.sessionUser.sub);
      filters.push(`t.user_id=$${parameters.length}`);
    }
    const codes = allowedCourseCodes();
    if (codes.length) {
      parameters.push(codes);
      filters.push(`UPPER(c.course_code)=ANY($${parameters.length}::text[])`);
    }
    const result = await pool.query(`
      SELECT e.exam_id, e.exam_type, e.total_marks, e.status, e.created_at,
             c.course_code, c.course_title, s.section_name,
             (SELECT COUNT(*) FROM exam_checking_question q WHERE q.exam_id=e.exam_id)::int AS question_count,
             COALESCE((SELECT ecs.ai_enabled FROM exam_checking_settings ecs WHERE ecs.exam_id=e.exam_id), FALSE) AS ai_enabled,
             COALESCE((SELECT ecs.judge0_enabled FROM exam_checking_settings ecs WHERE ecs.exam_id=e.exam_id), TRUE) AS judge0_enabled,
             (SELECT COUNT(*) FROM student_submission ss WHERE ss.exam_id=e.exam_id)::int AS submission_count,
             (SELECT COUNT(*) FROM exam_checking_evaluation ev WHERE ev.exam_id=e.exam_id)::int AS evaluated_count,
             (SELECT COUNT(*) FROM exam_checking_evaluation ev WHERE ev.exam_id=e.exam_id AND ev.is_finalized)::int AS finalized_count
      FROM exam e
      JOIN course_offering co ON co.course_offering_id=e.course_offering_id
      JOIN course c ON c.course_id=co.course_id
      JOIN teacher t ON t.teacher_id=e.teacher_id
      JOIN section s ON s.section_id=co.section_id
      ${filters.length ? `WHERE ${filters.join(' AND ')}` : ''}
      ORDER BY e.created_at DESC
    `, parameters);
    res.json({ status: 'success', exams: result.rows });
  } catch (error) { next(error); }
}

export async function getExamConfiguration(req, res, next) {
  try {
    const { exam } = await loadOwnedExam(req);
    res.json({ status: 'success', exam, ...await loadExamSettings(exam.exam_id), questions: await loadQuestions(exam.exam_id) });
  } catch (error) { next(error); }
}

/** The teacher's per-exam switches: AI-checking and Judge0-checking. Either or both may be sent. */
export async function saveExamSettings(req, res, next) {
  try {
    const { exam } = await loadOwnedExam(req);
    const body = req.body || {};
    const changes = {};
    for (const key of ['ai_enabled', 'judge0_enabled']) {
      if (body[key] === undefined) continue;
      if (typeof body[key] !== 'boolean') throw fail(400, `${key} must be true or false.`);
      changes[key] = body[key];
    }
    if (!Object.keys(changes).length) throw fail(400, 'Send ai_enabled and/or judge0_enabled.');
    if (changes.ai_enabled && !aiAvailable()) throw fail(409, 'AI checking is not set up on the server (add GEMINI_API_KEY to backend/.env).');
    const ai = changes.ai_enabled ?? null;
    const judge0 = changes.judge0_enabled ?? null;
    await pool.query(`
      INSERT INTO exam_checking_settings (exam_id, ai_enabled, judge0_enabled, updated_by, updated_at)
      VALUES ($1, COALESCE($2::boolean, FALSE), COALESCE($3::boolean, TRUE), $4, NOW())
      ON CONFLICT (exam_id) DO UPDATE SET
        ai_enabled=COALESCE($2::boolean, exam_checking_settings.ai_enabled),
        judge0_enabled=COALESCE($3::boolean, exam_checking_settings.judge0_enabled),
        updated_by=EXCLUDED.updated_by, updated_at=NOW()
    `, [exam.exam_id, ai, judge0, req.sessionUser.sub]);
    res.json({ status: 'success', ...await loadExamSettings(exam.exam_id) });
  } catch (error) { next(error); }
}

export async function saveExamConfiguration(req, res, next) {
  const client = await pool.connect();
  try {
    const { exam, teacherId } = await loadOwnedExam(req);
    const questions = validateQuestions(req.body?.questions, exam);

    await client.query('BEGIN');
    const existing = await client.query('SELECT question_id FROM exam_checking_question WHERE exam_id=$1 FOR UPDATE', [exam.exam_id]);
    const existingIds = new Set(existing.rows.map(row => Number(row.question_id)));
    if (questions.some(question => question.question_id && !existingIds.has(question.question_id))) {
      throw fail(400, 'A question belongs to a different exam or no longer exists. Refresh and try again.');
    }
    // Shift numbers first so re-ordering never collides with UNIQUE (exam_id, question_number).
    await client.query('UPDATE exam_checking_question SET question_number=question_number+1000000 WHERE exam_id=$1', [exam.exam_id]);
    const keptIds = [];
    for (const question of questions) {
      const values = [question.question_number, question.question_text, question.max_marks,
        question.programming_language, question.entry_file, JSON.stringify(question.test_cases), question.marking_guide];
      if (question.question_id) {
        await client.query(`
          UPDATE exam_checking_question SET question_number=$3, question_text=$4, max_marks=$5,
            programming_language=$6, entry_file=$7, test_cases=$8::jsonb, marking_guide=$9, rubrics='[]'::jsonb, updated_at=NOW()
          WHERE exam_id=$1 AND question_id=$2`, [exam.exam_id, question.question_id, ...values]);
        keptIds.push(question.question_id);
      } else {
        const inserted = await client.query(`
          INSERT INTO exam_checking_question
            (exam_id,question_number,question_text,max_marks,programming_language,entry_file,test_cases,marking_guide,created_by)
          VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9) RETURNING question_id`, [exam.exam_id, ...values, teacherId]);
        keptIds.push(Number(inserted.rows[0].question_id));
      }
    }
    await client.query('DELETE FROM exam_checking_question WHERE exam_id=$1 AND NOT (question_id=ANY($2::bigint[]))', [exam.exam_id, keptIds]);
    await client.query('COMMIT');
    res.json({ status: 'success', exam, ...await loadExamSettings(exam.exam_id), questions: await loadQuestions(exam.exam_id) });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    next(error);
  } finally { client.release(); }
}

export async function listExamSubmissions(req, res, next) {
  try {
    const { exam } = await loadOwnedExam(req);
    const result = await pool.query(`
      SELECT ss.submission_id, ss.exam_id, ss.student_id, ss.submitted_at,
             st.registration_no, u.first_name || ' ' || u.last_name AS student_name,
             COALESCE(jsonb_array_length(ss.submission_manifest->'files'),0)::int AS file_count,
             ev.evaluation_id, ev.total_awarded_marks, ev.total_max_marks,
             ev.review_required, ev.is_finalized, ev.status, ev.evaluated_at
      FROM student_submission ss
      JOIN student st ON st.student_id=ss.student_id
      JOIN users u ON u.user_id=st.user_id
      LEFT JOIN exam_checking_evaluation ev ON ev.submission_id=ss.submission_id
      WHERE ss.exam_id=$1 ORDER BY st.registration_no
    `, [exam.exam_id]);
    res.json({ status: 'success', submissions: result.rows });
  } catch (error) { next(error); }
}

const WORD_SCAN_SUBMISSION_LIMIT = 80;
const WORD_SCAN_FILE_LIMIT = 15 * 1024 * 1024;

/**
 * Reads the questions out of the Word files students submitted for this exam.
 * Returns suggestions only; nothing is saved until the teacher saves the questions.
 */
export async function fetchWordQuestions(req, res, next) {
  try {
    const { exam } = await loadOwnedExam(req);
    const result = await pool.query(`
      SELECT submission_id, submission_manifest->'files' AS files FROM student_submission
      WHERE exam_id=$1 ORDER BY submitted_at DESC NULLS LAST, submission_id DESC
    `, [exam.exam_id]);
    const submissions = result.rows.slice(0, WORD_SCAN_SUBMISSION_LIMIT);
    const sets = [];
    let wordFiles = 0;
    let unreadable = 0;
    for (const submission of submissions) {
      const manifest = Array.isArray(submission.files) ? submission.files : [];
      const wanted = manifest.filter(asset => /\.(docx|zip)$/i.test(asset.relative_path || '') && !(Number(asset.file_size) > WORD_SCAN_FILE_LIMIT));
      if (!wanted.length) continue;
      const assets = [];
      for (const asset of wanted) {
        try { assets.push({ relative_path: asset.relative_path, buffer: await readSubmissionAsset(asset) }); } catch { unreadable += 1; }
      }
      let files;
      try { ({ files } = expandSubmissionFiles(assets)); } catch { unreadable += 1; continue; }
      const found = questionsFromFiles(files);
      wordFiles += [...files.keys()].filter(name => /\.docx$/i.test(name)).length;
      unreadable += found.unreadable.length;
      if (found.best) sets.push(found.best.questions);
    }
    const questions = suggestMarks(mergeQuestionSets(sets), exam.total_marks);
    res.json({
      status: 'success',
      questions,
      submissions_total: result.rowCount,
      submissions_scanned: submissions.length,
      word_files: wordFiles,
      documents_with_questions: sets.length,
      unreadable_files: unreadable,
    });
  } catch (error) { next(error); }
}

async function gradeAndSave({ exam, teacherId, questions, submissionId }) {
  const submissionResult = await pool.query(`
    SELECT submission_id, submission_manifest FROM student_submission WHERE submission_id=$1 AND exam_id=$2
  `, [submissionId, exam.exam_id]);
  const submission = submissionResult.rows[0];
  if (!submission) throw fail(404, 'The submission does not belong to this exam.');
  const manifestFiles = submission.submission_manifest?.files;
  if (!Array.isArray(manifestFiles)) throw fail(409, 'This submission has no stored file list, so it cannot be graded.');

  const locked = await pool.query('SELECT is_finalized FROM exam_checking_evaluation WHERE submission_id=$1', [submissionId]);
  if (locked.rows[0]?.is_finalized) throw fail(409, 'This grade is finalized. Reopen it before re-checking.');

  let bytes = 0;
  const assets = [];
  for (const asset of manifestFiles) {
    const buffer = await readSubmissionAsset(asset);
    bytes += buffer.length;
    if (bytes > TOTAL_SUBMISSION_LIMIT) throw fail(413, 'Submission exceeds the 40 MB grading limit.');
    assets.push({ relative_path: asset.relative_path, buffer });
  }
  if (!assets.length) throw fail(422, 'Submission contains no files to grade.');

  const switches = await loadExamSettings(exam.exam_id);
  // If AI is on but no longer configured, the grader flags it for review instead of skipping the step.
  const result = await gradeSubmission({ questions, totalMarks: Number(exam.total_marks), assets, aiEnabled: switches.ai_enabled, judge0Enabled: switches.judge0_enabled });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const lock = await client.query('SELECT is_finalized FROM exam_checking_evaluation WHERE submission_id=$1 FOR UPDATE', [submissionId]);
    if (lock.rows[0]?.is_finalized) throw fail(409, 'This grade is finalized. Reopen it before re-checking.');
    const saved = await client.query(`
      INSERT INTO exam_checking_evaluation
        (submission_id,exam_id,total_awarded_marks,total_max_marks,overall_feedback,question_results,
         review_required,is_finalized,status,evaluated_by,evaluated_at,updated_at)
      VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,FALSE,$8,$9,NOW(),NOW())
      ON CONFLICT (submission_id) DO UPDATE SET
        total_awarded_marks=EXCLUDED.total_awarded_marks, total_max_marks=EXCLUDED.total_max_marks,
        overall_feedback=EXCLUDED.overall_feedback, question_results=EXCLUDED.question_results,
        review_required=EXCLUDED.review_required, status=EXCLUDED.status,
        evaluated_by=EXCLUDED.evaluated_by, evaluated_at=NOW(), updated_at=NOW()
      RETURNING ${EVALUATION_COLUMNS}
    `, [submissionId, exam.exam_id, result.total_awarded_marks, result.total_max_marks, result.overall_feedback,
      JSON.stringify(result.question_results), result.review_required, result.status, teacherId]);
    await client.query('COMMIT');
    return saved.rows[0];
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally { client.release(); }
}

async function questionsForGrading(examId) {
  const questions = await loadQuestions(examId);
  if (!questions.length) throw fail(409, 'Add questions and test cases before checking submissions.');
  return questions;
}

export async function evaluateSubmission(req, res, next) {
  try {
    const { exam, teacherId } = await loadOwnedExam(req);
    const questions = await questionsForGrading(exam.exam_id);
    const evaluation = await gradeAndSave({ exam, teacherId, questions, submissionId: Number(req.params.submissionId) });
    res.json({ status: 'success', evaluation });
  } catch (error) { next(error); }
}

export async function getEvaluation(req, res, next) {
  try {
    const { exam } = await loadOwnedExam(req);
    const result = await pool.query(`SELECT ${EVALUATION_COLUMNS} FROM exam_checking_evaluation WHERE evaluation_id=$1 AND exam_id=$2`,
      [req.params.evaluationId, exam.exam_id]);
    if (!result.rowCount) throw fail(404, 'Evaluation was not found.');
    const adjustments = await pool.query(`SELECT adjustment_id,question_number,original_marks,adjusted_marks,teacher_notes,adjusted_at
      FROM exam_checking_adjustment WHERE evaluation_id=$1 ORDER BY adjusted_at`, [req.params.evaluationId]);
    res.json({ status: 'success', evaluation: result.rows[0], adjustments: adjustments.rows });
  } catch (error) { next(error); }
}

export async function adjustEvaluation(req, res, next) {
  const client = await pool.connect();
  try {
    const { exam } = await loadOwnedExam(req);
    await client.query('BEGIN');
    const found = await client.query('SELECT * FROM exam_checking_evaluation WHERE evaluation_id=$1 AND exam_id=$2 FOR UPDATE', [req.params.evaluationId, exam.exam_id]);
    const evaluation = found.rows[0];
    if (!evaluation) throw fail(404, 'Evaluation was not found.');
    if (evaluation.is_finalized) throw fail(409, 'Finalized grades cannot be adjusted. Reopen the grade first.');
    const questionNumber = Number(req.body?.question_number);
    const adjustedMarks = Number(req.body?.adjusted_marks);
    const notes = String(req.body?.teacher_notes || '').trim();
    const question = evaluation.question_results.find(item => Number(item.question_number) === questionNumber);
    if (!question || !Number.isFinite(adjustedMarks) || adjustedMarks < 0 || adjustedMarks > Number(question.max_marks) || notes.length < 3 || notes.length > 1000) {
      throw fail(400, 'Enter a mark between 0 and the question maximum, and a reason of at least 3 characters.');
    }
    const originalMarks = Number(question.awarded_marks);
    question.awarded_marks = adjustedMarks;
    question.review_required = false;
    question.teacher_note = notes;
    const total = evaluation.question_results.reduce((sum, item) => sum + Number(item.awarded_marks || 0), 0);
    const stillNeedsReview = evaluation.question_results.some(item => item.review_required);
    const updated = await client.query(`UPDATE exam_checking_evaluation SET total_awarded_marks=$2, question_results=$3::jsonb,
        review_required=$4, status=$5, updated_at=NOW()
      WHERE evaluation_id=$1 RETURNING ${EVALUATION_COLUMNS}`,
    [evaluation.evaluation_id, Math.round(total * 100) / 100, JSON.stringify(evaluation.question_results),
      stillNeedsReview, stillNeedsReview ? 'review_required' : 'graded']);
    await client.query(`INSERT INTO exam_checking_adjustment
      (evaluation_id,question_id,question_number,original_marks,adjusted_marks,teacher_notes,adjusted_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7)`, [evaluation.evaluation_id, question.question_id, questionNumber,
      originalMarks, adjustedMarks, notes, req.sessionUser.sub]);
    await client.query('COMMIT');
    res.json({ status: 'success', evaluation: updated.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    next(error);
  } finally { client.release(); }
}

/** Submissions of an exam with the identity fields the integrity score and mark sheet need. */
async function examEvaluationRows(examId, evaluationId = null) {
  const result = await pool.query(`
    SELECT ev.evaluation_id, ss.student_id, st.registration_no, ev.question_results
    FROM exam_checking_evaluation ev
    JOIN student_submission ss ON ss.submission_id=ev.submission_id
    JOIN student st ON st.student_id=ss.student_id
    WHERE ev.exam_id=$1 AND ($2::bigint IS NULL OR ev.evaluation_id=$2)
  `, [examId, evaluationId]);
  return result.rows;
}

export async function finalizeEvaluation(req, res, next) {
  try {
    const { exam } = await loadOwnedExam(req);
    const [row] = await examEvaluationRows(exam.exam_id, req.params.evaluationId);
    if (!row) throw fail(404, 'No unfinalized evaluation was found.');
    const { results } = await examIntegrity(exam.exam_id, [row]);
    const integrity = results.get(Number(row.student_id));
    let decision = req.body?.integrity_decision ? String(req.body.integrity_decision) : null;
    if (decision && !INTEGRITY_DECISIONS[decision]) throw fail(400, 'Choose a valid academic-integrity decision.');
    if (!decision) {
      // Only a clear result may be released without the teacher's own integrity decision.
      if (integrity.probability >= 30) {
        throw fail(409, `Cheating probability for this student is ${integrity.probability}%. Open the review and choose an academic-integrity decision before releasing.`);
      }
      decision = 'CLEARED';
    }
    const result = await pool.query(`UPDATE exam_checking_evaluation SET is_finalized=TRUE,
        finalized_by=$3, finalized_at=NOW(), updated_at=NOW(),
        integrity_probability=$4, integrity_decision=$5, integrity_snapshot=$6::jsonb
      WHERE evaluation_id=$1 AND exam_id=$2 AND is_finalized=FALSE RETURNING ${EVALUATION_COLUMNS}`,
    [req.params.evaluationId, exam.exam_id, req.sessionUser.sub, integrity.probability, decision, JSON.stringify(integrity)]);
    if (!result.rowCount) throw fail(404, 'No unfinalized evaluation was found.');
    res.json({ status: 'success', evaluation: result.rows[0] });
  } catch (error) { next(error); }
}

/** Fuzzy cheating probability and suggested marks for every checked submission of the exam. */
export async function getExamIntegrity(req, res, next) {
  try {
    const { exam } = await loadOwnedExam(req);
    const rows = await examEvaluationRows(exam.exam_id);
    const { results, moss_available, moss_note } = await examIntegrity(exam.exam_id, rows);
    res.json({
      status: 'success',
      moss_available,
      moss_note,
      decisions: INTEGRITY_DECISIONS,
      evaluations: Object.fromEntries(rows.map(row => [row.evaluation_id, results.get(Number(row.student_id))])),
    });
  } catch (error) { next(error); }
}

/** Mark sheet: every student enrolled in the exam's course section, with marks and cheating probability. */
export async function getMarkSheet(req, res, next) {
  try {
    const { exam } = await loadOwnedExam(req);
    const header = await pool.query(`
      SELECT e.exam_type, e.total_marks, c.course_code, c.course_title, s.section_name,
             u.first_name || ' ' || u.last_name AS instructor_name
      FROM exam e
      JOIN course_offering co ON co.course_offering_id=e.course_offering_id
      JOIN course c ON c.course_id=co.course_id
      LEFT JOIN section s ON s.section_id=co.section_id
      LEFT JOIN teacher t ON t.teacher_id=co.teacher_id
      LEFT JOIN users u ON u.user_id=t.user_id
      WHERE e.exam_id=$1
    `, [exam.exam_id]);
    const students = await pool.query(`
      WITH roster AS (
        SELECT en.student_id FROM enrollment en
        JOIN exam e ON e.course_offering_id=en.course_offering_id
        WHERE e.exam_id=$1 AND en.status <> 'Dropped'
        UNION
        SELECT student_id FROM student_submission WHERE exam_id=$1
      )
      SELECT st.student_id, st.registration_no, u.first_name || ' ' || u.last_name AS student_name,
             ev.evaluation_id, ev.total_awarded_marks, ev.question_results, ev.is_finalized,
             ev.integrity_probability, ev.integrity_decision, ss.submission_id
      FROM roster r
      JOIN student st ON st.student_id=r.student_id
      JOIN users u ON u.user_id=st.user_id
      LEFT JOIN LATERAL (
        SELECT submission_id FROM student_submission WHERE exam_id=$1 AND student_id=st.student_id
        ORDER BY submitted_at DESC NULLS LAST, submission_id DESC LIMIT 1
      ) ss ON TRUE
      LEFT JOIN exam_checking_evaluation ev ON ev.submission_id=ss.submission_id
      ORDER BY st.registration_no
    `, [exam.exam_id]);
    // Results not finalized yet show the live (current) probability.
    const live = students.rows.filter(row => row.evaluation_id && !row.is_finalized);
    const { results } = live.length ? await examIntegrity(exam.exam_id, live) : { results: new Map() };
    const info = header.rows[0] || {};
    const rows = students.rows.map(row => {
      const probability = row.is_finalized && row.integrity_probability !== null
        ? Number(row.integrity_probability)
        : results.get(Number(row.student_id))?.probability ?? null;
      let status = 'Absent';
      if (row.evaluation_id) status = row.is_finalized ? 'Final' : 'Not finalized';
      else if (row.submission_id) status = 'Not checked';
      return {
        student_name: row.student_name,
        roll_number: row.registration_no,
        course_name: `${info.course_code} ${info.course_title}`.trim(),
        instructor_name: info.instructor_name || '',
        total_marks: Number(info.total_marks ?? exam.total_marks),
        obtained_marks: row.evaluation_id ? Number(row.total_awarded_marks) : null,
        cheating_probability: probability,
        integrity_decision: row.is_finalized ? row.integrity_decision : null,
        status,
      };
    });
    res.json({
      status: 'success',
      exam: { exam_type: info.exam_type, course_code: info.course_code, course_title: info.course_title, section_name: info.section_name, instructor_name: info.instructor_name, total_marks: Number(info.total_marks ?? exam.total_marks) },
      decisions: INTEGRITY_DECISIONS,
      rows,
    });
  } catch (error) { next(error); }
}

export async function reopenEvaluation(req, res, next) {
  try {
    const { exam } = await loadOwnedExam(req);
    const result = await pool.query(`UPDATE exam_checking_evaluation SET is_finalized=FALSE,
        finalized_by=NULL, finalized_at=NULL, updated_at=NOW()
      WHERE evaluation_id=$1 AND exam_id=$2 AND is_finalized=TRUE RETURNING ${EVALUATION_COLUMNS}`,
    [req.params.evaluationId, exam.exam_id]);
    if (!result.rowCount) throw fail(404, 'No finalized evaluation was found.');
    res.json({ status: 'success', evaluation: result.rows[0] });
  } catch (error) { next(error); }
}

/** Students see marks and pass/fail per test, but never hidden test inputs or program output. */
function studentView(questionResults) {
  return (questionResults || []).map(item => ({
    question_number: item.question_number,
    awarded_marks: item.awarded_marks,
    max_marks: item.max_marks,
    feedback: item.feedback,
    teacher_note: item.teacher_note || null,
    passed_count: item.passed_count,
    total_count: item.total_count,
    tests: (item.test_results || []).map(test => ({ name: test.name, passed: test.passed, status: test.status })),
  }));
}

export async function listOwnFinalResults(req, res, next) {
  try {
    const result = await pool.query(`
      SELECT ev.evaluation_id, ev.exam_id, ev.total_awarded_marks, ev.total_max_marks,
             ev.question_results, ev.finalized_at, ev.integrity_probability, ev.integrity_decision,
             ev.integrity_snapshot, s.student_id, e.exam_type, c.course_code, c.course_title
      FROM exam_checking_evaluation ev
      JOIN student_submission ss ON ss.submission_id=ev.submission_id
      JOIN student s ON s.student_id=ss.student_id
      JOIN exam e ON e.exam_id=ev.exam_id
      JOIN course_offering co ON co.course_offering_id=e.course_offering_id
      JOIN course c ON c.course_id=co.course_id
      WHERE s.user_id=$1 AND ev.is_finalized=TRUE
      ORDER BY ev.finalized_at DESC
    `, [req.sessionUser.sub]);
    // Summarized security log: frozen at release, or worked out now for older releases.
    const summaries = await Promise.all(result.rows.map(row => (Array.isArray(row.integrity_snapshot?.log_summary)
      ? row.integrity_snapshot.log_summary
      : studentLogSummary(row.exam_id, row.student_id).catch(() => null))));
    res.json({
      status: 'success',
      results: result.rows.map(({ integrity_snapshot: _snapshot, student_id: _studentId, ...row }, index) => ({
        ...row,
        log_summary: summaries[index],
        question_results: studentView(row.question_results),
        // Students see the probability, the decision and the log summary, never raw log lines or MOSS evidence.
        integrity_probability: row.integrity_probability === null ? null : Number(row.integrity_probability),
        integrity_decision_label: INTEGRITY_DECISIONS[row.integrity_decision] || null,
      })),
    });
  } catch (error) { next(error); }
}
