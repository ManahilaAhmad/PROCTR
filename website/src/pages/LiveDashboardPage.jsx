import { useState, useEffect, useMemo } from 'react';
import { io } from 'socket.io-client';
import { C } from '../theme/colors';
import { Icon } from '../theme/icons';
import PageWrap from '../components/common/PageWrap';
import Card from '../components/common/Card';
import Btn from '../components/common/Btn';
import Select from '../components/common/Select';
import StatCard from '../components/common/StatCard';
import { StudentRiskCard, ViolationTimeline, ExamTimer, RiskBadge } from '../components/common/ExamMonitorComponents';
import { API_BASE_URL, SERVER_BASE_URL } from '../config/apiConfig';
import { examLabel, fetchProctoring, mergeEvents, summarizeStudents, toProctoringEvent } from '../utils/proctoringEvents';

const teacherAccent = '#557987';
const teacherAccentLight = '#e5f0f4';

const EXAM_REFRESH_MS = 15000;

export default function LiveDashboardPage({ setPage, user }) {
  const [exams, setExams]               = useState([]); // exams with a live session right now
  const [examsLoaded, setExamsLoaded]   = useState(false);
  const [selectedExamId, setSelectedExamId] = useState(null);
  const [students, setStudents]         = useState([]);
  const [events, setEvents]             = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [isConnected, setIsConnected]   = useState(false);
  const [error, setError]               = useState('');
  const [filterMode, setFilterMode]     = useState('all'); // 'all' | 'flagged' | 'clean'

  // Sessions start and end while this page is open, so keep the list fresh.
  useEffect(() => {
    let cancelled = false;
    const load = () => fetchProctoring(`${API_BASE_URL}/proctoring/exams`)
      .then(data => {
        if (cancelled) return;
        setExams(data.exams.filter(exam => exam.is_live));
        setExamsLoaded(true);
        setError('');
      })
      .catch(err => { if (!cancelled) setError(err.message); });
    load();
    const timer = setInterval(load, EXAM_REFRESH_MS);
    return () => { cancelled = true; clearInterval(timer); };
  }, []);

  const exam = exams.find(item => item.exam_id === selectedExamId) || exams[0] || null;
  const examId = exam?.exam_id ?? null;
  const sessionCode = exam?.session_code ?? null;

  useEffect(() => {
    if (!examId || !sessionCode) return undefined;
    let cancelled = false;

    const loadExam = () => Promise.all([
      fetchProctoring(`${API_BASE_URL}/proctoring/summary/${examId}`),
      fetchProctoring(`${API_BASE_URL}/proctoring/events/${examId}`),
    ]).then(([summaryData, eventData]) => {
      if (cancelled) return;
      setStudents(summaryData.summary);
      // Merge, so a violation pushed while this was loading is not lost.
      setEvents(current => mergeEvents(current, eventData.events));
    }).catch(err => { if (!cancelled) setError(err.message); });
    loadExam();

    // The session cookie signs this connection in; the server then checks
    // that this teacher may monitor the exam before adding them to its room.
    const socket = io(SERVER_BASE_URL, { withCredentials: true });
    socket.on('connect', () => {
      socket.emit('join_room', { sessionCode }, reply => {
        if (cancelled) return;
        if (reply?.status !== 'success') {
          setError(reply?.message || 'Could not join the live feed for this exam.');
          return;
        }
        setIsConnected(true);
        loadExam(); // pick up anything recorded before joining or while offline
      });
    });
    socket.on('disconnect', () => { if (!cancelled) setIsConnected(false); });
    socket.on('connect_error', () => { if (!cancelled) setIsConnected(false); });
    socket.on('live_violation', violation => {
      if (Number(violation.exam_id) === Number(examId)) {
        setEvents(current => mergeEvents(current, [toProctoringEvent(violation)]));
      }
    });

    return () => {
      cancelled = true;
      socket.disconnect();
      setStudents([]);
      setEvents([]);
      setSelectedStudentId(null);
      setIsConnected(false);
    };
  }, [examId, sessionCode]);

  const summary = useMemo(() => summarizeStudents(students, events), [students, events]);
  const selectedStudent = summary.find(s => s.student_id === selectedStudentId) || null;
  const studentEvents = events.filter(e => e.student_id === selectedStudentId);

  // Aggregated stats
  const totalStudents   = summary.length;
  const flaggedStudents = summary.filter(s => s.overall_risk_tier !== 'Clean');
  const hardViolations  = summary.reduce((acc, s) => acc + s.hard_violations, 0);
  const cleanStudents   = summary.filter(s => s.overall_risk_tier === 'Clean');

  const displayedStudents = summary.filter(s => {
    if (filterMode === 'flagged') return s.overall_risk_tier !== 'Clean';
    if (filterMode === 'clean')   return s.overall_risk_tier === 'Clean';
    return true;
  });

  return (
    <PageWrap
      title="Live Exam Monitoring"
      subtitle="Real-time proctoring feed & intelligence overview for active exam"
      actions={
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {/* Connection status indicator */}
          {exam && <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: isConnected ? C.green : C.red }}>
            <span style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: isConnected ? C.green : C.red,
              display: 'inline-block',
              animation: isConnected ? 'pulse2 1.5s infinite' : 'none'
            }} />
            {isConnected ? 'LIVE FEED ACTIVE' : 'DISCONNECTED'}
          </div>}

          {exam?.timer_start_time && (
            <ExamTimer key={exam.exam_id} durationMinutes={exam.duration_minutes} startTime={exam.timer_start_time} />
          )}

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
          <Select label="Exam" value={examId || ''} onChange={e => setSelectedExamId(Number(e.target.value))}>
            {exams.map(exam => <option key={exam.exam_id} value={exam.exam_id}>{examLabel(exam)}</option>)}
          </Select>
        </div>
      )}
      {error && (
        <div role="alert" style={{ marginBottom: 18, padding: '11px 14px', borderRadius: 8, background: C.redLight, color: C.red, fontSize: 13, fontWeight: 600 }}>
          {error}
        </div>
      )}

      {!exam ? (
        <Card style={{ textAlign: 'center', padding: '48px 20px', color: C.grey500, fontSize: 14 }}>
          {examsLoaded
            ? 'No exam is live right now. Start a live session in the PROCTR desktop app and it will appear here.'
            : 'Loading live exams…'}
        </Card>
      ) : <>
      {/* ── Stat Cards Bar ── */}
      <div className="resp-grid-4" style={{ marginBottom: 24 }}>
        <StatCard label="Enrolled Students" value={totalStudents} icon={Icon.users} accent={teacherAccent} light={teacherAccentLight} delay={0} />
        <StatCard label="Flagged Students" value={flaggedStudents.length} icon={Icon.bell} accent={flaggedStudents.length ? C.red : teacherAccent} light={flaggedStudents.length ? C.redLight : teacherAccentLight} delay={60} />
        <StatCard label="Hard Violations" value={hardViolations} icon={Icon.alertTriangle} accent={hardViolations ? C.red : teacherAccent} light={hardViolations ? C.redLight : teacherAccentLight} delay={120} />
        <StatCard label="Clean Students" value={cleanStudents.length} icon={Icon.check} accent={teacherAccent} light={teacherAccentLight} delay={180} />
      </div>

      {/* ── DETAIL VIEW FOR A SELECTED STUDENT ── */}
      {selectedStudent ? (
        <Card style={{ animation: 'fadeUp 0.3s ease both' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, borderBottom: `1px solid ${C.grey100}`, paddingBottom: 16 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: C.navy }}>
                  {selectedStudent.student_name}
                </h3>
                <RiskBadge severity={selectedStudent.overall_risk_tier} />
              </div>
              <span style={{ fontSize: 13, color: C.grey500, fontWeight: 600 }}>
                Registration No: {selectedStudent.registration_no} · Total Events: {studentEvents.length}
              </span>
            </div>
            <Btn variant="navy" onClick={() => setSelectedStudentId(null)}>
              ← Back to Grid Overview
            </Btn>
          </div>

          <h4 style={{ fontSize: 14, fontWeight: 800, color: C.navy, marginBottom: 14 }}>
            Activity & Incident Timeline
          </h4>

          <ViolationTimeline events={studentEvents} />
        </Card>
      ) : (
        /* ── OVERVIEW GRID VIEW ── */
        <>
          {/* Filter Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              {[
                { id: 'all', label: `All Students (${totalStudents})` },
                { id: 'flagged', label: `🔴 Flagged Only (${flaggedStudents.length})` },
                { id: 'clean', label: `🟢 Clean (${cleanStudents.length})` }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setFilterMode(tab.id)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 8,
                    border: `1.5px solid ${filterMode === tab.id ? teacherAccent : C.grey200}`,
                    background: filterMode === tab.id ? teacherAccentLight : C.white,
                    color: filterMode === tab.id ? teacherAccent : C.grey500,
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span style={{ fontSize: 12, color: C.grey500, fontWeight: 600 }}>
              Sorted by Risk Tier (Worst First)
            </span>
          </div>

          {/* Student Grid */}
          {displayedStudents.length === 0 ? (
            <Card style={{ textAlign: 'center', padding: '48px 0', color: C.grey400, fontSize: 14 }}>
              ✓ No students matching selected filter.
            </Card>
          ) : (
            <div className="resp-grid-3" style={{ marginBottom: 28 }}>
              {displayedStudents.map(student => (
                <StudentRiskCard
                  key={student.student_id}
                  student={student}
                  onClick={() => setSelectedStudentId(student.student_id)}
                />
              ))}
            </div>
          )}
        </>
      )}
      </>}
    </PageWrap>
  );
}
