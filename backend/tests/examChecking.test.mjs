import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { createZip, readZipEntries } from '../examChecking/zipReader.js';
import { expandSubmissionFiles, gradeSubmission, outputMatches, resolveEntryFile } from '../examChecking/grader.js';
import { buildProgram, judge0Settings, resolveLanguageIds } from '../examChecking/judge0Client.js';
import { buildSubmissionContent, extractDocxText, parseAiMark } from '../examChecking/aiChecker.js';

function makeZip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const [name, text] of entries) {
    const data = Buffer.from(text);
    const compressed = zlib.deflateRawSync(data);
    const nameBuffer = Buffer.from(name);
    const crc = zlib.crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x800, 6);
    local.writeUInt16LE(8, 8); local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(nameBuffer.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x800, 8); central.writeUInt16LE(8, 10); central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20); central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuffer.length, 28); central.writeUInt32LE(offset, 42);
    locals.push(local, nameBuffer, compressed);
    centrals.push(central, nameBuffer);
    offset += 30 + nameBuffer.length + compressed.length;
  }
  const centralBuffer = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBuffer.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, centralBuffer, end]);
}

test('reads deflated zip entries', () => {
  const entries = readZipEntries(makeZip([['lab/main.py', 'print(1)\n'], ['lab/', '']]));
  assert.deepEqual(entries.map(entry => [entry.path, entry.data.toString()]), [['lab/main.py', 'print(1)\n']]);
});

test('compares program output in each mode', () => {
  assert.ok(outputMatches('5  \r\n\r\n', '5'));
  assert.ok(!outputMatches('5 6', '56'));
  assert.ok(outputMatches('5 6\n', '56', 'ignore_whitespace'));
  assert.ok(outputMatches('YES', 'yes', 'ignore_case'));
  assert.ok(outputMatches('Enter n: 25', '25', 'contains'));
  assert.ok(!outputMatches('Enter n: 25', '25'));
});

test('unpacks zips, skips unsafe paths and finds the entry file', () => {
  const { files } = expandSubmissionFiles([
    { relative_path: 'Lab.zip', buffer: makeZip([['Lab/solution/main.py', 'x'], ['__MACOSX/._main.py', 'junk']]) },
    { relative_path: '../evil.py', buffer: Buffer.from('x') },
    { relative_path: 'notes.docx', buffer: Buffer.from('x') },
  ]);
  assert.deepEqual([...files.keys()].sort(), ['Lab/Lab/solution/main.py', 'notes.docx']);
  assert.equal(resolveEntryFile(files, 'main.py', 'python').path, 'Lab/Lab/solution/main.py');
  const fallback = resolveEntryFile(files, 'answer.py', 'python');
  assert.equal(fallback.path, 'Lab/Lab/solution/main.py');
  assert.match(fallback.note, /was not found/);
});

/**
 * A fake Judge0 server. `judge(submission, stdin)` returns the finished submission
 * ({ status, stdout, ... }) for each test case; it sees the decoded source code.
 */
function fakeJudge0({ judge, languages, onRequest } = {}) {
  const store = new Map();
  let next = 0;
  const reply = body => ({ ok: true, status: 200, text: async () => JSON.stringify(body) });
  const b64 = value => (value == null ? null : Buffer.from(String(value)).toString('base64'));
  return async (url, options = {}) => {
    onRequest?.(url, options);
    const { pathname, searchParams } = new URL(url);
    if (pathname === '/languages') {
      return reply(languages || [
        { id: 71, name: 'Python (3.8.1)' }, { id: 100, name: 'Python (3.12.5)' }, { id: 70, name: 'Python (2.7.17)' },
        { id: 50, name: 'C (GCC 9.2.0)' }, { id: 103, name: 'C (GCC 14.1.0)' }, { id: 54, name: 'C++ (GCC 9.2.0)' },
        { id: 62, name: 'Java (OpenJDK 13.0.1)' }, { id: 91, name: 'Java (JDK 17.0.6)' }, { id: 89, name: 'Multi-file program' },
      ]);
    }
    if (pathname === '/submissions/batch' && options.method === 'POST') {
      const { submissions } = JSON.parse(options.body);
      return reply(submissions.map(item => {
        const token = `t${next += 1}`;
        const source = item.source_code ? Buffer.from(item.source_code, 'base64').toString() : null;
        const result = judge({ ...item, source }, Buffer.from(item.stdin || '', 'base64').toString());
        store.set(token, { token, status: { id: 3, description: 'Accepted' }, time: '0.01', ...result });
        return { token };
      }));
    }
    if (pathname === '/submissions/batch') {
      return reply({ submissions: searchParams.get('tokens').split(',').map(token => {
        const item = store.get(token);
        return { ...item, stdout: b64(item.stdout), stderr: b64(item.stderr), compile_output: b64(item.compile_output), message: b64(item.message) };
      }) });
    }
    return { ok: false, status: 404, text: async () => 'not found' };
  };
}

const judge0 = (fetch, env = {}) => ({ ...judge0Settings({ JUDGE0_URL: 'http://judge0.test', ...env }), fetch, pollIntervalMs: 1 });

test('grades a Python submission with weighted test cases on Judge0', async () => {
  const seen = [];
  const result = await gradeSubmission({
    totalMarks: 10,
    settings: judge0(fakeJudge0({ judge: (submission, stdin) => {
      seen.push(submission);
      const n = Number(stdin);
      return { stdout: `${n < 5 ? n * n : n + 1}\n` };
    } })),
    assets: [{ relative_path: 'square.py', buffer: Buffer.from('n = int(input())\nprint(n * n if n < 5 else n + 1)\n') }],
    questions: [
      {
        question_id: 1, question_number: 1, max_marks: 6, programming_language: 'python', entry_file: 'square.py',
        test_cases: [
          { name: 'small', stdin: '3\n', expected_stdout: '9', weight: 1 },
          { name: 'large', stdin: '7\n', expected_stdout: '49', weight: 2 },
        ],
      },
      { question_id: 2, question_number: 2, max_marks: 4, test_cases: [] },
    ],
  });
  const [q1, q2] = result.question_results;
  assert.equal(seen[0].language_id, 100, 'newest Python 3 on the server is used');
  assert.match(seen[0].source, /int\(input\(\)\)/);
  assert.equal(seen[0].cpu_time_limit, 5);
  assert.equal(q1.passed_count, 1);
  assert.equal(q1.awarded_marks, 2);
  assert.equal(q1.test_results[1].status, 'wrong_answer');
  assert.equal(q2.grading, 'manual');
  assert.equal(result.total_awarded_marks, 2);
  assert.equal(result.review_required, true);
  assert.equal(result.runner, 'judge0');
});

test('maps Judge0 time limits, runtime errors and compile errors', async () => {
  const question = tests => ({ question_id: 1, question_number: 1, max_marks: 4, programming_language: 'c', entry_file: 'main.c', test_cases: tests });
  const assets = [{ relative_path: 'main.c', buffer: Buffer.from('int main(){}') }];
  const statuses = { loop: { status: { id: 5, description: 'Time Limit Exceeded' } }, crash: { status: { id: 11, description: 'Runtime Error (NZEC)' }, stderr: 'boom', message: 'Exited with error status 1' } };
  const run = await gradeSubmission({
    totalMarks: 4, assets,
    settings: judge0(fakeJudge0({ judge: (_s, stdin) => statuses[stdin] })),
    questions: [question([{ name: 'loop', stdin: 'loop', expected_stdout: 'x', weight: 1 }, { name: 'crash', stdin: 'crash', expected_stdout: 'x', weight: 1 }])],
  });
  assert.deepEqual(run.question_results[0].test_results.map(item => item.status), ['time_limit', 'runtime_error']);
  assert.match(run.question_results[0].test_results[1].stderr, /boom[\s\S]*Exited with error status 1/);

  const compiled = await gradeSubmission({
    totalMarks: 4, assets,
    settings: judge0(fakeJudge0({ judge: () => ({ status: { id: 6, description: 'Compilation Error' }, compile_output: "main.c:1: error: expected ';'" }) })),
    questions: [question([{ name: 'a', stdin: '', expected_stdout: 'x', weight: 1 }])],
  });
  assert.match(compiled.question_results[0].compile_error, /expected ';'/);
  assert.equal(compiled.question_results[0].test_results[0].status, 'compile_error');
  assert.equal(compiled.review_required, true);
});

test('flags the result for review when Judge0 cannot be reached or refuses the key', async () => {
  const question = { question_id: 1, question_number: 1, max_marks: 5, programming_language: 'python', entry_file: 'main.py',
    test_cases: [{ name: 't', stdin: '', expected_stdout: '1', weight: 1 }] };
  const assets = [{ relative_path: 'main.py', buffer: Buffer.from('print(1)') }];
  const offline = await gradeSubmission({
    totalMarks: 5, assets, questions: [question],
    settings: judge0(async () => { throw Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNREFUSED' } }); }, { JUDGE0_URL: 'http://offline.test' }),
  });
  assert.equal(offline.review_required, true);
  assert.match(offline.question_results[0].feedback, /Could not reach the Judge0 server at offline.test \(ECONNREFUSED\)/);

  const headers = [];
  const refused = await gradeSubmission({
    totalMarks: 5, assets, questions: [question],
    settings: judge0(async (_url, options) => { headers.push(options.headers); return { ok: false, status: 403, text: async () => '' }; },
      { JUDGE0_URL: 'http://keyed.test', JUDGE0_AUTH_TOKEN: 'secret-token' }),
  });
  assert.equal(headers[0]['X-Auth-Token'], 'secret-token');
  assert.match(refused.question_results[0].runner_error, /JUDGE0_AUTH_TOKEN/);
});

test('sends multi-file programs as a Judge0 zip with compile and run scripts', async () => {
  const files = new Map([
    ['Lab/src/app/Main.java', Buffer.from('package app;\npublic class Main { public static void main(String[] a) { Util.hi(); } }')],
    ['Lab/src/app/Util.java', Buffer.from('package app;\nclass Util { static void hi() {} }')],
    ['Lab/src/report.pdf', Buffer.from('%PDF')],
    ['Other/ignored.java', Buffer.from('class X {}')],
  ]);
  const ids = await resolveLanguageIds(judge0(fakeJudge0({ judge: () => ({}) }), { JUDGE0_URL: 'http://ids.test' }));
  assert.deepEqual([ids.python, ids.c, ids.java, ids.multi], [100, 103, 91, 89]);

  const program = buildProgram({ language: 'java', files, entryPath: 'Lab/src/app/Main.java', languageIds: ids });
  assert.equal(program.mode, 'multi');
  assert.equal(program.fields.language_id, 89);
  const zip = new Map(readZipEntries(Buffer.from(program.fields.additional_files, 'base64')).map(entry => [entry.path, entry.data.toString()]));
  assert.deepEqual([...zip.keys()].sort(), ['compile', 'run', 'src/Main.java', 'src/Util.java']);
  assert.match(zip.get('compile'), /JAVAC" -encoding UTF-8 -d \.\.\/classes 'Main\.java' 'Util\.java'/);
  assert.match(zip.get('run'), /-cp \.\.\/classes 'app\.Main'/);

  const single = buildProgram({ language: 'python', files: new Map([['q1/main.py', Buffer.from('print(1)')]]), entryPath: 'q1/main.py', languageIds: ids });
  assert.equal(single.mode, 'single');
  assert.equal(Buffer.from(single.fields.source_code, 'base64').toString(), 'print(1)');

  const quoted = buildProgram({ language: 'c', files: new Map([["it's/main.c", Buffer.from('')], ["it's/util.c", Buffer.from('')]]), entryPath: "it's/main.c", languageIds: ids });
  const script = readZipEntries(Buffer.from(quoted.fields.additional_files, 'base64')).find(entry => entry.path === 'compile').data.toString();
  assert.match(script, /-std=c17 -O2 -o \.\.\/program 'main\.c' 'util\.c' -lm/);
  assert.ok(createZip([['a', 'b']]).length > 0);
});

test('reads Word documents and prepares AI input', () => {
  const docx = makeZip([['word/document.xml', '<w:document><w:body><w:p><w:r><w:t>Big-O of merge sort</w:t></w:r></w:p><w:p><w:r><w:t>is n log n &amp; stable</w:t></w:r></w:p></w:body></w:document>']]);
  assert.equal(extractDocxText(docx), 'Big-O of merge sort\nis n log n & stable');
  const content = buildSubmissionContent(new Map([
    ['answer.docx', docx], ['main.py', Buffer.from('print(1)')], ['diagram.png', Buffer.from('png')], ['tool.exe', Buffer.from('x')],
  ]), { provider: 'gemini' });
  assert.match(content.text, /FILE: answer.docx[\s\S]*n log n/);
  assert.match(content.text, /FILE: main.py/);
  assert.deepEqual(content.attachments.map(item => item.name), ['diagram.png']);
  assert.deepEqual(content.skipped, ['tool.exe']);
});

test('clamps and rounds AI marks and rejects non-JSON answers', () => {
  assert.equal(parseAiMark('```json\n{"awarded_marks": 7.4, "feedback": "ok"}\n```', 5).awarded_marks, 5);
  assert.equal(parseAiMark('{"awarded_marks": 3.13}', 5).awarded_marks, 3.25);
  assert.equal(parseAiMark('{"awarded_marks": -2}', 5).awarded_marks, 0);
  assert.throws(() => parseAiMark('I think 4 marks', 5));
});

test('with AI on: marks no-test questions by AI and checks test questions after Judge0', async () => {
  const calls = [];
  const aiMark = async ({ question, maxMarks, testSummary }) => {
    calls.push({ question: question.question_number, testSummary });
    const passed = question.question_number === 1;
    return { requirements: [{ requirement: 'adds one', met: passed, evidence: '' }], awarded_marks: passed ? maxMarks : maxMarks - 1,
      feedback: `AI feedback Q${question.question_number}`, strengths: [], issues: [], model: 'fake' };
  };
  const result = await gradeSubmission({
    totalMarks: 15, aiEnabled: true, aiMark,
    settings: judge0(fakeJudge0({ judge: (_s, stdin) => ({ stdout: `${Number(stdin) + 1}\n` }) })),
    assets: [{ relative_path: 'main.py', buffer: Buffer.from('print(int(input()) + 1)') }],
    questions: [
      { question_id: 1, question_number: 1, max_marks: 5, programming_language: 'python', entry_file: 'main.py',
        test_cases: [{ name: 'a', stdin: '1', expected_stdout: '2', weight: 1 }] },
      { question_id: 2, question_number: 2, max_marks: 5, programming_language: 'python', entry_file: 'main.py',
        test_cases: [{ name: 'b', stdin: '1', expected_stdout: '3', weight: 1 }] },
      { question_id: 3, question_number: 3, max_marks: 5, test_cases: [], marking_guide: 'Explain recursion' },
    ],
  });
  const [full, failed, theory] = result.question_results;
  assert.equal(full.awarded_marks, 5);
  assert.equal(full.ai_check.requirements_met, true, 'the AI also checks questions that passed every test');
  assert.equal(full.review_required, false);
  assert.equal(full.ai_suggestion, undefined, 'a confirmed full mark needs no suggestion');
  assert.equal(failed.awarded_marks, 0, 'the AI suggestion must not change the test mark');
  assert.equal(failed.ai_suggestion.awarded_marks, 4);
  assert.match(calls.find(call => call.question === 2).testSummary, /wrong_answer/);
  assert.equal(theory.grading, 'ai');
  assert.equal(theory.awarded_marks, 4);
  assert.equal(result.total_awarded_marks, 9);
  assert.equal(result.review_required, true);
});

test('test cases -> Judge0 -> AI: the AI result decides on review, never the mark', async () => {
  const steps = [];
  const grade = aiMark => gradeSubmission({
    totalMarks: 5, aiEnabled: true,
    aiMark: async input => { steps.push('ai'); return aiMark(input); },
    settings: judge0(fakeJudge0({ judge: () => { steps.push('judge0'); return { stdout: '120\n' }; } })),
    assets: [{ relative_path: 'main.py', buffer: Buffer.from('print(120)') }],
    questions: [{ question_id: 1, question_number: 1, question_text: 'Print n! using recursion', max_marks: 5, programming_language: 'python',
      entry_file: 'main.py', test_cases: [{ name: 'five', stdin: '5', expected_stdout: '120', weight: 1 }] }],
  });
  const answer = (requirements, marks) => ({ requirements, awarded_marks: marks, feedback: '', strengths: [], issues: [], model: 'fake' });

  let summary;
  const unmet = await grade(input => { summary = input.testSummary; return answer([{ requirement: 'uses recursion', met: false, evidence: 'prints a constant' }], 1); });
  assert.deepEqual(steps, ['judge0', 'ai']);
  assert.match(summary, /File that was run: main.py[\s\S]*five \(weight 1\): passed/);
  assert.equal(unmet.total_awarded_marks, 5, 'the AI never changes the test mark');
  assert.equal(unmet.status, 'review_required');
  assert.equal(unmet.question_results[0].ai_check.requirements_met, false);
  assert.equal(unmet.question_results[0].ai_suggestion.awarded_marks, 1);

  const met = await grade(() => answer([{ requirement: 'uses recursion', met: true, evidence: '' }], 5));
  assert.equal(met.status, 'graded');

  const nothingChecked = await grade(() => answer([], 5));
  assert.equal(nothingChecked.status, 'review_required', 'an AI answer without requirements confirms nothing');

  const failed = await grade(() => { throw new Error('quota exceeded'); });
  assert.equal(failed.total_awarded_marks, 5);
  assert.equal(failed.status, 'review_required', 'an unchecked result must not be released automatically');
  assert.match(failed.question_results[0].ai_error, /quota exceeded/);
});

test('reads the AI requirement list and treats unclear answers as not met', () => {
  const parsed = parseAiMark(JSON.stringify({ awarded_marks: 3.9, requirements: [
    { requirement: 'recursion', met: true, evidence: 'fact calls itself' }, { requirement: 'loop', met: 'partly' }, { requirement: ' ' }, null,
  ] }), 3.9);
  assert.deepEqual(parsed.requirements.map(item => item.met), [true, false]);
  assert.equal(parsed.awarded_marks, 3.9, 'rounding must not go above the maximum');
});

test('with AI on: an AI failure falls back to manual marking', async () => {
  const result = await gradeSubmission({
    totalMarks: 5, aiEnabled: true, aiMark: async () => { throw new Error('quota exceeded'); },
    assets: [{ relative_path: 'essay.txt', buffer: Buffer.from('answer') }],
    questions: [{ question_id: 1, question_number: 1, max_marks: 5, test_cases: [] }],
  });
  assert.equal(result.question_results[0].grading, 'manual');
  assert.match(result.question_results[0].feedback, /quota exceeded/);
});

test('with Judge0-checking off: coding questions are not run, AI or the teacher marks them', async () => {
  const neverCalled = async () => { throw new Error('Judge0 must not be called when the switch is off'); };
  const question = { question_id: 1, question_number: 1, max_marks: 5, programming_language: 'python', entry_file: 'main.py',
    test_cases: [{ name: 'adds one', stdin: '41', expected_stdout: '42', weight: 1 }] };
  const assets = [{ relative_path: 'main.py', buffer: Buffer.from('print(int(input()) + 1)') }];

  const manual = await gradeSubmission({ totalMarks: 5, assets, questions: [question], judge0Enabled: false, settings: judge0(neverCalled) });
  assert.equal(manual.question_results[0].grading, 'manual');
  assert.match(manual.question_results[0].feedback, /Judge0-checking is off/);
  assert.equal(manual.judge0_enabled, false);

  let prompt;
  const withAi = await gradeSubmission({
    totalMarks: 5, assets, questions: [question], judge0Enabled: false, aiEnabled: true, settings: judge0(neverCalled),
    aiMark: async input => { prompt = input; return { awarded_marks: 5, feedback: 'Correct', strengths: [], issues: [], model: 'fake' }; },
  });
  assert.equal(withAi.question_results[0].grading, 'ai');
  assert.equal(withAi.question_results[0].awarded_marks, 5);
  assert.match(prompt.expectedTests, /adds one[\s\S]*41[\s\S]*42/);
  assert.equal(withAi.review_required, true);
});

const { docxParagraphs, extractQuestions, mergeQuestionSets, questionsFromFiles, suggestMarks } = await import('../examChecking/questionExtractor.js');

/** A minimal .docx: each item is a paragraph string, or { text, numbered } for Word list numbering. */
function makeDocx(paragraphs) {
  const xml = paragraphs.map(item => {
    const { text, numbered } = typeof item === 'string' ? { text: item, numbered: false } : item;
    const numPr = numbered ? '<w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr>' : '';
    const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    return text ? `<w:p>${numPr}<w:r><w:t xml:space="preserve">${escaped}</w:t></w:r></w:p>` : '<w:p/>';
  }).join('');
  return createZip([['word/document.xml', `<w:document><w:body>${xml}</w:body></w:document>`]]);
}

test('reads questions, marks and answers from a Word file with question headings', () => {
  const docx = makeDocx([
    'Lab Mid – Data Structures', 'Name: Ali   Reg: 123',
    'Question 1 (10 marks)', 'Write a function that reverses a linked list.', 'Answer:', 'def reverse(head):', '    prev = None',
    'Q2. Explain the difference between a stack & a queue. [5 Marks]', '', 'A stack is LIFO; a queue is FIFO.',
    'Task 3: What is the time complexity of binary search?', 'Ans: O(log n)',
  ]);
  const { format, questions } = extractQuestions(docxParagraphs(docx));
  assert.equal(format, 'headings');
  assert.deepEqual(questions.map(q => [q.question_number, q.max_marks]), [[1, 10], [2, 5], [3, null]]);
  assert.equal(questions[0].question_text, 'Write a function that reverses a linked list.');
  assert.match(questions[0].answer_text, /def reverse\(head\):\n {4}prev = None/);
  assert.equal(questions[1].question_text, 'Explain the difference between a stack & a queue.');
  assert.equal(questions[1].answer_text, 'A stack is LIFO; a queue is FIFO.');
  assert.equal(questions[2].question_text, 'What is the time complexity of binary search?');
  assert.equal(questions[2].answer_text, 'O(log n)');
});

test('reads questions from Word automatic numbering and typed numbers', () => {
  const auto = extractQuestions(docxParagraphs(makeDocx([
    { text: 'Define recursion. (4 marks)', numbered: true }, 'A function that calls itself.',
    { text: 'Give an example of recursion.', numbered: true }, '', 'Factorial.',
  ])));
  assert.equal(auto.format, 'numbered');
  assert.deepEqual(auto.questions.map(q => [q.question_number, q.question_text, q.max_marks]),
    [[1, 'Define recursion.', 4], [2, 'Give an example of recursion.', null]]);
  const typed = extractQuestions(docxParagraphs(makeDocx(['1. Sort an array.', 'Answer: use merge sort', '2) Search it.'])));
  assert.deepEqual(typed.questions.map(q => q.question_text), ['Sort an array.', 'Search it.']);
  assert.equal(extractQuestions(docxParagraphs(makeDocx(['Just an essay with 1. one number.']))).questions.length, 0);
});

test('merges several students\' documents and shares out missing marks', () => {
  const merged = mergeQuestionSets([
    [{ question_number: 1, question_text: 'Reverse a list', max_marks: 6 }, { question_number: 2, question_text: 'Explain BFS', max_marks: null }],
    [{ question_number: 1, question_text: 'Reverse  a list', max_marks: 6 }, { question_number: 2, question_text: 'Explain BFS', max_marks: null }],
    [{ question_number: 1, question_text: 'Reverse a list (my answer below)', max_marks: null }, { question_number: 3, question_text: 'Explain DFS', max_marks: null }],
  ]);
  assert.deepEqual(merged.map(q => [q.question_number, q.question_text, q.max_marks, q.found_in]),
    [[1, 'Reverse a list', 6, 3], [2, 'Explain BFS', null, 2], [3, 'Explain DFS', null, 1]]);
  const marked = suggestMarks(merged, 20);
  assert.deepEqual(marked.map(q => [q.max_marks, q.marks_from_document]), [[6, true], [7, false], [7, false]]);
  assert.equal(marked.reduce((sum, q) => sum + q.max_marks, 0), 20);

  const files = new Map([['~$temp.docx', Buffer.from('lock')], ['answers.docx', makeDocx(['Q1 Reverse a list', 'Answer: done'])], ['broken.docx', Buffer.from('x')]]);
  const found = questionsFromFiles(files);
  assert.equal(found.best.file, 'answers.docx');
  assert.deepEqual(found.unreadable, ['broken.docx']);
});

test('shows each student\'s Word answer beside the matching question', async () => {
  const result = await gradeSubmission({
    totalMarks: 10,
    assets: [{ relative_path: 'exam.docx', buffer: makeDocx(['Question 1', 'Explain hashing.', 'Answer: maps keys to slots', 'Question 2', 'Explain trees.']) }],
    questions: [{ question_id: 1, question_number: 1, max_marks: 5, test_cases: [] }, { question_id: 2, question_number: 2, max_marks: 5, test_cases: [] }],
  });
  assert.deepEqual(result.question_results[0].word_answer, { file: 'exam.docx', text: 'maps keys to slots' });
  assert.equal(result.question_results[1].word_answer, undefined, 'no answer was written for Q2');
});

test('retries the AI service when it is busy (429/503) but not on other errors', async () => {
  const { withRetries } = await import('../examChecking/aiChecker.js');
  let calls = 0;
  const busyTwice = () => { calls += 1; if (calls < 3) throw Object.assign(new Error('high demand'), { httpStatus: 503 }); return 'ok'; };
  assert.equal(await withRetries(busyTwice, [1, 1, 1]), 'ok');
  assert.equal(calls, 3);
  let badKeyCalls = 0;
  await assert.rejects(withRetries(() => { badKeyCalls += 1; throw Object.assign(new Error('API key not valid'), { httpStatus: 400 }); }, [1, 1]), /API key/);
  assert.equal(badKeyCalls, 1);
  await assert.rejects(withRetries(() => { throw Object.assign(new Error('still busy'), { httpStatus: 503 }); }, [1, 1]), /still busy/);
});
