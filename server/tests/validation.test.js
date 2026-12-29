import { describe, expect, test } from 'vitest';
import { isValidDate, todayIn } from '../src/dates.js';
import { validateReading } from '../src/validation.js';

const today = '2026-10-15';
const valid = { date: today, slot: 'after_lunch', value: 120 };
const validate = (change) => () => validateReading({ ...valid, ...change }, today);

describe('validateReading', () => {
  test.each([[undefined], [null], [''], ['  ']])('requires a value (%j)', (value) => {
    expect(validate({ value })).toThrow(
      expect.objectContaining({
        status: 400,
        field: 'value',
        message: 'Please enter a glucose value.',
      }),
    );
  });

  test.each([[39], [601], [99.5], ['99.5'], ['abc'], [-50], [true], [[120]]])(
    'rejects the value %j',
    (value) => {
      expect(validate({ value })).toThrow(
        expect.objectContaining({
          status: 400,
          field: 'value',
          message: 'Value must be between 40 and 600 mg/dl.',
        }),
      );
    },
  );

  test.each([
    [40, 40],
    [600, 600],
    ['120', 120],
  ])('accepts the value %j', (value, expected) => {
    expect(validate({ value })()).toEqual({ ...valid, value: expected });
  });

  test('rejects tomorrow', () => {
    expect(validate({ date: '2026-10-16' })).toThrow(
      expect.objectContaining({
        status: 400,
        field: 'date',
        message: 'Date cannot be in the future.',
      }),
    );
  });

  test.each([['2026-02-30'], ['15-10-2026'], [''], [undefined]])(
    'rejects the date %j',
    (date) => {
      expect(validate({ date })).toThrow(
        expect.objectContaining({
          status: 400,
          field: 'date',
          message: 'Please enter a valid date.',
        }),
      );
    },
  );

  test.each([['midnight'], [undefined], ['toString']])('rejects the slot %j', (slot) => {
    expect(validate({ slot })).toThrow(
      expect.objectContaining({
        status: 400,
        field: 'slot',
        message: 'Please choose a time slot.',
      }),
    );
  });
});

describe('dates', () => {
  test('isValidDate knows about leap years', () => {
    expect(isValidDate('2028-02-29')).toBe(true);
    expect(isValidDate('2027-02-29')).toBe(false);
  });

  test('todayIn uses the given timezone, not UTC', () => {
    const lateEveningUtc = new Date('2026-10-14T19:00:00Z');
    expect(todayIn('Asia/Kolkata', lateEveningUtc)).toBe('2026-10-15');
    expect(todayIn('UTC', lateEveningUtc)).toBe('2026-10-14');
  });
});
