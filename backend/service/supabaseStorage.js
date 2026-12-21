import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { encryptFile, decryptFile } from './fileCrypto.js';

const supabaseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
const supabaseSecret = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
export const isSupabaseStorageConfigured = Boolean(supabaseUrl && supabaseSecret);

const buckets = Object.freeze({
  exam: process.env.SUPABASE_EXAM_BUCKET || 'proctr-exam-assets',
  submissions: process.env.SUPABASE_SUBMISSIONS_BUCKET || 'proctr-submissions',
  profiles: process.env.SUPABASE_PROFILE_BUCKET || 'proctr-profile-pictures',
  logs: process.env.SUPABASE_LOGS_BUCKET || 'proctr-logs',
});

// Exam papers, submissions and logs are encrypted before upload (see fileCrypto.js).
// Profile pictures are not sensitive and keep using Supabase signed URLs.
const ENCRYPTED_BUCKETS = new Set([buckets.exam, buckets.submissions, buckets.logs]);

export function isEncryptedBucket(bucket) {
  return ENCRYPTED_BUCKETS.has(bucket);
}

const client = isSupabaseStorageConfigured
  ? createClient(supabaseUrl, supabaseSecret, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

function storageError(message, status = 502) {
  return Object.assign(new Error(message), { status });
}

export function getStorageBuckets() {
  return buckets;
}

export function toStorageUri(bucket, objectPath) {
  if (!Object.values(buckets).includes(bucket) || typeof objectPath !== 'string' || !objectPath || objectPath.startsWith('/') ||
      objectPath.split('/').some(segment => !segment || segment === '.' || segment === '..')) {
    throw storageError('Invalid Supabase Storage location.', 400);
  }
  return `supabase://${bucket}/${objectPath}`;
}

export function parseStorageUri(value) {
  if (typeof value !== 'string') return null;
  const match = /^supabase:\/\/([^/]+)\/(.+)$/.exec(value);
  if (!match || !Object.values(buckets).includes(match[1])) return null;
  if (match[2].split('/').some(segment => !segment || segment === '.' || segment === '..')) return null;
  return { bucket: match[1], objectPath: match[2] };
}

function requireClient() {
  if (!client) throw storageError('Supabase file storage is not configured.', 503);
  return client;
}

export async function uploadStorageObject({ bucket, objectPath, buffer, contentType = 'application/octet-stream', upsert = false }) {
  if (!Buffer.isBuffer(buffer)) throw storageError('Invalid Supabase Storage upload.', 400);
  const encrypted = isEncryptedBucket(bucket);
  return uploadRawStorageObject({
    bucket, objectPath, upsert,
    buffer: encrypted ? encryptFile(buffer) : buffer,
    // Encrypted objects are opaque; the real type is restored when they are served.
    contentType: encrypted ? 'application/octet-stream' : contentType,
  });
}

/** Uploads bytes exactly as given (no encryption). Used by uploadStorageObject and migrations. */
export async function uploadRawStorageObject({ bucket, objectPath, buffer, contentType = 'application/octet-stream', upsert = false }) {
  const storage = requireClient();
  if (!Object.values(buckets).includes(bucket) || !Buffer.isBuffer(buffer)) throw storageError('Invalid Supabase Storage upload.', 400);
  const { error } = await storage.storage.from(bucket).upload(objectPath, buffer, {
    contentType: contentType || 'application/octet-stream', upsert,
  });
  if (error) throw storageError('Supabase Storage upload failed.');
  return toStorageUri(bucket, objectPath);
}

export async function uploadNewFile(file, { bucket, prefix }) {
  if (!file || !Buffer.isBuffer(file.buffer)) throw storageError('Uploaded file content is missing.', 400);
  const extension = (file.originalname?.match(/\.[A-Za-z0-9]{1,12}$/)?.[0] || '').toLowerCase();
  const objectPath = `${prefix}/${randomUUID()}${extension}`;
  return uploadStorageObject({ bucket, objectPath, buffer: file.buffer, contentType: file.mimetype || 'application/octet-stream' });
}

export async function signedStorageUrl(value, expiresIn = 300, download = false) {
  const storage = requireClient();
  const location = parseStorageUri(value);
  if (!location) throw storageError('Invalid Supabase Storage location.');
  const { data, error } = await storage.storage.from(location.bucket).createSignedUrl(location.objectPath, expiresIn, download ? { download: true } : undefined);
  if (error || !data?.signedUrl) throw storageError('Unable to create a temporary file link.');
  return data.signedUrl;
}

/** Reads and decrypts a stored file (older unencrypted files are returned as stored). */
export async function readStorageObject(value) {
  return decryptFile(await readRawStorageObject(value));
}

/** Reads the stored bytes without decrypting. */
export async function readRawStorageObject(value) {
  const storage = requireClient();
  const location = parseStorageUri(value);
  if (!location) throw storageError('Invalid Supabase Storage location.');
  const { data, error } = await storage.storage.from(location.bucket).download(location.objectPath);
  if (error || !data) throw storageError('Unable to retrieve a file from Supabase Storage.');
  return Buffer.from(await data.arrayBuffer());
}

export async function deleteStorageObject(value) {
  const storage = requireClient();
  const location = parseStorageUri(value);
  if (!location) return;
  const { error } = await storage.storage.from(location.bucket).remove([location.objectPath]);
  if (error) throw storageError('Unable to delete a file from Supabase Storage.');
}


/** Creates any missing PROCTR bucket as a private bucket. Safe to call on every start. */
export async function ensureStorageBuckets() {
  if (!client) return;
  const { data, error } = await client.storage.listBuckets();
  if (error) throw storageError('Unable to list Supabase Storage buckets.');
  const existing = new Set((data || []).map(bucket => bucket.name));
  for (const bucket of Object.values(buckets)) {
    if (existing.has(bucket)) continue;
    const { error: createError } = await client.storage.createBucket(bucket, { public: false });
    if (createError) throw storageError(`Unable to create Supabase Storage bucket "${bucket}".`);
    console.log(`[Storage] Created private Supabase bucket ${bucket}`);
  }
}
