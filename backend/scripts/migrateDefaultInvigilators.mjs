import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pool from '../db.js';

const currentFile = fileURLToPath(import.meta.url);
const migrationPath = path.join(
  path.dirname(currentFile),
  '..',
  '..',
  'Database',
  'migrations',
  '005_default_course_invigilator.sql'
);

try {
  const sql = await readFile(migrationPath, 'utf8');
  await pool.query(sql);
  console.log('Default course-invigilator migration completed successfully.');
} catch (error) {
  console.error('Default course-invigilator migration failed:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
