import pool from '../db.js';
import { getStorageBuckets, isSupabaseStorageConfigured, uploadStorageObject } from './supabaseStorage.js';

// Copies proctoring and security logs into the private, encrypted Supabase logs bucket.
// The database keeps the live rows; the bucket keeps an archive of every change, in
// files of up to BATCH_ROWS rows: <log>/<yyyy>/<mm>/<dd>/<from>_<to>.json
// Each log has a watermark (archived_until), so each run only exports new or changed rows.

const BATCH_ROWS = 5000;
const SETTLE_SECONDS = 5; // leave very recent rows for the next run, in case they are still being written
const LOCK_KEY = 'proctr-log-archive';

const LOGS = [
  { name: 'security-audit', table: 'security_audit_log', time: 'created_at', order: 'audit_id' },
  { name: 'hard-violations', table: 'hard_violations_log', time: 'created_at', order: 'violation_id' },
  // Desktop violations are updated in place (repeats, closing), so changed rows are exported again.
  { name: 'desktop-violations', table: 'desktop_violation_log', time: 'GREATEST(detected_at, last_detected_at, closed_at)', order: 'violation_id' },
];

async function ensureStateTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS log_archive_state (
      log_name VARCHAR(60) PRIMARY KEY,
      archived_until TIMESTAMPTZ NOT NULL,
      last_file TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

const stamp = value => String(value).replace(/[^0-9]/g, '').slice(0, 20);

async function archiveLog(log) {
  const state = await pool.query("SELECT to_char(archived_until, 'YYYY-MM-DD HH24:MI:SS.US') AS archived_until FROM log_archive_state WHERE log_name=$1", [log.name]);
  // Kept as text: a JavaScript Date would drop the microseconds and re-export the last row.
  let cursor = state.rows[0]?.archived_until || '1970-01-01 00:00:00';
  let exported = 0;
  for (;;) {
    const { rows } = await pool.query(`
      SELECT row_to_json(t) AS row, (${log.time})::text AS archived_at FROM ${log.table} t
      WHERE ${log.time} > $1 AND ${log.time} <= NOW() - INTERVAL '${SETTLE_SECONDS} seconds'
      ORDER BY ${log.time}, ${log.order} LIMIT ${BATCH_ROWS}
    `, [cursor]);
    if (!rows.length) return exported;

    const from = rows[0].archived_at;
    const to = rows[rows.length - 1].archived_at;
    const day = String(to).slice(0, 10).split('-');
    const objectPath = `${log.name}/${day[0]}/${day[1]}/${day[2]}/${stamp(from)}_${stamp(to)}.json`;
    const document = { log: log.name, source_table: log.table, exported_at: new Date().toISOString(), from, to, count: rows.length, rows: rows.map(r => r.row) };
    await uploadStorageObject({
      bucket: getStorageBuckets().logs, objectPath, upsert: true,
      buffer: Buffer.from(JSON.stringify(document)), contentType: 'application/json',
    });
    await pool.query(`
      INSERT INTO log_archive_state (log_name, archived_until, last_file, updated_at) VALUES ($1,$2,$3,NOW())
      ON CONFLICT (log_name) DO UPDATE SET archived_until=EXCLUDED.archived_until, last_file=EXCLUDED.last_file, updated_at=NOW()
    `, [log.name, to, objectPath]);
    cursor = to;
    exported += rows.length;
    if (rows.length < BATCH_ROWS) return exported;
  }
}

/** Archives all logs once. Returns { log name: rows exported }. Skips if another backend is archiving. */
export async function archiveLogsNow() {
  if (!isSupabaseStorageConfigured) return { skipped: 'Supabase Storage is not configured.' };
  await ensureStateTable();
  const lock = await pool.connect();
  try {
    const { rows } = await lock.query('SELECT pg_try_advisory_lock(hashtext($1)) AS ok', [LOCK_KEY]);
    if (!rows[0].ok) return { skipped: 'Another PROCTR backend is archiving logs.' };
    const result = {};
    try {
      for (const log of LOGS) {
        try { result[log.name] = await archiveLog(log); }
        catch (error) { result[log.name] = `failed: ${error.message}`; }
      }
    } finally {
      await lock.query('SELECT pg_advisory_unlock(hashtext($1))', [LOCK_KEY]).catch(() => {});
    }
    return result;
  } finally { lock.release(); }
}

/** Runs the archive a minute after start-up, then every LOG_ARCHIVE_INTERVAL_MINUTES (default 60). */
export function startLogArchiver() {
  if (!isSupabaseStorageConfigured || process.env.LOG_ARCHIVE_INTERVAL_MINUTES === '0') return;
  const minutes = Math.max(5, Number(process.env.LOG_ARCHIVE_INTERVAL_MINUTES) || 60);
  const run = () => archiveLogsNow()
    .then(result => {
      const total = Object.values(result).filter(Number.isInteger).reduce((a, b) => a + b, 0);
      if (total || Object.values(result).some(v => typeof v === 'string')) console.log('[Logs] Archived to Supabase Storage:', JSON.stringify(result));
    })
    .catch(error => console.warn('[Logs] Archive run failed:', error.message));
  setTimeout(run, 60_000).unref();
  setInterval(run, minutes * 60_000).unref();
}
