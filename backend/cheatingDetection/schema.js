import pool from '../db.js';

// Additive tables linking PROCTR exams and submissions to the MOSS cheating detection
// service. The similarity results themselves live in that service's own database.
export async function ensureCheatingDetectionSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS cheating_detection_exam (
      exam_id INT PRIMARY KEY REFERENCES exam(exam_id) ON DELETE CASCADE,
      service_exam_id VARCHAR(80) NOT NULL,
      synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      detection_requested_at TIMESTAMPTZ,
      detection_requested_by INT REFERENCES users(user_id),
      last_error TEXT
    );
    -- Hash of the starter code last sent to the service, so it is only re-sent when it changes.
    ALTER TABLE cheating_detection_exam ADD COLUMN IF NOT EXISTS starter_hash VARCHAR(64);
    -- The service job of the latest run, and when PROCTR saw it finish (NULL = still being followed).
    ALTER TABLE cheating_detection_exam ADD COLUMN IF NOT EXISTS detection_job_id VARCHAR(80);
    ALTER TABLE cheating_detection_exam ADD COLUMN IF NOT EXISTS detection_finished_at TIMESTAMPTZ;

    -- One row per PROCTR submission sent to the service; content_hash detects resubmissions.
    CREATE TABLE IF NOT EXISTS cheating_detection_upload (
      submission_id INT PRIMARY KEY REFERENCES student_submission(submission_id) ON DELETE CASCADE,
      exam_id INT NOT NULL REFERENCES exam(exam_id) ON DELETE CASCADE,
      content_hash VARCHAR(64) NOT NULL,
      service_submission_id VARCHAR(80),
      requires_review BOOLEAN NOT NULL DEFAULT FALSE,
      manifest_summary JSONB,
      uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS cheating_detection_upload_exam_idx ON cheating_detection_upload (exam_id);
  `);
}
