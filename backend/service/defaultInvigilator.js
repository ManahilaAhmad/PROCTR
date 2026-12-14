/**
 * Assign the course teacher when a schedule is first made.  A later DEC
 * reassignment or an approved duty swap owns the assignment, so this helper
 * deliberately does nothing when the schedule already has one.
 */
export async function assignCourseTeacherAsDefaultInvigilator(db, scheduleId, examId) {
  const result = await db.query(`
    INSERT INTO invigilator_assignment (schedule_id, teacher_id, assigned_by, assignment_status)
    SELECT $1, COALESCE(e.teacher_id, co.teacher_id), NULL, 'Confirmed'
    FROM exam e
    JOIN course_offering co ON co.course_offering_id = e.course_offering_id
    WHERE e.exam_id = $2
      AND NOT EXISTS (
        SELECT 1
        FROM invigilator_assignment ia
        WHERE ia.schedule_id = $1
      )
    RETURNING invigilator_assignment_id, teacher_id
  `, [scheduleId, examId]);

  return result.rows[0] || null;
}
