// One-time migration: encrypts exam files and submissions already in Supabase Storage,
// and moves question papers still on the local disk (backend/uploads) into Supabase.
//
//   node scripts/encryptStoredFiles.mjs           # dry run: only reports what it would do
//   node scripts/encryptStoredFiles.mjs --apply   # does it
//
// Files are rewritten in place under the same path, and each one is read back and
// checked against the original before moving on. Safe to run more than once.
// Every backend sharing this Supabase project then needs the same FILE_ENCRYPTION_KEY.

import 'dotenv/config';
import { createHash, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pool from '../db.js';
import { encryptFile, fileEncryptionEnabled, isEncrypted } from '../service/fileCrypto.js';
import {
  getStorageBuckets, isSupabaseStorageConfigured, parseStorageUri, readRawStorageObject,
  readStorageObject, toStorageUri, uploadRawStorageObject, uploadStorageObject,
} from '../service/supabaseStorage.js';

const apply = process.argv.includes('--apply');
const uploadsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'uploads');
const sha = buffer => createHash('sha256').update(buffer).digest('hex');

if (!isSupabaseStorageConfigured) throw new Error('SUPABASE_URL and SUPABASE_SECRET_KEY must be set.');
if (!fileEncryptionEnabled()) throw new Error('FILE_ENCRYPTION_KEY must be set.');

const report = { encrypted: 0, already_encrypted: 0, local_papers_moved: 0, missing: [], failed: [] };

async function encryptInPlace(uri) {
  const location = parseStorageUri(uri);
  if (!location) return;
  let stored;
  try { stored = await readRawStorageObject(uri); } catch { report.missing.push(uri); return; }
  if (isEncrypted(stored)) { report.already_encrypted += 1; return; }
  if (!apply) { report.encrypted += 1; return; }
  try {
    await uploadRawStorageObject({ bucket: location.bucket, objectPath: location.objectPath, buffer: encryptFile(stored), upsert: true });
    const check = await readStorageObject(uri);
    if (sha(check) !== sha(stored)) throw new Error('read-back check failed');
    report.encrypted += 1;
  } catch (error) {
    // Put the original back if the encrypted copy could not be verified.
    await uploadRawStorageObject({ bucket: location.bucket, objectPath: location.objectPath, buffer: stored, upsert: true }).catch(() => {});
    report.failed.push(`${uri}: ${error.message}`);
  }
}

// 1. Exam papers, rubrics, starter code and templates already in Supabase.
const examFiles = await pool.query(`
  SELECT file_path AS uri FROM exam_file WHERE file_path LIKE 'supabase://%'
  UNION SELECT file_path FROM question_paper WHERE file_path LIKE 'supabase://%'
  UNION SELECT file_path FROM rubric WHERE file_path LIKE 'supabase://%'
  UNION SELECT starter_files_path FROM exam WHERE starter_files_path LIKE 'supabase://%'
  UNION SELECT word_template_path FROM exam WHERE word_template_path LIKE 'supabase://%'
`);
for (const { uri } of examFiles.rows) await encryptInPlace(uri);

// 2. Student submissions and their security log reports.
const submissions = await pool.query(`SELECT submission_manifest AS m FROM student_submission WHERE submission_manifest->>'provider'='supabase'`);
for (const { m } of submissions.rows) {
  for (const asset of [...(m.files || []), m.report].filter(item => item?.object_path)) {
    await encryptInPlace(toStorageUri(asset.bucket || m.bucket, asset.object_path));
  }
}

// 3. Question papers still on the local disk.
const localPapers = await pool.query(`SELECT question_paper_id AS paper_id, exam_id, file_path FROM question_paper WHERE file_path NOT LIKE 'supabase://%' AND file_path NOT LIKE 'http%'`);
for (const paper of localPapers.rows) {
  const name = path.basename(paper.file_path);
  let buffer;
  try { buffer = await readFile(path.join(uploadsDir, name)); } catch { report.missing.push(`local ${paper.file_path} (question_paper ${paper.paper_id})`); continue; }
  if (!apply) { report.local_papers_moved += 1; continue; }
  try {
    const bucket = getStorageBuckets().exam;
    const objectPath = `exams/${paper.exam_id}/question_paper/${randomUUID()}${path.extname(name).toLowerCase()}`;
    await uploadStorageObject({ bucket, objectPath, buffer, upsert: false });
    const uri = toStorageUri(bucket, objectPath);
    if (sha(await readStorageObject(uri)) !== sha(buffer)) throw new Error('read-back check failed');
    await pool.query('UPDATE question_paper SET file_path=$1 WHERE question_paper_id=$2', [uri, paper.paper_id]);
    report.local_papers_moved += 1;
  } catch (error) {
    report.failed.push(`local ${paper.file_path}: ${error.message}`);
  }
}

console.log(apply ? 'Done.' : 'Dry run (nothing changed). Run with --apply to do it.');
console.log(JSON.stringify(report, null, 2));
await pool.end();
