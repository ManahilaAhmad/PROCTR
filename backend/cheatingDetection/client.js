// HTTP client for the Python MOSS cheating detection service ("Cheating Detection" folder).
// Only PROCTR's backend calls it, with the shared service token; the browser never does.

import { ensureCheatingService, trackServiceCall } from './supervisor.js';

const REQUEST_TIMEOUT_MS = 60_000;

function settings() {
  return {
    baseUrl: (process.env.CHEATING_DETECTION_URL || '').trim().replace(/\/$/, ''),
    token: (process.env.CHEATING_DETECTION_SERVICE_TOKEN || '').trim(),
  };
}

export function cheatingDetectionConfigured() {
  return Boolean(settings().baseUrl);
}

function fail(status, message) {
  return Object.assign(new Error(message), { status });
}

/**
 * Calls the service. Returns parsed JSON, or { buffer, contentType, disposition } when raw is true.
 * Service errors keep their 4xx status and message; connection problems become 503.
 */
export async function callService(path, options = {}) {
  const { baseUrl } = settings();
  if (!baseUrl) throw fail(503, 'Cheating detection is not set up on the server (add CHEATING_DETECTION_URL to backend/.env).');
  // Starts the service on first use. startInBackground: don't wait for it (quick status checks).
  try {
    await ensureCheatingService({ wait: !options.startInBackground });
  } catch (error) {
    throw fail(503, `The cheating detection service could not start: ${error.message}`);
  }
  const done = trackServiceCall();
  try {
    return await request(path, options);
  } finally {
    done();
  }
}

async function request(path, { method = 'GET', json, form, raw = false, timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
  const { baseUrl, token } = settings();
  const headers = { ...(token ? { 'X-PROCTR-Service-Token': token } : {}) };
  let body;
  if (json !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(json); }
  if (form) body = form;

  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, { method, headers, body, signal: AbortSignal.timeout(timeoutMs) });
  } catch {
    throw fail(503, 'The cheating detection service is not available yet (it starts with the backend). Try again in a moment; if it persists, check the backend log for [cheating-detection] messages.');
  }

  if (raw && response.ok) {
    return {
      buffer: Buffer.from(await response.arrayBuffer()),
      contentType: response.headers.get('content-type') || 'application/octet-stream',
      disposition: response.headers.get('content-disposition') || '',
    };
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) throw fail(502, 'The cheating detection service rejected PROCTR\'s service token. Check CHEATING_DETECTION_SERVICE_TOKEN.');
    const detail = data.message || (typeof data.detail === 'string' ? data.detail : '');
    throw fail(response.status >= 400 && response.status < 500 ? response.status : 502,
      detail || `Cheating detection service error (HTTP ${response.status}).`);
  }
  return data;
}
