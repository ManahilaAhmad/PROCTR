import dotenv from 'dotenv';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

// Load this backend's .env before initializing the DB and Storage clients.
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const [{ default: pool }, storage, submissionStorage] = await Promise.all([
  import('../db.js'),
  import('../service/supabaseStorage.js'),
  import('../service/submissionStorage.js'),
]);

const { isSupabaseStorageConfigured, getStorageBuckets, uploadStorageObject, toStorageUri, readStorageObject } = storage;
const { readSubmissionAsset } = submissionStorage;
const apply = process.argv.includes('--apply');
const timeoutMs = 60_000;
const fileReferences = [
  { table: 'exam_file', column: 'file_path', bucketKind: 'exam' },
  { table: 'question_paper', column: 'file_path', bucketKind: 'exam' },
  { table: 'rubric', column: 'file_path', bucketKind: 'exam' },
  { table: 'exam', column: 'starter_files_path', bucketKind: 'exam' },
  { table: 'exam', column: 'word_template_path', bucketKind: 'exam' },
  { table: 'users', column: 'profile_picture_url', bucketKind: 'profiles' },
];

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function cloudinaryUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === 'https:' && (
      host === 'res.cloudinary.com' || host.endsWith('.cloudinary.com') || host.endsWith('.cloudinary.net')
    );
  } catch {
    return false;
  }
}

function extensionFrom(value) {
  try {
    const extension = path.posix.extname(new URL(value).pathname).toLowerCase();
    return /^\.[a-z0-9]{1,12}$/.test(extension) ? extension : '';
  } catch {
    return '';
  }
}

function objectKey(prefix, identity, extension = '') {
  return `${prefix}/${sha256(Buffer.from(identity))}${extension}`;
}

async function getDirectAsset(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), redirect: 'follow' });
  if (!response.ok) throw new Error(`Cloudinary returned HTTP ${response.status} for a referenced file.`);
  return {
    buffer: Buffer.from(await response.arrayBuffer()),
    contentType: response.headers.get('content-type') || 'application/octet-stream',
  };
}

async function copyAndVerify(bucket, objectPath, buffer, contentType) {
  const uri = toStorageUri(bucket, objectPath);
  await uploadStorageObject({ bucket, objectPath, buffer, contentType, upsert: true });
  const copied = await readStorageObject(uri);
  if (copied.length !== buffer.length || sha256(copied) !== sha256(buffer)) {
    throw new Error('A copied Supabase object did not pass its size and SHA-256 verification.');
  }
  return uri;
}

async function collectReferences() {
  const records = [];
  for (const ref of fileReferences) {
    const { rows } = await pool.query(
      `SELECT DISTINCT ${ref.column} AS source FROM ${ref.table}
       WHERE ${ref.column} IS NOT NULL AND ${ref.column} ILIKE '%cloudinary%'`
    );
    for (const row of rows) {
      if (cloudinaryUrl(row.source)) records.push({ ...ref, source: row.source });
    }
  }
  return records;
}

function remapSubmissionAsset(asset, bucket, objectPath) {
  if (!asset) return asset;
  return {
    ...asset,
    public_id: null,
    bucket,
    object_path: objectPath,
    resource_type: 'raw',
    type: 'authenticated',
  };
}

async function copySubmission(submissionId, oldManifest, bucket) {
  const folder = `migrated/cloudinary/submission_${submissionId}`;
  const nextManifest = {
    ...oldManifest,
    provider: 'supabase',
    bucket,
    folder,
    submission_path: toStorageUri(bucket, folder),
    files: [],
    report: null,
  };
  let copiedCount = 0;

  async function copyAsset(asset, label) {
    if (!asset) return null;
    if (!Number.isSafeInteger(asset.file_size) || asset.file_size < 0) {
      throw new Error('A Cloudinary submission manifest has invalid file-size metadata.');
    }
    if (asset.file_size === 0 && asset.public_id === null) {
      return remapSubmissionAsset(asset, bucket, null);
    }
    const buffer = await readSubmissionAsset(asset);
    const suffix = path.posix.extname(String(asset.relative_path || label)).toLowerCase();
    const safeSuffix = /^\.[a-z0-9]{1,12}$/.test(suffix) ? suffix : '';
    const objectPath = objectKey(`${folder}/${label}`, String(asset.public_id), safeSuffix);
    await copyAndVerify(bucket, objectPath, buffer, 'application/octet-stream');
    copiedCount += 1;
    return remapSubmissionAsset(asset, bucket, objectPath);
  }

  for (let index = 0; index < (oldManifest.files || []).length; index += 1) {
    const asset = oldManifest.files[index];
    const label = `file_${index}`;
    nextManifest.files.push(await copyAsset(asset, label));
  }
  nextManifest.report = await copyAsset(oldManifest.report, 'report');
  return { manifest: nextManifest, copiedCount };
}

async function main() {
  if (apply && !isSupabaseStorageConfigured) {
    throw new Error('Supabase Storage is not configured in backend/.env.');
  }
  const buckets = getStorageBuckets();
  const refs = await collectReferences();
  const submissions = await pool.query(
    `SELECT submission_id, submission_manifest
     FROM student_submission
     WHERE submission_manifest->>'provider' = 'cloudinary'
     ORDER BY submission_id`
  );
  const uniqueDirectAssets = new Map();
  for (const ref of refs) {
    const bucket = buckets[ref.bucketKind];
    uniqueDirectAssets.set(`${bucket}\n${ref.source}`, { ...ref, bucket });
  }

  console.log(`Cloudinary file references found: ${refs.length}`);
  console.log(`Unique referenced Cloudinary files to copy: ${uniqueDirectAssets.size}`);
  console.log(`Cloudinary submission manifests found: ${submissions.rowCount}`);
  console.log(apply
    ? 'Mode: COPY, VERIFY, THEN UPDATE database references.'
    : 'Mode: DRY RUN only. No files or database rows were changed.');
  if (!apply) return;

  const uriByReference = new Map();
  let directIndex = 0;
  for (const [key, asset] of uniqueDirectAssets) {
    directIndex += 1;
    console.log(`Copying and verifying referenced file ${directIndex}/${uniqueDirectAssets.size}...`);
    const { buffer, contentType } = await getDirectAsset(asset.source);
    const objectPath = objectKey('migrated/cloudinary-referenced', key, extensionFrom(asset.source));
    const uri = await copyAndVerify(asset.bucket, objectPath, buffer, contentType);
    uriByReference.set(key, uri);
  }

  const migratedSubmissions = [];
  for (let index = 0; index < submissions.rows.length; index += 1) {
    const row = submissions.rows[index];
    console.log(`Copying and verifying submission manifest ${index + 1}/${submissions.rowCount}...`);
    const result = await copySubmission(row.submission_id, row.submission_manifest, buckets.submissions);
    migratedSubmissions.push({ submissionId: row.submission_id, ...result });
  }

  console.log('All file copies passed verification; updating database references in one transaction...');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const ref of refs) {
      const uri = uriByReference.get(`${buckets[ref.bucketKind]}\n${ref.source}`);
      const result = await client.query(
        `UPDATE ${ref.table} SET ${ref.column}=$1 WHERE ${ref.column}=$2`,
        [uri, ref.source]
      );
      if (result.rowCount < 1) throw new Error('A file reference changed during migration; database updates were rolled back.');
    }
    for (const row of migratedSubmissions) {
      const result = await client.query(
        `UPDATE student_submission
         SET submission_manifest=$1::jsonb, submission_path=$2
         WHERE submission_id=$3 AND submission_manifest->>'provider'='cloudinary'`,
        [JSON.stringify(row.manifest), row.manifest.submission_path, row.submissionId]
      );
      if (result.rowCount !== 1) throw new Error('A submission changed during migration; database updates were rolled back.');
    }
    await client.query('COMMIT');
    console.log('Database reference transaction committed.');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }

  const manifestAssets = migratedSubmissions.reduce((sum, row) => sum + row.copiedCount, 0);
  console.log(`Verified and copied ${uniqueDirectAssets.size} unique direct Cloudinary files.`);
  console.log(`Verified and copied ${manifestAssets} non-empty submission/report files.`);
  console.log(`Updated ${refs.length} direct database references and ${migratedSubmissions.length} submission manifests.`);
  console.log('Cloudinary source files were not deleted.');
}

main()
  .catch(error => {
    console.error(`Cloudinary-to-Supabase migration stopped: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
