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
  '006_materialize_timetable_invigilators.sql'
);

try {
  await pool.query(await readFile(migrationPath, 'utf8'));
  console.log('Timetable invigilator migration completed successfully.');
} catch (error) {
  console.error('Timetable invigilator migration failed:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
