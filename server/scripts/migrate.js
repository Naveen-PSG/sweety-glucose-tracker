import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { pool, query } from '../src/db.js';

const schemaPath = fileURLToPath(new URL('../src/schema.sql', import.meta.url));

export async function migrate() {
  const sql = await readFile(schemaPath, 'utf8');
  await query(sql);
}

// Only runs when started with "npm run migrate", not when imported.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await migrate();
  await pool.end();
  console.log('Database tables are ready.');
}
