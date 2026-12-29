import { useEffect, useMemo, useState } from 'react';
import PageWrap from '../components/common/PageWrap';
import Card from '../components/common/Card';
import Btn from '../components/common/Btn';
import CheatingDetectionPanel from '../components/examChecking/CheatingDetectionPanel';
import { API_BASE_URL } from '../config/apiConfig';
import { C } from '../theme/colors';

// Test-case exam checking. The same API powers the desktop app's "Exam Checking" section.

const FALLBACK_LANGUAGES = [
  { id: 'python', label: 'Python 3', default_entry: 'main.py' },
  { id: 'c', label: 'C (C17)', default_entry: 'main.c' },
  { id: 'cpp', label: 'C++ (C++17)', default_entry: 'main.cpp' },
  { id: 'java', label: 'Java', default_entry: 'Main.java' },
];
const FALLBACK_COMPARISONS = [
  { id: 'exact', label: 'Exact match (ignores trailing spaces and blank lines at the end)' },
  { id: 'ignore_whitespace', label: 'Ignore all spacing and line breaks' },
  { id: 'ignore_case', label: 'Exact match, ignoring upper/lower case' },
  { id: 'contains', label: 'Output contains the expected text' },
];
const STATUS_LABELS = {
  passed: 'Passed', wrong_answer: 'Wrong answer', runtime_error: 'Runtime error', time_limit: 'Time limit exceeded',
  output_limit: 'Too much output', compile_error: 'Compile error',
};

const blankTest = index => ({ name: `Test ${index + 1}`, stdin: '', expected_stdout: '', weight: 1, comparison: 'exact' });
const blankQuestion = (number, maxMarks) => ({
  question_number: number, question_text: '', max_marks: maxMarks,
  programming_language: 'python', entry_file: 'main.py', test_cases: [blankTest(0)],
});
const normalizeQuestion = question => ({
  ...question,
  question_number: Number(question.question_number),
  max_marks: Number(question.max_marks),
  programming_language: question.programming_language || 'python',
  entry_file: question.entry_file || 'main.py',
  test_cases: Array.isArray(question.test_cases) ? question.test_cases : [],
});

/**
 * Adds questions read from students' Word files. With no questions yet they become the
 * question list; otherwise only empty question texts are filled and new numbers appended.
 */
function mergeWordQuestions(current, found) {
  const fromWord = item => ({
    ...blankQuestion(item.question_number, item.max_marks), test_cases: [],
    question_text: item.question_text, imported: true, marks_from_document: item.marks_from_document,
  });
  if (!current.length) return found.map(fromWord);
  const have = new Set(current.map(q => Number(q.question_number)));
  const filled = current.map(q => {
    const match = found.find(item => item.question_number === Number(q.question_number));
    return match && !String(q.question_text || '').trim() ? { ...q, question_text: match.question_text, imported: true } : q;
  });
  return [...filled, ...found.filter(item => !have.has(item.question_number)).map(fromWord)];
}

function wordImportMessage(data) {
  const scanned = data.submissions_scanned < data.submissions_total ? ` (the latest ${data.submissions_scanned} of ${data.submissions_total} submissions were read)` : '';
  return `Fetched ${data.questions.length} question(s) from ${data.documents_with_questions} student Word file(s)${scanned}. `
    + 'Check each question\'s text and marks (marks not written in the file are shared out from the exam total), add test cases to coding questions, then click Save.';
}

function noWordQuestionsMessage(data) {
  if (!data.word_files) return 'No Word (.docx) files were found in the submissions for this exam.';
  return `No questions were found in ${data.word_files} Word file(s). Questions are recognised when they start with "Question 1", "Q1.", "Task 1" or are numbered 1., 2., …${data.unreadable_files ? ` ${data.unreadable_files} file(s) could not be opened (empty or not real .docx files).` : ''}`;
}

async function api(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}/exam-checking${path}`, {
    credentials: 'include',
    ...options,
    headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (data.message) throw new Error(data.message);
    throw new Error(response.status === 404
      ? 'Exam checking request failed (HTTP 404): the backend does not have this feature yet. Restart the backend so it runs the latest code.'
      : `Exam checking request failed (HTTP ${response.status}).`);
  }
  return data;
}

const styles = {
  panel: { padding: 20, marginBottom: 18 },
  field: { display: 'grid', gap: 6, color: C.grey500, fontSize: 12, fontWeight: 650 },
  input: { width: '100%', border: `1px solid ${C.grey200}`, borderRadius: 9, padding: '9px 11px', color: C.grey800, background: 'white', font: 'inherit', fontSize: 13, boxSizing: 'border-box' },
  mono: { fontFamily: 'Consolas, "Courier New", monospace', fontSize: 12 },
  muted: { color: C.grey500, fontSize: 12, lineHeight: 1.5, margin: '4px 0' },
  row: { display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' },
  between: { display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between' },
  h2: { color: C.navy, fontSize: 17, margin: 0 },
  danger: { color: '#b42318', background: '#fff3f1', border: '1px solid #ffd0c9', borderRadius: 9, padding: 12, fontSize: 13, marginBottom: 12 },
  success: { color: '#17613a', background: '#effaf3', border: '1px solid #c9ecd5', borderRadius: 9, padding: 12, fontSize: 13, marginBottom: 12 },
  warn: { color: '#8a5a00', background: '#fff8e6', border: '1px solid #f5dc9c', borderRadius: 9, padding: 12, fontSize: 13, marginBottom: 12 },
  pre: { background: '#f6f8fa', border: `1px solid ${C.grey200}`, borderRadius: 8, padding: 8, margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word', maxHeight: 160, overflow: 'auto', fontFamily: 'Consolas, "Courier New", monospace', fontSize: 12 },
  pill: passed => ({ display: 'inline-block', padding: '2px 9px', borderRadius: 99, fontSize: 11, fontWeight: 700, background: passed ? '#e7f7ee' : '#fdecec', color: passed ? '#17613a' : '#b42318' }),
};

function statusPill(submission) {
  if (!submission.evaluation_id) return <span style={{ ...styles.pill(false), background: C.grey100, color: C.grey500 }}>Not checked</span>;
  if (submission.is_finalized) return <span style={styles.pill(true)}>Final</span>;
  if (submission.review_required) return <span style={{ ...styles.pill(false), background: '#fff4dd', color: '#8a5a00' }}>Needs review</span>;
  return <span style={{ ...styles.pill(true), background: C.tealLight, color: C.navy }}>Checked</span>;
}

/** Colour band for a cheating probability (same bands as the backend's suggested marks). */
function probabilityTone(probability) {
  if (probability === null || probability === undefined) return { background: C.grey100, color: C.grey500, label: 'Not available' };
  if (probability >= 85) return { background: '#fde2e1', color: '#9b1c1c', label: 'Likely cheating' };
  if (probability >= 60) return { background: '#fdecec', color: '#b42318', label: 'Suspicious' };
  if (probability >= 30) return { background: '#fff4dd', color: '#8a5a00', label: 'Needs review' };
  return { background: '#e7f7ee', color: '#17613a', label: 'Clear' };
}

function ProbabilityPill({ probability, prefix = 'Cheating' }) {
  const tone = probabilityTone(probability);
  return (
    <span title={tone.label} style={{ display: 'inline-block', padding: '2px 9px', borderRadius: 99, fontSize: 11, fontWeight: 700, background: tone.background, color: tone.color }}>
      {prefix} {probability === null || probability === undefined ? '—' : `${probability}%`} · {tone.label}
    </span>
  );
}

const EXAM_TYPE_LABELS = { LabMid: 'Lab Mid', LabFinal: 'Lab Final', LabPractical: 'Lab Practical' };
const examTypeLabel = type => EXAM_TYPE_LABELS[type] || type;

/** One released result in full: marks per question, test results, feedback and the cheating probability. */
function StudentResultDetail({ result, onBack }) {
  const percent = Number(result.total_max_marks) ? Math.round((Number(result.total_awarded_marks) / Number(result.total_max_marks)) * 100) : null;
  return (
    <>
      <div style={{ marginBottom: 14 }}><Btn variant="ghost" size="sm" onClick={onBack}>← Back to all exams</Btn></div>
      <Card style={styles.panel}>
        <div style={styles.between}>
          <div>
            <h2 style={styles.h2}>{result.course_code} · {result.course_title}</h2>
            <div style={styles.muted}>{examTypeLabel(result.exam_type)} · Released {new Date(result.finalized_at).toLocaleString()}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <strong style={{ color: C.teal, fontSize: 22 }}>{result.total_awarded_marks} / {result.total_max_marks}</strong>
            {percent !== null && <div style={styles.muted}>{percent}%</div>}
          </div>
        </div>
        <div style={{ ...styles.row, marginTop: 10 }}>
          <ProbabilityPill probability={result.integrity_probability} prefix="Cheating probability" />
          {result.integrity_decision_label && <span style={styles.muted}>Teacher's decision: <strong>{result.integrity_decision_label}</strong></span>}
        </div>
      </Card>
      <Card style={styles.panel}>
        <h2 style={styles.h2}>Security log summary</h2>
        <p style={styles.muted}>What PROCTR recorded on your computer during this exam.</p>
        {!Array.isArray(result.log_summary) ? <p style={styles.muted}>The security log summary is not available right now.</p>
          : !result.log_summary.length ? <p style={{ ...styles.muted, color: '#1f7a4d' }}>No security alerts were recorded during this exam.</p>
          : <ul style={{ margin: '8px 0 0', paddingLeft: 20, display: 'grid', gap: 6, color: C.grey800, fontSize: 14 }}>
              {result.log_summary.map(item => (
                <li key={item.text}>{item.text} <strong>{item.count} {item.count === 1 ? 'time' : 'times'}</strong></li>
              ))}
            </ul>}
      </Card>
      {(result.question_results || []).map(question => (
        <Card key={question.question_number} style={styles.panel}>
          <div style={styles.between}><strong style={{ color: C.navy }}>Question {question.question_number}</strong><strong>{question.awarded_marks} / {question.max_marks}</strong></div>
          {question.feedback && <p style={styles.muted}>{question.feedback}</p>}
          {question.teacher_note && <p style={styles.muted}>Teacher note: {question.teacher_note}</p>}
          {(question.tests || []).length > 0 && <div style={styles.row}>{question.tests.map(test => <span key={test.name} style={styles.pill(test.passed)}>{test.name}: {STATUS_LABELS[test.status] || test.status}</span>)}</div>}
        </Card>
      ))}
    </>
  );
}

/** Student side: a list of every checked exam; clicking one opens its full result. */
function StudentResults() {
  const [results, setResults] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  useEffect(() => {
    api('/student/results')
      .then(data => setResults(data.results || []))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);
  const selected = results.find(result => result.evaluation_id === selectedId);

  return (
    <PageWrap title="Programming Exam Results" subtitle={selected ? 'Your result for this exam' : 'Your checked exams. Click an exam to see its result.'}>
      {error && <div style={styles.danger}>{error}</div>}
      {selected ? <StudentResultDetail result={selected} onBack={() => setSelectedId(null)} /> : (
        loading ? <Card style={styles.panel}><p style={styles.muted}>Loading…</p></Card>
        : !results.length ? <Card style={styles.panel}><p style={styles.muted}>No checked programming exams yet. Results appear here once your teacher releases them.</p></Card>
        : <Card style={styles.panel}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead><tr style={{ textAlign: 'left', color: C.grey500, background: C.grey50 }}>
                  {['Exam', 'Type', 'Released', 'Marks', 'Cheating probability', ''].map(label => <th key={label} style={{ padding: '8px 10px' }}>{label}</th>)}
                </tr></thead>
                <tbody>{results.map(result => (
                  <tr key={result.evaluation_id} onClick={() => setSelectedId(result.evaluation_id)} style={{ borderTop: `1px solid ${C.grey200}`, cursor: 'pointer' }}>
                    <td style={{ padding: '10px', fontWeight: 650, color: C.navy }}>{result.course_code} · {result.course_title}</td>
                    <td style={{ padding: '10px' }}>{examTypeLabel(result.exam_type)}</td>
                    <td style={{ padding: '10px' }}>{new Date(result.finalized_at).toLocaleDateString()}</td>
                    <td style={{ padding: '10px' }}><strong style={{ color: C.teal }}>{result.total_awarded_marks} / {result.total_max_marks}</strong></td>
                    <td style={{ padding: '10px' }}>{result.integrity_probability === null ? '—' : <ProbabilityPill probability={result.integrity_probability} prefix="" />}</td>
                    <td style={{ padding: '10px', textAlign: 'right' }}><Btn variant="ghost" size="sm" onClick={event => { event.stopPropagation(); setSelectedId(result.evaluation_id); }}>View result</Btn></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </Card>
      )}
    </PageWrap>
  );
}

function TestCaseEditor({ testCase, index, comparisons, onChange, onRemove }) {
  return (
    <div style={{ border: `1px solid ${C.grey200}`, borderRadius: 9, padding: 10, display: 'grid', gap: 8 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 90px minmax(0,1.4fr) auto', gap: 8, alignItems: 'end' }}>
        <label style={styles.field}>Test name<input value={testCase.name} onChange={e => onChange({ name: e.target.value })} style={styles.input} /></label>
        <label style={styles.field}>Weight<input type="number" min="0.1" step="0.1" value={testCase.weight} onChange={e => onChange({ weight: Number(e.target.value) })} style={styles.input} /></label>
        <label style={styles.field}>How to compare output
          <select value={testCase.comparison || 'exact'} onChange={e => onChange({ comparison: e.target.value })} style={styles.input}>
            {comparisons.map(mode => <option key={mode.id} value={mode.id}>{mode.label}</option>)}
          </select>
        </label>
        <Btn variant="ghost" size="sm" onClick={onRemove}>Remove</Btn>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <label style={styles.field}>Input (stdin) for test {index + 1}<textarea value={testCase.stdin} onChange={e => onChange({ stdin: e.target.value })} style={{ ...styles.input, ...styles.mono, minHeight: 70 }} placeholder="e.g. 5" /></label>
        <label style={styles.field}>Expected output (stdout)<textarea value={testCase.expected_stdout} onChange={e => onChange({ expected_stdout: e.target.value })} style={{ ...styles.input, ...styles.mono, minHeight: 70 }} placeholder="e.g. 25" /></label>
      </div>
    </div>
  );
}

function QuestionEditor({ question, languages, comparisons, aiEnabled, judge0Enabled, onChange, onRemove }) {
  const updateTest = (index, patch) => onChange({ test_cases: question.test_cases.map((item, i) => i === index ? { ...item, ...patch } : item) });
  const extensionHint = { python: '.py', c: '.c', cpp: '.cpp', java: '.java' }[question.programming_language];
  const hasTests = question.test_cases.length > 0;
  const noTestsMeaning = aiEnabled ? 'AI will mark it using the marking guide below' : 'you will mark it by hand (or turn on AI-checking at the top right)';
  return (
    <div style={{ border: `1px solid ${C.grey200}`, borderRadius: 12, padding: 14, display: 'grid', gap: 12 }}>
      <div style={styles.between}>
        <strong style={{ color: C.navy }}>Question {question.question_number}
          {question.imported && <span title="Read from the students' Word files. Check the text and marks, then Save." style={{ ...styles.pill(false), background: '#e8f1ff', color: '#1d4f91', marginLeft: 8 }}>
            From Word file · check it{question.marks_from_document === false ? ' (marks suggested)' : ''}</span>}</strong>
        <Btn variant="ghost" size="sm" onClick={onRemove}>Remove question</Btn>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 110px', gap: 10 }}>
        <label style={styles.field}>Question text<textarea value={question.question_text} onChange={e => onChange({ question_text: e.target.value })} style={{ ...styles.input, minHeight: 64 }} /></label>
        <label style={styles.field}>Marks<input type="number" min="0.5" step="0.5" value={question.max_marks} onChange={e => onChange({ max_marks: Number(e.target.value) })} style={styles.input} /></label>
      </div>
      {hasTests && <div style={styles.row}>
        <label style={styles.field}>Language
          <select value={question.programming_language} onChange={e => { const lang = languages.find(item => item.id === e.target.value); onChange({ programming_language: lang.id, entry_file: lang.default_entry }); }} style={styles.input}>
            {languages.map(lang => <option key={lang.id} value={lang.id}>{lang.label}</option>)}
          </select>
        </label>
        <label style={{ ...styles.field, flex: 1, minWidth: 220 }}>File to run from the student's upload ({extensionHint})
          <input value={question.entry_file} onChange={e => onChange({ entry_file: e.target.value })} style={styles.input} />
        </label>
      </div>}
      <div style={{ background: C.grey50, borderRadius: 9, padding: 12, display: 'grid', gap: 10 }}>
        <div style={styles.between}>
          <div>
            <strong>Test cases ({question.test_cases.length})</strong>
            <p style={styles.muted}>{!hasTests
              ? `No test cases: ${noTestsMeaning}.`
              : judge0Enabled
                ? `Marks = question marks × weight of passed tests ÷ total weight. Use "Output contains" if students print input prompts.${aiEnabled ? ' AI then checks the code against the question and the requirements below.' : ''}`
                : `Judge0-checking is off, so these tests are not run: ${aiEnabled ? 'AI reads the code and marks it against them' : 'you will mark this question by hand'}.`}</p>
          </div>
          <Btn variant="ghost" size="sm" onClick={() => onChange({ test_cases: [...question.test_cases, blankTest(question.test_cases.length)] })}>Add test case</Btn>
        </div>
        {question.test_cases.map((testCase, index) => (
          <TestCaseEditor key={index} index={index} testCase={testCase} comparisons={comparisons}
            onChange={patch => updateTest(index, patch)}
            onRemove={() => onChange({ test_cases: question.test_cases.filter((_, i) => i !== index) })} />
        ))}
      </div>
      {aiEnabled && (
        <label style={styles.field}>
          {hasTests && judge0Enabled ? 'Requirements for AI to check after the tests (one per line)' : 'Marking guide for AI (how marks are awarded for this question)'}
          <textarea value={question.marking_guide || ''} onChange={e => onChange({ marking_guide: e.target.value })} style={{ ...styles.input, minHeight: 70 }}
            placeholder={hasTests && judge0Enabled ? 'e.g. Must use recursion, not a loop.\nThe function must be named factorial.' : 'e.g. 2 marks: correct definition. 1 mark: a valid example. 2 marks: states push is O(1).'} />
        </label>
      )}
    </div>
  );
}

/** Small per-exam switch shown at the top right of the teacher page (AI-checking, Judge0-checking). */
function CheckSwitch({ label, help, color, on, disabled, onToggle }) {
  return (
    <label title={help} style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 8, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.55 : 1, userSelect: 'none' }}>
      <span style={{ fontSize: 13, fontWeight: 700, color: C.navy }}>{label}</span>
      <input type="checkbox" role="switch" aria-label={label} checked={on} disabled={disabled}
        onChange={e => onToggle(e.target.checked)} style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }} />
      <span aria-hidden="true" style={{ position: 'relative', width: 36, height: 20, borderRadius: 99, background: on ? color : C.grey200, transition: 'background .2s' }}>
        <span style={{ position: 'absolute', top: 2, left: on ? 18 : 2, width: 16, height: 16, borderRadius: '50%', background: 'white', boxShadow: '0 1px 3px rgba(0,0,0,.25)', transition: 'left .2s' }} />
      </span>
    </label>
  );
}

/** Shows the order a coding question is checked in, and which steps are on for this exam. */
function CheckSteps({ judge0Enabled, aiEnabled }) {
  const steps = [['Test cases', true], ['Judge0 runs the code', judge0Enabled], ['AI checks the requirements', aiEnabled]];
  return (
    <div style={{ ...styles.row, gap: 8, marginTop: 10 }} aria-label="How coding questions are checked">
      {steps.map(([label, on], index) => (
        <span key={label} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          {index > 0 && <span aria-hidden="true" style={{ color: C.grey400 }}>→</span>}
          <span style={{ ...styles.pill(true), background: on ? C.tealLight : C.grey100, color: on ? C.navy : C.grey500 }}>{index + 1}. {label}{on ? '' : ' (off)'}</span>
        </span>
      ))}
    </div>
  );
}

function RequirementList({ items }) {
  if (!items?.length) return null;
  return (
    <ul style={{ listStyle: 'none', margin: '8px 0', padding: 0, display: 'grid', gap: 6 }}>
      {items.map((item, index) => (
        <li key={index} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', textAlign: 'left' }}>
          <span style={{ ...styles.pill(item.met), flexShrink: 0 }}>{item.met ? 'Met' : 'Not met'}</span>
          <span><span style={{ color: C.grey800 }}>{item.requirement}</span>{item.evidence && <span style={{ ...styles.muted, display: 'block', margin: 0 }}>{item.evidence}</span>}</span>
        </li>
      ))}
    </ul>
  );
}

function requirementsTitle(check) {
  if (check.requirements_met) return 'AI check: all requirements met';
  if (check.requirements_met === null) return 'AI check: no requirements were confirmed, please review';
  return `AI check: ${check.requirements.filter(item => !item.met).length} of ${check.requirements.length} requirements not met`;
}

function AiBox({ title, result }) {
  return (
    <div style={{ textAlign: 'left', background: '#f4f1ff', border: '1px solid #ddd5ff', borderRadius: 9, padding: 10, fontSize: 13 }}>
      <strong style={{ color: '#4b3b9a' }}>{title}</strong>
      <RequirementList items={result.requirements} />
      {result.feedback && <p style={{ ...styles.muted, color: '#3d3466' }}>{result.feedback}</p>}
      {result.strengths?.length > 0 && <p style={styles.muted}>Strengths: {result.strengths.join('; ')}</p>}
      {result.issues?.length > 0 && <p style={styles.muted}>Issues: {result.issues.join('; ')}</p>}
    </div>
  );
}

const integrityNote = item => `Academic integrity: fuzzy cheating probability ${item.probability}%${item.similarity !== null ? ` (MOSS similarity ${item.similarity}%)` : ''}. Suggested mark applied after teacher review.`;

/** Fuzzy academic-integrity summary for one student: probability, evidence and fired rules. */
function IntegrityPanel({ integrity, mossAvailable, mossNote, busy, finalized, onApplyAll }) {
  if (!integrity) return <div style={styles.warn}>Academic-integrity score is loading or unavailable.</div>;
  const reducible = (integrity.questions || []).filter(item => item.reduces);
  return (
    <div style={{ border: '1px solid #f1d4d0', background: '#fffaf9', borderRadius: 10, padding: 12, margin: '12px 0', display: 'grid', gap: 8 }}>
      <div style={styles.between}>
        <strong style={{ color: C.navy }}>Academic integrity (fuzzy logic)</strong>
        <ProbabilityPill probability={integrity.probability} />
      </div>
      <p style={styles.muted}>
        Security-log risk <strong>{integrity.log_risk}%</strong> from {integrity.total_events} logged alert(s)
        {' · '}{mossAvailable && integrity.exam_similarity !== null ? <>highest MOSS similarity <strong>{integrity.exam_similarity}%</strong></> : <>MOSS: {mossNote || 'not run'}, so only the logs are used</>}.
        {' '}This is evidence for your judgement, not proof: the final decision is yours.
      </p>
      {integrity.factors?.length > 0 && (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead><tr style={{ color: C.grey500, textAlign: 'left' }}><th style={{ padding: 4 }}>Evidence</th><th style={{ padding: 4 }}>Alerts</th><th style={{ padding: 4 }}>Weight per alert</th><th style={{ padding: 4 }}>Probability</th></tr></thead>
          <tbody>{integrity.factors.map(factor => (
            <tr key={factor.category} style={{ borderTop: `1px solid ${C.grey200}` }}>
              <td style={{ padding: 4 }}>{factor.label}</td><td style={{ padding: 4 }}>{factor.count}</td>
              <td style={{ padding: 4 }}>{Math.round(factor.weight * 100)}%</td><td style={{ padding: 4 }}>{factor.probability}%</td>
            </tr>
          ))}</tbody>
        </table>
      )}
      {integrity.rules_fired?.length > 0 && (
        <details><summary style={{ cursor: 'pointer', fontSize: 12, color: C.grey500 }}>Fuzzy rules that fired</summary>
          <ul style={{ ...styles.muted, paddingLeft: 18 }}>{integrity.rules_fired.map(rule => <li key={rule.rule}>{rule.rule} (strength {rule.strength})</li>)}</ul>
        </details>
      )}
      {!finalized && reducible.length > 0 && (
        <div><Btn variant="ghost" size="sm" disabled={busy} onClick={() => onApplyAll(reducible)}>Apply all suggested marks ({reducible.length} question{reducible.length > 1 ? 's' : ''})</Btn></div>
      )}
    </div>
  );
}

function EvaluationReview({ evaluation, questions, busy, integrity, mossAvailable, mossNote, decisions, onAdjust, onApplyAll, onFinalize, onReopen }) {
  const [marks, setMarks] = useState({});
  const [notes, setNotes] = useState({});
  const needsDecision = (integrity?.probability ?? 0) >= 30;
  const [decision, setDecision] = useState(needsDecision ? '' : 'CLEARED');
  const integrityByNumber = Object.fromEntries((integrity?.questions || []).map(item => [item.question_number, item]));
  const fillForm = (number, mark, note) => {
    setMarks(current => ({ ...current, [number]: mark }));
    setNotes(current => ({ ...current, [number]: note }));
  };
  const configByNumber = Object.fromEntries(questions.map(q => [q.question_number, q]));
  return (
    <Card style={styles.panel}>
      <div style={styles.between}>
        <div><h2 style={styles.h2}>Review: {evaluation.student_name || `submission ${evaluation.submission_id}`}</h2><p style={styles.muted}>Check the test results and any AI marks, adjust marks with a reason, then finalize to release the result to the student.</p></div>
        <strong style={{ color: C.teal, fontSize: 20 }}>{evaluation.total_awarded_marks} / {evaluation.total_max_marks}</strong>
      </div>
      <IntegrityPanel integrity={integrity} mossAvailable={mossAvailable} mossNote={mossNote} busy={busy} finalized={evaluation.is_finalized} onApplyAll={onApplyAll} />
      {(evaluation.question_results || []).map(question => {
        const config = configByNumber[question.question_number];
        const questionIntegrity = integrityByNumber[question.question_number];
        return (
          <div key={question.question_number} style={{ borderTop: `1px solid ${C.grey200}`, padding: '14px 0', display: 'grid', gap: 8 }}>
            <div style={styles.between}>
              <strong>Question {question.question_number}
                {question.grading === 'ai' && <span style={{ ...styles.pill(true), background: '#efeaff', color: '#4b3b9a', marginLeft: 8 }}>Marked by AI</span>}
                {question.review_required && <span style={{ ...styles.pill(false), background: '#fff4dd', color: '#8a5a00', marginLeft: 8 }}>Needs review</span>}</strong>
              <strong>{question.awarded_marks} / {question.max_marks}</strong>
            </div>
            <p style={styles.muted}>{question.feedback}{question.teacher_note ? ` Teacher note: ${question.teacher_note}` : ''}</p>
            {questionIntegrity && (
              <div style={{ ...styles.row, fontSize: 12 }}>
                <ProbabilityPill probability={questionIntegrity.probability} />
                <span style={styles.muted}>
                  {questionIntegrity.similarity !== null ? `MOSS similarity ${questionIntegrity.similarity}% · ` : ''}
                  {questionIntegrity.reduces ? `suggested mark ${questionIntegrity.suggested_marks} / ${question.max_marks}` : 'no mark change suggested'}
                </span>
                {!evaluation.is_finalized && questionIntegrity.reduces && (
                  <Btn variant="ghost" size="sm" disabled={busy} onClick={() => onAdjust(question, questionIntegrity.suggested_marks, integrityNote(questionIntegrity))}>Apply suggested mark</Btn>
                )}
              </div>
            )}
            {question.word_answer && (
              <details open style={{ border: '1px solid #cfe0fb', background: '#f5f9ff', borderRadius: 8, padding: '6px 10px' }}>
                <summary style={{ cursor: 'pointer', fontSize: 13, fontWeight: 700, color: '#1d4f91' }}>Student's answer (from {question.word_answer.file})</summary>
                {config?.question_text && <p style={{ ...styles.muted, marginTop: 6 }}><strong>Question:</strong> {config.question_text}</p>}
                <pre style={{ ...styles.pre, whiteSpace: 'pre-wrap' }}>{question.word_answer.text}</pre>
              </details>
            )}
            {question.ai_result && <AiBox title={`AI marking: ${question.ai_result.awarded_marks} / ${question.max_marks}`} result={question.ai_result} />}
            {question.ai_check && <AiBox title={`${requirementsTitle(question.ai_check)}${question.ai_suggestion ? ` · AI suggests ${question.ai_suggestion.awarded_marks} / ${question.max_marks} (${question.passed_count} of ${question.total_count} tests passed)` : ''}`} result={question.ai_check} />}
            {question.ai_suggestion && !question.ai_check && <AiBox title={`AI suggests ${question.ai_suggestion.awarded_marks} / ${question.max_marks} (tests gave ${question.awarded_marks})`} result={question.ai_suggestion} />}
            {question.ai_error && <p style={{ ...styles.muted, color: '#b42318' }}>AI could not check this question: {question.ai_error}</p>}
            {question.compile_error && <><strong style={{ fontSize: 12, color: '#b42318' }}>Compiler output</strong><pre style={styles.pre}>{question.compile_error}</pre></>}
            {(question.test_results || []).map((test, index) => {
              const expected = config?.test_cases?.[index]?.expected_stdout;
              return (
                <details key={`${test.name}-${index}`} style={{ border: `1px solid ${C.grey200}`, borderRadius: 8, padding: '6px 10px' }}>
                  <summary style={{ cursor: 'pointer', fontSize: 13 }}>
                    <span style={styles.pill(test.passed)}>{STATUS_LABELS[test.status] || test.status}</span>{' '}
                    {test.name} · weight {test.weight}{test.duration_ms != null ? ` · ${test.duration_ms} ms` : ''}
                  </summary>
                  {test.status !== 'compile_error' && <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8 }}>
                    <div><div style={styles.muted}>Expected output</div><pre style={styles.pre}>{expected ?? '(test changed since checking)'}</pre></div>
                    <div><div style={styles.muted}>Student's output</div><pre style={styles.pre}>{test.actual_stdout || '(no output)'}</pre></div>
                    {test.stderr && <div style={{ gridColumn: '1 / -1' }}><div style={styles.muted}>Errors (stderr)</div><pre style={styles.pre}>{test.stderr}</pre></div>}
                  </div>}
                </details>
              );
            })}
            {!evaluation.is_finalized && (
              <form onSubmit={e => { e.preventDefault(); onAdjust(question, marks[question.question_number] ?? question.awarded_marks, notes[question.question_number] || ''); }} style={styles.row}>
                <input aria-label={`Mark for question ${question.question_number}`} type="number" min="0" max={question.max_marks} step="0.25"
                  value={marks[question.question_number] ?? question.awarded_marks}
                  onChange={e => setMarks(current => ({ ...current, [question.question_number]: e.target.value }))} style={{ ...styles.input, maxWidth: 120 }} />
                <input aria-label={`Reason for question ${question.question_number}`} placeholder="Reason for the mark (required)"
                  value={notes[question.question_number] || ''}
                  onChange={e => setNotes(current => ({ ...current, [question.question_number]: e.target.value }))} style={{ ...styles.input, flex: 1, minWidth: 200 }} />
                <Btn variant="ghost" size="sm" disabled={busy}>Save mark</Btn>
                {question.grading === 'ai' && question.review_required && (
                  <Btn variant="primary" size="sm" disabled={busy} onClick={e => { e.preventDefault(); onAdjust(question, question.awarded_marks, 'Teacher approved the AI mark.'); }}>Approve AI mark</Btn>
                )}
                {question.grading === 'tests' && question.review_required && (question.ai_check || question.ai_error) && !question.runner_error && (
                  <Btn variant="primary" size="sm" disabled={busy} onClick={e => { e.preventDefault(); onAdjust(question, question.awarded_marks, 'Teacher kept the test mark after reviewing the AI check.'); }}>Keep test mark</Btn>
                )}
                {question.ai_suggestion && (
                  <Btn variant="ghost" size="sm" disabled={busy} onClick={e => { e.preventDefault(); fillForm(question.question_number, question.ai_suggestion.awarded_marks, 'Accepted AI suggested mark after review.'); }}>Use AI suggestion</Btn>
                )}
              </form>
            )}
          </div>
        );
      })}
      <div style={styles.row}>
        {!evaluation.is_finalized && (
          <label style={{ ...styles.field, minWidth: 300 }}>Academic-integrity decision{needsDecision ? ' (required)' : ''}
            <select value={decision} onChange={e => setDecision(e.target.value)} style={styles.input}>
              <option value="">Choose a decision…</option>
              {Object.entries(decisions || {}).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        )}
        {!evaluation.is_finalized
          ? <Btn variant="primary" disabled={busy || !decision} onClick={() => onFinalize(decision)}>Finalize and release to student</Btn>
          : <><span style={styles.pill(true)}>Released to student</span><Btn variant="ghost" size="sm" disabled={busy} onClick={onReopen}>Reopen for changes</Btn></>}
      </div>
    </Card>
  );
}

const MARK_SHEET_COLUMNS = [
  ['student_name', 'Name'], ['roll_number', 'Roll number'], ['course_name', 'Course name'], ['instructor_name', 'Instructor name'],
  ['total_marks', 'Total marks'], ['obtained_marks', 'Obtained marks'], ['cheating_probability', 'Cheating probability'],
];

const markSheetCell = (row, key) => {
  if (key === 'obtained_marks') return row.obtained_marks === null ? row.status : row.obtained_marks;
  if (key === 'cheating_probability') return row.cheating_probability === null ? '—' : `${row.cheating_probability}%`;
  return row[key] ?? '';
};

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

/** Record of the whole class for one exam: marks and fuzzy cheating probability. */
function MarkSheet({ examId }) {
  const [sheet, setSheet] = useState(null);
  const [error, setError] = useState('');
  const fetchSheet = () => api(`/exams/${examId}/marksheet`).then(data => { setSheet(data && Array.isArray(data.rows) ? data : { exam: data?.exam || {}, rows: [] }); setError(''); }).catch(err => setError(err.message));
  const load = () => { fetchSheet(); };
  useEffect(() => { fetchSheet(); }, [examId]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = sheet?.rows || [];
  const exam = sheet?.exam || {};
  const title = sheet ? `${exam.course_code} ${exam.course_title} · ${exam.exam_type}${exam.section_name ? ` · ${exam.section_name}` : ''}` : '';
  const fileBase = sheet ? `${exam.course_code}_${exam.exam_type}_mark_sheet`.replace(/[^A-Za-z0-9_-]+/g, '_') : 'mark_sheet';

  const downloadCsv = () => {
    const quote = value => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const lines = [MARK_SHEET_COLUMNS.map(([, label]) => quote(label)).join(',')]
      .concat(rows.map(row => MARK_SHEET_COLUMNS.map(([key]) => quote(markSheetCell(row, key))).join(',')));
    const url = URL.createObjectURL(new Blob([`\ufeff${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: `${fileBase}.csv` });
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const print = () => {
    const win = window.open('', '_blank', 'width=1000,height=700');
    if (!win) { setError('Allow pop-ups for this site to print the mark sheet.'); return; }
    const head = MARK_SHEET_COLUMNS.map(([, label]) => `<th>${escapeHtml(label)}</th>`).join('');
    const body = rows.map(row => `<tr>${MARK_SHEET_COLUMNS.map(([key]) => `<td>${escapeHtml(markSheetCell(row, key))}</td>`).join('')}</tr>`).join('');
    win.document.write(`<!DOCTYPE html><html><head><title>${escapeHtml(fileBase)}</title><style>
      body{font-family:Segoe UI,Arial,sans-serif;color:#0f172a;margin:28px}h1{font-size:20px;margin:0}p{margin:4px 0 16px;color:#475569;font-size:13px}
      table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left}th{background:#f1f5f9}
      .sign{margin-top:48px;display:flex;justify-content:space-between;font-size:12px}.sign span{border-top:1px solid #0f172a;padding-top:4px;min-width:200px;text-align:center}
    </style></head><body><h1>PROCTR · Mark sheet</h1><p>${escapeHtml(title)} · Instructor: ${escapeHtml(exam.instructor_name || '')} · Total marks: ${escapeHtml(exam.total_marks)} · Printed ${escapeHtml(new Date().toLocaleString())}</p>
    <table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>
    <p>Cheating probability is a fuzzy-logic estimate from security logs and MOSS similarity; final decisions are the instructor's.</p>
    <div class="sign"><span>Instructor signature</span><span>HOD signature</span></div></body></html>`);
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <Card style={styles.panel}>
      <div style={{ ...styles.between, marginBottom: 12 }}>
        <div>
          <h2 style={styles.h2}>Mark sheet</h2>
          <p style={styles.muted}>{sheet ? `${title} · Instructor: ${exam.instructor_name || '—'} · Out of ${exam.total_marks}` : 'Loading…'}</p>
          <p style={styles.muted}>Released results show the probability frozen at release; others show the current estimate.</p>
        </div>
        <div style={styles.row}>
          <Btn variant="ghost" size="sm" onClick={load}>Refresh</Btn>
          <Btn variant="ghost" size="sm" disabled={!rows.length} onClick={downloadCsv}>Download Excel (CSV)</Btn>
          <Btn variant="primary" size="sm" disabled={!rows.length} onClick={print}>Print / Save as PDF</Btn>
        </div>
      </div>
      {error && <div style={styles.danger}>{error}</div>}
      {sheet && !rows.length && <p style={styles.muted}>No students are enrolled in this exam's course section.</p>}
      {rows.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead><tr style={{ textAlign: 'left', color: C.grey500, background: C.grey50 }}>{MARK_SHEET_COLUMNS.map(([key, label]) => <th key={key} style={{ padding: '8px 10px' }}>{label}</th>)}</tr></thead>
            <tbody>{rows.map(row => (
              <tr key={row.roll_number} style={{ borderTop: `1px solid ${C.grey200}` }}>
                <td style={{ padding: '8px 10px', fontWeight: 650 }}>{row.student_name}</td>
                <td style={{ padding: '8px 10px' }}>{row.roll_number}</td>
                <td style={{ padding: '8px 10px' }}>{row.course_name}</td>
                <td style={{ padding: '8px 10px' }}>{row.instructor_name}</td>
                <td style={{ padding: '8px 10px' }}>{row.total_marks}</td>
                <td style={{ padding: '8px 10px' }}>{row.obtained_marks === null ? <span style={styles.muted}>{row.status}</span> : <><strong>{row.obtained_marks}</strong>{row.status !== 'Final' && <span style={styles.muted}> ({row.status})</span>}</>}</td>
                <td style={{ padding: '8px 10px' }}>{row.cheating_probability === null ? '—' : <ProbabilityPill probability={row.cheating_probability} prefix="" />}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export default function ExamCheckingPage({ studentMode = false }) {
  if (studentMode) return <StudentResults />;
  return <TeacherExamChecking />;
}

/** Checking progress of one exam: a student counts as checked once the teacher has released their result. */
const examProgress = exam => {
  const total = Number(exam?.submission_count || 0);
  const checked = Math.min(Number(exam?.finalized_count || 0), total);
  const pending = total - checked;
  const status = !total ? 'none' : pending ? 'pending' : 'checked';
  return { total, checked, pending, status };
};
const EXAM_STATUS = {
  checked: { label: 'Checked', background: '#e7f7ee', color: '#1f7a4d' },
  pending: { label: 'Pending', background: '#fff4dc', color: '#8a5a00' },
  none: { label: 'No submissions', background: '#eef2f6', color: '#5b6b7c' },
};
const StatusChip = ({ status, text }) => (
  <span style={{ display: 'inline-block', padding: '2px 9px', borderRadius: 99, fontSize: 11, fontWeight: 700, background: EXAM_STATUS[status].background, color: EXAM_STATUS[status].color }}>{text || EXAM_STATUS[status].label}</span>
);
const ProgressBar = ({ done, total }) => (
  <div style={{ height: 8, borderRadius: 99, background: '#eef2f6', overflow: 'hidden', minWidth: 160 }}>
    <div style={{ width: `${total ? Math.round((done / total) * 100) : 0}%`, height: '100%', background: '#2bb673' }} />
  </div>
);
const examOptionLabel = exam => {
  const progress = examProgress(exam);
  const state = progress.status === 'checked' ? '✓ Checked' : progress.status === 'pending' ? `Pending: ${progress.pending} of ${progress.total} left` : 'No submissions';
  return `${exam.course_code} · ${exam.course_title} · ${exam.exam_type} · ${exam.section_name} — ${state}`;
};

function TeacherExamChecking() {
  const [features, setFeatures] = useState({ languages: FALLBACK_LANGUAGES, comparison_modes: FALLBACK_COMPARISONS });
  const [exams, setExams] = useState([]);
  const [examId, setExamId] = useState('');
  const [questions, setQuestions] = useState([]);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [judge0Enabled, setJudge0Enabled] = useState(true);
  const [submissions, setSubmissions] = useState([]);
  const [tab, setTab] = useState('questions');
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [integrity, setIntegrity] = useState({ evaluations: {}, decisions: {} });
  const [examFilter, setExamFilter] = useState('all');
  const [submissionFilter, setSubmissionFilter] = useState('all');

  const selectedExam = useMemo(() => exams.find(item => String(item.exam_id) === String(examId)), [exams, examId]);
  const marksTotal = questions.reduce((sum, q) => sum + Number(q.max_marks || 0), 0);
  const selectedProgress = examProgress(selectedExam);
  const checkedExamCount = exams.filter(exam => examProgress(exam).status === 'checked').length;
  const pendingExamCount = exams.filter(exam => examProgress(exam).status === 'pending').length;
  const noSubmissionExamCount = exams.length - checkedExamCount - pendingExamCount;
  const pendingStudentCount = exams.reduce((sum, exam) => sum + examProgress(exam).pending, 0);
  const visibleExams = examFilter === 'all' ? exams : exams.filter(exam => examProgress(exam).status === examFilter);
  const checkedSubmissions = submissions.filter(item => item.is_finalized).length;
  const visibleSubmissions = submissionFilter === 'all' ? submissions
    : submissions.filter(item => (submissionFilter === 'checked') === Boolean(item.is_finalized));

  async function loadExams() {
    const data = await api('/teacher/exams');
    setExams(data.exams || []);
    setExamId(current => current || (data.exams?.[0] ? String(data.exams[0].exam_id) : ''));
  }

  async function loadSubmissions(id = examId) {
    const data = await api(`/exams/${id}/submissions`);
    setSubmissions(data.submissions || []);
    loadIntegrity(id);
    loadExams().catch(() => {}); // keeps the checked / pending counts current
    return data.submissions || [];
  }

  // Fuzzy cheating probability per checked submission. A failure here never blocks grading.
  async function loadIntegrity(id = examId) {
    try {
      const data = await api(`/exams/${id}/integrity`);
      setIntegrity({ evaluations: data.evaluations || {}, decisions: data.decisions || {}, moss_available: data.moss_available, moss_note: data.moss_note });
    } catch (err) {
      setIntegrity(current => ({ ...current, error: err.message }));
    }
  }

  useEffect(() => {
    api('/features').then(data => setFeatures(data)).catch(() => {});
    api('/teacher/exams').then(data => {
      setExams(data.exams || []);
      setExamId(current => current || (data.exams?.[0] ? String(data.exams[0].exam_id) : ''));
    }).catch(err => setError(err.message));
  }, []);

  useEffect(() => {
    if (!examId) return undefined;
    let cancelled = false;
    Promise.all([api(`/exams/${examId}/config`), api(`/exams/${examId}/submissions`)])
      .then(([config, list]) => {
        if (cancelled) return undefined;
        const saved = (config.questions || []).map(normalizeQuestion);
        setQuestions(saved);
        setAiEnabled(Boolean(config.ai_enabled));
        setJudge0Enabled(config.judge0_enabled !== false);
        setSubmissions(list.submissions || []);
        loadIntegrity(examId);
        // No questions yet: fetch them automatically from the students' Word files.
        if (saved.length || !(list.submissions || []).some(item => item.file_count > 0)) return undefined;
        return api(`/exams/${examId}/word-questions`).then(data => {
          if (cancelled || !data.questions?.length) return;
          setQuestions(current => (current.length ? current : mergeWordQuestions([], data.questions)));
          setMessage(wordImportMessage(data));
        }).catch(() => {});
      })
      .catch(err => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [examId]);

  const chooseExam = id => {
    setError(''); setMessage(''); setSelected(null); setQuestions([]); setSubmissions([]); setAiEnabled(false); setJudge0Enabled(true);
    setIntegrity({ evaluations: {}, decisions: {} });
    setSubmissionFilter('all');
    setExamId(id);
  };

  const run = async (task, success) => {
    setBusy(true); setError(''); setMessage('');
    try { await task(); if (success) setMessage(success); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  const updateQuestion = (index, patch) => setQuestions(current => current.map((q, i) => i === index ? { ...q, ...patch } : q));

  const saveQuestions = () => run(async () => {
    const data = await api(`/exams/${examId}/config`, { method: 'PUT', body: JSON.stringify({ questions }) });
    setQuestions((data.questions || []).map(normalizeQuestion));
    await loadExams();
  }, 'Questions and test cases saved.');

  const fetchWordQuestions = () => run(async () => {
    const data = await api(`/exams/${examId}/word-questions`);
    if (!data.questions?.length) throw new Error(noWordQuestionsMessage(data));
    setQuestions(current => mergeWordQuestions(current, data.questions));
    setMessage(wordImportMessage(data));
  });

  const toggleAi = enabled => run(async () => {
    const data = await api(`/exams/${examId}/settings`, { method: 'PUT', body: JSON.stringify({ ai_enabled: enabled }) });
    setAiEnabled(data.ai_enabled);
    await loadExams();
  }, enabled ? 'AI Exam Checking is on for this exam.' : 'AI Exam Checking is off for this exam.');

  const toggleJudge0 = enabled => run(async () => {
    const data = await api(`/exams/${examId}/settings`, { method: 'PUT', body: JSON.stringify({ judge0_enabled: enabled }) });
    setJudge0Enabled(data.judge0_enabled);
    await loadExams();
  }, enabled
    ? 'Judge0-checking is on: coding questions will be run against their test cases.'
    : 'Judge0-checking is off: coding questions will not be run, they are marked by AI (if on) or by you.');

  const switches = (
    <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
      <CheckSwitch label="Judge0-checking" color="#1f8a70" on={judge0Enabled} disabled={busy || !selectedExam} onToggle={toggleJudge0}
        help={`Judge0-checking for this exam: students' code is compiled and run against your test cases on the Judge0 server${features.judge0_host ? ` (${features.judge0_host})` : ''}. Turn it off to mark coding questions with AI (if AI-checking is on) or by hand.`} />
      <CheckSwitch label={`AI Exam Checking (${features.ai_provider === 'ollama' ? 'Ollama' : 'Gemini'})`} color="#6d5bd0" on={aiEnabled} disabled={busy || !selectedExam || !features.ai_available} onToggle={toggleAi}
        help={features.ai_available === false
          ? 'AI-checking is unavailable: GEMINI_API_KEY is not set in backend/.env.'
          : "AI-checking for this exam: after Judge0 runs the tests, AI checks that the code meets the question's requirements. It also marks written questions using your guide. Student files are sent to the AI service; anything it flags needs your approval."} />
    </div>
  );

  const withName = (evaluation, submission) => ({ ...evaluation, student_name: submission ? `${submission.student_name} (${submission.registration_no})` : evaluation.student_name });

  const checkOne = submission => run(async () => {
    const data = await api(`/exams/${examId}/submissions/${submission.submission_id}/evaluate`, { method: 'POST' });
    setSelected(withName(data.evaluation, submission));
    await loadSubmissions();
  }, 'Submission checked. Review the results below.');

  const checkAll = () => run(async () => {
    const pending = submissions.filter(item => !item.is_finalized);
    const failures = [];
    for (let index = 0; index < pending.length; index += 1) {
      setProgress({ done: index, total: pending.length });
      try { await api(`/exams/${examId}/submissions/${pending[index].submission_id}/evaluate`, { method: 'POST' }); }
      catch (err) { failures.push(`${pending[index].registration_no}: ${err.message}`); }
    }
    setProgress(null);
    await loadSubmissions();
    if (failures.length) throw new Error(`Checked ${pending.length - failures.length} of ${pending.length}. Failed — ${failures.join('; ')}`);
  }, 'All unfinalized submissions were checked.');

  const openReview = submission => run(async () => {
    const data = await api(`/exams/${examId}/evaluations/${submission.evaluation_id}`);
    setSelected(withName(data.evaluation, submission));
  });

  // Editing a checked (released) result reopens it: the student stops seeing it until it is released again.
  const editChecked = submission => {
    if (!window.confirm(`Edit ${submission.student_name}'s checked result? It will be hidden from the student until you release it again.`)) return;
    run(async () => {
      const data = await api(`/exams/${examId}/evaluations/${submission.evaluation_id}/reopen`, { method: 'POST' });
      setSelected(withName(data.evaluation, submission));
      await loadSubmissions();
    }, 'Result reopened. Change the marks below, then release it again.');
  };

  const adjust = (question, mark, note) => run(async () => {
    const data = await api(`/exams/${examId}/evaluations/${selected.evaluation_id}/adjust`, {
      method: 'POST', body: JSON.stringify({ question_number: question.question_number, adjusted_marks: Number(mark), teacher_notes: note }),
    });
    setSelected(current => ({ ...data.evaluation, student_name: current.student_name }));
    await loadSubmissions();
  }, `Question ${question.question_number} mark saved.`);

  const applyAllSuggestions = items => run(async () => {
    let latest = null;
    for (const item of items) {
      const data = await api(`/exams/${examId}/evaluations/${selected.evaluation_id}/adjust`, {
        method: 'POST', body: JSON.stringify({ question_number: item.question_number, adjusted_marks: item.suggested_marks, teacher_notes: integrityNote(item) }),
      });
      latest = data.evaluation;
    }
    if (latest) setSelected(current => ({ ...latest, student_name: current.student_name }));
    await loadSubmissions();
  }, 'Suggested integrity marks applied. You can still change any mark before finalizing.');

  const setFinal = (action, decision) => run(async () => {
    const data = await api(`/exams/${examId}/evaluations/${selected.evaluation_id}/${action}`, {
      method: 'POST', ...(decision ? { body: JSON.stringify({ integrity_decision: decision }) } : {}),
    });
    setSelected(current => ({ ...data.evaluation, student_name: current.student_name }));
    await loadSubmissions();
  }, action === 'finalize' ? 'Result released to the student.' : 'Grade reopened for changes.');

  const finalizeAllReady = () => run(async () => {
    const ready = submissions.filter(item => item.evaluation_id && !item.is_finalized && !item.review_required);
    const held = [];
    for (const item of ready) {
      // Students with a cheating probability of 30% or more need the teacher's own decision.
      try { await api(`/exams/${examId}/evaluations/${item.evaluation_id}/finalize`, { method: 'POST' }); }
      catch { held.push(item.registration_no); }
    }
    await loadSubmissions();
    if (held.length) throw new Error(`Released ${ready.length - held.length} of ${ready.length}. Held back for your academic-integrity decision (open Review): ${held.join(', ')}.`);
  }, 'All checked submissions that did not need review were released.');

  const tabButton = (id, label) => (
    <Btn variant={tab === id ? 'navy' : 'ghost'} size="sm" onClick={() => setTab(id)}>{label}</Btn>
  );

  return (
    <PageWrap title="Exam Checking" subtitle="Grade exams automatically: run students' code against your test cases (Judge0) and mark answers with AI (Gemini) against your marking guide"
      actions={switches}>
      {error && <div style={styles.danger}>{error}</div>}
      {message && <div style={styles.success}>{message}</div>}
      {selectedExam && aiEnabled && <div style={{ ...styles.warn, background: '#f4f1ff', border: '1px solid #ddd5ff', color: '#3d3466' }}>AI Exam Checking is on ({features.ai_provider === 'ollama' ? 'Ollama' : 'Gemini'}{features.ai_model ? `, ${features.ai_model}` : ''}): questions without test cases are marked by AI against your marking guide, and questions that lose test marks get an AI suggested mark. Every AI mark waits for your approval.</div>}
      {features.judge0_host && judge0Enabled && <div style={styles.warn}>Student code is compiled and run on the Judge0 server at {features.judge0_host}. If it can't be reached, checks are flagged for review with the reason.</div>}

      <Card style={styles.panel}>
        {exams.length > 0 && (
          <div style={{ ...styles.between, marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
            <div style={styles.row}>
              <strong style={{ color: C.navy }}>Your exams:</strong>
              <StatusChip status="checked" text={`${checkedExamCount} checked`} />
              <StatusChip status="pending" text={`${pendingExamCount} pending`} />
              {noSubmissionExamCount > 0 && <StatusChip status="none" text={`${noSubmissionExamCount} with no submissions`} />}
              <span style={styles.muted}>· {pendingStudentCount} student result(s) left to check</span>
            </div>
            <div style={styles.row}>
              {[['all', 'All'], ['pending', 'Pending'], ['checked', 'Checked']].map(([id, label]) => (
                <Btn key={id} variant={examFilter === id ? 'navy' : 'ghost'} size="sm" onClick={() => setExamFilter(id)}>{label}</Btn>
              ))}
            </div>
          </div>
        )}
        <label style={{ ...styles.field, maxWidth: 760 }}>Exam
          <select value={examId} onChange={e => chooseExam(e.target.value)} style={styles.input}>
            {!exams.length && <option value="">No exams are assigned to your account</option>}
            {exams.length > 0 && !visibleExams.length && <option value="">No {examFilter} exams</option>}
            {selectedExam && !visibleExams.includes(selectedExam) && <option value={selectedExam.exam_id}>{examOptionLabel(selectedExam)}</option>}
            {visibleExams.map(exam => <option value={exam.exam_id} key={exam.exam_id}>{examOptionLabel(exam)}</option>)}
          </select>
        </label>
        {selectedExam && (
          <div style={{ ...styles.row, marginTop: 10 }}>
            <StatusChip status={selectedProgress.status} />
            <ProgressBar done={selectedProgress.checked} total={selectedProgress.total} />
            <span style={styles.muted}>
              {selectedProgress.checked} of {selectedProgress.total} student(s) checked · {selectedProgress.pending} pending · Out of {selectedExam.total_marks} marks · {selectedExam.question_count} question(s)
            </span>
          </div>
        )}
        {selectedExam && <div style={{ ...styles.row, marginTop: 8 }}>{tabButton('questions', '1. Questions & test cases')}{tabButton('submissions', `2. Check submissions (${submissions.length})`)}{tabButton('cheating', '3. Cheating detection')}{tabButton('marksheet', '4. Mark sheet')}</div>}
        {selectedExam && <CheckSteps judge0Enabled={judge0Enabled} aiEnabled={aiEnabled} />}
      </Card>

      {selectedExam && tab === 'questions' && (
        <Card style={styles.panel}>
          <div style={{ ...styles.between, marginBottom: 14 }}>
            <div>
              <h2 style={styles.h2}>Questions & hidden test cases</h2>
              <p style={styles.muted}>Students never see test inputs. Question marks must add up to {selectedExam.total_marks} (currently {marksTotal}).</p>
            </div>
            <div style={styles.row}>
              <Btn variant="ghost" disabled={busy} onClick={fetchWordQuestions} title="Read the questions from the Word (.docx) files students submitted">Fetch questions from Word files</Btn>
              <Btn variant="ghost" onClick={() => setQuestions(current => [...current, blankQuestion(current.length + 1, Math.max(0, Number(selectedExam.total_marks) - marksTotal) || 10)])}>Add coding question</Btn>
              <Btn variant="ghost" onClick={() => setQuestions(current => [...current, { ...blankQuestion(current.length + 1, Math.max(0, Number(selectedExam.total_marks) - marksTotal) || 10), test_cases: [] }])}>Add written question</Btn>
              <Btn variant="primary" disabled={busy || !questions.length} onClick={saveQuestions}>{busy ? 'Saving…' : 'Save'}</Btn>
            </div>
          </div>
          {!questions.length && <p style={styles.muted}>Add coding questions (checked with test cases) or written questions (marked by AI with your guide, or by hand), or fetch them from the Word files students submitted.</p>}
          <div style={{ display: 'grid', gap: 16 }}>
            {questions.map((question, index) => (
              <QuestionEditor key={question.question_id || `new-${index}`} question={question}
                languages={features.languages || FALLBACK_LANGUAGES} comparisons={features.comparison_modes || FALLBACK_COMPARISONS} aiEnabled={aiEnabled} judge0Enabled={judge0Enabled}
                onChange={patch => updateQuestion(index, patch)}
                onRemove={() => setQuestions(current => current.filter((_, i) => i !== index).map((q, i) => ({ ...q, question_number: i + 1 })))} />
            ))}
          </div>
        </Card>
      )}

      {selectedExam && tab === 'submissions' && (
        <Card style={styles.panel}>
          <div style={{ ...styles.between, marginBottom: 10 }}>
            <div>
              <h2 style={styles.h2}>Submissions</h2>
              <div style={{ ...styles.row, marginTop: 6 }}>
                <ProgressBar done={checkedSubmissions} total={submissions.length} />
                <span style={styles.muted}>{checkedSubmissions} checked · {submissions.length - checkedSubmissions} pending</span>
              </div>
            </div>
            <div style={styles.row}>
              <Btn variant="ghost" size="sm" disabled={busy} onClick={() => run(() => loadSubmissions())}>Refresh</Btn>
              <Btn variant="ghost" size="sm" disabled={busy || !submissions.some(s => s.evaluation_id && !s.is_finalized && !s.review_required)} onClick={finalizeAllReady}>Release all ready</Btn>
              <Btn variant="primary" size="sm" disabled={busy || !submissions.length || !selectedExam.question_count} onClick={checkAll}>
                {progress ? `Checking ${progress.done + 1} of ${progress.total}…` : 'Check all'}
              </Btn>
            </div>
          </div>
          {!selectedExam.question_count && <div style={styles.warn}>Save the questions and test cases first.</div>}
          {submissions.length > 0 && (
            <div style={{ ...styles.row, marginBottom: 6 }}>
              {[['all', `All (${submissions.length})`], ['pending', `Pending (${submissions.length - checkedSubmissions})`], ['checked', `Checked (${checkedSubmissions})`]].map(([id, label]) => (
                <Btn key={id} variant={submissionFilter === id ? 'navy' : 'ghost'} size="sm" onClick={() => setSubmissionFilter(id)}>{label}</Btn>
              ))}
            </div>
          )}
          {submissions.length > 0 && !visibleSubmissions.length && <p style={styles.muted}>{submissionFilter === 'pending' ? 'Nothing pending. Every student in this exam is checked.' : 'No checked students yet.'}</p>}
          {!submissions.length ? <p style={styles.muted}>No submissions for this exam yet.</p> : visibleSubmissions.map(submission => (
            <div key={submission.submission_id} style={{ ...styles.between, borderTop: `1px solid ${C.grey200}`, padding: '11px 0' }}>
              <div>
                <strong>{submission.student_name}</strong> <StatusChip status={submission.is_finalized ? 'checked' : 'pending'} /> {statusPill(submission)}{' '}
                {submission.evaluation_id && integrity.evaluations?.[submission.evaluation_id] && <ProbabilityPill probability={integrity.evaluations[submission.evaluation_id].probability} />}
                <div style={styles.muted}>{submission.registration_no} · {submission.file_count} file(s) · submitted {new Date(submission.submitted_at).toLocaleString()}</div>
              </div>
              <div style={styles.row}>
                {submission.evaluation_id && <strong style={{ color: C.teal }}>{submission.total_awarded_marks} / {submission.total_max_marks}</strong>}
                {submission.evaluation_id && <Btn variant="ghost" size="sm" disabled={busy} onClick={() => openReview(submission)}>Review</Btn>}
                {submission.is_finalized
                  ? <Btn variant="ghost" size="sm" disabled={busy} onClick={() => editChecked(submission)}>Edit marks</Btn>
                  : <Btn variant="primary" size="sm" disabled={busy || !selectedExam.question_count} onClick={() => checkOne(submission)}>{submission.evaluation_id ? 'Re-check' : 'Check'}</Btn>}
              </div>
            </div>
          ))}
        </Card>
      )}

      {selectedExam && tab === 'cheating' && <CheatingDetectionPanel key={examId} examId={examId} />}

      {selectedExam && tab === 'marksheet' && <MarkSheet key={examId} examId={examId} />}

      {selected && tab === 'submissions' && (
        <EvaluationReview key={`${selected.evaluation_id}-${integrity.evaluations?.[selected.evaluation_id]?.probability ?? 'x'}`} evaluation={selected} questions={questions} busy={busy}
          integrity={integrity.evaluations?.[selected.evaluation_id]} mossAvailable={integrity.moss_available} mossNote={integrity.moss_note} decisions={integrity.decisions}
          onAdjust={adjust} onApplyAll={applyAllSuggestions} onFinalize={decision => setFinal('finalize', decision)} onReopen={() => setFinal('reopen')} />
      )}
    </PageWrap>
  );
}
