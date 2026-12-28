import path from 'node:path';
import { readZipEntries } from './zipReader.js';
import { LANGUAGES, RunnerUnavailableError, judge0Settings, runTestSuite } from './judge0Client.js';
import { aiMarkQuestion, buildSubmissionContent } from './aiChecker.js';
import { questionsFromFiles } from './questionExtractor.js';

// Test-case grading on Judge0: each question's mark is
//   max_marks × (weight of passed test cases ÷ total test-case weight).
// Questions without test cases are marked by AI when the exam's AI toggle is on,
// otherwise by the teacher. With the exam's Judge0 switch off, coding questions are
// not run either: AI marks them against their test cases by reading the code, or the
// teacher marks them.
//
// With AI on, every coding question goes through: test cases -> Judge0 -> AI. The AI
// reads the code and the Judge0 results and checks whether the question's requirements
// are met. It never changes the test mark: unmet requirements, lost marks or a failed
// AI check flag the question for teacher review, with a suggested mark.

export const COMPARISON_MODES = Object.freeze({
  exact: 'Exact match (ignores trailing spaces and blank lines at the end)',
  ignore_whitespace: 'Ignore all spacing and line breaks',
  ignore_case: 'Exact match, ignoring upper/lower case',
  contains: 'Output contains the expected text',
});

const MAX_SUBMISSION_BYTES = 25 * 1024 * 1024;
const IGNORED_SEGMENTS = new Set(['__MACOSX', '.git', 'node_modules', '__pycache__', '.venv', 'venv', '.idea', '.vscode']);
const SNIPPET_BYTES = 2000;

function normalizeLines(text) {
  return String(text ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map(line => line.replace(/\s+$/, ''))
    .join('\n')
    .replace(/^\n+|\n+$/g, '');
}

export function outputMatches(actual, expected, mode = 'exact') {
  switch (mode) {
    case 'ignore_whitespace':
      return String(actual ?? '').replace(/\s+/g, '') === String(expected ?? '').replace(/\s+/g, '');
    case 'ignore_case':
      return normalizeLines(actual).toLowerCase() === normalizeLines(expected).toLowerCase();
    case 'contains':
      return normalizeLines(actual).includes(normalizeLines(expected));
    default:
      return normalizeLines(actual) === normalizeLines(expected);
  }
}

/** Returns a safe relative POSIX path, or null for paths that should be skipped. */
export function safeRelativePath(value) {
  const parts = String(value || '').replace(/\\/g, '/').split('/').filter(part => part && part !== '.');
  if (!parts.length || parts.some(part => part === '..' || /[\0<>:"|?*]/.test(part))) return null;
  if (parts.some(part => IGNORED_SEGMENTS.has(part))) return null;
  return parts.join('/');
}

/**
 * Turns submitted assets into a flat list of files, unpacking any .zip archive
 * into a folder named after it.
 * @param {{ relative_path: string, buffer: Buffer }[]} assets
 */
export function expandSubmissionFiles(assets) {
  const files = new Map();
  const notes = [];
  let total = 0;
  const add = (relative, data) => {
    const clean = safeRelativePath(relative);
    if (!clean) return;
    total += data.length;
    if (total > MAX_SUBMISSION_BYTES) throw Object.assign(new Error('Submission is too large to grade (25 MB limit after unzipping).'), { status: 413 });
    files.set(clean, data);
  };

  for (const asset of assets) {
    const relative = safeRelativePath(asset.relative_path);
    if (!relative) continue;
    if (relative.toLowerCase().endsWith('.zip')) {
      try {
        const folder = relative.slice(0, -4);
        for (const entry of readZipEntries(asset.buffer)) add(`${folder}/${entry.path}`, entry.data);
      } catch (error) {
        notes.push(`Could not open ${relative}: ${error.message}`);
      }
      continue;
    }
    add(relative, asset.buffer);
  }
  return { files, notes };
}

/**
 * Finds the question's entry file. Tries the exact path, then the same file
 * name anywhere in the upload, then the only source file of that language.
 */
export function resolveEntryFile(files, entryFile, language) {
  const wanted = safeRelativePath(entryFile)?.toLowerCase();
  const paths = [...files.keys()];
  const exact = paths.find(item => item.toLowerCase() === wanted);
  if (exact) return { path: exact, note: null };

  const baseName = path.posix.basename(wanted || '');
  const sameName = paths.filter(item => path.posix.basename(item).toLowerCase() === baseName)
    .sort((a, b) => a.split('/').length - b.split('/').length || a.length - b.length);
  if (sameName.length) return { path: sameName[0], note: null };

  const extensions = LANGUAGES[language]?.sources || [];
  const candidates = paths.filter(item => extensions.includes(path.posix.extname(item).toLowerCase()));
  if (candidates.length === 1) {
    return { path: candidates[0], note: `Expected entry file "${entryFile}" was not found, so "${candidates[0]}" was graded instead.` };
  }
  return { path: null, note: `Required entry file "${entryFile}" was not found in the submission.` };
}

const snippet = text => {
  const value = String(text || '');
  return value.length > SNIPPET_BYTES ? `${value.slice(0, SNIPPET_BYTES)}\n… (truncated)` : value;
};
const round2 = value => Math.round(value * 100) / 100;

const clipForAi = value => snippet(value).slice(0, 600);

/** The Judge0 outcome written out for the AI: every test's status, with details for failed ones. */
function describeTests(result, question) {
  const file = result.graded_file ? `File that was run: ${result.graded_file}\n` : '';
  if (result.compile_error) return `${file}Compilation failed:\n${result.compile_error}`;
  if (result.runner_error || !result.test_results.length) return `${file}${result.feedback}`;
  const lines = result.test_results.map((test, index) => {
    const line = `- ${test.name} (weight ${test.weight}): ${test.status}`;
    if (test.passed) return line;
    const testCase = question.test_cases[index];
    return [line,
      `  input:\n${clipForAi(testCase.stdin) || '(none)'}`,
      `  expected output:\n${clipForAi(testCase.expected_stdout)}`,
      `  program output:\n${clipForAi(test.actual_stdout) || '(none)'}`,
      test.stderr ? `  errors:\n${clipForAi(test.stderr)}` : null,
    ].filter(Boolean).join('\n');
  });
  return `${file}${lines.join('\n')}\nTest mark: ${result.awarded_marks} of ${result.max_marks}.`;
}

/**
 * Last step for a coding question, after Judge0: the AI checks the question's requirements.
 * The test mark is never changed here. The result only skips teacher review when all
 * marks were earned and the AI found every requirement met.
 */
async function checkRequirements(result, question, ai) {
  if (!ai || result.grading !== 'tests') return result;
  try {
    const check = await ai.mark({ question, maxMarks: result.max_marks, content: ai.content(), testSummary: describeTests(result, question) });
    const requirements = check.requirements || [];
    // null = the AI listed no requirements, so nothing was confirmed.
    const met = requirements.length ? requirements.every(item => item.met) : null;
    const aiCheck = { ...check, requirements, requirements_met: met };
    // AI marks are rounded to 0.25, so allow for that when comparing.
    const lowerMark = check.awarded_marks < result.awarded_marks - 0.125;
    if (result.awarded_marks >= result.max_marks && met && !lowerMark) return { ...result, ai_check: aiCheck };
    const differs = Math.abs(check.awarded_marks - result.awarded_marks) > 0.125;
    return {
      ...result, review_required: true, ai_check: aiCheck,
      ...(differs ? { ai_suggestion: { awarded_marks: check.awarded_marks, feedback: check.feedback } } : {}),
    };
  } catch (error) {
    // The requirements were not checked, so this must not be released without a look.
    return { ...result, review_required: true, ai_error: error.message };
  }
}

/** Test cases written out for the AI when they are not run (Judge0 off). */
function describeExpectedTests(question) {
  return question.test_cases.map((testCase, index) => [
    `Test ${index + 1}: ${testCase.name} (weight ${testCase.weight}, comparison ${testCase.comparison || 'exact'})`,
    `  input:\n${clipForAi(testCase.stdin) || '(none)'}`,
    `  expected output:\n${clipForAi(testCase.expected_stdout)}`,
  ].join('\n')).join('\n');
}

async function gradeQuestion({ question, files, settings, ai, judge0Enabled }) {
  const maxMarks = Number(question.max_marks);
  const base = {
    question_id: question.question_id,
    question_number: question.question_number,
    max_marks: maxMarks,
    awarded_marks: 0,
    test_results: [],
    passed_count: 0,
    total_count: question.test_cases.length,
    compile_error: null,
  };

  const hasTests = question.test_cases.length > 0;
  if (!hasTests || !judge0Enabled) {
    const why = hasTests ? 'Judge0-checking is off for this exam' : 'this question has no test cases';
    if (ai) {
      try {
        const marked = await ai.mark({ question, maxMarks, content: ai.content(), expectedTests: hasTests ? describeExpectedTests(question) : null });
        return {
          ...base, grading: 'ai', awarded_marks: marked.awarded_marks, review_required: true, ai_result: marked,
          feedback: marked.feedback || 'Marked with AI assistance.',
        };
      } catch (error) {
        return { ...base, grading: 'manual', review_required: true, ai_error: error.message, feedback: `AI checking failed (${error.message}), so the teacher must enter the mark.` };
      }
    }
    return { ...base, grading: 'manual', review_required: true, feedback: `Manual grading: ${why}, so the teacher must enter the mark.` };
  }

  const entry = resolveEntryFile(files, question.entry_file, question.programming_language);
  if (!entry.path) {
    return { ...base, grading: 'tests', review_required: true, feedback: `${entry.note} 0 of ${question.test_cases.length} tests could be run.` };
  }
  base.graded_file = entry.path;

  let suite;
  try {
    suite = await runTestSuite({
      language: question.programming_language,
      files,
      entryPath: entry.path,
      testCases: question.test_cases,
      settings,
    });
  } catch (error) {
    if (!(error instanceof RunnerUnavailableError)) throw error;
    return { ...base, grading: 'tests', review_required: true, runner_error: error.message, feedback: `Tests could not be run: ${error.message} Teacher review is required.` };
  }

  if (suite.compileError !== null) {
    return {
      ...base, grading: 'tests', review_required: true, compile_error: snippet(suite.compileError),
      test_results: question.test_cases.map(testCase => ({ name: testCase.name, weight: testCase.weight, passed: false, status: 'compile_error' })),
      feedback: `Compilation failed, so 0 of ${question.test_cases.length} tests passed.${entry.note ? ` ${entry.note}` : ''}`,
    };
  }

  const totalWeight = question.test_cases.reduce((sum, testCase) => sum + Number(testCase.weight || 1), 0);
  let passedWeight = 0;
  const testResults = suite.results.map((run, index) => {
    const testCase = question.test_cases[index];
    const passed = run.status === 'completed' && outputMatches(run.stdout, testCase.expected_stdout, testCase.comparison);
    if (passed) passedWeight += Number(testCase.weight || 1);
    return {
      name: testCase.name,
      weight: Number(testCase.weight || 1),
      passed,
      status: passed ? 'passed' : run.status === 'completed' ? 'wrong_answer' : run.status,
      duration_ms: run.durationMs,
      actual_stdout: snippet(run.stdout),
      stderr: snippet(run.stderr),
    };
  });
  const passedCount = testResults.filter(result => result.passed).length;
  const awarded = totalWeight ? round2(maxMarks * (passedWeight / totalWeight)) : 0;
  const notes = [entry.note, suite.skipped?.length ? `Not sent to Judge0 (size limit): ${suite.skipped.join(', ')}.` : null].filter(Boolean).join(' ');

  return {
    ...base,
    grading: 'tests',
    awarded_marks: awarded,
    test_results: testResults,
    passed_count: passedCount,
    review_required: Boolean(notes),
    feedback: `${passedCount} of ${testResults.length} test cases passed.${notes ? ` ${notes}` : ''}`,
  };
}

/**
 * Grades one submission against all configured questions.
 * @param {{ questions: object[], totalMarks: number, assets: { relative_path: string, buffer: Buffer }[] }} input
 */
export async function gradeSubmission({ questions, totalMarks, assets, settings = judge0Settings(), aiEnabled = false, judge0Enabled = true, aiMark = aiMarkQuestion }) {
  const { files, notes } = expandSubmissionFiles(assets);
  let content = null;
  const ai = aiEnabled ? { mark: aiMark, content: () => (content ??= buildSubmissionContent(files)) } : null;
  // The student's answer to each question, read from their Word file, for the teacher to check.
  const word = questionsFromFiles(files).best;
  const wordAnswers = new Map((word?.questions || []).map(item => [Number(item.question_number), item.answer_text]));
  const questionResults = [];
  for (const question of questions) {
    const graded = await checkRequirements(await gradeQuestion({ question, files, settings, ai, judge0Enabled }), question, ai);
    const answer = wordAnswers.get(Number(question.question_number));
    questionResults.push(answer ? { ...graded, word_answer: { file: word.file, text: answer } } : graded);
  }
  const totalAwarded = round2(questionResults.reduce((sum, item) => sum + item.awarded_marks, 0));
  const reviewRequired = questionResults.some(item => item.review_required) || notes.length > 0;
  return {
    total_awarded_marks: Math.min(totalAwarded, Number(totalMarks)),
    total_max_marks: Number(totalMarks),
    review_required: reviewRequired,
    status: reviewRequired ? 'review_required' : 'graded',
    overall_feedback: [
      ...notes,
      ...questionResults.map(item => `Q${item.question_number}: ${item.feedback}`),
    ].join('\n'),
    question_results: questionResults,
    runner: judge0Enabled ? 'judge0' : 'none',
    ai_enabled: Boolean(aiEnabled),
    judge0_enabled: Boolean(judge0Enabled),
  };
}
