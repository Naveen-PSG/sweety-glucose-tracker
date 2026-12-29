import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import { createApp } from '../src/app.js';
import { config } from '../src/config.js';
import { todayIn } from '../src/dates.js';
import { as, createUser, resetDb } from './helpers.js';

const LIMIT_MESSAGE = 'You can add only 4 readings per day.';
const DUPLICATE_LUNCH = 'You already have an After lunch reading for this date.';
const ALL_SLOTS = ['morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner'];
const reading = { date: '2026-10-15', slot: 'after_lunch', value: 140 };

let user;

beforeEach(async () => {
  await resetDb();
  user = await createUser();
});

async function add(change = {}) {
  const res = await as(user).post('/readings', { ...reading, ...change });
  expect(res.status).toBe(201);
  return res.body.reading;
}

async function fillDay(date) {
  const readings = [];
  for (const slot of ALL_SLOTS) readings.push(await add({ date, slot }));
  return readings;
}

describe('managing readings', () => {
  test('adds a reading and returns it with the same date', async () => {
    const res = await as(user).post('/readings', reading);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ reading: { id: expect.any(Number), ...reading } });
  });

  test('accepts a reading for today', async () => {
    await add({ date: todayIn(config.timezone) });
  });

  test('lists newest date first, then in slot order', async () => {
    await add({ date: '2026-10-14', slot: 'after_dinner' });
    await add({ slot: 'after_dinner' });
    await add({ slot: 'morning_fasting' });
    const res = await as(user).get('/readings');
    expect(res.body.readings.map((r) => [r.date, r.slot])).toEqual([
      ['2026-10-15', 'morning_fasting'],
      ['2026-10-15', 'after_dinner'],
      ['2026-10-14', 'after_dinner'],
    ]);
  });

  test('filters the list by date', async () => {
    await add({ date: '2026-10-14' });
    const wanted = await add();
    const res = await as(user).get('/readings?date=2026-10-15');
    expect(res.body.readings).toEqual([wanted]);
  });

  test('rejects an impossible date filter', async () => {
    const res = await as(user).get('/readings?date=2026-02-30');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Please enter a valid date.');
  });

  test('edits a reading', async () => {
    const { id } = await add();
    const changed = { date: '2026-10-14', slot: 'after_dinner', value: 155 };
    const res = await as(user).put(`/readings/${id}`, changed);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ reading: { id, ...changed } });
  });

  test('deletes a reading', async () => {
    const { id } = await add();
    expect((await as(user).delete(`/readings/${id}`)).status).toBe(204);
    expect((await as(user).get('/readings')).body.readings).toEqual([]);
  });

  test('validates both adding and editing', async () => {
    const { id } = await add();
    const added = await as(user).post('/readings', { ...reading, value: 601 });
    const edited = await as(user).put(`/readings/${id}`, { ...reading, value: '' });
    expect(added.status).toBe(400);
    expect(added.body.error.message).toBe('Value must be between 40 and 600 mg/dl.');
    expect(edited.status).toBe(400);
    expect(edited.body.error.message).toBe('Please enter a glucose value.');
  });
});

describe('daily rules', () => {
  test('allows only one reading per slot per day', async () => {
    await add();
    const res = await as(user).post('/readings', reading);
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: { message: DUPLICATE_LUNCH, field: 'slot' } });
  });

  test('uses correct grammar for the morning slot', async () => {
    await add({ slot: 'morning_fasting' });
    const res = await as(user).post('/readings', { ...reading, slot: 'morning_fasting' });
    expect(res.body.error.message).toBe(
      'You already have a Morning (fasting) reading for this date.',
    );
  });

  test('allows only 4 readings per day', async () => {
    await fillDay(reading.date);
    const res = await as(user).post('/readings', reading);
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: { message: LIMIT_MESSAGE } });
  });

  test('can change a value on a full day', async () => {
    const [first] = await fillDay(reading.date);
    const res = await as(user).put(`/readings/${first.id}`, { ...first, value: 99 });
    expect(res.status).toBe(200);
    expect(res.body.reading.value).toBe(99);
  });

  test('cannot move a reading to a slot already used', async () => {
    await add();
    const dinner = await add({ slot: 'after_dinner' });
    const res = await as(user).put(`/readings/${dinner.id}`, reading);
    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe(DUPLICATE_LUNCH);
  });

  test('cannot move a reading to a full day', async () => {
    await fillDay('2026-10-14');
    const { id } = await add();
    const res = await as(user).put(`/readings/${id}`, { ...reading, date: '2026-10-14' });
    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe(LIMIT_MESSAGE);
  });

  test('saves only one reading when Save is clicked twice quickly', async () => {
    const results = await Promise.all([
      as(user).post('/readings', reading),
      as(user).post('/readings', reading),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(results.find((r) => r.status === 409).body.error.message).toBe(DUPLICATE_LUNCH);
  });
});

describe('privacy', () => {
  test("another user cannot see, edit or delete someone's reading", async () => {
    const mine = await add();
    const other = as(await createUser());

    expect((await other.get('/readings')).body.readings).toEqual([]);
    expect((await other.put(`/readings/${mine.id}`, { ...reading, value: 99 })).status).toBe(404);
    expect((await other.delete(`/readings/${mine.id}`)).status).toBe(404);
    expect((await as(user).get('/readings')).body.readings).toEqual([mine]);
  });

  test('two users can use the same slot on the same day', async () => {
    await add();
    const res = await as(await createUser()).post('/readings', reading);
    expect(res.status).toBe(201);
  });

  test('requires login', async () => {
    const res = await request(createApp()).get('/readings');
    expect(res.status).toBe(401);
  });

  test.each([['abc'], ['99999999999'], ['12345']])('returns 404 for the id %s', async (id) => {
    expect((await as(user).put(`/readings/${id}`, reading)).status).toBe(404);
    expect((await as(user).delete(`/readings/${id}`)).status).toBe(404);
  });
});
