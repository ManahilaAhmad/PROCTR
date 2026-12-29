// Shared by the live dashboard and the post-exam report.

const RISK_ORDER = ['Clean', 'Low', 'Medium', 'High', 'Hard'];
const DESKTOP_SEVERITY = { CRITICAL: 'Hard', HIGH: 'High', MEDIUM: 'Medium', LOW: 'Low' };
const COUNT_FIELD = { Hard: 'hard_violations', High: 'high_risk_count', Medium: 'medium_risk_count', Low: 'low_risk_count' };

// Turns a `live_violation` push into the same shape as GET /proctoring/events.
export function toProctoringEvent(violation) {
  const title = violation.title || violation.surface_title || 'Security Violation';
  return {
    event_id: `desktop-${violation.id}`,
    exam_id: violation.exam_id,
    student_id: violation.student_id,
    event_type: title,
    severity: DESKTOP_SEVERITY[String(violation.severity || '').toUpperCase()] || 'High',
    description: violation.description || title,
    metadata: null,
    created_at: violation.timestamp,
    student_name: violation.name,
    registration_no: violation.reg_no,
  };
}

const eventTime = event => new Date(event.created_at).getTime() || 0;

// Keeps one copy of each event, newest first.
export function mergeEvents(current, incoming) {
  const byId = new Map(current.map(event => [String(event.event_id), event]));
  incoming.forEach(event => byId.set(String(event.event_id), event));
  return [...byId.values()].sort((a, b) => eventTime(b) - eventTime(a));
}

// Counts events per student on top of the class list, worst risk first.
export function summarizeStudents(students, events) {
  const rows = new Map(students.map(student => [String(student.student_id), {
    student_id: student.student_id,
    student_name: student.student_name,
    registration_no: student.registration_no,
    total_violations: 0, hard_violations: 0, high_risk_count: 0, medium_risk_count: 0, low_risk_count: 0,
    overall_risk_tier: 'Clean',
  }]));
  events.forEach(event => {
    const row = rows.get(String(event.student_id));
    if (!row) return;
    row.total_violations += 1;
    if (COUNT_FIELD[event.severity]) row[COUNT_FIELD[event.severity]] += 1;
    if (RISK_ORDER.indexOf(event.severity) > RISK_ORDER.indexOf(row.overall_risk_tier)) row.overall_risk_tier = event.severity;
  });
  return [...rows.values()].sort((a, b) =>
    RISK_ORDER.indexOf(b.overall_risk_tier) - RISK_ORDER.indexOf(a.overall_risk_tier)
    || b.total_violations - a.total_violations
    || String(a.student_name).localeCompare(String(b.student_name)));
}

const EXAM_TYPES = { LabMid: 'Lab Mid', LabFinal: 'Lab Final', LabPractical: 'Lab Practical' };
export const examLabel = exam =>
  `${exam.course_code} · ${exam.section_name} · ${EXAM_TYPES[exam.exam_type] || exam.exam_type}`;

export async function fetchProctoring(url) {
  const response = await fetch(url);
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.status !== 'success') throw new Error(data.message || 'Could not load exam monitoring data.');
  return data;
}
