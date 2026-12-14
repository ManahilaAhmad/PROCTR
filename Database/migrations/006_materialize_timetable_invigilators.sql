BEGIN;

-- A published coordinator timetable is immediately an invigilation duty,
-- even before the paper is approved. Older timetable-first records need a
-- Draft exam + schedule so their course teacher can request a duty swap.
ALTER TABLE invigilator_assignment
  ADD COLUMN IF NOT EXISTS assigned_by INT NULL REFERENCES dec_member(dec_member_id);
ALTER TABLE invigilator_assignment
  ALTER COLUMN assigned_by DROP NOT NULL;

INSERT INTO exam (course_offering_id,teacher_id,exam_type,total_marks,duration,status)
SELECT cet.course_offering_id,co.teacher_id,cet.exam_type,100,120,'Draft'
FROM coordinator_exam_timetable cet
JOIN course_offering co ON co.course_offering_id=cet.course_offering_id
WHERE cet.status='Published' AND cet.linked_schedule_id IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM exam e
    WHERE e.course_offering_id=cet.course_offering_id AND e.exam_type=cet.exam_type
  );

INSERT INTO exam_schedule (exam_id,lab_id,coordinator_id,exam_date,start_time,end_time,status)
SELECT e.exam_id,cet.lab_id,cet.coordinator_id,cet.exam_date,cet.start_time,cet.end_time,'Published'
FROM coordinator_exam_timetable cet
JOIN exam e ON e.course_offering_id=cet.course_offering_id AND e.exam_type=cet.exam_type
WHERE cet.status='Published' AND cet.linked_schedule_id IS NULL
  AND NOT EXISTS (SELECT 1 FROM exam_schedule es WHERE es.exam_id=e.exam_id);

UPDATE coordinator_exam_timetable cet
SET linked_exam_id=e.exam_id,linked_schedule_id=es.schedule_id,updated_at=NOW()
FROM exam e
JOIN exam_schedule es ON es.exam_id=e.exam_id
WHERE cet.status='Published' AND cet.linked_schedule_id IS NULL
  AND e.course_offering_id=cet.course_offering_id AND e.exam_type=cet.exam_type;

INSERT INTO invigilator_assignment (schedule_id,teacher_id,assigned_by,assignment_status)
SELECT es.schedule_id,e.teacher_id,NULL,'Confirmed'
FROM exam_schedule es
JOIN exam e ON e.exam_id=es.exam_id
JOIN coordinator_exam_timetable cet ON cet.linked_schedule_id=es.schedule_id
WHERE cet.status='Published'
  AND NOT EXISTS (
    SELECT 1 FROM invigilator_assignment ia WHERE ia.schedule_id=es.schedule_id
  );

COMMIT;
