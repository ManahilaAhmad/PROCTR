import { createHash } from 'node:crypto';
import pool from '../db.js';
import { readSubmissionAsset } from '../service/submissionStorage.js';
import { createZip, readZipEntries } from '../examChecking/zipReader.js';
import { parseStorageUri, readStorageObject } from '../service/supabaseStorage.js';
import { callService, cheatingDetectionConfigured } from '../cheatingDetection/client.js';
import { cheatingServiceState } from '../cheatingDetection/supervisor.js';
import { checkDetectionJob, proctrExamId, servicePathId, startDetectionJob } from '../cheatingDetection/jobTracker.js';
import { loadOwnedExam } from './examCheckingController.js';

// MOSS cheating detection for the teacher's paper-checking page. PROCTR sends the exam's
// questions, students and submitted files to the Python service, which runs Stanford MOSS
// and keeps the similarity evidence. Teachers review pairs here; nothing is auto-decided.

const SUBMISSION_BYTES_LIMIT = 40 * 1024 * 1024;
const PROCTR_TO_MOSS_LANGUAGE = { python: 'python', c: 'c', cpp: 'cc', java: 'java' };
const REVIEW_STATUSES = new Set(['UNDER_REVIEW', 'REVIEWED']);
export const FINAL_DECISIONS = new Set(['NO_ACTION_SIMILARITY_EXPLAINED', 'NEEDS_VIVA_FOLLOWUP', 'CONFIRMED_ACADEMIC_MISCONDUCT']);
const REPORT_FORMATS = new Set(['pdf', 'docx', 'html']);

function fail(status, message) {
  return Object.assign(new Error(message), { status });
}

const proctrStudentId = studentId => `proctr_stu_${studentId}`;

async function linkedServiceExamId(examId) {
  const result = await pool.query('SELECT service_exam_id FROM cheating_detection_exam WHERE exam_id=$1', [examId]);
  const id = result.rows[0]?.service_exam_id;
  if (!id) throw fail(409, 'Run cheating detection for this exam first.');
  return servicePathId(id);
}

async function reviewerLabel(req) {
  const result = await pool.query("SELECT first_name || ' ' || last_name AS name FROM users WHERE user_id=$1", [req.sessionUser.sub]);
  return `${result.rows[0]?.name || 'Teacher'} (user ${req.sessionUser.sub})`.slice(0, 128);
}

/** Latest submission per student that has stored files. */
async function loadSubmissions(examId) {
  const result = await pool.query(`
    SELECT ss.submission_id, ss.student_id, st.registration_no,
           u.first_name || ' ' || u.last_name AS student_name,
           ss.submission_manifest->'files' AS files
    FROM student_submission ss
    JOIN student st ON st.student_id=ss.student_id
    JOIN users u ON u.user_id=st.user_id
    WHERE ss.exam_id=$1 AND jsonb_typeof(ss.submission_manifest->'files')='array'
    ORDER BY st.registration_no
  `, [examId]);
  return result.rows.map(row => ({ ...row, files: row.files || [] }));
}

function contentHash(files) {
  const signature = files.map(file => `${file.relative_path}|${file.file_size}|${file.sha256 || ''}`).sort().join('\n');
  return createHash('sha256').update(signature).digest('hex');
}

async function zipSubmission(submission) {
  const entries = [];
  let bytes = 0;
  for (const asset of submission.files) {
    const buffer = await readSubmissionAsset(asset);
    bytes += buffer.length;
    if (bytes > SUBMISSION_BYTES_LIMIT) throw fail(413, 'Submission is larger than 40 MB.');
    entries.push([asset.relative_path, buffer]);
  }
  if (!entries.length) throw fail(422, 'Submission has no files.');
  return createZip(entries);
}

async function examQuestions(examId) {
  const result = await pool.query(`
    SELECT question_id, question_number, question_text, programming_language, test_cases
    FROM exam_checking_question WHERE exam_id=$1 ORDER BY question_number
  `, [examId]);
  return result.rows.map((row, index) => ({
    proctr_question_id: `proctr_q_${row.question_id}`,
    question_number: String(row.question_number),
    title: `Question ${row.question_number}`,
    prompt_text: String(row.question_text || '').slice(0, 12000),
    order_index: index + 1,
    is_programming: Boolean(row.programming_language) || (Array.isArray(row.test_cases) && row.test_cases.length > 0),
    expected_language: PROCTR_TO_MOSS_LANGUAGE[row.programming_language] || null,
  }));
}

/** Registers the exam, its questions and students with the service. Returns the service's exam ID. */
async function syncExam(exam, submissions, questions) {
  const languages = [...new Set(questions.map(q => q.expected_language).filter(Boolean))];
  const synced = await callService('/api/v1/integration/proctr/exams/sync', {
    method: 'POST',
    json: {
      proctr_exam_id: proctrExamId(exam.exam_id),
      title: `${exam.course_code} · ${exam.course_title} · ${exam.exam_type}`.slice(0, 250),
      supported_languages: languages.length ? languages : ['c', 'cc', 'java', 'python'],
      questions,
      participants: submissions.map(item => ({
        proctr_student_id: proctrStudentId(item.student_id),
        student_identifier: item.registration_no,
        full_name: item.student_name,
      })),
    },
  });
  await pool.query(`
    INSERT INTO cheating_detection_exam (exam_id, service_exam_id, synced_at) VALUES ($1,$2,NOW())
    ON CONFLICT (exam_id) DO UPDATE SET service_exam_id=EXCLUDED.service_exam_id, synced_at=NOW()
  `, [exam.exam_id, synced.exam_id]);
  return synced.exam_id;
}

/** Sends new or changed submissions to the service. Unchanged ones are skipped. */
async function sendSubmissions(exam, submissions) {
  const sent = await pool.query('SELECT submission_id, content_hash FROM cheating_detection_upload WHERE exam_id=$1', [exam.exam_id]);
  const sentHashes = new Map(sent.rows.map(row => [Number(row.submission_id), row.content_hash]));
  const outcome = { uploaded: 0, unchanged: 0, failures: [] };

  for (const submission of submissions) {
    const hash = contentHash(submission.files);
    if (sentHashes.get(Number(submission.submission_id)) === hash) { outcome.unchanged += 1; continue; }
    try {
      const zip = await zipSubmission(submission);
      const form = new FormData();
      form.append('proctr_student_id', proctrStudentId(submission.student_id));
      form.append('proctr_submission_id', `proctr_sub_${submission.submission_id}_${hash.slice(0, 12)}`);
      form.append('is_finalized', 'true');
      form.append('files', new Blob([zip], { type: 'application/zip' }), `submission_${submission.submission_id}.zip`);
      const result = await callService(`/api/v1/integration/proctr/exams/${proctrExamId(exam.exam_id)}/submissions`, {
        method: 'POST', form, timeoutMs: 5 * 60 * 1000,
      });
      await pool.query(`
        INSERT INTO cheating_detection_upload
          (submission_id, exam_id, content_hash, service_submission_id, requires_review, manifest_summary, uploaded_at)
        VALUES ($1,$2,$3,$4,$5,$6::jsonb,NOW())
        ON CONFLICT (submission_id) DO UPDATE SET content_hash=EXCLUDED.content_hash,
          service_submission_id=EXCLUDED.service_submission_id, requires_review=EXCLUDED.requires_review,
          manifest_summary=EXCLUDED.manifest_summary, uploaded_at=NOW()
      `, [submission.submission_id, exam.exam_id, hash, result.submission_id || null,
        Boolean(result.requires_review), JSON.stringify(result.manifest_summary || {})]);
      outcome.uploaded += 1;
    } catch (error) {
      outcome.failures.push(`${submission.registration_no}: ${error.message}`);
    }
  }
  return outcome;
}

const STARTER_SOURCE = /\.(py|c|h|cpp|cc|cxx|hpp|java|cs|js|jsx)$/i;

/** Starter code files (expanded from a ZIP) as [name, Buffer] pairs. */
async function loadStarterFiles(exam) {
  const result = await pool.query('SELECT starter_files_path FROM exam WHERE exam_id=$1', [exam.exam_id]);
  const location = result.rows[0]?.starter_files_path;
  if (!location) return [];
  if (!parseStorageUri(location)) throw fail(409, 'The starter code is stored outside Supabase Storage, so it cannot be excluded. Upload it again.');
  const buffer = await readStorageObject(location);
  if (/\.zip$/i.test(location)) {
    return readZipEntries(buffer)
      .filter(entry => STARTER_SOURCE.test(entry.path) && !entry.path.split('/').some(part => part.startsWith('.') || part === '__MACOSX'))
      .map(entry => [entry.path.split('/').pop(), entry.data]);
  }
  return STARTER_SOURCE.test(location) ? [[`starter${location.slice(location.lastIndexOf('.'))}`, buffer]] : [];
}

/**
 * Sends the exam's starter code to the service when it changed. MOSS then ignores code
 * that matches it, so code every student was given does not count as similarity.
 */
async function syncStarterCode(exam) {
  const files = await loadStarterFiles(exam);
  const hash = createHash('sha256');
  for (const [name, data] of files) hash.update(name).update('\0').update(data);
  const starterHash = files.length ? hash.digest('hex') : 'none';
  const saved = await pool.query('SELECT starter_hash FROM cheating_detection_exam WHERE exam_id=$1', [exam.exam_id]);
  if (saved.rows[0]?.starter_hash === starterHash) return { starter_files: files.length, starter_updated: false };

  const form = new FormData();
  for (const [name, data] of files) form.append('files', new Blob([data]), name);
  await callService(`/api/v1/integration/proctr/exams/${proctrExamId(exam.exam_id)}/base-files`, { method: 'PUT', form });
  await pool.query('UPDATE cheating_detection_exam SET starter_hash=$2 WHERE exam_id=$1', [exam.exam_id, starterHash]);
  return { starter_files: files.length, starter_updated: true };
}

export async function cheatingDetectionHealth(req, res, next) {
  try {
    if (!cheatingDetectionConfigured()) return res.json({ status: 'success', configured: false, reachable: false });
    try {
      // Opening the Cheating detection tab starts the service if it isn't running yet.
      const health = await callService('/health', { timeoutMs: 5000, startInBackground: true });
      res.json({
        status: 'success', configured: true, reachable: true,
        moss_script_present: Boolean(health.moss_script_present),
        perl_available: Boolean(health.perl_available),
        service_status: health.status,
      });
    } catch (error) {
      const service = cheatingServiceState();
      const message = ['starting', 'restarting'].includes(service.status)
        ? 'Starting cheating detection. This takes up to a minute the first time; the page updates by itself.'
        : service.lastError ? `The cheating detection service is not running: ${service.lastError}` : error.message;
      res.json({ status: 'success', configured: true, reachable: false, service_status: service.status, message });
    }
  } catch (error) { next(error); }
}

export async function getCheatingStatus(req, res, next) {
  try {
    const { exam } = await loadOwnedExam(req);
    // Picks up a finished run right away (the background watcher would also catch it).
    const tracked = await checkDetectionJob(exam.exam_id).catch(() => ({ pending: false }));
    const submissions = await loadSubmissions(exam.exam_id);
    const [link, sent] = await Promise.all([
      pool.query('SELECT service_exam_id, synced_at, detection_requested_at, last_error FROM cheating_detection_exam WHERE exam_id=$1', [exam.exam_id]),
      pool.query('SELECT submission_id, content_hash, requires_review FROM cheating_detection_upload WHERE exam_id=$1', [exam.exam_id]),
    ]);
    const sentHashes = new Map(sent.rows.map(row => [Number(row.submission_id), row.content_hash]));
    const row = link.rows[0];
    let detection = null;
    if (row?.service_exam_id) {
      try { detection = await callService(`/api/v1/examinations/${servicePathId(row.service_exam_id)}/detection/status`); }
      catch (error) { detection = { unavailable: error.message }; }
    }
    res.json({
      status: 'success',
      linked: Boolean(row),
      submissions_total: submissions.length,
      submissions_sent: submissions.filter(item => sentHashes.get(Number(item.submission_id)) === contentHash(item.files)).length,
      mappings_need_review: sent.rows.filter(item => item.requires_review).length,
      detection_requested_at: row?.detection_requested_at || null,
      running: Boolean(tracked.pending),
      last_error: row?.last_error || null,
      detection,
    });
  } catch (error) { next(error); }
}

// Exams whose run is being prepared (syncing and uploading) in this process.
const preparingDetections = new Set();

export async function runCheatingDetection(req, res, next) {
  let examKey = null;
  let lockClient = null;
  try {
    const { exam } = await loadOwnedExam(req);
    // Check and claim in one synchronous step, so two clicks arriving together cannot both start a run.
    examKey = String(exam.exam_id);
    if (preparingDetections.has(examKey)) {
      examKey = null;
      throw fail(409, 'Cheating detection is already running for this exam.');
    }
    preparingDetections.add(examKey);
    // The same across backends sharing this database (e.g. two group members' laptops).
    lockClient = await pool.connect();
    const locked = await lockClient.query('SELECT pg_try_advisory_lock(hashtext($1)) AS ok', [`proctr-cheating-detection:${examKey}`]);
    if (!locked.rows[0].ok) {
      lockClient.release();
      lockClient = null;
      throw fail(409, 'Cheating detection is already being started for this exam.');
    }
    if ((await checkDetectionJob(exam.exam_id)).pending) throw fail(409, 'Cheating detection is already running for this exam.');
    // A new run is starting: an error from an earlier run no longer applies.
    await pool.query('UPDATE cheating_detection_exam SET last_error=NULL WHERE exam_id=$1', [exam.exam_id]);
    const link = await pool.query('SELECT service_exam_id FROM cheating_detection_exam WHERE exam_id=$1', [exam.exam_id]);
    if (link.rows[0]?.service_exam_id) {
      const current = await callService(`/api/v1/examinations/${servicePathId(link.rows[0].service_exam_id)}/detection/status`);
      if (['QUEUED', 'RUNNING', 'RETRYING'].includes(current.latest_job?.status)) {
        throw fail(409, 'Cheating detection is already running for this exam.');
      }
    }
    const submissions = await loadSubmissions(exam.exam_id);
    if (submissions.length < 2) throw fail(409, 'At least two students must have submitted files before submissions can be compared.');

    const questions = await examQuestions(exam.exam_id);
    await syncExam(exam, submissions, questions);
    const starter = await syncStarterCode(exam);
    const outcome = await sendSubmissions(exam, submissions);
    if (outcome.uploaded + outcome.unchanged < 2) {
      throw fail(502, `Too few submissions could be sent for comparison. ${outcome.failures.join('; ')}`);
    }

    // Starts in the background; the run is followed by checkDetectionJob (status page + watcher).
    const detection = await startDetectionJob(exam.exam_id, req.sessionUser.sub);
    res.status(202).json({ status: 'success', detection, ...outcome, ...starter, questions_synced: questions.length });
  } catch (error) {
    next(error);
  } finally {
    if (lockClient) {
      await lockClient.query('SELECT pg_advisory_unlock(hashtext($1))', [`proctr-cheating-detection:${examKey}`]).catch(() => {});
      lockClient.release();
    }
    if (examKey) preparingDetections.delete(examKey);
  }
}

export async function getCheatingResults(req, res, next) {
  try {
    const { exam } = await loadOwnedExam(req);
    const serviceExamId = await linkedServiceExamId(exam.exam_id);
    const [pairs, questions] = await Promise.all([
      callService(`/api/v1/examinations/${serviceExamId}/detection/results/overall`),
      callService(`/api/v1/examinations/${serviceExamId}/detection/results/questions`),
    ]);
    res.json({ status: 'success', pairs, question_results: questions });
  } catch (error) { next(error); }
}

export async function getCheatingPair(req, res, next) {
  try {
    const { exam } = await loadOwnedExam(req);
    const serviceExamId = await linkedServiceExamId(exam.exam_id);
    const pairId = servicePathId(req.params.pairId);
    const [evidence, history] = await Promise.all([
      callService(`/api/v1/examinations/${serviceExamId}/detection/comparisons/${pairId}`),
      callService(`/api/v1/examinations/${serviceExamId}/reviews/${pairId}/history`).catch(() => []),
    ]);
    res.json({ status: 'success', evidence, history });
  } catch (error) { next(error); }
}

export async function reviewCheatingPair(req, res, next) {
  try {
    const { exam } = await loadOwnedExam(req);
    const serviceExamId = await linkedServiceExamId(exam.exam_id);
    const pairId = servicePathId(req.params.pairId);
    const body = req.body || {};
    const notes = body.teacher_notes === undefined ? undefined : String(body.teacher_notes).slice(0, 4000);
    const reviewer = await reviewerLabel(req);

    let review;
    if (body.final_decision !== undefined) {
      if (!FINAL_DECISIONS.has(body.final_decision)) throw fail(400, 'Choose a valid final decision.');
      review = await callService(`/api/v1/examinations/${serviceExamId}/reviews/${pairId}/decision`, {
        method: 'POST', json: { reviewer_id: reviewer, final_decision: body.final_decision, teacher_notes: notes ?? null },
      });
    } else {
      if (body.status !== undefined && !REVIEW_STATUSES.has(body.status)) throw fail(400, 'Status must be UNDER_REVIEW or REVIEWED.');
      if (body.status === undefined && notes === undefined) throw fail(400, 'Send a status, notes or a final decision.');
      review = await callService(`/api/v1/examinations/${serviceExamId}/reviews/${pairId}`, {
        method: 'PATCH', json: { status: body.status ?? null, reviewer_id: reviewer, teacher_notes: notes ?? null },
      });
    }
    res.json({ status: 'success', review });
  } catch (error) { next(error); }
}

export async function downloadCheatingReport(req, res, next) {
  try {
    const { exam } = await loadOwnedExam(req);
    const serviceExamId = await linkedServiceExamId(exam.exam_id);
    const format = String(req.query.format || 'pdf');
    if (!REPORT_FORMATS.has(format)) throw fail(400, 'Format must be pdf, docx or html.');
    const file = await callService(`/api/v1/examinations/${serviceExamId}/detection/report/download?format=${format}`, { raw: true, timeoutMs: 120_000 });
    const filename = `${exam.course_code}_${exam.exam_type}_similarity_report.${format}`.replace(/[^A-Za-z0-9._-]+/g, '_');
    res.set({
      'Content-Type': file.contentType,
      'Content-Disposition': `attachment; filename="${filename}"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    });
    res.send(file.buffer);
  } catch (error) { next(error); }
}
