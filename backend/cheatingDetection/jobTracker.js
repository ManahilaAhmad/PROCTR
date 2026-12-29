import pool from '../db.js';
import { callService } from './client.js';

// Tracks cheating-detection runs started from PROCTR.
//
// The service starts a run in the background and answers at once with the job
// (POST .../detection/start). PROCTR stores the job ID on cheating_detection_exam and
// checks it with short status requests until it finishes. No request is held open for
// the whole MOSS run (Node's fetch stops waiting for headers after 300 s), and tracking
// survives a backend restart because the job ID is in the database.
//
// Each finished run is "claimed" with one conditional UPDATE, so its completion
// notification is sent exactly once, even with several backends watching.

const ACTIVE = new Set(['QUEUED', 'RUNNING', 'RETRYING']);

export const proctrExamId = examId => `proctr_exam_${examId}`;

function fail(status, message) {
  return Object.assign(new Error(message), { status });
}

export function servicePathId(value) {
  const id = String(value || '');
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) throw fail(400, 'Invalid comparison identifier.');
  return id;
}

/**
 * Builds the tracker. `db` needs query(); `service` is callService-compatible.
 * The default instance below uses the real database and service client; tests pass fakes.
 */
export function createJobTracker({ db, service }) {
  /**
   * Asks the service to start detection. Returns 'started', 'already_running', or
   * 'already_done' (same submissions already checked successfully: nothing new to run or notify).
   */
  async function startDetectionJob(examId, requestedBy) {
    const { started, job } = await service(`/api/v1/integration/proctr/exams/${proctrExamId(examId)}/detection/start`, { method: 'POST' });
    if (started || ACTIVE.has(job.status)) {
      await db.query(`
        UPDATE cheating_detection_exam
        SET detection_job_id=$2, detection_finished_at=NULL, detection_requested_at=NOW(),
            detection_requested_by=$3, last_error=NULL
        WHERE exam_id=$1
      `, [examId, job.id, requestedBy]);
      return started ? 'started' : 'already_running';
    }
    // A finished job was reused (no new or changed submissions): no new run, no new notification.
    await db.query('UPDATE cheating_detection_exam SET last_error=$2 WHERE exam_id=$1',
      [examId, job.status === 'FAILED' ? String(job.error_details || 'The MOSS run failed.').slice(0, 2000) : null]);
    return 'already_done';
  }

  /** Tells the teacher who started the run, and the exam's teacher, that detection finished. */
  async function notifyDetectionFinished(examId, errorMessage) {
    const info = await db.query(`
      SELECT cde.detection_requested_by, cde.service_exam_id, t.user_id AS teacher_user_id,
             c.course_code, e.exam_type
      FROM cheating_detection_exam cde
      JOIN exam e ON e.exam_id=cde.exam_id
      JOIN course_offering co ON co.course_offering_id=e.course_offering_id
      JOIN course c ON c.course_id=co.course_id
      LEFT JOIN teacher t ON t.teacher_id=e.teacher_id
      WHERE cde.exam_id=$1
    `, [examId]);
    const row = info.rows[0];
    if (!row) return;
    const examLabel = `${row.course_code} ${row.exam_type}`;
    let title;
    let message;
    if (errorMessage) {
      title = `Cheating detection failed: ${examLabel}`;
      message = `MOSS detection for ${examLabel} did not finish: ${errorMessage}`.slice(0, 1000);
    } else {
      let pairs = 0;
      let flagged = 0;
      try {
        const all = await service(`/api/v1/examinations/${servicePathId(row.service_exam_id)}/detection/results/overall`);
        const results = all.filter(pair => pair.is_current !== false); // pairs from this run only, not history
        pairs = results.length;
        flagged = results.filter(pair => Number(pair.overall_similarity_pct) >= 40).length;
      } catch { /* counts are optional */ }
      title = `Cheating detection finished: ${examLabel}`;
      message = pairs
        ? `MOSS found matching code in ${pairs} student pair(s), ${flagged} of them at 40% or more. Review them in Programming Exam Checking → Cheating detection.`
        : 'MOSS found no matching code between students. Details are in Programming Exam Checking → Cheating detection.';
    }
    const recipients = [...new Set([row.detection_requested_by, row.teacher_user_id].filter(Boolean).map(Number))];
    for (const userId of recipients) {
      await db.query(`INSERT INTO user_notification (user_id, title, message, notification_type) VALUES ($1,$2,$3,'MOSS')`,
        [userId, title.slice(0, 200), message]);
    }
  }

  /**
   * Checks the exam's tracked job. When it has finished, records the outcome, clears or sets
   * last_error, and sends the notification once. Returns { pending, job }.
   */
  async function checkDetectionJob(examId) {
    const tracked = await db.query(
      'SELECT service_exam_id, detection_job_id, detection_finished_at FROM cheating_detection_exam WHERE exam_id=$1', [examId]);
    const row = tracked.rows[0];
    if (!row?.detection_job_id || row.detection_finished_at) return { pending: false, job: null };

    const jobs = await service(`/api/v1/examinations/${servicePathId(row.service_exam_id)}/detection/jobs`);
    const job = (Array.isArray(jobs) ? jobs : []).find(item => item.id === row.detection_job_id) || null;
    if (job && ACTIVE.has(job.status)) return { pending: true, job };

    const errorMessage = !job
      ? 'The detection job is no longer known to the cheating detection service (it may have been reset). Run detection again.'
      : job.status === 'FAILED' ? String(job.error_details || 'The MOSS run failed.').slice(0, 2000) : null;
    const claimed = await db.query(`
      UPDATE cheating_detection_exam SET detection_finished_at=NOW(), last_error=$3
      WHERE exam_id=$1 AND detection_job_id=$2 AND detection_finished_at IS NULL
      RETURNING exam_id
    `, [examId, row.detection_job_id, errorMessage]);
    if (claimed.rowCount) await notifyDetectionFinished(examId, errorMessage);
    return { pending: false, job };
  }

  /** Checks every exam with an unfinished job: once 5 s after start, then every intervalMs. */
  function startDetectionWatcher(intervalMs = 15_000) {
    let busy = false;
    const tick = async () => {
      if (busy) return;
      busy = true;
      try {
        const pending = await db.query(
          'SELECT exam_id FROM cheating_detection_exam WHERE detection_job_id IS NOT NULL AND detection_finished_at IS NULL');
        for (const { exam_id: examId } of pending.rows) {
          await checkDetectionJob(examId).catch(error => console.warn(`[CheatingDetection] Could not check the run for exam ${examId}:`, error.message));
        }
      } catch (error) {
        console.warn('[CheatingDetection] Run watcher:', error.message);
      } finally {
        busy = false;
      }
    };
    setTimeout(tick, 5_000).unref();
    return setInterval(tick, intervalMs).unref();
  }

  return { startDetectionJob, notifyDetectionFinished, checkDetectionJob, startDetectionWatcher };
}

const defaultTracker = createJobTracker({ db: pool, service: callService });
export const { startDetectionJob, notifyDetectionFinished, checkDetectionJob, startDetectionWatcher } = defaultTracker;
