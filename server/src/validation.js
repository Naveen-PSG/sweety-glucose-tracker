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
const MAX_PAGE_SIZE = 100;

export function validateDate(date) {
  if (!isValidDate(date)) {
    throw new HttpError(400, 'Please enter a valid date.', 'date');
  }
  return date;
}

// Reads ?page= and ?limit= from the URL, where every value is text.
export function validatePaging({ page = '1', limit = '20' }) {
  // At most 6 digits, so the page number stays within what PostgreSQL accepts.
  if (!/^[1-9]\d{0,5}$/.test(page)) {
    throw new HttpError(400, 'Page must be a whole number from 1.', 'page');
  }
  if (!/^[1-9]\d{0,2}$/.test(limit) || Number(limit) > MAX_PAGE_SIZE) {
    throw new HttpError(400, `Limit must be between 1 and ${MAX_PAGE_SIZE}.`, 'limit');
  }
  return { page: Number(page), limit: Number(limit) };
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
