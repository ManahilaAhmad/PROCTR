/**
 * examChecking.js — Teacher "Exam Checking" section (test-case grading).
 *
 * Uses the same backend API as the website (/api/exam-checking). Loaded after
 * app.js, so it reuses API_BASE, its authenticated fetch wrapper and escapeHtmlJS.
 * The page CSP forbids inline handlers, so all clicks/inputs use delegation.
 */
(function () {
  const root = document.getElementById('exam-checking-root');
  if (!root) return;

  const LANGUAGES = [
    { id: 'python', label: 'Python 3', default_entry: 'main.py' },
    { id: 'c', label: 'C (C17)', default_entry: 'main.c' },
    { id: 'cpp', label: 'C++ (C++17)', default_entry: 'main.cpp' },
    { id: 'java', label: 'Java', default_entry: 'Main.java' },
  ];
  const COMPARISONS = [
    { id: 'exact', label: 'Exact match' },
    { id: 'ignore_whitespace', label: 'Ignore spacing' },
    { id: 'ignore_case', label: 'Ignore upper/lower case' },
    { id: 'contains', label: 'Output contains expected' },
  ];
  const STATUS = {
    passed: 'Passed', wrong_answer: 'Wrong answer', runtime_error: 'Runtime error', time_limit: 'Time limit',
    output_limit: 'Too much output', compile_error: 'Compile error',
  };

  const state = {
    loaded: false, features: null, exams: [], examId: '', questions: [], submissions: [], aiEnabled: false, judge0Enabled: true,
    tab: 'questions', selected: null, busy: false, progress: null, message: '', error: '',
  };
  const esc = value => escapeHtmlJS(value == null ? '' : String(value));

  async function api(path, options = {}) {
    const response = await fetch(`${API_BASE}/exam-checking${path}`, {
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

  const exam = () => state.exams.find(item => String(item.exam_id) === String(state.examId));
  const marksTotal = () => state.questions.reduce((sum, q) => sum + Number(q.max_marks || 0), 0);
  const blankTest = index => ({ name: `Test ${index + 1}`, stdin: '', expected_stdout: '', weight: 1, comparison: 'exact' });

  async function task(work, success) {
    state.busy = true; state.error = ''; state.message = '';
    render();
    try {
      await work();
      if (success) state.message = success;
    } catch (error) {
      state.error = error.message;
    } finally {
      state.busy = false; state.progress = null;
      render();
    }
  }

  async function loadExams() {
    const data = await api('/teacher/exams');
    state.exams = data.exams || [];
    // A different teacher may have signed in since the last visit.
    if (!state.exams.some(item => String(item.exam_id) === String(state.examId))) {
      state.examId = state.exams.length ? String(state.exams[0].exam_id) : '';
      state.loaded = false; state.selected = null; state.questions = []; state.submissions = []; state.aiEnabled = false; state.judge0Enabled = true;
    }
  }

  async function loadSubmissions() {
    const data = await api(`/exams/${state.examId}/submissions`);
    state.submissions = data.submissions || [];
  }

  /**
   * Adds questions read from students' Word files. With no questions yet they become the
   * question list; otherwise only empty question texts are filled and new numbers appended.
   */
  function mergeWordQuestions(current, found) {
    const fromWord = item => ({
      question_number: item.question_number, question_text: item.question_text, max_marks: item.max_marks,
      programming_language: 'python', entry_file: 'main.py', test_cases: [], marking_guide: '',
      imported: true, marks_from_document: item.marks_from_document,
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

  async function loadExam() {
    if (!state.examId) return;
    const examId = state.examId;
    const config = await api(`/exams/${state.examId}/config`);
    state.aiEnabled = Boolean(config.ai_enabled);
    state.judge0Enabled = config.judge0_enabled !== false;
    state.questions = (config.questions || []).map(q => ({
      ...q, max_marks: Number(q.max_marks),
      programming_language: q.programming_language || 'python',
      entry_file: q.entry_file || 'main.py',
      test_cases: Array.isArray(q.test_cases) ? q.test_cases : [],
    }));
    await loadSubmissions();
    // No questions yet: fetch them automatically from the students' Word files.
    if (!state.questions.length && state.submissions.some(s => s.file_count > 0)) {
      const data = await api(`/exams/${examId}/word-questions`).catch(() => null);
      if (data?.questions?.length && state.examId === examId && !state.questions.length) {
        state.questions = mergeWordQuestions([], data.questions);
        state.message = wordImportMessage(data);
      }
    }
  }

  // ─── Rendering ────────────────────────────────────────────────
  function pill(text, kind) {
    return `<span class="ec-pill ec-${kind}">${esc(text)}</span>`;
  }

  function submissionPill(s) {
    if (!s.evaluation_id) return pill('Not checked', 'muted');
    if (s.is_finalized) return pill('Final', 'good');
    if (s.review_required) return pill('Needs review', 'warn');
    return pill('Checked', 'info');
  }

  function renderQuestions() {
    const current = exam();
    const languages = state.features?.languages || LANGUAGES;
    const questions = state.questions.map((q, qi) => {
      const hasTests = q.test_cases.length > 0;
      const noTests = state.aiEnabled ? 'AI will mark it using the marking guide below.' : 'you will mark it by hand (or turn on AI-checking at the top right).';
      return `
      <div class="ec-question">
        <div class="ec-between">
          <strong>Question ${q.question_number} ${q.imported ? `<span class="ec-pill ec-word" title="Read from the students' Word files. Check the text and marks, then Save.">From Word file · check it${q.marks_from_document === false ? ' (marks suggested)' : ''}</span>` : ''}</strong>
          <button class="btn-action-secondary" data-action="remove-question" data-q="${qi}">Remove question</button>
        </div>
        <div class="ec-grid ec-grid-q">
          <label class="ec-field">Question text<textarea data-q="${qi}" data-field="question_text" rows="3">${esc(q.question_text)}</textarea></label>
          <label class="ec-field">Marks<input type="number" min="0.5" step="0.5" data-q="${qi}" data-field="max_marks" value="${esc(q.max_marks)}"></label>
        </div>
        ${hasTests ? `<div class="ec-grid ec-grid-lang">
          <label class="ec-field">Language
            <select data-q="${qi}" data-field="programming_language">
              ${languages.map(l => `<option value="${esc(l.id)}" ${l.id === q.programming_language ? 'selected' : ''}>${esc(l.label)}</option>`).join('')}
            </select>
          </label>
          <label class="ec-field">File to run from the student's upload<input data-q="${qi}" data-field="entry_file" value="${esc(q.entry_file)}"></label>
        </div>` : ''}
        <div class="ec-tests">
          <div class="ec-between">
            <div><strong>Test cases (${q.test_cases.length})</strong>
              <div class="ec-muted">${!hasTests ? `No test cases: ${noTests}` : state.judge0Enabled ? `Marks follow the weight of passed tests. Use "Output contains" if students print input prompts.${state.aiEnabled ? ' AI then checks the code against the question and the requirements below.' : ''}` : `Judge0-checking is off, so these tests are not run: ${state.aiEnabled ? 'AI reads the code and marks it against them.' : 'you will mark this question by hand.'}`}</div></div>
            <button class="btn-action-secondary" data-action="add-test" data-q="${qi}">Add test case</button>
          </div>
          ${q.test_cases.map((t, ti) => `
            <div class="ec-test">
              <div class="ec-grid ec-grid-test">
                <label class="ec-field">Name<input data-q="${qi}" data-t="${ti}" data-field="name" value="${esc(t.name)}"></label>
                <label class="ec-field">Weight<input type="number" min="0.1" step="0.1" data-q="${qi}" data-t="${ti}" data-field="weight" value="${esc(t.weight)}"></label>
                <label class="ec-field">Compare
                  <select data-q="${qi}" data-t="${ti}" data-field="comparison">
                    ${COMPARISONS.map(c => `<option value="${c.id}" ${c.id === (t.comparison || 'exact') ? 'selected' : ''}>${c.label}</option>`).join('')}
                  </select>
                </label>
                <button class="btn-action-secondary" data-action="remove-test" data-q="${qi}" data-t="${ti}">Remove</button>
              </div>
              <div class="ec-grid ec-grid-io">
                <label class="ec-field">Input (stdin)<textarea class="mono" rows="3" data-q="${qi}" data-t="${ti}" data-field="stdin">${esc(t.stdin)}</textarea></label>
                <label class="ec-field">Expected output<textarea class="mono" rows="3" data-q="${qi}" data-t="${ti}" data-field="expected_stdout">${esc(t.expected_stdout)}</textarea></label>
              </div>
            </div>`).join('')}
        </div>
        ${state.aiEnabled ? `<label class="ec-field" style="margin-top:10px;">${hasTests && state.judge0Enabled ? 'Requirements for AI to check after the tests (one per line)' : 'Marking guide for AI (how marks are awarded)'}
          <textarea rows="3" data-q="${qi}" data-field="marking_guide" placeholder="${hasTests && state.judge0Enabled ? 'e.g. Must use recursion, not a loop. The function must be named factorial.' : 'e.g. 2 marks: correct definition. 1 mark: a valid example.'}">${esc(q.marking_guide || '')}</textarea></label>` : ''}
      </div>`;
    }).join('');

    return `
      <div class="card">
        <div class="ec-between">
          <div>
            <div class="card-title">Questions &amp; hidden test cases</div>
            <div class="ec-muted">Question marks must add up to ${esc(current.total_marks)} (currently <span id="ec-marks-total">${marksTotal()}</span>).</div>
          </div>
          <div class="ec-row">
            <button class="btn-action-secondary" data-action="fetch-word" ${state.busy ? 'disabled' : ''} title="Read the questions from the Word (.docx) files students submitted">Fetch questions from Word files</button>
            <button class="btn-action-secondary" data-action="add-question">Add coding question</button>
            <button class="btn-action-secondary" data-action="add-written">Add written question</button>
            <button class="btn-action-primary" data-action="save" ${state.busy || !state.questions.length ? 'disabled' : ''}>${state.busy ? 'Saving…' : 'Save'}</button>
          </div>
        </div>
        ${state.questions.length ? questions : '<div class="empty-state">Add coding questions (checked with test cases) or written questions (marked by AI or by hand), or fetch them from the Word files students submitted.</div>'}
      </div>`;
  }

  function renderSubmissions() {
    const current = exam();
    const ready = state.submissions.some(s => s.evaluation_id && !s.is_finalized && !s.review_required);
    const rows = state.submissions.map(s => `
      <tr>
        <td><strong>${esc(s.student_name)}</strong><div class="ec-muted">${esc(s.registration_no)} · ${esc(s.file_count)} file(s)</div></td>
        <td>${esc(new Date(s.submitted_at).toLocaleString())}</td>
        <td>${submissionPill(s)}</td>
        <td>${s.evaluation_id ? `<strong>${esc(s.total_awarded_marks)} / ${esc(s.total_max_marks)}</strong>` : '—'}</td>
        <td class="ec-row">
          ${s.evaluation_id ? `<button class="btn-action-secondary" data-action="review" data-id="${s.submission_id}" ${state.busy ? 'disabled' : ''}>Review</button>` : ''}
          ${!s.is_finalized ? `<button class="btn-action-primary" data-action="check" data-id="${s.submission_id}" ${state.busy || !current.question_count ? 'disabled' : ''}>${s.evaluation_id ? 'Re-check' : 'Check'}</button>` : ''}
        </td>
      </tr>`).join('');
    return `
      <div class="card">
        <div class="ec-between">
          <div class="card-title">Submissions</div>
          <div class="ec-row">
            <button class="btn-action-secondary" data-action="refresh" ${state.busy ? 'disabled' : ''}>Refresh</button>
            <button class="btn-action-secondary" data-action="release-ready" ${state.busy || !ready ? 'disabled' : ''}>Release all ready</button>
            <button class="btn-action-primary" data-action="check-all" ${state.busy || !state.submissions.length || !current.question_count ? 'disabled' : ''}>
              ${state.progress ? `Checking ${state.progress.done + 1} of ${state.progress.total}…` : 'Check all'}</button>
          </div>
        </div>
        ${!current.question_count ? '<div class="error-banner">Save the questions and test cases first.</div>' : ''}
        ${state.submissions.length ? `<div class="table-responsive"><table class="data-table">
          <thead><tr><th>Student</th><th>Submitted</th><th>Status</th><th>Marks</th><th>Action</th></tr></thead>
          <tbody>${rows}</tbody></table></div>` : '<div class="empty-state">No submissions for this exam yet.</div>'}
      </div>
      ${state.selected ? renderReview() : ''}`;
  }

  /** The order a coding question is checked in, and which steps are on for this exam. */
  function checkSteps() {
    const steps = [['Test cases', true], ['Judge0 runs the code', state.judge0Enabled], ['AI checks the requirements', state.aiEnabled]];
    return `<div class="ec-row ec-steps" aria-label="How coding questions are checked">${steps.map(([label, on], i) =>
      `${i ? '<span aria-hidden="true">→</span>' : ''}${pill(`${i + 1}. ${label}${on ? '' : ' (off)'}`, on ? 'info' : 'muted')}`).join('')}</div>`;
  }

  function requirementsTitle(check) {
    if (check.requirements_met) return 'AI check: all requirements met';
    if (check.requirements_met === null) return 'AI check: no requirements were confirmed, please review';
    return `AI check: ${check.requirements.filter(item => !item.met).length} of ${check.requirements.length} requirements not met`;
  }

  function aiBox(title, result) {
    return `<div class="ec-ai">
      <strong>${esc(title)}</strong>
      ${result.requirements?.length ? `<ul class="ec-reqs">${result.requirements.map(item => `<li>${pill(item.met ? 'Met' : 'Not met', item.met ? 'good' : 'bad')}
        <span>${esc(item.requirement)}${item.evidence ? `<span class="ec-muted">${esc(item.evidence)}</span>` : ''}</span></li>`).join('')}</ul>` : ''}
      ${result.feedback ? `<div class="ec-muted">${esc(result.feedback)}</div>` : ''}
      ${result.strengths?.length ? `<div class="ec-muted">Strengths: ${esc(result.strengths.join('; '))}</div>` : ''}
      ${result.issues?.length ? `<div class="ec-muted">Issues: ${esc(result.issues.join('; '))}</div>` : ''}
    </div>`;
  }

  function renderReview() {
    const ev = state.selected;
    const configByNumber = Object.fromEntries(state.questions.map(q => [q.question_number, q]));
    const questions = (ev.question_results || []).map(q => {
      const config = configByNumber[q.question_number];
      const tests = (q.test_results || []).map((t, i) => `
        <details class="ec-detail">
          <summary>${pill(STATUS[t.status] || t.status, t.passed ? 'good' : 'bad')} ${esc(t.name)} · weight ${esc(t.weight)}${t.duration_ms != null ? ` · ${esc(t.duration_ms)} ms` : ''}</summary>
          ${t.status === 'compile_error' ? '' : `<div class="ec-grid ec-grid-io">
            <div><div class="ec-muted">Expected output</div><pre class="ec-pre">${esc(config?.test_cases?.[i]?.expected_stdout ?? '(test changed since checking)')}</pre></div>
            <div><div class="ec-muted">Student's output</div><pre class="ec-pre">${esc(t.actual_stdout || '(no output)')}</pre></div>
          </div>${t.stderr ? `<div class="ec-muted">Errors (stderr)</div><pre class="ec-pre">${esc(t.stderr)}</pre>` : ''}`}
        </details>`).join('');
      return `
        <div class="ec-review-q">
          <div class="ec-between"><strong>Question ${q.question_number} ${q.grading === 'ai' ? pill('Marked by AI', 'ai') : ''} ${q.review_required ? pill('Needs review', 'warn') : ''}</strong><strong>${esc(q.awarded_marks)} / ${esc(q.max_marks)}</strong></div>
          <div class="ec-muted">${esc(q.feedback)}${q.teacher_note ? ` Teacher note: ${esc(q.teacher_note)}` : ''}</div>
          ${q.word_answer ? `<details class="ec-word" open>
            <summary>Student's answer (from ${esc(q.word_answer.file)})</summary>
            ${config?.question_text ? `<div class="ec-muted"><strong>Question:</strong> ${esc(config.question_text)}</div>` : ''}
            <pre class="ec-pre">${esc(q.word_answer.text)}</pre>
          </details>` : ''}
          ${q.ai_result ? aiBox(`AI marking: ${q.ai_result.awarded_marks} / ${q.max_marks}`, q.ai_result) : ''}
          ${q.ai_check ? aiBox(`${requirementsTitle(q.ai_check)}${q.ai_suggestion ? ` · AI suggests ${q.ai_suggestion.awarded_marks} / ${q.max_marks} (${q.passed_count} of ${q.total_count} tests passed)` : ''}`, q.ai_check) : ''}
          ${q.ai_suggestion && !q.ai_check ? aiBox(`AI suggests ${q.ai_suggestion.awarded_marks} / ${q.max_marks} (tests gave ${q.awarded_marks})`, q.ai_suggestion) : ''}
          ${q.ai_error ? `<div class="ec-muted" style="color:#b42318;">AI could not check this question: ${esc(q.ai_error)}</div>` : ''}
          ${q.compile_error ? `<div class="ec-muted"><strong>Compiler output</strong></div><pre class="ec-pre">${esc(q.compile_error)}</pre>` : ''}
          ${tests}
          ${!ev.is_finalized ? `<div class="ec-row" style="margin-top:8px;">
            <input type="number" min="0" max="${esc(q.max_marks)}" step="0.25" value="${esc(q.awarded_marks)}" id="ec-mark-${q.question_number}" style="max-width:110px;">
            <input placeholder="Reason for the mark (required)" id="ec-note-${q.question_number}" style="flex:1; min-width:200px;">
            <button class="btn-action-secondary" data-action="adjust" data-qn="${q.question_number}" ${state.busy ? 'disabled' : ''}>Save mark</button>
            ${q.grading === 'ai' && q.review_required ? `<button class="btn-action-primary" data-action="approve-ai" data-qn="${q.question_number}" ${state.busy ? 'disabled' : ''}>Approve AI mark</button>` : ''}
            ${q.grading === 'tests' && q.review_required && (q.ai_check || q.ai_error) && !q.runner_error ? `<button class="btn-action-primary" data-action="keep-test" data-qn="${q.question_number}" ${state.busy ? 'disabled' : ''}>Keep test mark</button>` : ''}
            ${q.ai_suggestion ? `<button class="btn-action-secondary" data-action="use-ai" data-qn="${q.question_number}">Use AI suggestion</button>` : ''}
          </div>` : ''}
        </div>`;
    }).join('');
    return `
      <div class="card" style="margin-top:18px;">
        <div class="ec-between">
          <div><div class="card-title">Review: ${esc(ev.student_name || `submission ${ev.submission_id}`)}</div>
            <div class="ec-muted">Check test results and any AI marks, adjust marks with a reason, then finalize to release it to the student.</div></div>
          <strong class="ec-total">${esc(ev.total_awarded_marks)} / ${esc(ev.total_max_marks)}</strong>
        </div>
        ${questions}
        <div class="ec-row" style="margin-top:12px;">
          ${!ev.is_finalized
            ? `<button class="btn-action-primary" data-action="finalize" ${state.busy ? 'disabled' : ''}>Finalize and release to student</button>`
            : `${pill('Released to student', 'good')} <button class="btn-action-secondary" data-action="reopen" ${state.busy ? 'disabled' : ''}>Reopen for changes</button>`}
        </div>
      </div>`;
  }

  // Small "Judge0-checking" and "AI-checking" switches in the section header (outside the re-rendered area).
  const aiToggle = document.getElementById('ec-ai-toggle');
  const aiSwitch = document.getElementById('ec-ai-switch');
  const judge0Toggle = document.getElementById('ec-judge0-toggle');
  const judge0Switch = document.getElementById('ec-judge0-switch');

  function renderSwitches() {
    if (judge0Toggle) {
      judge0Toggle.checked = state.judge0Enabled;
      judge0Toggle.disabled = state.busy || !exam();
      judge0Switch.classList.toggle('disabled', judge0Toggle.disabled);
      const host = state.features?.judge0_host;
      judge0Switch.title = `Judge0-checking for this exam: students' code is compiled and run against your test cases on the Judge0 server${host ? ` (${host})` : ''}. Turn it off to mark coding questions with AI (if AI-checking is on) or by hand.`;
    }
    if (!aiToggle) return;
    const available = Boolean(state.features?.ai_available);
    aiToggle.checked = state.aiEnabled;
    aiToggle.disabled = state.busy || !exam() || !available;
    aiSwitch.classList.toggle('disabled', aiToggle.disabled);
    aiSwitch.title = !available
      ? 'AI-checking is unavailable: GEMINI_API_KEY is not set in backend/.env.'
      : "AI-checking for this exam: after Judge0 runs the tests, AI checks that the code meets the question's requirements. It also marks written questions using your guide. Student files are sent to the AI service; anything it flags needs your approval.";
  }

  aiToggle?.addEventListener('change', () => {
    const enabled = aiToggle.checked;
    task(async () => {
      const data = await api(`/exams/${state.examId}/settings`, { method: 'PUT', body: JSON.stringify({ ai_enabled: enabled }) });
      state.aiEnabled = data.ai_enabled;
      await loadExams();
    }, enabled ? 'AI-checking is on for this exam.' : 'AI-checking is off for this exam.');
  });

  judge0Toggle?.addEventListener('change', () => {
    const enabled = judge0Toggle.checked;
    task(async () => {
      const data = await api(`/exams/${state.examId}/settings`, { method: 'PUT', body: JSON.stringify({ judge0_enabled: enabled }) });
      state.judge0Enabled = data.judge0_enabled;
      await loadExams();
    }, enabled
      ? 'Judge0-checking is on: coding questions will be run against their test cases.'
      : 'Judge0-checking is off: coding questions will not be run, they are marked by AI (if on) or by you.');
  });

  function render() {
    renderSwitches();
    const current = exam();
    const banner = state.error ? `<div class="error-banner">${esc(state.error)}</div>`
      : state.message ? `<div class="ec-success">${esc(state.message)}</div>` : '';
    const runnerNote = state.features?.judge0_host && state.judge0Enabled
      ? `<div class="ec-muted" style="margin-top:6px;">Student code is compiled and run on the Judge0 server at ${esc(state.features.judge0_host)}.</div>` : '';
    root.innerHTML = `
      ${banner}
      <div class="card">
        <label class="ec-field">Exam
          <select data-action="choose-exam">
            ${state.exams.length ? state.exams.map(e => `<option value="${e.exam_id}" ${String(e.exam_id) === String(state.examId) ? 'selected' : ''}>${esc(`${e.course_code} · ${e.course_title} · ${e.exam_type} · ${e.section_name}`)}</option>`).join('') : '<option value="">No exams are assigned to your account</option>'}
          </select>
        </label>
        ${current ? `<div class="ec-muted">Out of ${esc(current.total_marks)} marks · ${current.question_count} question(s) · ${current.submission_count} submission(s) · ${current.evaluated_count} checked · ${current.finalized_count} released</div>
        <div class="ec-row" style="margin-top:10px;">
          <button class="${state.tab === 'questions' ? 'btn-action-primary' : 'btn-action-secondary'}" data-action="tab" data-tab="questions">1. Questions &amp; test cases</button>
          <button class="${state.tab === 'submissions' ? 'btn-action-primary' : 'btn-action-secondary'}" data-action="tab" data-tab="submissions">2. Check submissions (${state.submissions.length})</button>
        </div>` : ''}
        ${current ? checkSteps() : ''}
        ${runnerNote}
      </div>
      <div style="margin-top:18px;">${current ? (state.tab === 'questions' ? renderQuestions() : renderSubmissions()) : ''}</div>`;
  }

  // ─── Events ───────────────────────────────────────────────────
  root.addEventListener('input', event => {
    const el = event.target;
    const field = el.dataset.field;
    if (!field || el.dataset.q === undefined) return;
    const question = state.questions[Number(el.dataset.q)];
    const numeric = field === 'max_marks' || field === 'weight';
    const value = numeric ? Number(el.value) : el.value;
    if (el.dataset.t !== undefined) question.test_cases[Number(el.dataset.t)][field] = value;
    else question[field] = value;
    if (field === 'max_marks') {
      const total = document.getElementById('ec-marks-total');
      if (total) total.textContent = String(marksTotal());
    }
  });

  root.addEventListener('change', event => {
    const el = event.target;
    if (el.dataset.action === 'choose-exam') {
      state.examId = el.value; state.selected = null; state.message = ''; state.error = '';
      state.questions = []; state.submissions = [];
      task(loadExam);
      return;
    }
    if (el.dataset.field === 'programming_language') {
      const question = state.questions[Number(el.dataset.q)];
      const lang = (state.features?.languages || LANGUAGES).find(item => item.id === el.value);
      question.programming_language = lang.id;
      question.entry_file = lang.default_entry;
      render();
    }
  });

  const withName = (evaluation, submissionId) => {
    const s = state.submissions.find(item => Number(item.submission_id) === Number(submissionId));
    return { ...evaluation, student_name: s ? `${s.student_name} (${s.registration_no})` : evaluation.student_name };
  };

  root.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (!button || button.disabled) return;
    const { action } = button.dataset;
    const qi = Number(button.dataset.q);
    const ti = Number(button.dataset.t);

    if (action === 'tab') { state.tab = button.dataset.tab; render(); return; }
    if (action === 'fetch-word') {
      task(async () => {
        const data = await api(`/exams/${state.examId}/word-questions`);
        if (!data.questions?.length) throw new Error(noWordQuestionsMessage(data));
        state.questions = mergeWordQuestions(state.questions, data.questions);
        state.message = wordImportMessage(data);
      });
      return;
    }
    if (action === 'add-question') {
      const remaining = Math.max(0, Number(exam().total_marks) - marksTotal()) || 10;
      state.questions.push({ question_number: state.questions.length + 1, question_text: '', max_marks: remaining,
        programming_language: 'python', entry_file: 'main.py', test_cases: [blankTest(0)] });
      render(); return;
    }
    if (action === 'add-written') {
      const remaining = Math.max(0, Number(exam().total_marks) - marksTotal()) || 10;
      state.questions.push({ question_number: state.questions.length + 1, question_text: '', max_marks: remaining,
        programming_language: 'python', entry_file: 'main.py', test_cases: [], marking_guide: '' });
      render(); return;
    }
    if (action === 'use-ai') {
      const qn = Number(button.dataset.qn);
      const suggestion = state.selected.question_results.find(q => Number(q.question_number) === qn)?.ai_suggestion;
      document.getElementById(`ec-mark-${qn}`).value = suggestion.awarded_marks;
      document.getElementById(`ec-note-${qn}`).value = 'Accepted AI suggested mark after review.';
      return;
    }
    if (action === 'remove-question') {
      state.questions.splice(qi, 1);
      state.questions.forEach((q, i) => { q.question_number = i + 1; });
      render(); return;
    }
    if (action === 'add-test') { state.questions[qi].test_cases.push(blankTest(state.questions[qi].test_cases.length)); render(); return; }
    if (action === 'remove-test') { state.questions[qi].test_cases.splice(ti, 1); render(); return; }

    if (action === 'save') {
      task(async () => {
        const data = await api(`/exams/${state.examId}/config`, { method: 'PUT', body: JSON.stringify({ questions: state.questions }) });
        state.questions = data.questions.map(q => ({ ...q, max_marks: Number(q.max_marks), programming_language: q.programming_language || 'python', entry_file: q.entry_file || 'main.py' }));
        state.aiEnabled = Boolean(data.ai_enabled);
        state.judge0Enabled = data.judge0_enabled !== false;
        await loadExams();
      }, 'Questions and test cases saved.');
      return;
    }
    if (action === 'refresh') { task(loadSubmissions); return; }
    if (action === 'check') {
      const id = button.dataset.id;
      task(async () => {
        const data = await api(`/exams/${state.examId}/submissions/${id}/evaluate`, { method: 'POST' });
        await loadSubmissions();
        state.selected = withName(data.evaluation, id);
      }, 'Submission checked. Review the results below.');
      return;
    }
    if (action === 'check-all') {
      task(async () => {
        const pending = state.submissions.filter(s => !s.is_finalized);
        const failures = [];
        for (let i = 0; i < pending.length; i += 1) {
          state.progress = { done: i, total: pending.length };
          render();
          try { await api(`/exams/${state.examId}/submissions/${pending[i].submission_id}/evaluate`, { method: 'POST' }); }
          catch (error) { failures.push(`${pending[i].registration_no}: ${error.message}`); }
        }
        await loadSubmissions();
        await loadExams();
        if (failures.length) throw new Error(`Checked ${pending.length - failures.length} of ${pending.length}. Failed — ${failures.join('; ')}`);
      }, 'All unfinalized submissions were checked.');
      return;
    }
    if (action === 'release-ready') {
      task(async () => {
        const ready = state.submissions.filter(s => s.evaluation_id && !s.is_finalized && !s.review_required);
        for (const s of ready) await api(`/exams/${state.examId}/evaluations/${s.evaluation_id}/finalize`, { method: 'POST' });
        await loadSubmissions();
        await loadExams();
      }, 'All checked submissions that did not need review were released.');
      return;
    }
    if (action === 'review') {
      const s = state.submissions.find(item => String(item.submission_id) === button.dataset.id);
      task(async () => {
        const data = await api(`/exams/${state.examId}/evaluations/${s.evaluation_id}`);
        state.selected = withName(data.evaluation, s.submission_id);
      });
      return;
    }
    if (action === 'adjust' || action === 'approve-ai' || action === 'keep-test') {
      const qn = Number(button.dataset.qn);
      const approving = action !== 'adjust';
      const current = state.selected.question_results.find(q => Number(q.question_number) === qn);
      const mark = approving ? current.awarded_marks : document.getElementById(`ec-mark-${qn}`)?.value;
      const note = action === 'approve-ai' ? 'Teacher approved the AI mark.'
        : action === 'keep-test' ? 'Teacher kept the test mark after reviewing the AI check.' : (document.getElementById(`ec-note-${qn}`)?.value || '');
      task(async () => {
        const data = await api(`/exams/${state.examId}/evaluations/${state.selected.evaluation_id}/adjust`, {
          method: 'POST', body: JSON.stringify({ question_number: qn, adjusted_marks: Number(mark), teacher_notes: note }),
        });
        state.selected = { ...data.evaluation, student_name: state.selected.student_name };
        await loadSubmissions();
      }, `Question ${qn} mark saved.`);
      return;
    }
    if (action === 'finalize' || action === 'reopen') {
      task(async () => {
        const data = await api(`/exams/${state.examId}/evaluations/${state.selected.evaluation_id}/${action}`, { method: 'POST' });
        state.selected = { ...data.evaluation, student_name: state.selected.student_name };
        await loadSubmissions();
        await loadExams();
      }, action === 'finalize' ? 'Result released to the student.' : 'Grade reopened for changes.');
    }
  });

  // Load when the teacher first opens the section (and refresh exam list on later visits).
  window.loadExamCheckingSection = function () {
    if (state.busy) return;
    task(async () => {
      if (!state.features) state.features = await api('/features').catch(() => null);
      await loadExams();
      if (!state.loaded) { await loadExam(); state.loaded = true; }
    });
  };
})();
