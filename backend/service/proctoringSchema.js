import pool from '../db.js';

// Violations reported by the desktop app. Additive and safe for existing
// installations. exam_id is stored on every row because a live session row is
// reused when the same course code runs another exam, so the session alone
// cannot say which exam an older violation belongs to.
export async function ensureProctoringSchema() {
  await pool.query(`CREATE TABLE IF NOT EXISTS desktop_violation_log (
    violation_id SERIAL PRIMARY KEY,
    session_id INT,
    exam_id INT,
    student_id INT,
    violation_code VARCHAR(20) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    severity VARCHAR(20) DEFAULT 'HIGH',
    detected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
  )`);
  await pool.query('ALTER TABLE desktop_violation_log ADD COLUMN IF NOT EXISTS exam_id INT');
  await pool.query(`UPDATE desktop_violation_log dvl SET exam_id=les.exam_id
    FROM live_exam_session les WHERE les.live_session_id=dvl.session_id AND dvl.exam_id IS NULL`);
  await pool.query('CREATE INDEX IF NOT EXISTS desktop_violation_log_exam_idx ON desktop_violation_log (exam_id, student_id)');
}
