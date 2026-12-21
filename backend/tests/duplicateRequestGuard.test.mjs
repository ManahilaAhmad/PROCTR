import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { duplicateRequestGuard } from '../middleware/duplicateRequestGuard.js';

function request({ method = 'POST', path = '/api/exams/1/thing', body = { a: 1 }, auth = 'Bearer user-1', type = 'application/json' } = {}) {
  const headers = { authorization: auth, 'content-type': type };
  return { method, path, originalUrl: path, body, ip: '127.0.0.1', get: name => headers[name.toLowerCase()] };
}

function response() {
  const res = new EventEmitter();
  res.statusCode = 200;
  res.status = code => { res.statusCode = code; return res; };
  res.json = payload => { res.payload = payload; return res; };
  return res;
}

function run(req) {
  const res = response();
  let passed = false;
  duplicateRequestGuard(req, res, () => { passed = true; });
  return { res, passed };
}

test('a second identical request while the first runs is refused with 409', () => {
  const first = run(request());
  const second = run(request());
  assert.equal(first.passed, true);
  assert.equal(second.passed, false);
  assert.equal(second.res.statusCode, 409);
  assert.equal(second.res.payload.code, 'DUPLICATE_REQUEST');
  first.res.emit('finish');
});

test('the same request is accepted again once the first has finished', () => {
  const first = run(request({ path: '/api/x/again' }));
  first.res.emit('finish');
  assert.equal(run(request({ path: '/api/x/again' })).passed, true);
});

test('different users, bodies, paths and reads are not blocked', () => {
  const first = run(request({ path: '/api/x/distinct' }));
  assert.equal(run(request({ path: '/api/x/distinct', auth: 'Bearer user-2' })).passed, true);
  assert.equal(run(request({ path: '/api/x/distinct', body: { a: 2 } })).passed, true);
  assert.equal(run(request({ path: '/api/x/other' })).passed, true);
  assert.equal(run(request({ path: '/api/x/distinct', method: 'GET' })).passed, true);
  first.res.emit('close');
});

test('sensor streams and the idempotent submission upload are exempt', () => {
  for (const path of ['/api/desktop/violation', '/api/proctoring/event', '/api/submission/upload']) {
    const first = run(request({ path }));
    assert.equal(run(request({ path })).passed, true, path);
    first.res.emit('finish');
  }
});
