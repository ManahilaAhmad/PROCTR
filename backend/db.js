import pg from "pg";
import dotenv from "dotenv";
import { fileURLToPath } from 'url';

dotenv.config({ path: fileURLToPath(new URL('.env', import.meta.url)) });

const { Pool } = pg;

const useSsl = process.env.DATABASE_URL?.includes('neon.tech') || process.env.DATABASE_URL?.includes('sslmode=require') || process.env.PG_SSL === 'true';

// The hosted database is far away, so opening a connection takes seconds and
// sometimes fails. Keep connections open longer and give the handshake time.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 20000, // Supabase over the internet can be slow to accept a connection
  // Keep idle connections alive so network devices and the Supabase pooler don't drop them silently.
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000,
});

// Without this, a dropped idle connection in the pool can crash the whole
// process instead of just failing the one request that was using it.
pool.on("error", (err) => {
  console.error("Unexpected error on idle Postgres client:", err.message);
});

// ── Riding out short network drops ──────────────────────────────────────
// The database is reached over the internet (Supabase). On a flaky Wi-Fi a connection can
// fail to open, or a pooled connection can turn out to be dead. Those are retried a few
// times so a brief drop doesn't fail a login or a page. Safe by design:
// - opening a connection is retried (no query has been sent yet), and
// - a query is re-sent only if it is read-only (SELECT), so nothing can be written twice.

const TRANSIENT_CODES = new Set(['ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN', 'EPIPE', 'ENETUNREACH', 'EHOSTUNREACH', '57P01', '08000', '08003', '08006']);
const TRANSIENT_MESSAGE = /Connection terminated|connection timeout|timeout exceeded when trying to connect|socket disconnected|Client has encountered a connection error|ECONNRESET/i;
const RETRY_DELAYS_MS = [500, 1500, 3000];

export function isTransientDbError(error) {
  return Boolean(error) && (TRANSIENT_CODES.has(error.code) || TRANSIENT_MESSAGE.test(String(error.message || '')));
}

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const rawConnect = pool.connect.bind(pool);

// A connection that is checked out (in use, e.g. holding a lock or a transaction) reports
// a network drop as an 'error' event. With no listener, Node stops the whole backend.
// Listen on every connection handed out: the task using it gets the error from its next
// query instead, and the broken connection is discarded when released.
function guardClient(client) {
  if (!client.__proctrErrorGuard) {
    client.__proctrErrorGuard = true;
    client.on('error', error => {
      console.warn('[Database] A connection in use was dropped:', error.message);
    });
  }
  return client;
}

pool.connect = function connectWithRetry(callback) {
  if (typeof callback === 'function') {
    return rawConnect((error, client, release) => callback(error, client && guardClient(client), release));
  }
  return (async () => {
    for (let attempt = 0; ; attempt += 1) {
      try {
        return guardClient(await rawConnect());
      } catch (error) {
        if (!isTransientDbError(error) || attempt >= RETRY_DELAYS_MS.length) throw error;
        await wait(RETRY_DELAYS_MS[attempt]);
      }
    }
  })();
};

function isReadOnly(queryTextOrConfig) {
  const text = typeof queryTextOrConfig === 'string' ? queryTextOrConfig : queryTextOrConfig?.text;
  return /^\s*(SELECT|WITH)\b/i.test(String(text || '')) && !/\b(INSERT|UPDATE|DELETE|MERGE|FOR\s+UPDATE|FOR\s+SHARE|nextval)\b/i.test(String(text || ''));
}

pool.query = function queryWithRetry(...args) {
  if (typeof args[args.length - 1] === 'function') return pg.Pool.prototype.query.apply(pool, args);
  return (async () => {
    const retries = isReadOnly(args[0]) ? RETRY_DELAYS_MS.length : 0;
    for (let attempt = 0; ; attempt += 1) {
      const client = await pool.connect();
      try {
        const result = await client.query(...args);
        client.release();
        return result;
      } catch (error) {
        const transient = isTransientDbError(error);
        client.release(transient); // a broken connection is discarded, not reused
        if (!transient || attempt >= retries) throw error;
        await wait(RETRY_DELAYS_MS[attempt]);
      }
    }
  })();
};

export default pool;
