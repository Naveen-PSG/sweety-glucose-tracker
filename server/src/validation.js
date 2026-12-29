import { isValidDate } from './dates.js';
import { HttpError } from './errors.js';

export const SLOTS = {
  morning_fasting: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner',
};

const MIN_VALUE = 40;
const MAX_VALUE = 600;

export function validateDate(date) {
  if (!isValidDate(date)) {
    throw new HttpError(400, 'Please enter a valid date.', 'date');
  }
  return date;
}

function validateValue(value) {
  const text = String(value ?? '').trim();
  if (text === '') {
    throw new HttpError(400, 'Please enter a glucose value.', 'value');
  }

  const isNumberOrText = typeof value === 'number' || typeof value === 'string';
  const isWholeNumber = isNumberOrText && /^\d+$/.test(text);
  const number = Number(text);
  if (!isWholeNumber || number < MIN_VALUE || number > MAX_VALUE) {
    throw new HttpError(
      400,
      `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`,
      'value',
    );
  }
  return number;
}

// Returns a clean reading, or throws an HttpError for the first problem found.
export function validateReading({ date, slot, value } = {}, today) {
  validateDate(date);
  if (date > today) {
    throw new HttpError(400, 'Date cannot be in the future.', 'date');
  }
  if (typeof slot !== 'string' || !Object.hasOwn(SLOTS, slot)) {
    throw new HttpError(400, 'Please choose a time slot.', 'slot');
  }
  return { date, slot, value: validateValue(value) };
}
