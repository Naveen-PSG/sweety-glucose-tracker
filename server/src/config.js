import 'dotenv/config';

const isTest = process.env.NODE_ENV === 'test';

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is missing. Copy .env.example to .env and set it.`);
  }
  return value;
}

// Tests delete all data, so they must never run against the main database.
if (isTest && required('TEST_DATABASE_URL') === process.env.DATABASE_URL) {
  throw new Error('TEST_DATABASE_URL must be different from DATABASE_URL.');
}

export const config = {
  databaseUrl: required(isTest ? 'TEST_DATABASE_URL' : 'DATABASE_URL'),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  port: Number(process.env.PORT) || 4000,
  timezone: process.env.APP_TIMEZONE || 'Asia/Kolkata',
};
