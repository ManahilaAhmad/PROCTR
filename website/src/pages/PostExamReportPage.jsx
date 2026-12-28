import { useState, useEffect, useMemo } from 'react';
import { C } from '../theme/colors';
import { Icon } from '../theme/icons';
import PageWrap from '../components/common/PageWrap';
import Card from '../components/common/Card';
import Btn from '../components/common/Btn';
import Table from '../components/common/Table';
import Select from '../components/common/Select';
import StatCard from '../components/common/StatCard';
import { RiskBadge, ViolationTimeline } from '../components/common/ExamMonitorComponents';
import { API_BASE_URL } from '../config/apiConfig';
import { examLabel, fetchProctoring, summarizeStudents } from '../utils/proctoringEvents';

const teacherAccent = '#557987';
const teacherAccentLight = '#e5f0f4';

export default function PostExamReportPage({ setPage, user }) {
  const [exams, setExams]       = useState([]);
  const [examsLoaded, setExamsLoaded] = useState(false);
  const [examId, setExamId]     = useState(null);
  const [students, setStudents] = useState([]);
  const [events, setEvents]     = useState([]);
  const [loadedExamId, setLoadedExamId] = useState(null);
  const [error, setError]       = useState('');
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'flagged' | 'clean'
  const [selectedStudentId, setSelectedStudentId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetchProctoring(`${API_BASE_URL}/proctoring/exams`)
      .then(data => {
        if (cancelled) return;
        const reportable = data.exams.filter(exam => exam.has_report);
        setExams(reportable);
        setExamId((reportable.find(exam => !exam.is_live) || reportable[0])?.exam_id ?? null);
        setExamsLoaded(true);
      })
      .catch(err => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!examId) return undefined;
    let cancelled = false;
    Promise.all([
      fetchProctoring(`${API_BASE_URL}/proctoring/summary/${examId}`),
      fetchProctoring(`${API_BASE_URL}/proctoring/events/${examId}`),
    ]).then(([summaryData, eventData]) => {
      if (cancelled) return;
      setStudents(summaryData.summary);
      setEvents(eventData.events);
      setLoadedExamId(examId);
    }).catch(err => { if (!cancelled) setError(err.message); });
    return () => {
      cancelled = true;
      setError('');
      setLoadedExamId(null);
      setSelectedStudentId(null);
    };
  }, [examId]);

  const exam = exams.find(item => item.exam_id === examId) || null;
  const isLoaded = examId !== null && loadedExamId === examId;
  const summary = useMemo(() => summarizeStudents(students, events), [students, events]);
  const selectedStudent = summary.find(s => s.student_id === selectedStudentId) || null;
  const studentEvents = events.filter(e => e.student_id === selectedStudentId);

  const handleExport = () => {
    const reportData = {
      exam_id: examId,
      exam: examLabel(exam),
      generated_at: new Date().toISOString(),
      summary: summary,
      all_events: events
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `PROCTR_PostExam_Report_Exam_${examId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const displayedSummary = summary.filter(s => {
    if (filterMode === 'flagged') return s.overall_risk_tier !== 'Clean';
    if (filterMode === 'clean')   return s.overall_risk_tier === 'Clean';
    return true;
  });

  const totalStudents   = summary.length;
  const flaggedStudents = summary.filter(s => s.overall_risk_tier !== 'Clean').length;
  const hardViolations  = summary.reduce((acc, s) => acc + s.hard_violations, 0);

  return (
    <PageWrap
      title="Post-Exam Evaluation & Integrity Report"
      subtitle="Complete class overview, student risk tiering, and detailed incident audits"
      actions={
        <div style={{ display: 'flex', gap: 10 }}>
          <Btn variant="navy" onClick={handleExport} disabled={!isLoaded}>
            📥 Export Academic Integrity Report
          </Btn>
          {user?.userType === 'teacher' && (
            <Btn variant="ghost" onClick={() => setPage('teacher')}>
              ← Back to Exams
            </Btn>
          )}
        </div>
      }
    >
      {exams.length > 0 && (
        <div style={{ maxWidth: 460 }}>
          <Select label="Exam" value={examId || ''} onChange={e => setExamId(Number(e.target.value))}>
            {exams.map(exam => <option key={exam.exam_id} value={exam.exam_id}>{examLabel(exam)}</option>)}
          </Select>
        </div>
      )}
      {error && (
        <div role="alert" style={{ marginBottom: 18, padding: '11px 14px', borderRadius: 8, background: C.redLight, color: C.red, fontSize: 13, fontWeight: 600 }}>
          {error}
        </div>
      )}

      {!isLoaded ? (
        !error && <Card style={{ textAlign: 'center', padding: '48px 20px', color: C.grey500, fontSize: 14 }}>
          {examsLoaded && !exam ? 'No exam has been conducted yet. Reports appear here once an exam has started.' : 'Loading report…'}
        </Card>
      ) : <>
      {/* ── Stat Bar ── */}
      <div className="resp-grid-4" style={{ marginBottom: 24 }}>
        <StatCard label="Total Evaluated" value={totalStudents} icon={Icon.users} accent={teacherAccent} light={teacherAccentLight} delay={0} />
        <StatCard label="Flagged Cases" value={flaggedStudents} icon={Icon.bell} accent={flaggedStudents ? C.red : teacherAccent} light={flaggedStudents ? C.redLight : teacherAccentLight} delay={60} />
        <StatCard label="Hard Violations" value={hardViolations} icon={Icon.alertTriangle} accent={hardViolations ? C.red : teacherAccent} light={hardViolations ? C.redLight : teacherAccentLight} delay={120} />
        <StatCard label="Clean Submissions" value={totalStudents - flaggedStudents} icon={Icon.check} accent={teacherAccent} light={teacherAccentLight} delay={180} />
      </div>

      {/* ── STUDENT DETAIL MODAL/VIEW ── */}
      {selectedStudent ? (
        <Card style={{ animation: 'fadeUp 0.3s ease both', marginBottom: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, borderBottom: `1px solid ${C.grey100}`, paddingBottom: 16 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: C.navy }}>
                  {selectedStudent.student_name}
                </h3>
                <RiskBadge severity={selectedStudent.overall_risk_tier} />
              </div>
              <span style={{ fontSize: 13, color: C.grey500, fontWeight: 600 }}>
                Registration No: {selectedStudent.registration_no} · Hard Violations: {selectedStudent.hard_violations} · Total Events: {studentEvents.length}
              </span>
            </div>
            <Btn variant="navy" onClick={() => setSelectedStudentId(null)}>
              ← Back to Class Overview
            </Btn>
          </div>

          <h4 style={{ fontSize: 14, fontWeight: 800, color: C.navy, marginBottom: 14 }}>
            Detailed Activity & AI Reasoning Audit
          </h4>

          <ViolationTimeline events={studentEvents} />
        </Card>
      ) : (
        /* ── CLASS OVERVIEW TABLE ── */
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '18px 22px', borderBottom: `1px solid ${C.grey100}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ fontWeight: 700, fontSize: 15, color: C.navy }}>
              Class Integrity Overview (Worst First)
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {[
                { id: 'all', label: `All (${totalStudents})` },
                { id: 'flagged', label: `🔴 Flagged (${flaggedStudents})` },
                { id: 'clean', label: `🟢 Clean (${totalStudents - flaggedStudents})` }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setFilterMode(tab.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 6,
                    border: `1px solid ${filterMode === tab.id ? teacherAccent : C.grey200}`,
                    background: filterMode === tab.id ? teacherAccentLight : C.white,
                    color: filterMode === tab.id ? teacherAccent : C.grey500,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <Table
            columns={['Student Name', 'Registration No', 'Risk Tier', 'Hard Violations', 'Total Flags', 'Actions']}
            rows={displayedSummary.map(s => [
              <span style={{ fontWeight: 700, color: C.navy }}>{s.student_name}</span>,
              <span style={{ fontWeight: 600, color: C.grey500 }}>{s.registration_no}</span>,
              <RiskBadge severity={s.overall_risk_tier} />,
              s.hard_violations > 0 ? (
                <strong style={{ color: C.red }}>{s.hard_violations}</strong>
              ) : (
                <span style={{ color: C.grey400 }}>0</span>
              ),
              <strong style={{ color: C.navy }}>{s.total_violations}</strong>,
              <Btn variant="ghost" size="sm" onClick={() => setSelectedStudentId(s.student_id)}>
                Inspect Detail Audit
              </Btn>
            ])}
          />
        </Card>
      )}
      </>}
    </PageWrap>
  );
}
