import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyViolation, logRisk, fuzzyCheating, suggestedMark, studentIntegrity, summarizeViolations } from '../examChecking/integrity.js';

test('classifies violations by what actually happened', () => {
  assert.equal(classifyViolation({ code: 'H5', description: "App 'chrome.exe' connected to unauthorized domain 'github.com'." }), 'WEB_BROWSER');
  assert.equal(classifyViolation({ code: 'H5', description: "App 'onedrive.sync.service.exe' connected to unauthorized domain" }), 'WEB_BACKGROUND');
  assert.equal(classifyViolation({ code: 'H5', description: "App 'chatgpt.exe' connected to unauthorized domain" }), 'AI_ASSISTANT');
  assert.equal(classifyViolation({ code: 'N1', title: 'Mobile Hotspot / Secondary Adapter Detected' }), 'HOTSPOT');
  assert.equal(classifyViolation({ code: 'N1', title: 'Unauthorized Lab Subnet Connection' }), 'NON_LAB_NETWORK');
  assert.equal(classifyViolation({ code: 'H2', title: 'Blocked Website / App Access', description: 'Unauthorized process detected: system (PID 4)' }), 'WEB_BACKGROUND');
  assert.equal(classifyViolation({ code: 'H4a', title: 'Unauthorized Copy-Paste Breach' }), 'PASTE');
  assert.equal(classifyViolation({ code: 'FUZZY_LOW' }), null);
});

test('repeated alerts of one kind are capped instead of reaching 100%', () => {
  const once = logRisk([{ code: 'H3', title: 'Window Focus Loss / Away Breach' }]);
  const many = logRisk(Array.from({ length: 5000 }, () => ({ code: 'H3', title: 'Window Focus Loss / Away Breach' })));
  assert.equal(once.risk, 10);
  assert.ok(many.risk < 35, `focus loss alone stays moderate, got ${many.risk}`);
  assert.equal(logRisk([]).risk, 0);
  // Background OS traffic barely counts.
  assert.ok(logRisk([{ code: 'H5', description: "App 'svchost.exe' connected" }]).risk < 5);
});

test('fuzzy rules combine log risk and similarity monotonically', () => {
  const clean = fuzzyCheating(0, 0).probability;
  const similarOnly = fuzzyCheating(10, 90).probability;
  const both = fuzzyCheating(90, 90).probability;
  assert.ok(clean < 10);
  assert.ok(similarOnly > clean && similarOnly < both);
  assert.ok(both >= 85);
  assert.equal(fuzzyCheating(0, null).similarity, null);
  assert.ok(fuzzyCheating(100, null).probability < 85, 'logs alone never reach "likely cheating"');
  assert.ok(fuzzyCheating(50, 50).rules_fired.length > 0);
});

test('suggested marks follow the probability bands', () => {
  assert.deepEqual(suggestedMark(10, 20), { suggested_marks: 10, factor: 1, reduces: false });
  assert.equal(suggestedMark(10, 50).suggested_marks, 5);
  assert.equal(suggestedMark(10, 70).suggested_marks, 2.5);
  assert.equal(suggestedMark(10, 90).suggested_marks, 0);
});

test('per-question probability uses that question\'s similarity', () => {
  const result = studentIntegrity({
    violations: [],
    similarity: { available: true, exam: 85, questions: { 1: 90 } },
    questionResults: [{ question_number: 1, awarded_marks: 10, max_marks: 10 }, { question_number: 2, awarded_marks: 8, max_marks: 10 }],
  });
  const [q1, q2] = result.questions;
  assert.ok(q1.probability > q2.probability);
  assert.equal(q2.similarity, 0);
  assert.equal(q2.reduces, false);
  assert.equal(result.moss_available, true);
});

test('an applied integrity mark is not reduced again', () => {
  const result = studentIntegrity({
    violations: Array.from({ length: 3 }, () => ({ code: 'N1', title: 'Mobile Hotspot / Secondary Adapter Detected' })),
    similarity: { available: true, exam: 90, questions: { 1: 90 } },
    questionResults: [{ question_number: 1, awarded_marks: 2.5, max_marks: 10, teacher_note: 'Academic integrity: fuzzy cheating probability 75%.' }],
  });
  assert.equal(result.questions[0].reduces, false);
  assert.equal(result.questions[0].integrity_mark_applied, true);
});

test('working in the PROCTR exam editor (Code - OSS) is not a violation', () => {
  const description = "Opened 'Software Application' (abc.py - CS705_LAB - Code - OSS) in Code - OSS.exe";
  assert.equal(classifyViolation({ code: 'H2', title: 'Unauthorized Application / Website Access', description }), null);
  assert.equal(classifyViolation({ code: 'H2', title: 'x', description: "Opened 'Software Application' (movie) in vlc.exe" }), 'BLOCKED_APP');
});

test('summarizes the security log for students without background noise', () => {
  const focus = { code: 'H3', title: 'Window Focus Loss / Away Breach', description: 'Student focused away for 10 seconds.' };
  const chatgpt = { code: 'H2', title: 'Unauthorized Application Execution', description: "Opened '🤖 ChatGPT / OpenAI' (ChatGPT) in chrome.exe" };
  assert.equal(classifyViolation(chatgpt), 'AI_ASSISTANT');
  const summary = summarizeViolations([focus, focus, focus, focus, chatgpt, chatgpt, chatgpt,
    { code: 'H5', title: 'x', description: "App 'onedrive.sync.service.exe' connected to unauthorized domain '1.2.3.4'" },
    { code: 'H2', title: 'x', description: "Opened 'Software Application' (abc.py - Code - OSS) in Code - OSS.exe" }]);
  assert.deepEqual(summary, [
    { text: 'Opened ChatGPT / OpenAI in the browser', count: 3 },
    { text: 'Switched away from the exam window', count: 4 },
  ]);
});
