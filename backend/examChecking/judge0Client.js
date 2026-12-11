import path from 'node:path';
import { createZip } from './zipReader.js';

// Runs student programs on a Judge0 server (https://judge0.com) for test-case grading.
// Judge0 compiles and runs each program in its own sandbox (no network, CPU-time,
// wall-time and memory limits). PROCTR only sends the code and the test input,
// then compares the returned stdout with the teacher's expected output itself.
//
//   JUDGE0_URL            Judge0 server, default https://ce.judge0.com (free public instance).
//                         For real exams run your own server so student code stays in-house.
//   JUDGE0_AUTH_TOKEN     sent as X-Auth-Token (self-hosted Judge0 with AUTHN_TOKEN set)
//   JUDGE0_RAPIDAPI_KEY   sent as X-RapidAPI-Key (Judge0 via RapidAPI); JUDGE0_RAPIDAPI_HOST optional
//
// A Python program (or a Java Main.java) that is just the entry file is sent as a normal
// single-file submission. Everything else (C/C++, extra modules, headers, Java packages,
// data files) is sent as a Judge0 "Multi-file program": a ZIP with the student's files
// plus generated `compile` and `run` scripts.

export const LANGUAGES = Object.freeze({
  python: { label: 'Python 3', sources: ['.py'], defaultEntry: 'main.py', match: /^Python \(3\.[\d.]+\)$/ },
  c: { label: 'C (GCC)', sources: ['.c'], defaultEntry: 'main.c', match: /^C \(GCC [\d.]+\)$/ },
  cpp: { label: 'C++ (GCC)', sources: ['.cpp', '.cc', '.cxx'], defaultEntry: 'main.cpp', match: /^C\+\+ \(GCC [\d.]+\)$/ },
  java: { label: 'Java', sources: ['.java'], defaultEntry: 'Main.java', match: /^Java \((?:Open)?JDK [\d.]+\)$/ },
});

/** Language ids of a stock Judge0 1.13 server, used when /languages cannot be read. */
const FALLBACK_LANGUAGE_IDS = Object.freeze({ python: 71, c: 50, cpp: 54, java: 62, multi: 89 });
const MULTI_FILE_NAME = /^Multi-file program$/;
const MAX_OUTPUT_CHARS = 64 * 1024;
const MAX_BATCH = 20;
const MAX_PROGRAM_FILE_BYTES = 1024 * 1024;
const MAX_PROGRAM_BYTES = 5 * 1024 * 1024;
const NON_PROGRAM_EXTENSIONS = new Set([
  '.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp',
  '.zip', '.rar', '.7z', '.exe', '.dll', '.o', '.obj', '.class', '.pyc', '.mp4', '.mp3',
]);

const clamp = (value, min, max, fallback) => {
  const number = Number(value);
  return Math.min(Math.max(Number.isFinite(number) && String(value).trim() !== '' ? number : fallback, min), max);
};

/** Parses JUDGE0_LANGUAGE_IDS="python=100,c=103,cpp=105,java=91,multi=89". */
function parseLanguageOverrides(value) {
  const overrides = {};
  for (const pair of String(value || '').split(',')) {
    const [key, id] = pair.split('=').map(part => part?.trim());
    if (key && Number.isInteger(Number(id)) && Number(id) > 0) overrides[key.toLowerCase()] = Number(id);
  }
  return overrides;
}

export function judge0Settings(env = process.env) {
  const url = String(env.JUDGE0_URL || 'https://ce.judge0.com').trim().replace(/\/+$/, '');
  const cpuSeconds = clamp(env.JUDGE0_CPU_TIME_LIMIT, 0.5, 15, 5);
  return {
    url,
    authToken: String(env.JUDGE0_AUTH_TOKEN || '').trim(),
    rapidApiKey: String(env.JUDGE0_RAPIDAPI_KEY || '').trim(),
    rapidApiHost: String(env.JUDGE0_RAPIDAPI_HOST || '').trim(),
    cpuSeconds,
    wallSeconds: Math.min(cpuSeconds * 2 + 2, 30),
    memoryKb: Math.round(clamp(env.JUDGE0_MEMORY_LIMIT_MB, 32, 1024, 256) * 1024),
    timeoutMs: Math.round(clamp(env.JUDGE0_TIMEOUT_SECONDS, 10, 600, 120) * 1000),
    languageOverrides: parseLanguageOverrides(env.JUDGE0_LANGUAGE_IDS),
    fetch: globalThis.fetch,
    pollIntervalMs: 1000,
  };
}

export function judge0Host(settings) {
  try { return new URL(settings.url).host; } catch { return settings.url; }
}

/** Judge0 is unreachable, refused the request or failed internally: not the student's fault. */
export class RunnerUnavailableError extends Error {}

async function judge0Request(settings, pathname, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (settings.authToken) headers['X-Auth-Token'] = settings.authToken;
  if (settings.rapidApiKey) {
    headers['X-RapidAPI-Key'] = settings.rapidApiKey;
    headers['X-RapidAPI-Host'] = settings.rapidApiHost || judge0Host(settings);
  }
  const host = judge0Host(settings);
  let response;
  try {
    response = await settings.fetch(`${settings.url}/${pathname}`, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(30000),
    });
  } catch (error) {
    throw new RunnerUnavailableError(`Could not reach the Judge0 server at ${host} (${error.cause?.code || error.message}).`);
  }
  const text = await response.text();
  if (response.status === 401 || response.status === 403) {
    throw new RunnerUnavailableError(`Judge0 at ${host} refused the request (HTTP ${response.status}). Check JUDGE0_AUTH_TOKEN or JUDGE0_RAPIDAPI_KEY in backend/.env.`);
  }
  if (response.status === 429) {
    throw new RunnerUnavailableError(`Judge0 at ${host} is rate limiting requests (HTTP 429). Wait a moment and check again, or use your own Judge0 server.`);
  }
  if (!response.ok) {
    throw new RunnerUnavailableError(`Judge0 at ${host} returned HTTP ${response.status}: ${text.replace(/\s+/g, ' ').slice(0, 200) || 'no details'}`);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new RunnerUnavailableError(`Judge0 at ${host} sent a response that is not JSON.`);
  }
}

const versionOf = name => (/([\d.]+)\)?$/.exec(name)?.[1] || '0').split('.').map(Number);
const newer = (a, b) => {
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  return false;
};

const languageCache = new Map();

/** Picks the newest matching compiler on the server (e.g. Python 3.x, GCC). Cached for an hour. */
export async function resolveLanguageIds(settings) {
  const cached = languageCache.get(settings.url);
  if (cached && Date.now() - cached.at < 60 * 60 * 1000) return { ...cached.ids, ...settings.languageOverrides };

  const ids = { ...FALLBACK_LANGUAGE_IDS };
  const list = await judge0Request(settings, 'languages');
  if (Array.isArray(list)) {
    for (const [key, language] of Object.entries(LANGUAGES)) {
      let best = null;
      for (const item of list) {
        if (language.match.test(item.name) && (!best || newer(versionOf(item.name), versionOf(best.name)))) best = item;
      }
      if (best) ids[key] = best.id;
    }
    const multi = list.find(item => MULTI_FILE_NAME.test(item.name));
    if (multi) ids.multi = multi.id;
  }
  languageCache.set(settings.url, { ids, at: Date.now() });
  return { ...ids, ...settings.languageOverrides };
}

/** Single-quotes a value for bash. */
const shellQuote = value => `'${String(value).replace(/'/g, `'\\''`)}'`;

function javaMainClass(entryRelative, entrySource) {
  const className = path.posix.basename(entryRelative, '.java');
  const pkg = /^\s*package\s+([A-Za-z_][\w.]*)\s*;/m.exec(entrySource || '');
  return pkg ? `${pkg[1]}.${className}` : className;
}

/**
 * The files sent to Judge0: everything in the entry file's folder (and below),
 * except documents, images and other files a program can't use, re-rooted so
 * the entry file's folder becomes the working directory.
 */
export function collectProgramFiles(files, entryPath) {
  const baseDir = path.posix.dirname(entryPath);
  const prefix = baseDir === '.' ? '' : `${baseDir}/`;
  const program = new Map();
  const skipped = [];
  let total = 0;
  for (const [relative, data] of files) {
    if (!relative.startsWith(prefix)) continue;
    const rebased = relative.slice(prefix.length);
    const isEntry = relative === entryPath;
    if (!isEntry && (NON_PROGRAM_EXTENSIONS.has(path.posix.extname(rebased).toLowerCase()) || data.length > MAX_PROGRAM_FILE_BYTES)) continue;
    if (!isEntry && total + data.length > MAX_PROGRAM_BYTES) { skipped.push(rebased); continue; }
    total += data.length;
    program.set(rebased, data);
  }
  return { program, entry: entryPath.slice(prefix.length), skipped };
}

/** Bash helper for the multi-file scripts: newest /usr/local/<tool-version>/bin/<tool> on the server. */
const PICK_TOOL = `pick() { for f in $1; do [ -x "$f" ] || continue; d=\${f#/usr/local/}; d=\${d%%/*}; printf '%s\\t%s\\n' "$(printf %s "$d" | tr -cd '0-9.')" "$f"; done | sort -V | tail -n 1 | cut -f2; }`;

/** compile/run scripts for a Judge0 multi-file program. Student files live under src/. */
function multiFileScripts(language, program, entry) {
  const sources = [...program.keys()].filter(file => LANGUAGES[language].sources.includes(path.posix.extname(file).toLowerCase()));
  const header = ['#!/bin/bash', 'set -e', PICK_TOOL, 'cd src'];
  if (language === 'python') {
    return { run: [...header, `PY=$(pick '/usr/local/python-3*/bin/python3'); PY=\${PY:-python3}`, `exec "$PY" -u ${shellQuote(entry)}`].join('\n') };
  }
  if (language === 'c' || language === 'cpp') {
    // C/C++ compile every source file beside the entry file (sub-folders may hold headers or other programs).
    const local = sources.filter(file => !file.includes('/'));
    const compiler = language === 'c'
      ? `CC=$(pick '/usr/local/gcc-*/bin/gcc'); CC=\${CC:-gcc}`
      : `CC=$(pick '/usr/local/gcc-*/bin/g++'); CC=\${CC:-g++}`;
    const standard = language === 'c' ? '-std=c17' : '-std=c++17';
    return {
      compile: [...header, compiler, `"$CC" ${standard} -O2 -o ../program ${local.map(shellQuote).join(' ')} -lm`].join('\n'),
      run: [...header, 'exec ../program'].join('\n'),
    };
  }
  if (language === 'java') {
    const mainClass = javaMainClass(entry, program.get(entry)?.toString('utf8'));
    const jdk = tool => `${tool.toUpperCase()}=$(pick '/usr/local/*jdk*/bin/${tool}'); ${tool.toUpperCase()}=\${${tool.toUpperCase()}:-${tool}}`;
    return {
      compile: [...header, jdk('javac'), `"$JAVAC" -encoding UTF-8 -d ../classes ${sources.map(shellQuote).join(' ')}`].join('\n'),
      run: [...header, jdk('java'), `exec "$JAVA" -Xss16m -cp ../classes ${shellQuote(mainClass)}`].join('\n'),
    };
  }
  throw new Error('Unsupported programming language.');
}

/** Builds the Judge0 submission fields shared by every test case of a question (everything but stdin). */
export function buildProgram({ language, files, entryPath, languageIds }) {
  if (!LANGUAGES[language]) throw new Error('Unsupported programming language.');
  const { program, entry, skipped } = collectProgramFiles(files, entryPath);
  const source = program.get(entry) || Buffer.alloc(0);
  // C/C++ always go through the compile script so the flags (-std, -O2, -lm) are ours,
  // not the server's. Single-file Java needs a top-level Main class.
  const singleFileOk = language === 'python'
    || (language === 'java' && entry === 'Main.java' && !/^\s*package\s/m.test(source.toString('utf8')));

  if (program.size === 1 && singleFileOk) {
    return { fields: { language_id: languageIds[language], source_code: source.toString('base64') }, mode: 'single', skipped };
  }
  const scripts = multiFileScripts(language, program, entry);
  const zipEntries = [['run', scripts.run]];
  if (scripts.compile) zipEntries.push(['compile', scripts.compile]);
  for (const [file, data] of program) zipEntries.push([`src/${file}`, data]);
  return { fields: { language_id: languageIds.multi, additional_files: createZip(zipEntries).toString('base64') }, mode: 'multi', skipped };
}

const decode = value => (value ? Buffer.from(value, 'base64').toString('utf8') : '');
const cap = text => (text.length > MAX_OUTPUT_CHARS ? text.slice(0, MAX_OUTPUT_CHARS) : text);

// Judge0 status ids: 1 In Queue, 2 Processing, 3 Accepted, 4 Wrong Answer, 5 Time Limit Exceeded,
// 6 Compilation Error, 7-12 Runtime Error (8 = SIGXFSZ, output too large), 13 Internal Error, 14 Exec Format Error.
function mapStatus(id) {
  if (id === 3 || id === 4) return 'completed';
  if (id === 5) return 'time_limit';
  if (id === 6) return 'compile_error';
  if (id === 8) return 'output_limit';
  if (id >= 7 && id <= 12) return 'runtime_error';
  return 'judge_error';
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function submitBatch(settings, submissions) {
  const created = await judge0Request(settings, 'submissions/batch?base64_encoded=true', { method: 'POST', body: { submissions } });
  if (!Array.isArray(created)) throw new RunnerUnavailableError('Judge0 did not accept the submissions.');
  return created.map(item => {
    if (item?.token) return item.token;
    const reason = Object.entries(item || {}).map(([field, errors]) => `${field} ${[].concat(errors).join(', ')}`).join('; ');
    throw new RunnerUnavailableError(`Judge0 rejected the submission: ${reason || 'unknown reason'}.`);
  });
}

async function waitForResults(settings, tokens) {
  const fields = 'token,status,stdout,stderr,compile_output,message,time,exit_code';
  const results = new Map();
  const deadline = Date.now() + settings.timeoutMs;
  let interval = settings.pollIntervalMs;
  while (results.size < tokens.length) {
    if (Date.now() > deadline) {
      throw new RunnerUnavailableError(`Judge0 at ${judge0Host(settings)} did not finish within ${Math.round(settings.timeoutMs / 1000)} seconds (its queue may be busy).`);
    }
    await sleep(interval);
    interval = Math.min(interval * 1.5, 3000);
    const pending = tokens.filter(token => !results.has(token));
    for (let i = 0; i < pending.length; i += MAX_BATCH) {
      const chunk = pending.slice(i, i + MAX_BATCH);
      const body = await judge0Request(settings, `submissions/batch?tokens=${chunk.join(',')}&base64_encoded=true&fields=${fields}`);
      for (const item of body?.submissions || []) {
        if (item?.token && item.status && item.status.id > 2) results.set(item.token, item);
      }
    }
  }
  return tokens.map(token => results.get(token));
}

/**
 * Runs every test case of one question on Judge0.
 * @returns {Promise<{ compileError: string|null, results: { status, exitCode, stdout, stderr, durationMs }[], mode: string, skipped: string[] }>}
 */
export async function runTestSuite({ language, files, entryPath, testCases, settings = judge0Settings() }) {
  const languageIds = await resolveLanguageIds(settings);
  const program = buildProgram({ language, files, entryPath, languageIds });
  const limits = { cpu_time_limit: settings.cpuSeconds, wall_time_limit: settings.wallSeconds, memory_limit: settings.memoryKb };
  const submissions = testCases.map(testCase => ({
    ...program.fields, ...limits, stdin: Buffer.from(String(testCase.stdin ?? '')).toString('base64'),
  }));

  const tokens = [];
  for (let i = 0; i < submissions.length; i += MAX_BATCH) tokens.push(...await submitBatch(settings, submissions.slice(i, i + MAX_BATCH)));
  const finished = await waitForResults(settings, tokens);

  const failed = finished.find(item => mapStatus(item.status.id) === 'judge_error');
  if (failed) {
    throw new RunnerUnavailableError(`Judge0 could not run the program (${failed.status.description}${failed.message ? `: ${decode(failed.message).trim()}` : ''}).`);
  }
  const compileFailure = finished.find(item => item.status.id === 6);
  if (compileFailure) {
    return { compileError: cap(decode(compileFailure.compile_output) || decode(compileFailure.message)).slice(0, 4000), results: [], mode: program.mode, skipped: program.skipped };
  }
  return {
    compileError: null,
    mode: program.mode,
    skipped: program.skipped,
    results: finished.map(item => {
      const status = mapStatus(item.status.id);
      const message = decode(item.message).trim();
      const stderr = decode(item.stderr);
      return {
        status,
        exitCode: item.exit_code ?? null,
        stdout: cap(decode(item.stdout)),
        stderr: cap(status === 'completed' || !message ? stderr : `${stderr}${stderr ? '\n' : ''}[${item.status.description}] ${message}`),
        durationMs: item.time == null ? null : Math.round(Number(item.time) * 1000),
      };
    }),
  };
}
