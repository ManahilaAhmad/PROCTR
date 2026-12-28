import { useEffect, useMemo, useState } from 'react';
import PageWrap from '../components/common/PageWrap';
import Card from '../components/common/Card';
import Btn from '../components/common/Btn';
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

function StudentResults() {
  const [results, setResults] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => { api('/student/results').then(data => setResults(data.results || [])).catch(err => setError(err.message)); }, []);
  return (
    <PageWrap title="Programming Exam Results" subtitle="Finalized results of your programming exams">
      {error && <div style={styles.danger}>{error}</div>}
      {!results.length ? <Card style={styles.panel}><p style={styles.muted}>No finalized programming exam results yet.</p></Card> :
        results.map(result => (
          <Card key={result.evaluation_id} style={styles.panel}>
            <div style={styles.between}>
              <div>
                <strong style={{ color: C.navy }}>{result.course_code} · {result.course_title} · {result.exam_type}</strong>
                <div style={styles.muted}>Finalized {new Date(result.finalized_at).toLocaleString()}</div>
              </div>
              <strong style={{ color: C.teal, fontSize: 18 }}>{result.total_awarded_marks} / {result.total_max_marks}</strong>
            </div>
            {(result.question_results || []).map(question => (
              <div key={question.question_number} style={{ borderTop: `1px solid ${C.grey200}`, paddingTop: 10, marginTop: 10 }}>
                <div style={styles.between}><strong>Question {question.question_number}</strong><span>{question.awarded_marks} / {question.max_marks}</span></div>
                <p style={styles.muted}>{question.feedback}</p>
                {question.teacher_note && <p style={styles.muted}>Teacher note: {question.teacher_note}</p>}
                <div style={styles.row}>{question.tests.map(test => <span key={test.name} style={styles.pill(test.passed)}>{test.name}: {STATUS_LABELS[test.status] || test.status}</span>)}</div>
              </div>
            ))}
          </Card>
        ))}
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

function EvaluationReview({ evaluation, questions, busy, onAdjust, onFinalize, onReopen }) {
  const [marks, setMarks] = useState({});
  const [notes, setNotes] = useState({});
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
      {(evaluation.question_results || []).map(question => {
        const config = configByNumber[question.question_number];
        return (
          <div key={question.question_number} style={{ borderTop: `1px solid ${C.grey200}`, padding: '14px 0', display: 'grid', gap: 8 }}>
            <div style={styles.between}>
              <strong>Question {question.question_number}
                {question.grading === 'ai' && <span style={{ ...styles.pill(true), background: '#efeaff', color: '#4b3b9a', marginLeft: 8 }}>Marked by AI</span>}
                {question.review_required && <span style={{ ...styles.pill(false), background: '#fff4dd', color: '#8a5a00', marginLeft: 8 }}>Needs review</span>}</strong>
              <strong>{question.awarded_marks} / {question.max_marks}</strong>
            </div>
            <p style={styles.muted}>{question.feedback}{question.teacher_note ? ` Teacher note: ${question.teacher_note}` : ''}</p>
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
        {!evaluation.is_finalized
          ? <Btn variant="primary" disabled={busy} onClick={onFinalize}>Finalize and release to student</Btn>
          : <><span style={styles.pill(true)}>Released to student</span><Btn variant="ghost" size="sm" disabled={busy} onClick={onReopen}>Reopen for changes</Btn></>}
      </div>
    </Card>
  );
}

export default function ExamCheckingPage({ studentMode = false }) {
  if (studentMode) return <StudentResults />;
  return <TeacherExamChecking />;
}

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

  const selectedExam = useMemo(() => exams.find(item => String(item.exam_id) === String(examId)), [exams, examId]);
  const marksTotal = questions.reduce((sum, q) => sum + Number(q.max_marks || 0), 0);

  async function loadExams() {
    const data = await api('/teacher/exams');
    setExams(data.exams || []);
    setExamId(current => current || (data.exams?.[0] ? String(data.exams[0].exam_id) : ''));
  }

  async function loadSubmissions(id = examId) {
    const data = await api(`/exams/${id}/submissions`);
    setSubmissions(data.submissions || []);
    return data.submissions || [];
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
  }, enabled ? 'AI-checking is on for this exam.' : 'AI-checking is off for this exam.');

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
      <CheckSwitch label="AI-checking" color="#6d5bd0" on={aiEnabled} disabled={busy || !selectedExam || !features.ai_available} onToggle={toggleAi}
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

  const adjust = (question, mark, note) => run(async () => {
    const data = await api(`/exams/${examId}/evaluations/${selected.evaluation_id}/adjust`, {
      method: 'POST', body: JSON.stringify({ question_number: question.question_number, adjusted_marks: Number(mark), teacher_notes: note }),
    });
    setSelected(current => ({ ...data.evaluation, student_name: current.student_name }));
    await loadSubmissions();
  }, `Question ${question.question_number} mark saved.`);

  const setFinal = action => run(async () => {
    const data = await api(`/exams/${examId}/evaluations/${selected.evaluation_id}/${action}`, { method: 'POST' });
    setSelected(current => ({ ...data.evaluation, student_name: current.student_name }));
    await loadSubmissions();
  }, action === 'finalize' ? 'Result released to the student.' : 'Grade reopened for changes.');

  const finalizeAllReady = () => run(async () => {
    const ready = submissions.filter(item => item.evaluation_id && !item.is_finalized && !item.review_required);
    for (const item of ready) await api(`/exams/${examId}/evaluations/${item.evaluation_id}/finalize`, { method: 'POST' });
    await loadSubmissions();
  }, 'All checked submissions that did not need review were released.');

  const tabButton = (id, label) => (
    <Btn variant={tab === id ? 'navy' : 'ghost'} size="sm" onClick={() => setTab(id)}>{label}</Btn>
  );

  return (
    <PageWrap title="Programming Exam Checking" subtitle="Grade programming exams automatically by running students' code against your test cases"
      actions={switches}>
      {error && <div style={styles.danger}>{error}</div>}
      {message && <div style={styles.success}>{message}</div>}
      {features.judge0_host && judge0Enabled && <div style={styles.warn}>Student code is compiled and run on the Judge0 server at {features.judge0_host}. If it can't be reached, checks are flagged for review with the reason.</div>}

      <Card style={styles.panel}>
        <label style={{ ...styles.field, maxWidth: 680 }}>Exam
          <select value={examId} onChange={e => chooseExam(e.target.value)} style={styles.input}>
            {!exams.length && <option value="">No exams are assigned to your account</option>}
            {exams.map(exam => <option value={exam.exam_id} key={exam.exam_id}>{exam.course_code} · {exam.course_title} · {exam.exam_type} · {exam.section_name}</option>)}
          </select>
        </label>
        {selectedExam && <p style={styles.muted}>
          Out of {selectedExam.total_marks} marks · {selectedExam.question_count} question(s) · {selectedExam.submission_count} submission(s) · {selectedExam.evaluated_count} checked · {selectedExam.finalized_count} released
        </p>}
        {selectedExam && <div style={{ ...styles.row, marginTop: 8 }}>{tabButton('questions', '1. Questions & test cases')}{tabButton('submissions', `2. Check submissions (${submissions.length})`)}</div>}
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
            <h2 style={styles.h2}>Submissions</h2>
            <div style={styles.row}>
              <Btn variant="ghost" size="sm" disabled={busy} onClick={() => run(() => loadSubmissions())}>Refresh</Btn>
              <Btn variant="ghost" size="sm" disabled={busy || !submissions.some(s => s.evaluation_id && !s.is_finalized && !s.review_required)} onClick={finalizeAllReady}>Release all ready</Btn>
              <Btn variant="primary" size="sm" disabled={busy || !submissions.length || !selectedExam.question_count} onClick={checkAll}>
                {progress ? `Checking ${progress.done + 1} of ${progress.total}…` : 'Check all'}
              </Btn>
            </div>
          </div>
          {!selectedExam.question_count && <div style={styles.warn}>Save the questions and test cases first.</div>}
          {!submissions.length ? <p style={styles.muted}>No submissions for this exam yet.</p> : submissions.map(submission => (
            <div key={submission.submission_id} style={{ ...styles.between, borderTop: `1px solid ${C.grey200}`, padding: '11px 0' }}>
              <div>
                <strong>{submission.student_name}</strong> {statusPill(submission)}
                <div style={styles.muted}>{submission.registration_no} · {submission.file_count} file(s) · submitted {new Date(submission.submitted_at).toLocaleString()}</div>
              </div>
              <div style={styles.row}>
                {submission.evaluation_id && <strong style={{ color: C.teal }}>{submission.total_awarded_marks} / {submission.total_max_marks}</strong>}
                {submission.evaluation_id && <Btn variant="ghost" size="sm" disabled={busy} onClick={() => openReview(submission)}>Review</Btn>}
                {!submission.is_finalized && <Btn variant="primary" size="sm" disabled={busy || !selectedExam.question_count} onClick={() => checkOne(submission)}>{submission.evaluation_id ? 'Re-check' : 'Check'}</Btn>}
              </div>
            </div>
          ))}
        </Card>
      )}

      {selected && tab === 'submissions' && (
        <EvaluationReview key={selected.evaluation_id} evaluation={selected} questions={questions} busy={busy}
          onAdjust={adjust} onFinalize={() => setFinal('finalize')} onReopen={() => setFinal('reopen')} />
      )}
    </PageWrap>
  );
}
