import pg from 'pg';
import { config } from './config.js';

// Return DATE columns as 'YYYY-MM-DD' text. By default pg converts them to
// JavaScript Date objects, which can move the date by a day.
const DATE_TYPE = 1082;
pg.types.setTypeParser(DATE_TYPE, (value) => value);

export const pool = new pg.Pool({ connectionString: config.databaseUrl });

export function query(text, params) {
  return pool.query(text, params);
}
