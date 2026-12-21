import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Runs the Python cheating detection service ("Cheating Detection" folder) for the backend.
// Nothing has to be started separately, and it never checks anything on its own: it only
// compares submissions when a teacher clicks "Run detection".
//
// By default it starts the first time a teacher opens Cheating detection, and stops again
// after CHEATING_DETECTION_IDLE_MINUTES without use (never during a detection run). If it
// crashes while in use, it is restarted. It always stops with the backend.
//
// Settings (backend/.env):
//   CHEATING_DETECTION_URL           where it listens; only managed here when it is local
//   CHEATING_DETECTION_START         on-demand (default) | always | never (run it yourself)
//   CHEATING_DETECTION_IDLE_MINUTES  stop after this long unused (default 30, 0 = never)
//   CHEATING_DETECTION_PYTHON        Python to use (default: python, or python3 off Windows)

const moduleDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'Cheating Detection');
const MAX_BACKOFF_MS = 60_000;
const START_TIMEOUT_MS = 90_000;

const state = {
  managed: false,
  mode: 'on-demand',
  status: 'not started', // not started | starting | running | restarting | stopped (idle) | external | failed | disabled
  lastError: null,
  restarts: 0,
};
let url = null;
let child = null;
let shuttingDown = false;
let stoppingChild = null; // the process we are stopping on purpose (idle), so it is not restarted
let startPromise = null;
let restartTimer = null;
let activeCalls = 0;
let lastUsed = 0;

export function cheatingServiceState() {
  return { ...state };
}

async function healthy() {
  try {
    const response = await fetch(new URL('/health', url), { signal: AbortSignal.timeout(3000) });
    return response.ok;
  } catch {
    return false;
  }
}

function log(line) {
  const text = String(line).trimEnd();
  if (text) console.log(`[cheating-detection] ${text}`);
}

function pipeLines(stream) {
  let buffer = '';
  stream.setEncoding('utf8');
  stream.on('data', chunk => {
    buffer += chunk;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop();
    // Keep the backend log readable: warnings, errors and start-up, not every request.
    for (const line of lines) if (!/" (200|201|202|204|304) /.test(line) && !/^INFO: {5}(Waiting|Started server)/.test(line)) log(line);
  });
}

function inUse() {
  return activeCalls > 0 || Date.now() - lastUsed < idleMs();
}

function idleMs() {
  const minutes = Number(process.env.CHEATING_DETECTION_IDLE_MINUTES ?? 30);
  return Number.isFinite(minutes) && minutes > 0 ? minutes * 60_000 : Infinity;
}

function spawnService() {
  const python = (process.env.CHEATING_DETECTION_PYTHON || (process.platform === 'win32' ? 'python' : 'python3')).trim();
  const port = url.port || (url.protocol === 'https:' ? '443' : '80');
  // PROCTR_SUPERVISED: the service exits when its stdin (held open by this backend) closes,
  // so it never outlives the backend, even if the backend is force-killed.
  const started = spawn(python, ['-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', port], {
    cwd: moduleDir,
    env: { ...process.env, PYTHONUNBUFFERED: '1', PYTHONWARNINGS: 'ignore', PROCTR_SUPERVISED: '1' },
    stdio: ['pipe', 'pipe', 'pipe'],
    windowsHide: true,
  });
  pipeLines(started.stdout);
  pipeLines(started.stderr);
  started.once('error', error => {
    state.lastError = error.code === 'ENOENT'
      ? `Python was not found ("${python}"). Install Python 3.11+ or set CHEATING_DETECTION_PYTHON in backend/.env.`
      : error.message;
    log(state.lastError);
  });
  started.once('exit', (code, signal) => {
    if (child === started) child = null;
    if (shuttingDown) return;
    if (stoppingChild === started) {
      stoppingChild = null;
      state.status = 'stopped (idle)';
      log('stopped (not used for a while; it starts again when needed)');
      return;
    }
    state.lastError = state.lastError || `exited (${signal || `code ${code}`})`;
    state.status = 'failed';
    log(`stopped unexpectedly: ${state.lastError}`);
    // Restart only if it is wanted: always-on mode, or a teacher is using it.
    if (state.mode === 'always' || inUse()) scheduleRestart();
  });
  return started;
}

function scheduleRestart() {
  if (shuttingDown || restartTimer) return;
  state.restarts += 1;
  const delay = Math.min(MAX_BACKOFF_MS, 2000 * 2 ** Math.min(state.restarts - 1, 5));
  state.status = 'restarting';
  log(`restarting in ${Math.round(delay / 1000)}s`);
  restartTimer = setTimeout(() => { restartTimer = null; start().catch(() => {}); }, delay);
  restartTimer.unref?.();
}

/** Starts the service if needed and resolves once it answers (or rejects after 90s). */
function start() {
  if (startPromise) return startPromise;
  startPromise = (async () => {
    if (await healthy()) {
      if (!child) state.status = 'external'; // started by someone else (e.g. npm run cheating-detection)
      else state.status = 'running';
      return;
    }
    state.status = 'starting';
    state.lastError = null;
    log('starting...');
    child = spawnService();
    const startedChild = child;
    const deadline = Date.now() + START_TIMEOUT_MS;
    while (Date.now() < deadline && child === startedChild && !shuttingDown) {
      if (await healthy()) {
        state.status = 'running';
        state.restarts = 0;
        log(`ready at ${url.origin}`);
        return;
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    if (child === startedChild) {
      state.lastError = 'did not start within 90s (check its Python packages: pip install -r "Cheating Detection/requirements.txt")';
      log(state.lastError);
      startedChild.kill();
    }
    throw new Error(state.lastError || 'The cheating detection service could not start.');
  })().finally(() => { startPromise = null; });
  return startPromise;
}

/**
 * Makes sure the service is running before PROCTR calls it. With wait=false it only starts
 * it in the background (used by the page's status check, which must answer quickly).
 */
export async function ensureCheatingService({ wait = true } = {}) {
  if (!state.managed) return;
  lastUsed = Date.now();
  if (child && state.status === 'running') return;
  const starting = start();
  if (wait) await starting;
  else starting.catch(() => {});
}

/** Marks a call in progress, so the service is never stopped for being idle during it. */
export function trackServiceCall() {
  activeCalls += 1;
  lastUsed = Date.now();
  let done = false;
  return () => {
    if (done) return;
    done = true;
    activeCalls -= 1;
    lastUsed = Date.now();
  };
}

function stopIfIdle() {
  if (!child || state.mode === 'always' || activeCalls > 0 || startPromise) return;
  if (Date.now() - lastUsed < idleMs()) return;
  stoppingChild = child;
  try { child.kill(); } catch { /* already gone */ }
}

function shutdown() {
  shuttingDown = true;
  if (restartTimer) clearTimeout(restartTimer);
  if (child) {
    try { child.kill(); } catch { /* already gone */ }
    child = null;
  }
}

/** Sets up supervision. With the default on-demand mode nothing starts until it is needed. */
export function startCheatingDetectionService() {
  try { url = new URL((process.env.CHEATING_DETECTION_URL || '').trim()); } catch { url = null; }
  if (!url) { state.status = 'disabled'; return; }
  const mode = String(process.env.CHEATING_DETECTION_START || (process.env.CHEATING_DETECTION_AUTOSTART === 'false' ? 'never' : 'on-demand')).trim();
  state.mode = mode;
  if (mode === 'never' || !['127.0.0.1', 'localhost', '::1', '[::1]'].includes(url.hostname)) {
    state.status = 'external'; // run separately, or on another server
    return;
  }
  state.managed = true;
  process.once('exit', shutdown);
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGUSR2']) {
    // Stop the service, then let the signal end the backend as it normally would.
    try { process.once(signal, () => { shutdown(); process.kill(process.pid, signal); }); } catch { /* not supported here */ }
  }
  setInterval(stopIfIdle, 60_000).unref();
  if (mode === 'always') start().catch(() => {});
  else log('ready to start when a teacher opens Cheating detection (it does not run until then)');
}
