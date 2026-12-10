import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
const supabaseSecret = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
export const isSupabaseStorageConfigured = Boolean(supabaseUrl && supabaseSecret);

const buckets = Object.freeze({
  exam: process.env.SUPABASE_EXAM_BUCKET || 'proctr-exam-assets',
  submissions: process.env.SUPABASE_SUBMISSIONS_BUCKET || 'proctr-submissions',
  profiles: process.env.SUPABASE_PROFILE_BUCKET || 'proctr-profile-pictures',
});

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

export async function readStorageObject(value) {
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

