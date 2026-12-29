// Regression tests for how PROCTR follows cheating-detection runs (cheatingDetection/jobTracker.js).
// Fake database and fake service, passed in directly; no network, no real data.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createJobTracker } from '../cheatingDetection/jobTracker.js';

function fakeDb(row) {
  const notifications = [];
  const db = {
    row, notifications,
    async query(sql, params = []) {
      const text = sql.replace(/\s+/g, ' ');
      if (/SET detection_job_id=\$2, detection_finished_at=NULL/.test(text)) {
        Object.assign(row, { detection_job_id: params[1], detection_finished_at: null, detection_requested_by: params[2], last_error: null });
        return { rowCount: 1, rows: [] };
      }
      if (/SET detection_finished_at=NOW\(\), last_error=\$3/.test(text)) {
        if (row.detection_job_id !== params[1] || row.detection_finished_at) return { rowCount: 0, rows: [] };
        Object.assign(row, { detection_finished_at: new Date(), last_error: params[2] });
        return { rowCount: 1, rows: [{ exam_id: params[0] }] };
      }
      if (/^ ?UPDATE cheating_detection_exam SET last_error=\$2/.test(text)) { row.last_error = params[1]; return { rowCount: 1, rows: [] }; }
      if (/SELECT service_exam_id, detection_job_id, detection_finished_at/.test(text)) return { rows: [row] };
      if (/FROM cheating_detection_exam cde/.test(text)) {
        return { rows: [{ detection_requested_by: row.detection_requested_by, service_exam_id: row.service_exam_id, teacher_user_id: 700, course_code: 'CS1', exam_type: 'LabFinal' }] };
      }
      if (/INSERT INTO user_notification/.test(text)) { notifications.push({ userId: params[0], title: params[1], message: params[2] }); return { rowCount: 1, rows: [] }; }
      if (/WHERE detection_job_id IS NOT NULL AND detection_finished_at IS NULL/.test(text)) {
        return { rows: row.detection_job_id && !row.detection_finished_at ? [{ exam_id: 1 }] : [] };
      }
      throw new Error(`unexpected SQL in test: ${text.slice(0, 80)}`);
    },
  };
  return db;
}

function fakeService({ start, jobs = [] }) {
  const calls = [];
  const service = async (path, options = {}) => {
    calls.push(`${options.method || 'GET'} ${path}`);
    if (path.endsWith('/detection/start')) return start;
    if (path.endsWith('/detection/jobs')) return service.jobs;
    if (path.endsWith('/results/overall')) return [{ overall_similarity_pct: 87 }, { overall_similarity_pct: 10 }];
    throw new Error(`unexpected path ${path}`);
  };
  service.jobs = jobs;
  service.calls = calls;
  return service;
}

const baseRow = () => ({ exam_id: 1, service_exam_id: 'exam_abc', detection_job_id: null, detection_finished_at: null, detection_requested_by: null, last_error: null });
const job = (id, status, extra = {}) => ({ id, status, error_details: null, ...extra });

test('a new run is tracked; it is notified exactly once, only when it has finished', async () => {
  const db = fakeDb(baseRow());
  const service = fakeService({ start: { started: true, job: job('job_1', 'QUEUED') } });
  const tracker = createJobTracker({ db, service });

  assert.equal(await tracker.startDetectionJob(1, 700), 'started');
  assert.equal(db.row.detection_job_id, 'job_1');
  assert.equal(service.calls.filter(c => c.includes('/detection/start')).length, 1);

  service.jobs = [job('job_1', 'RUNNING')];
  assert.equal((await tracker.checkDetectionJob(1)).pending, true);
  assert.equal(db.notifications.length, 0, 'no notification while running');

  service.jobs = [job('job_1', 'SUCCEEDED')];
  assert.equal((await tracker.checkDetectionJob(1)).pending, false);
  assert.equal(db.notifications.length, 1);
  assert.match(db.notifications[0].title, /finished/);
  assert.match(db.notifications[0].message, /2 student pair\(s\), 1 of them at 40%/);

  await tracker.checkDetectionJob(1);
  await tracker.checkDetectionJob(1);
  assert.equal(db.notifications.length, 1, 'never notified twice');
});

test('a long run is followed with short requests, whatever its length (no request is held open)', async () => {
  const db = fakeDb(baseRow());
  const service = fakeService({ start: { started: true, job: job('job_long', 'QUEUED') } });
  const tracker = createJobTracker({ db, service });
  await tracker.startDetectionJob(1, 700);
  service.jobs = [job('job_long', 'RUNNING')];
  for (let poll = 0; poll < 40; poll += 1) assert.equal((await tracker.checkDetectionJob(1)).pending, true); // e.g. 10 minutes at 15 s
  service.jobs = [job('job_long', 'SUCCEEDED')];
  await tracker.checkDetectionJob(1);
  assert.equal(db.notifications.length, 1);
  assert.equal(db.row.last_error, null, 'a slow but successful run is not reported as failed');
});

test('re-running with no new submissions sends no notification and does not track a job', async () => {
  const db = fakeDb({ ...baseRow(), detection_job_id: 'job_1', detection_finished_at: new Date('2026-01-01') });
  const service = fakeService({ start: { started: false, job: job('job_1', 'SUCCEEDED') } });
  const tracker = createJobTracker({ db, service });
  assert.equal(await tracker.startDetectionJob(1, 700), 'already_done');
  await tracker.checkDetectionJob(1);
  assert.equal(db.notifications.length, 0);
  assert.ok(db.row.detection_finished_at, 'the finished run stays finished');
});

test('a failed run records the error and notifies once; the next successful run clears it', async () => {
  const db = fakeDb(baseRow());
  const service = fakeService({ start: { started: true, job: job('job_f', 'QUEUED') } });
  const tracker = createJobTracker({ db, service });
  await tracker.startDetectionJob(1, 700);
  service.jobs = [job('job_f', 'FAILED', { error_details: 'MOSS server unreachable' })];
  await tracker.checkDetectionJob(1);
  assert.equal(db.row.last_error, 'MOSS server unreachable');
  assert.match(db.notifications[0].title, /failed/);

  // The teacher runs again: the stale error is cleared as soon as the new run starts…
  service.jobs = [];
  const retry = fakeService({ start: { started: true, job: job('job_f', 'QUEUED') } });
  retry.jobs = [job('job_f', 'RUNNING')];
  const tracker2 = createJobTracker({ db, service: retry });
  await tracker2.startDetectionJob(1, 700);
  assert.equal(db.row.last_error, null, 'stale error cleared when the new run starts');
  // …and stays cleared when it succeeds.
  retry.jobs = [job('job_f', 'SUCCEEDED')];
  await tracker2.checkDetectionJob(1);
  assert.equal(db.row.last_error, null);
  assert.equal(db.notifications.length, 2);
  assert.match(db.notifications[1].title, /finished/);
});

test('a job the service no longer knows is closed with an explanation (not left pending forever)', async () => {
  const db = fakeDb({ ...baseRow(), detection_job_id: 'job_gone' });
  const service = fakeService({ start: null, jobs: [] });
  const tracker = createJobTracker({ db, service });
  assert.equal((await tracker.checkDetectionJob(1)).pending, false);
  assert.match(db.row.last_error, /no longer known/);
  assert.equal(db.notifications.length, 1);
});

test('the completion notification counts only pairs from the latest run, not history', async () => {
  const db = fakeDb(baseRow());
  const service = fakeService({ start: { started: true, job: job('job_h', 'QUEUED') } });
  const results = [{ overall_similarity_pct: 90, is_current: true }, { overall_similarity_pct: 95, is_current: false }];
  const tracker = createJobTracker({ db, service: async (path, options) => (path.endsWith('/results/overall') ? results : service(path, options)) });
  await tracker.startDetectionJob(1, 700);
  service.jobs = [job('job_h', 'SUCCEEDED')];
  await tracker.checkDetectionJob(1);
  assert.match(db.notifications[0].message, /in 1 student pair\(s\), 1 of them at 40%/);
});
