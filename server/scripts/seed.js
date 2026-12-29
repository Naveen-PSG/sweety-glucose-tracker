// Creates a demo user with readings from the 1st of last month until today.
// Safe to run again: it only replaces the demo user's own readings.
import bcrypt from 'bcrypt';
import { config } from '../src/config.js';
import { previousMonthRange, todayIn } from '../src/dates.js';
import { pool } from '../src/db.js';
import { migrate } from './migrate.js';

const DEMO = { name: 'Demo User', email: 'demo@sweety.test', password: 'Demo@1234' };

const TYPICAL_VALUES = {
  morning_fasting: 98,
  after_breakfast: 142,
  after_lunch: 150,
  after_dinner: 136,
};

function datesBetween(startDate, endDate) {
  const dates = [];
  const day = new Date(`${startDate}T00:00:00Z`);
  for (let text = startDate; text <= endDate; text = day.toISOString().slice(0, 10)) {
    dates.push(text);
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return dates;
}

function sampleReadings(dates) {
  const readings = [];
  dates.forEach((date, dayIndex) => {
    Object.entries(TYPICAL_VALUES).forEach(([slot, typical], slotIndex) => {
      // Miss a reading now and then, but always keep the morning one.
      const missed = slotIndex > 0 && (dayIndex + slotIndex) % 6 === 0;
      // Leave dinner free today, so a new reading can be added in the demo.
      const keepFree = date === dates.at(-1) && slot === 'after_dinner';
      if (missed || keepFree) return;
      // Move the value up or down by at most 20, in a repeatable pattern.
      const change = ((dayIndex * 7 + slotIndex * 11) % 41) - 20;
      readings.push({ date, slot, value: typical + change });
    });
  });
  return readings;
}

async function seed() {
  await migrate();

  const today = todayIn(config.timezone);
  const readings = sampleReadings(datesBetween(previousMonthRange(today).startDate, today));
  const passwordHash = await bcrypt.hash(DEMO.password, 10);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE
         SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash
       RETURNING id`,
      [DEMO.name, DEMO.email, passwordHash],
    );
    const userId = rows[0].id;

    await client.query('DELETE FROM readings WHERE user_id = $1', [userId]);
    for (const { date, slot, value } of readings) {
      await client.query(
        `INSERT INTO readings (user_id, reading_date, slot, value_mg_dl)
         VALUES ($1, $2, $3, $4)`,
        [userId, date, slot, value],
      );
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  console.log(`Added ${readings.length} readings for the demo user.`);
  console.log(`Log in with ${DEMO.email} / ${DEMO.password}`);
}

try {
  await seed();
} finally {
  await pool.end();
}
