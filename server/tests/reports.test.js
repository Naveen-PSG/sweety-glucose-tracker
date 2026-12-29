import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import { createApp } from '../src/app.js';
import { monthToDateRange, previousMonthRange } from '../src/dates.js';
import { as, createUser, resetDb } from './helpers.js';

describe('report date ranges', () => {
  test('month-to-date runs from the 1st to the selected date', () => {
    expect(monthToDateRange('2026-10-15')).toEqual({
      startDate: '2026-10-01',
      endDate: '2026-10-15',
    });
  });

  test.each([
    ['2026-10-15', '2026-09-01', '2026-09-30'],
    ['2027-01-10', '2026-12-01', '2026-12-31'],
    ['2028-03-31', '2028-02-01', '2028-02-29'],
  ])('monthly for %s is the whole previous month', (date, startDate, endDate) => {
    expect(previousMonthRange(date)).toEqual({ startDate, endDate });
  });
});

describe('report API', () => {
  let user;

  beforeEach(async () => {
    await resetDb();
    user = await createUser();
  });

  async function add(date, slot, value, owner = user) {
    const res = await as(owner).post('/readings', { date, slot, value });
    expect(res.status).toBe(201);
    return res.body.reading;
  }

  async function report(type, date = '2026-10-15') {
    const res = await as(user).get(`/reports/${type}?date=${date}`);
    expect(res.status).toBe(200);
    return res.body;
  }

  test('daily shows the summary and lists readings in slot order', async () => {
    const dinner = await add('2026-10-15', 'after_dinner', 101);
    const morning = await add('2026-10-15', 'morning_fasting', 100);
    const lunch = await add('2026-10-15', 'after_lunch', 101);
    await add('2026-10-14', 'after_lunch', 300);
    await add('2026-10-16', 'after_lunch', 50);

    expect(await report('daily')).toEqual({
      startDate: '2026-10-15',
      endDate: '2026-10-15',
      highest: 101,
      lowest: 100,
      average: 100.7,
      count: 3,
      readings: [morning, lunch, dinner],
    });
  });

  test('month-to-date includes both end dates and nothing outside', async () => {
    await add('2026-09-30', 'after_lunch', 500);
    await add('2026-10-01', 'after_lunch', 100);
    await add('2026-10-15', 'after_lunch', 200);
    await add('2026-10-16', 'after_lunch', 40);

    expect(await report('month-to-date')).toEqual({
      startDate: '2026-10-01',
      endDate: '2026-10-15',
      highest: 200,
      lowest: 100,
      average: 150,
      count: 2,
    });
  });

  test('monthly covers the whole previous month and nothing outside', async () => {
    await add('2026-08-31', 'after_lunch', 500);
    await add('2026-09-01', 'after_lunch', 110);
    await add('2026-09-30', 'after_lunch', 130);
    await add('2026-10-01', 'after_lunch', 40);

    expect(await report('monthly')).toEqual({
      startDate: '2026-09-01',
      endDate: '2026-09-30',
      highest: 130,
      lowest: 110,
      average: 120,
      count: 2,
    });
  });

  test("ignores other users' readings and returns an empty summary", async () => {
    const other = await createUser();
    await add('2026-10-15', 'after_lunch', 300, other);
    await add('2026-09-15', 'after_lunch', 300, other);

    const empty = { highest: null, lowest: null, average: null, count: 0 };
    expect(await report('daily')).toMatchObject({ ...empty, readings: [] });
    expect(await report('month-to-date')).toMatchObject(empty);
    expect(await report('monthly')).toMatchObject(empty);
  });

  test.each([['daily'], ['month-to-date'], ['monthly']])(
    '%s needs a valid date and a login',
    async (type) => {
      for (const search of ['', '?date=2026-02-30']) {
        const res = await as(user).get(`/reports/${type}${search}`);
        expect(res.status).toBe(400);
        expect(res.body.error.message).toBe('Please enter a valid date.');
      }
      const res = await request(createApp()).get(`/reports/${type}?date=2026-10-15`);
      expect(res.status).toBe(401);
    },
  );
});
