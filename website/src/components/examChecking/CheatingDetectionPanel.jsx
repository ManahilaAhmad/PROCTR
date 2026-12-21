import { useCallback, useEffect, useMemo, useState } from 'react';
import Card from '../common/Card';
import Btn from '../common/Btn';
import { API_BASE_URL } from '../../config/apiConfig';
import { C } from '../../theme/colors';

// "Cheating detection" tab of the Programming Exam Checking page. PROCTR's backend sends the
// submissions to the MOSS service; this panel shows similar pairs, matched code and the
// teacher's review. Similarity is evidence only: the teacher makes every decision.

const DECISIONS = [
  { id: 'NO_ACTION_SIMILARITY_EXPLAINED', label: 'No misconduct – similarity explained' },
  { id: 'NEEDS_VIVA_FOLLOWUP', label: 'Needs viva / follow-up with students' },
  { id: 'CONFIRMED_ACADEMIC_MISCONDUCT', label: 'Confirmed academic misconduct' },
];
const DECISION_LABELS = Object.fromEntries(DECISIONS.map(item => [item.id, item.label]));
const REVIEW_LABELS = { PENDING: 'Not reviewed', UNDER_REVIEW: 'Under review', REVIEWED: 'Reviewed', DECISION_RECORDED: 'Decision recorded' };
const ACTIVE_JOB = new Set(['QUEUED', 'RUNNING', 'RETRYING']);
const JOB_LABELS = { QUEUED: 'Queued', RUNNING: 'Running', RETRYING: 'Retrying', SUCCEEDED: 'Finished', FAILED: 'Failed' };

const styles = {
  panel: { padding: 20, marginBottom: 18 },
  h2: { color: C.navy, fontSize: 17, margin: 0 },
  h3: { color: C.navy, fontSize: 14, margin: '0 0 6px' },
  muted: { color: C.grey500, fontSize: 12, lineHeight: 1.5, margin: '4px 0' },
  row: { display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' },
  between: { display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between' },
  field: { display: 'grid', gap: 6, color: C.grey500, fontSize: 12, fontWeight: 650 },
  input: { width: '100%', border: `1px solid ${C.grey200}`, borderRadius: 9, padding: '9px 11px', color: C.grey800, background: 'white', font: 'inherit', fontSize: 13, boxSizing: 'border-box' },
  danger: { color: '#b42318', background: '#fff3f1', border: '1px solid #ffd0c9', borderRadius: 9, padding: 12, fontSize: 13, marginBottom: 12 },
  success: { color: '#17613a', background: '#effaf3', border: '1px solid #c9ecd5', borderRadius: 9, padding: 12, fontSize: 13, marginBottom: 12 },
  warn: { color: '#8a5a00', background: '#fff8e6', border: '1px solid #f5dc9c', borderRadius: 9, padding: 12, fontSize: 13, marginBottom: 12 },
  info: { color: C.grey800, background: C.tealLight, border: `1px solid ${C.tealMid}`, borderRadius: 9, padding: 12, fontSize: 13, marginBottom: 12, lineHeight: 1.5 },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  th: { textAlign: 'left', color: C.grey500, fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.3, padding: '8px 10px', borderBottom: `1px solid ${C.grey200}` },
  td: { padding: '10px', borderBottom: `1px solid ${C.grey100}`, verticalAlign: 'middle', color: C.grey800 },
  code: { background: '#f6f8fa', border: `1px solid ${C.grey200}`, borderRadius: 8, padding: 10, margin: 0, whiteSpace: 'pre', overflow: 'auto', maxHeight: 320, fontFamily: 'Consolas, "Courier New", monospace', fontSize: 12, lineHeight: 1.45 },
  stat: { background: C.grey50, borderRadius: 9, padding: '10px 14px', minWidth: 120 },
  pill: (background, color) => ({ display: 'inline-block', padding: '2px 9px', borderRadius: 99, fontSize: 11, fontWeight: 700, background, color, whiteSpace: 'nowrap' }),
};

async function api(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}/exam-checking${path}`, {
    credentials: 'include',
    ...options,
    headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Cheating detection request failed (HTTP ${response.status}).`);
  return data;
}

const pct = value => (value == null ? '—' : `${Math.round(Number(value) * 10) / 10}%`);

/** Similarity colour bands are a reading aid only, not a verdict. */
function similarityPill(value) {
  if (value == null) return <span style={styles.pill(C.grey100, C.grey500)}>—</span>;
  const n = Number(value);
  if (n >= 70) return <span style={styles.pill('#fdecec', '#b42318')}>{pct(n)}</span>;
  if (n >= 40) return <span style={styles.pill('#fff4dd', '#8a5a00')}>{pct(n)}</span>;
  return <span style={styles.pill(C.tealLight, C.navy)}>{pct(n)}</span>;
}

function reviewPill(status, decision) {
  if (decision) {
    const serious = decision === 'CONFIRMED_ACADEMIC_MISCONDUCT';
    return <span style={styles.pill(serious ? '#fdecec' : '#e7f7ee', serious ? '#b42318' : '#17613a')}>{DECISION_LABELS[decision] || decision}</span>;
  }
  if (status === 'UNDER_REVIEW') return <span style={styles.pill('#e8f1ff', '#1d4f91')}>Under review</span>;
  if (status === 'REVIEWED') return <span style={styles.pill(C.tealLight, C.navy)}>Reviewed</span>;
  return <span style={styles.pill(C.grey100, C.grey500)}>Not reviewed</span>;
}

const studentLabel = (name, identifier) => (
  <div><strong>{name || 'Unknown student'}</strong><div style={styles.muted}>{identifier}</div></div>
);

async function downloadReport(examId, format) {
  const response = await fetch(`${API_BASE_URL}/exam-checking/exams/${examId}/cheating/report?format=${format}`, { credentials: 'include' });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || `Report download failed (HTTP ${response.status}).`);
  }
  const disposition = response.headers.get('content-disposition') || '';
  const filename = /filename="([^"]+)"/.exec(disposition)?.[1] || `similarity_report.${format}`;
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function StatusCard({ health, status, busy, onRun, onRefresh, onDownload }) {
  const job = status?.detection?.latest_job;
  const running = status?.running || ACTIVE_JOB.has(job?.status);
  const unsent = status ? status.submissions_total - status.submissions_sent : 0;
  const serviceDown = health && (!health.configured || !health.reachable);
  const hasResults = (status?.detection?.comparisons_count || 0) > 0;

  return (
    <Card style={styles.panel}>
      <div style={{ ...styles.between, marginBottom: 12 }}>
        <div>
          <h2 style={styles.h2}>Similarity & cheating detection</h2>
          <p style={styles.muted}>Compares every student's code with every other student's using Stanford MOSS, both question by question and across the whole exam.</p>
        </div>
        <div style={styles.row}>
          <Btn variant="ghost" size="sm" disabled={busy} onClick={onRefresh}>Refresh</Btn>
          <Btn variant="ghost" size="sm" disabled={busy || !hasResults} onClick={() => onDownload('pdf')}>Report (PDF)</Btn>
          <Btn variant="ghost" size="sm" disabled={busy || !hasResults} onClick={() => onDownload('docx')}>Report (Word)</Btn>
          <Btn variant="primary" size="sm" disabled={busy || running || serviceDown || (status && status.submissions_total < 2)} onClick={onRun}>
            {running ? 'Detection running…' : busy ? 'Sending submissions…' : status?.linked ? 'Run detection again' : 'Run detection'}
          </Btn>
        </div>
      </div>

      <div style={styles.info}>
        Similarity is evidence to look at, not proof of cheating. Shared starter code or a standard algorithm can match
        naturally. Open each pair, compare the matched code, and record your own decision. Student names are replaced with
        codes before anything is sent to Stanford MOSS.
      </div>

      {health && !health.configured && <div style={styles.warn}>Cheating detection is not set up on the server: CHEATING_DETECTION_URL is missing from backend/.env.</div>}
      {health?.configured && !health.reachable && <div style={styles.warn}>{health.message || 'The cheating detection service is not available yet. Click Refresh in a moment.'}</div>}
      {health?.reachable && health.moss_script_present === false && <div style={styles.warn}>The MOSS script was not found in the Cheating Detection folder, so detection runs will fail.</div>}
      {status && status.submissions_total < 2 && <div style={styles.warn}>At least two students must submit before their work can be compared.</div>}
      {status?.last_error && <div style={styles.danger}>Last detection run failed: {status.last_error}</div>}
      {job?.status === 'FAILED' && job.error_details && <div style={styles.danger}>MOSS run failed: {job.error_details}</div>}
      {status?.detection?.unavailable && <div style={styles.warn}>{status.detection.unavailable}</div>}

      {status && (
        <div style={styles.row}>
          <div style={styles.stat}><div style={styles.muted}>Submissions</div><strong>{status.submissions_total}</strong></div>
          <div style={styles.stat}><div style={styles.muted}>Sent for comparison</div><strong>{status.submissions_sent}</strong>{unsent > 0 && status.linked && <span style={{ ...styles.muted, color: '#8a5a00' }}> · {unsent} new/changed</span>}</div>
          <div style={styles.stat}><div style={styles.muted}>Similar pairs (latest run)</div><strong>{status.detection?.current_comparisons_count ?? status.detection?.comparisons_count ?? 0}</strong></div>
          <div style={styles.stat}><div style={styles.muted}>Last run</div><strong>{running ? 'Running…' : job ? JOB_LABELS[job.status] || job.status : 'Never'}</strong>
            {job?.completed_at && !running && <div style={styles.muted}>{new Date(job.completed_at).toLocaleString()}</div>}</div>
        </div>
      )}
      {running && <p style={{ ...styles.muted, marginTop: 10 }}>MOSS runs one comparison per question plus one for the whole exam. This can take a few minutes; the page updates by itself.</p>}
      {status?.mappings_need_review > 0 && <p style={{ ...styles.muted, marginTop: 10 }}>{status.mappings_need_review} submission(s) had files that could not be matched to a question with confidence. They are still included in the whole-exam comparison.</p>}
    </Card>
  );
}

function PairsTable({ pairs, questionResults, questionFilter, onFilter, onOpen, selectedId }) {
  const questions = useMemo(() => {
    const seen = new Map();
    questionResults.forEach(item => { if (!seen.has(item.question_id)) seen.set(item.question_id, item); });
    return [...seen.values()].sort((a, b) => String(a.question_number).localeCompare(String(b.question_number), undefined, { numeric: true }));
  }, [questionResults]);

  const rows = useMemo(() => {
    if (questionFilter === 'all') {
      return [...pairs].sort((a, b) => (b.overall_similarity_pct ?? -1) - (a.overall_similarity_pct ?? -1));
    }
    const byPair = Object.fromEntries(pairs.map(pair => [pair.id, pair]));
    return questionResults.filter(item => item.question_id === questionFilter)
      .map(item => ({ ...byPair[item.pair_comparison_id], question: item }))
      .filter(item => item.id)
      .sort((a, b) => Math.max(b.question.student_a_pct, b.question.student_b_pct) - Math.max(a.question.student_a_pct, a.question.student_b_pct));
  }, [pairs, questionResults, questionFilter]);
  // Only results from the latest completed run are current; older ones are history.
  const isCurrent = row => (questionFilter === 'all' ? row.is_current : row.question?.is_current) !== false;
  const currentRows = rows.filter(isCurrent);
  const earlierRows = rows.filter(row => !isCurrent(row));

  const renderTable = list => (
    <div style={{ overflowX: 'auto' }}>
      <table style={styles.table}>
        <thead>
          <tr>
            <th style={styles.th}>Student A</th>
            <th style={styles.th}>Student B</th>
            {questionFilter === 'all' ? <>
              <th style={styles.th} title="Combined from the per-question MOSS results by the system, not a MOSS number">Overall</th>
              <th style={styles.th}>Highest MOSS</th>
              <th style={styles.th}>Questions matched</th>
            </> : <>
              <th style={styles.th}>A's code matched</th>
              <th style={styles.th}>B's code matched</th>
            </>}
            <th style={styles.th}>Lines</th>
            <th style={styles.th}>Review</th>
            <th style={styles.th} />
          </tr>
        </thead>
        <tbody>
          {list.map(pair => (
            <tr key={pair.id} style={pair.id === selectedId ? { background: C.grey50 } : undefined}>
              <td style={styles.td}>{studentLabel(pair.student_a_name, pair.student_a_identifier)}</td>
              <td style={styles.td}>{studentLabel(pair.student_b_name, pair.student_b_identifier)}</td>
              {questionFilter === 'all' ? <>
                <td style={styles.td}>{similarityPill(pair.overall_similarity_pct)}</td>
                <td style={styles.td}>{pct(pair.max_reported_moss_pct)}</td>
                <td style={styles.td}>{pair.matched_questions_count}</td>
                <td style={styles.td}>{pair.total_matched_lines}</td>
              </> : <>
                <td style={styles.td}>{similarityPill(pair.question.student_a_pct)}</td>
                <td style={styles.td}>{similarityPill(pair.question.student_b_pct)}</td>
                <td style={styles.td}>{pair.question.lines_matched}</td>
              </>}
              <td style={styles.td}>{reviewPill(pair.review_status, pair.final_decision)}</td>
              <td style={{ ...styles.td, textAlign: 'right' }}><Btn variant={pair.id === selectedId ? 'navy' : 'ghost'} size="sm" onClick={() => onOpen(pair.id)}>Compare code</Btn></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <Card style={styles.panel}>
      <div style={{ ...styles.between, marginBottom: 12 }}>
        <div>
          <h2 style={styles.h2}>Similar pairs in the latest run ({currentRows.length})</h2>
          <p style={styles.muted}>Only pairs where MOSS found matching code are listed. Highest similarity first.</p>
        </div>
        <label style={{ ...styles.field, minWidth: 240 }}>Show
          <select value={questionFilter} onChange={e => onFilter(e.target.value)} style={styles.input}>
            <option value="all">Whole exam (overall)</option>
            {questions.map(q => <option key={q.question_id} value={q.question_id}>Question {q.question_number}{q.question_title && q.question_title !== `Question ${q.question_number}` ? ` · ${q.question_title}` : ''}</option>)}
          </select>
        </label>
      </div>
      {!currentRows.length ? <p style={styles.muted}>No matching code was found in the latest run{questionFilter === 'all' ? '' : ' for this question'}.</p> : renderTable(currentRows)}
      {earlierRows.length > 0 && (
        <details style={{ marginTop: 14 }}>
          <summary style={{ cursor: 'pointer', fontSize: 13, fontWeight: 700, color: C.grey500 }}>Earlier results not found in the latest run ({earlierRows.length})</summary>
          <p style={styles.muted}>These pairs matched in an earlier detection run but not in the latest one (for example after a resubmission or an exam change). They are kept for the record and are not current matches.</p>
          {renderTable(earlierRows)}
        </details>
      )}
      {questionFilter === 'all' && currentRows.length > 0 && <p style={{ ...styles.muted, marginTop: 10 }}>"Overall" is combined by the system from the question results. "Highest MOSS" is the largest percentage MOSS itself reported for this pair.</p>}
    </Card>
  );
}

function EvidenceBlock({ block, evidence }) {
  const lines = (start, end) => (start != null ? `lines ${start}–${end ?? start}` : '');
  const question = block.question_a ? `Question ${block.question_a.question_number}` : block.mode === 'EXAM_WIDE' ? 'Whole exam' : '';
  return (
    <div style={{ border: `1px solid ${C.grey200}`, borderRadius: 10, padding: 12, display: 'grid', gap: 8 }}>
      <div style={styles.row}>
        {question && <strong style={{ color: C.navy }}>{question}</strong>}
        <span style={styles.muted}>{block.matched_lines_count} matching line(s)</span>
        {block.is_current === false && <span style={styles.pill(C.grey100, C.grey500)} title="Produced by an earlier detection run">Earlier run</span>}
        {block.cross_question_match && <span style={styles.pill('#fff4dd', '#8a5a00')} title="Code from one question matched code from a different question">Across questions</span>}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>
        {[['a', evidence.student_a], ['b', evidence.student_b]].map(([side, student]) => (
          <div key={side} style={{ minWidth: 0 }}>
            <div style={{ ...styles.muted, marginBottom: 4 }}>
              <strong style={{ color: C.grey800 }}>{student.full_name}</strong> · {block[`original_path_${side}`] || block[`file_${side}_label`]} {lines(block[`line_start_${side}`], block[`line_end_${side}`])}
            </div>
            <pre style={styles.code}>{block[`snippet_${side}`] || '(code snippet not available)'}</pre>
          </div>
        ))}
      </div>
    </div>
  );
}

function PairDetail({ examId, pairId, onChanged, onClose }) {
  const [data, setData] = useState(null);
  const [notes, setNotes] = useState('');
  const [decision, setDecision] = useState(DECISIONS[1].id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const show = result => {
    setData(result);
    setNotes(result.evidence.review?.teacher_notes || '');
    if (result.evidence.review?.final_decision) setDecision(result.evidence.review.final_decision);
  };
  const load = async () => show(await api(`/exams/${examId}/cheating/pairs/${pairId}`));

  // Keyed by pair in the parent, so each pair starts with fresh state.
  useEffect(() => {
    let cancelled = false;
    api(`/exams/${examId}/cheating/pairs/${pairId}`)
      .then(result => { if (!cancelled) show(result); })
      .catch(err => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [examId, pairId]);

  const save = (body, success) => async () => {
    setBusy(true); setError(''); setMessage('');
    try {
      await api(`/exams/${examId}/cheating/pairs/${pairId}/review`, { method: 'POST', body: JSON.stringify(body) });
      await load();
      onChanged();
      setMessage(success);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  if (!data) return <Card style={styles.panel}>{error ? <div style={styles.danger}>{error}</div> : <p style={styles.muted}>Loading matched code…</p>}</Card>;
  const { evidence, history } = data;
  const review = evidence.review;

  return (
    <Card style={styles.panel}>
      <div style={{ ...styles.between, marginBottom: 12 }}>
        <div>
          <h2 style={styles.h2}>{evidence.student_a.full_name} ↔ {evidence.student_b.full_name}</h2>
          <p style={styles.muted}>{evidence.student_a.student_identifier} and {evidence.student_b.student_identifier} · {reviewPill(review?.status, review?.final_decision)}</p>
        </div>
        <Btn variant="ghost" size="sm" onClick={onClose}>Close</Btn>
      </div>
      {error && <div style={styles.danger}>{error}</div>}
      {message && <div style={styles.success}>{message}</div>}
      {evidence.is_current === false && <div style={styles.warn}>Earlier result: this pair was not found in the latest detection run. It is kept for the record only and is not a current match.</div>}

      <div style={{ ...styles.row, marginBottom: 14 }}>
        <div style={styles.stat}><div style={styles.muted}>Overall (system)</div>{similarityPill(evidence.overall_similarity_pct)}</div>
        <div style={styles.stat}><div style={styles.muted}>Highest MOSS</div><strong>{pct(evidence.max_reported_moss_pct)}</strong></div>
        <div style={styles.stat}><div style={styles.muted}>Whole exam (A / B)</div><strong>{pct(evidence.exam_wide_pct_a)} / {pct(evidence.exam_wide_pct_b)}</strong></div>
        <div style={styles.stat}><div style={styles.muted}>Matching lines</div><strong>{evidence.total_matched_lines}</strong></div>
      </div>
      {evidence.summary_notes && <p style={styles.muted}>{evidence.summary_notes}</p>}

      {evidence.question_wise_comparisons?.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <h3 style={styles.h3}>By question</h3>
          <div style={styles.row}>
            {evidence.question_wise_comparisons.map(item => (
              <span key={item.id} style={{ ...styles.stat, padding: '6px 12px', fontSize: 13 }}>
                Q{item.question_number ?? '?'}: {pct(item.student_a_pct)} / {pct(item.student_b_pct)} · {item.lines_matched} lines
              </span>
            ))}
          </div>
        </div>
      )}

      <h3 style={styles.h3}>Matched code</h3>
      <div style={{ display: 'grid', gap: 12, marginBottom: 18 }}>
        {evidence.evidence_blocks?.length
          ? evidence.evidence_blocks.map(block => <EvidenceBlock key={block.evidence_id} block={block} evidence={evidence} />)
          : <p style={styles.muted}>MOSS reported a match but no code snippets were stored for it.</p>}
      </div>

      <div style={{ background: C.grey50, borderRadius: 10, padding: 14, display: 'grid', gap: 10 }}>
        <h3 style={styles.h3}>Your review</h3>
        <label style={styles.field}>Notes (kept in the audit history)
          <textarea value={notes} onChange={e => setNotes(e.target.value)} style={{ ...styles.input, minHeight: 70 }}
            placeholder="e.g. Both use the same helper function with identical variable names; ask in viva." />
        </label>
        <div style={styles.row}>
          <Btn variant="ghost" size="sm" disabled={busy} onClick={save({ status: 'UNDER_REVIEW', teacher_notes: notes }, 'Marked as under review.')}>Mark under review</Btn>
          <Btn variant="ghost" size="sm" disabled={busy} onClick={save({ status: 'REVIEWED', teacher_notes: notes }, 'Marked as reviewed.')}>Mark reviewed</Btn>
        </div>
        <div style={{ ...styles.row, alignItems: 'end' }}>
          <label style={{ ...styles.field, flex: 1, minWidth: 260 }}>Final decision
            <select value={decision} onChange={e => setDecision(e.target.value)} style={styles.input}>
              {DECISIONS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>
          <Btn variant={decision === 'CONFIRMED_ACADEMIC_MISCONDUCT' ? 'danger' : 'primary'} size="sm" disabled={busy}
            onClick={save({ final_decision: decision, teacher_notes: notes }, 'Decision recorded.')}>Record decision</Btn>
        </div>
        {review?.decision_timestamp && <p style={styles.muted}>Decision recorded {new Date(review.decision_timestamp).toLocaleString()} by {review.reviewer_id}.</p>}
      </div>

      {history?.length > 0 && (
        <details style={{ marginTop: 14 }}>
          <summary style={{ cursor: 'pointer', fontSize: 13, fontWeight: 700, color: C.navy }}>Review history ({history.length})</summary>
          <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
            {history.map(item => (
              <div key={item.id} style={{ borderLeft: `3px solid ${C.tealMid}`, paddingLeft: 10, fontSize: 12, color: C.grey800 }}>
                <strong>{REVIEW_LABELS[item.new_status] || item.new_status}</strong>
                {item.decision && <> · {DECISION_LABELS[item.decision] || item.decision}</>}
                <span style={styles.muted}> · {new Date(item.created_at).toLocaleString()}{item.actor_id ? ` · ${item.actor_id}` : ''}</span>
                {item.notes && <div style={styles.muted}>{item.notes}</div>}
              </div>
            ))}
          </div>
        </details>
      )}
    </Card>
  );
}

export default function CheatingDetectionPanel({ examId }) {
  const [health, setHealth] = useState(null);
  const [status, setStatus] = useState(null);
  const [results, setResults] = useState({ pairs: [], question_results: [] });
  const [questionFilter, setQuestionFilter] = useState('all');
  const [selectedPair, setSelectedPair] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const job = status?.detection?.latest_job;
  const running = Boolean(status?.running || ACTIVE_JOB.has(job?.status));

  const loadResults = useCallback(async () => {
    const data = await api(`/exams/${examId}/cheating/results`);
    setResults({ pairs: data.pairs || [], question_results: data.question_results || [] });
  }, [examId]);

  const loadStatus = useCallback(async () => {
    const data = await api(`/exams/${examId}/cheating/status`);
    setStatus(data);
    if (data.linked && !data.detection?.unavailable) await loadResults();
    return data;
  }, [examId, loadResults]);

  const refresh = useCallback(async () => {
    setError('');
    try {
      const healthData = await api('/cheating/health');
      setHealth(healthData);
      await loadStatus();
    } catch (err) { setError(err.message); }
  }, [loadStatus]);

  // Keyed by exam in the parent, so switching exams starts with fresh state.
  useEffect(() => {
    let cancelled = false;
    Promise.all([api('/cheating/health'), api(`/exams/${examId}/cheating/status`)])
      .then(async ([healthData, statusData]) => {
        if (cancelled) return;
        setHealth(healthData);
        setStatus(statusData);
        if (!statusData.linked || statusData.detection?.unavailable) return;
        const data = await api(`/exams/${examId}/cheating/results`);
        if (!cancelled) setResults({ pairs: data.pairs || [], question_results: data.question_results || [] });
      })
      .catch(err => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [examId]);

  // The service starts when this tab is first opened; check again until it is ready.
  const serviceStarting = Boolean(health && !health.reachable && ['starting', 'restarting', 'not started'].includes(health.service_status));
  useEffect(() => {
    if (!serviceStarting) return undefined;
    const timer = setTimeout(() => { refresh(); }, 3000);
    return () => clearTimeout(timer);
  }, [serviceStarting, health, refresh]);

  // While MOSS is running, check every 5 seconds and load results when it finishes.
  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => { loadStatus().catch(err => setError(err.message)); }, 5000);
    return () => clearInterval(timer);
  }, [running, loadStatus]);

  const run = async () => {
    setBusy(true); setError(''); setMessage('');
    try {
      const data = await api(`/exams/${examId}/cheating/run`, { method: 'POST' });
      const failed = data.failures?.length ? ` ${data.failures.length} could not be sent: ${data.failures.join('; ')}` : '';
      const starter = data.starter_files ? ` The exam's starter code (${data.starter_files} file(s)) is excluded from matching.` : '';
      const outcome = data.detection === 'already_done'
        ? 'No submissions changed since the last run, so MOSS was not run again; the results below are current.'
        : data.detection === 'already_running'
          ? 'Detection is already running for this exam.'
          : "MOSS detection has started; you'll get a notification when it finishes.";
      setMessage(`Sent ${data.uploaded} new or changed submission(s) (${data.unchanged} unchanged). ${outcome}${starter}${failed}`);
      await loadStatus();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  const download = async format => {
    setBusy(true); setError('');
    try { await downloadReport(examId, format); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <>
      {error && <div style={styles.danger}>{error}</div>}
      {message && <div style={styles.success}>{message}</div>}
      <StatusCard health={health} status={status} busy={busy} onRun={run} onRefresh={() => { setMessage(''); refresh(); }} onDownload={download} />
      {status?.linked && (results.pairs.length > 0 || job?.status === 'SUCCEEDED') && (
        <PairsTable pairs={results.pairs} questionResults={results.question_results} questionFilter={questionFilter}
          onFilter={setQuestionFilter} onOpen={setSelectedPair} selectedId={selectedPair} />
      )}
      {selectedPair && (
        <PairDetail key={selectedPair} examId={examId} pairId={selectedPair}
          onChanged={() => loadResults().catch(() => {})} onClose={() => setSelectedPair(null)} />
      )}
    </>
  );
}
