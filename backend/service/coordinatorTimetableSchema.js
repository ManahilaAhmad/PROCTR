import pool from '../db.js';

let schemaReady;

export default async function ensureCoordinatorTimetableSchema() {
  if (!schemaReady) {
    schemaReady = pool.query(`
      ALTER TABLE exam ADD COLUMN IF NOT EXISTS proposed_date DATE NULL;
      ALTER TABLE exam ADD COLUMN IF NOT EXISTS is_timetable_placeholder BOOLEAN NOT NULL DEFAULT FALSE;
      CREATE TABLE IF NOT EXISTS coordinator_exam_timetable (
        timetable_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        course_offering_id INT NOT NULL REFERENCES course_offering(course_offering_id),
        exam_type VARCHAR(20) NOT NULL CHECK (exam_type IN ('LabMid','LabFinal','LabPractical')),
        lab_id INT NOT NULL REFERENCES lab(lab_id),
        coordinator_id INT NOT NULL REFERENCES coordinator(coordinator_id),
        exam_date DATE NOT NULL,
        start_time TIME NOT NULL,
        end_time TIME NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'Published' CHECK (status IN ('Published','Cancelled')),
        linked_exam_id INT REFERENCES exam(exam_id),
        linked_schedule_id INT REFERENCES exam_schedule(schedule_id),
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
        CHECK (end_time > start_time),
        UNIQUE (linked_exam_id),
        UNIQUE (linked_schedule_id)
      );
      ALTER TABLE coordinator_exam_timetable
        DROP CONSTRAINT IF EXISTS coordinator_exam_timetable_course_offering_id_exam_type_key;
      ALTER TABLE coordinator_exam_timetable ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT FALSE;
      DROP INDEX IF EXISTS unique_published_coordinator_exam_timetable;
      CREATE UNIQUE INDEX unique_published_coordinator_exam_timetable
        ON coordinator_exam_timetable (course_offering_id, exam_type)
        WHERE status = 'Published' AND NOT is_archived;
      -- Live session rows are reused per course code, so "conducted" is stored on the exam.
      ALTER TABLE exam ADD COLUMN IF NOT EXISTS conducted_at TIMESTAMPTZ NULL;
      DO $$ BEGIN
        IF to_regclass('live_exam_session') IS NOT NULL THEN
          UPDATE exam SET conducted_at=NOW()
          WHERE conducted_at IS NULL AND exam_id IN
            (SELECT exam_id FROM live_exam_session WHERE status IN ('ENDED','COMPLETED'));
        END IF;
      END $$;
      UPDATE exam e
      SET is_timetable_placeholder=TRUE
      FROM coordinator_exam_timetable cet
      WHERE cet.linked_exam_id=e.exam_id
        AND cet.status='Published'
        AND e.status='Draft'
        AND e.created_at >= cet.created_at
        AND NOT EXISTS (SELECT 1 FROM question_paper qp WHERE qp.exam_id=e.exam_id)
    `).catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  await schemaReady;
}
