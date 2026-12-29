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
  idleTimeoutMillis: 5 * 60 * 1000,
  connectionTimeoutMillis: 20000,
  keepAlive: true,
});

// Without this, a dropped idle connection in the pool can crash the whole
// process instead of just failing the one request that was using it.
pool.on("error", (err) => {
  console.error("Unexpected error on idle Postgres client:", err.message);
});

const CONNECTION_ERROR = /Connection terminated|connection timeout|timeout exceeded when trying to connect|socket disconnected|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EPIPE|ENOTFOUND|EAI_AGAIN/i;
const MAX_ATTEMPTS = 3;

export function isConnectionError(error) {
  return CONNECTION_ERROR.test(String(error?.message || '')) || CONNECTION_ERROR.test(String(error?.code || ''));
}

function isReadOnly(args) {
  const text = typeof args[0] === 'string' ? args[0] : args[0]?.text;
  return /^\s*select\b/i.test(String(text || ''));
}

// pool.query, but a dropped connection gets retried instead of failing the
// request. A failure while connecting is always safe to retry because nothing
// was sent; a failure during a query is retried only for SELECTs, so a write
// is never applied twice. Transactions use pool.connect() and are unaffected.
const originalQuery = pool.query.bind(pool);
pool.query = function queryWithRetry(...args) {
  if (typeof args[args.length - 1] === 'function') return originalQuery(...args);
  return (async () => {
    for (let attempt = 1; ; attempt++) {
      let client;
      try {
        client = await pool.connect();
      } catch (error) {
        if (attempt < MAX_ATTEMPTS && isConnectionError(error)) continue;
        throw error;
      }
      try {
        const result = await client.query(...args);
        client.release();
        return result;
      } catch (error) {
        const dropped = isConnectionError(error);
        client.release(dropped ? error : undefined);
        if (dropped && attempt < MAX_ATTEMPTS && isReadOnly(args)) continue;
        throw error;
      }
    }
  })();
};

export default pool;
