import { migrate } from '../scripts/migrate.js';
import { query } from '../src/db.js';

export async function resetDb() {
  await migrate();
  await query('TRUNCATE users, readings RESTART IDENTITY CASCADE');
}
