import { Router } from 'express';
import { requireAuth } from '../auth.js';
import { monthToDateRange, previousMonthRange } from '../dates.js';
import { query } from '../db.js';
import { validateDate } from '../validation.js';
import { findReadings } from './readings.js';

// With no readings, count is 0 and the other numbers are null.
async function buildReport(userId, { startDate, endDate }) {
  const { rows } = await query(
    `SELECT MAX(value_mg_dl) AS highest,
            MIN(value_mg_dl) AS lowest,
            ROUND(AVG(value_mg_dl), 1)::float AS average,
            COUNT(*)::int AS count
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, startDate, endDate],
  );
  return { startDate, endDate, ...rows[0] };
}

export const reportsRouter = Router();
reportsRouter.use(requireAuth);

reportsRouter.get('/daily', async (req, res) => {
  const date = validateDate(req.query.date);
  const report = await buildReport(req.userId, { startDate: date, endDate: date });
  const readings = await findReadings(req.userId, { from: date, to: date });
  res.json({ ...report, readings });
});

reportsRouter.get('/month-to-date', async (req, res) => {
  const date = validateDate(req.query.date);
  res.json(await buildReport(req.userId, monthToDateRange(date)));
});

reportsRouter.get('/monthly', async (req, res) => {
  const date = validateDate(req.query.date);
  res.json(await buildReport(req.userId, previousMonthRange(date)));
});
