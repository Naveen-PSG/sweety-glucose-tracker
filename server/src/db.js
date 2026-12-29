import pg from 'pg';
import { config } from './config.js';

// Return DATE columns as 'YYYY-MM-DD' text. By default pg converts them to
// JavaScript Date objects, which can move the date by a day.
const DATE_TYPE = 1082;
pg.types.setTypeParser(DATE_TYPE, (value) => value);

export const pool = new pg.Pool({ connectionString: config.databaseUrl });

// Without this, losing an idle connection would stop the whole server.
// The pool opens a new connection for the next query.
pool.on('error', (err) => console.error('Lost a database connection:', err.message));

export function query(text, params) {
  return pool.query(text, params);
}
