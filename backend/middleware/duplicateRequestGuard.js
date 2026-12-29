import crypto from 'node:crypto';

// Double-click protection for the whole API. While a create/update/delete request is
// being processed, an identical one (same user, method, path and body) is refused with
// 409 instead of being processed a second time. Once the first finishes, the same request
// is accepted again, so deliberate repeats still work.

// Sensor/violation streams legitimately repeat identical requests; the submission upload
// has its own idempotency (request_id receipts) and retry queue.
const EXEMPT_PATHS = [
  '/api/desktop/violation',
  '/api/proctoring/event',
  '/api/proctoring/evaluate-fuzzy',
  '/api/network/validate',
  '/api/submission/upload',
];
const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const MAX_HOLD_MS = 10 * 60 * 1000; // never block a request for longer than this, even if one hangs

const inFlight = new Map();

function requesterKey(req) {
  const auth = req.get('authorization') || '';
  const cookie = req.get('cookie') || '';
  // Hash so tokens never sit in memory as plain keys; fall back to IP for anonymous requests (e.g. login).
  return crypto.createHash('sha256').update(auth || cookie || `ip:${req.ip}`).digest('base64url');
}

function bodyKey(req) {
  const type = (req.get('content-type') || '').toLowerCase();
  // Multipart bodies are not parsed yet here and carry a random boundary, so use their size.
  if (type.startsWith('multipart/')) return `multipart:${req.get('content-length') || ''}`;
  if (req.body && typeof req.body === 'object' && Object.keys(req.body).length) {
    return crypto.createHash('sha256').update(JSON.stringify(req.body)).digest('base64url');
  }
  return 'empty';
}

export function duplicateRequestGuard(req, res, next) {
  if (!MUTATING.has(req.method) || EXEMPT_PATHS.some(path => req.path === path || req.path.startsWith(`${path}/`))) return next();

  const key = `${requesterKey(req)}|${req.method}|${req.originalUrl}|${bodyKey(req)}`;
  const startedAt = inFlight.get(key);
  if (startedAt && Date.now() - startedAt < MAX_HOLD_MS) {
    return res.status(409).json({
      status: 'error',
      code: 'DUPLICATE_REQUEST',
      message: 'This action is already being processed. Please wait for it to finish.',
    });
  }

  inFlight.set(key, Date.now());
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    inFlight.delete(key);
  };
  res.once('finish', release);
  res.once('close', release);
  next();
}
