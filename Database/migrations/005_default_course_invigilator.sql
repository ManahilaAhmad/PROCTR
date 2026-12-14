BEGIN;

-- Older project databases do not have this audit column yet. Add it
-- compatibly; automatic assignments have no human DEC assigning actor.
ALTER TABLE invigilator_assignment
  ADD COLUMN IF NOT EXISTS assigned_by INT NULL REFERENCES dec_member(dec_member_id);

-- Automatic assignments are system-created, so they have no DEC member as
-- their assigning actor. Manual DEC assignment continues to store assigned_by.
ALTER TABLE invigilator_assignment
  ALTER COLUMN assigned_by DROP NOT NULL;

-- Repair schedules created before default assignment was implemented. Existing
-- assignments (including approved swaps) are deliberately preserved.
INSERT INTO invigilator_assignment (schedule_id, teacher_id, assigned_by, assignment_status)
SELECT es.schedule_id, COALESCE(e.teacher_id, co.teacher_id), NULL, 'Confirmed'
FROM exam_schedule es
JOIN exam e ON e.exam_id = es.exam_id
JOIN course_offering co ON co.course_offering_id = e.course_offering_id
WHERE es.status <> 'Cancelled'
  AND NOT EXISTS (
    SELECT 1
    FROM invigilator_assignment ia
    WHERE ia.schedule_id = es.schedule_id
  );

COMMIT;
