import { Router } from 'express';
import { requireAuth } from '../auth.js';
import { config } from '../config.js';
import { todayIn } from '../dates.js';
import { query } from '../db.js';
import { HttpError } from '../errors.js';
import { SLOTS, validateDate, validatePaging, validateReading } from '../validation.js';

const MAX_READINGS_PER_DAY = 4;
const MAX_ID = 2147483647; // largest PostgreSQL INTEGER
const COLUMNS = 'id, reading_date AS date, slot, value_mg_dl AS value';

const notFound = () => new HttpError(404, 'Reading not found.');

function duplicateSlot(slot) {
  const article = slot === 'morning_fasting' ? 'a' : 'an';
  const message = `You already have ${article} ${SLOTS[slot]} reading for this date.`;
  return new HttpError(409, message, 'slot');
}

function parseId(text) {
  const id = Number(text);
  if (!Number.isInteger(id) || id < 1 || id > MAX_ID) throw notFound();
  return id;
}

const IN_RANGE = `user_id = $1
  AND ($2::date IS NULL OR reading_date >= $2)
  AND ($3::date IS NULL OR reading_date <= $3)`;

// Returns the user's readings, newest day first. The dates are optional, and
// so are limit and offset: in PostgreSQL, LIMIT NULL means no limit.
export async function findReadings(userId, { from, to, limit, offset } = {}) {
  const { rows } = await query(
    `SELECT ${COLUMNS} FROM readings
     WHERE ${IN_RANGE}
     ORDER BY reading_date DESC, array_position($4::text[], slot)
     LIMIT $5 OFFSET $6`,
    [userId, from, to, Object.keys(SLOTS), limit, offset],
  );
  return rows;
}

async function countReadings(userId, { from, to }) {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS total FROM readings WHERE ${IN_RANGE}`,
    [userId, from, to],
  );
  return rows[0].total;
}

// When editing, ignoreId is the reading being edited, so it does not clash with itself.
async function checkDailyRules(userId, { date, slot }, ignoreId = null) {
  const { rows } = await query(
    `SELECT slot FROM readings
     WHERE user_id = $1 AND reading_date = $2 AND ($3::int IS NULL OR id <> $3)`,
    [userId, date, ignoreId],
  );

  // Check the limit first. On a full day every slot is taken, so checking the
  // slot first would mean the limit message is never shown.
  if (rows.length >= MAX_READINGS_PER_DAY) {
    throw new HttpError(409, `You can add only ${MAX_READINGS_PER_DAY} readings per day.`);
  }
  if (rows.some((row) => row.slot === slot)) throw duplicateSlot(slot);
}

// Two requests can pass checkDailyRules at the same moment. The database's
// unique constraint stops the second one, and this gives it the usual message.
async function saveReading(slot, sql, params) {
  try {
    const { rows } = await query(sql, params);
    return rows[0];
  } catch (err) {
    if (err.constraint === 'readings_user_date_slot_key') throw duplicateSlot(slot);
    throw err;
  }
}

export const readingsRouter = Router();
readingsRouter.use(requireAuth);

// Filters: ?date= for one day, or ?from= and ?to= for a range.
// The list is split into pages only when ?page= or ?limit= is given.
readingsRouter.get('/', async (req, res) => {
  const { date, from = date, to = date, page, limit } = req.query;
  for (const value of [date, from, to]) {
    if (value !== undefined) validateDate(value);
  }

  if (page === undefined && limit === undefined) {
    return res.json({ readings: await findReadings(req.userId, { from, to }) });
  }

  const paging = validatePaging({ page, limit });
  const offset = (paging.page - 1) * paging.limit;
  const [readings, total] = await Promise.all([
    findReadings(req.userId, { from, to, limit: paging.limit, offset }),
    countReadings(req.userId, { from, to }),
  ]);
  res.json({ readings, ...paging, total });
});

readingsRouter.post('/', async (req, res) => {
  const { date, slot, value } = validateReading(req.body, todayIn(config.timezone));
  await checkDailyRules(req.userId, { date, slot });

  const reading = await saveReading(
    slot,
    `INSERT INTO readings (user_id, reading_date, slot, value_mg_dl)
     VALUES ($1, $2, $3, $4)
     RETURNING ${COLUMNS}`,
    [req.userId, date, slot, value],
  );
  res.status(201).json({ reading });
});

readingsRouter.put('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  const owned = await query('SELECT id FROM readings WHERE id = $1 AND user_id = $2', [
    id,
    req.userId,
  ]);
  if (owned.rowCount === 0) throw notFound();

  const { date, slot, value } = validateReading(req.body, todayIn(config.timezone));
  await checkDailyRules(req.userId, { date, slot }, id);

  const reading = await saveReading(
    slot,
    `UPDATE readings
     SET reading_date = $3, slot = $4, value_mg_dl = $5, updated_at = now()
     WHERE id = $1 AND user_id = $2
     RETURNING ${COLUMNS}`,
    [id, req.userId, date, slot, value],
  );
  if (!reading) throw notFound();
  res.json({ reading });
});

readingsRouter.delete('/:id', async (req, res) => {
  const { rowCount } = await query('DELETE FROM readings WHERE id = $1 AND user_id = $2', [
    parseId(req.params.id),
    req.userId,
  ]);
  if (rowCount === 0) throw notFound();
  res.status(204).end();
});
