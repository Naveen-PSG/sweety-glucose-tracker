import bcrypt from 'bcrypt';
import { Router } from 'express';
import { createToken } from '../auth.js';
import { query } from '../db.js';
import { HttpError } from '../errors.js';

const UNIQUE_VIOLATION = '23505';
const BCRYPT_COST = 10;
const MAX_EMAIL_LENGTH = 254;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// PostgreSQL text cannot contain the null character, so remove it.
const cleanText = (value) =>
  typeof value === 'string' ? value.replaceAll('\u0000', '').trim() : '';
const cleanEmail = (value) => cleanText(value).toLowerCase();

function validateRegistration(body = {}) {
  const name = cleanText(body.name);
  const email = cleanEmail(body.email);
  const password = typeof body.password === 'string' ? body.password : '';

  if (!name) throw new HttpError(400, 'Please enter your name.', 'name');
  if (email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) {
    throw new HttpError(400, 'Please enter a valid email address.', 'email');
  }
  if (password.length < 8) {
    throw new HttpError(400, 'Password must be at least 8 characters.', 'password');
  }
  // bcrypt only uses the first 72 bytes, so a longer password would be cut off.
  if (Buffer.byteLength(password) > 72) {
    throw new HttpError(400, 'Password is too long.', 'password');
  }
  return { name, email, password };
}

function loginResponse({ id, name, email }) {
  return { token: createToken(id), user: { id, name, email } };
}

export const authRouter = Router();

authRouter.post('/register', async (req, res) => {
  const { name, email, password } = validateRegistration(req.body);
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

  try {
    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email`,
      [name, email, passwordHash],
    );
    res.status(201).json(loginResponse(rows[0]));
  } catch (err) {
    if (err.code === UNIQUE_VIOLATION) {
      throw new HttpError(409, 'An account with this email already exists.', 'email');
    }
    throw err;
  }
});

authRouter.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  const { rows } = await query('SELECT * FROM users WHERE email = $1', [cleanEmail(email)]);
  const user = rows[0];

  const passwordMatches =
    user && typeof password === 'string' && (await bcrypt.compare(password, user.password_hash));
  if (!passwordMatches) {
    throw new HttpError(401, 'Incorrect email or password.');
  }
  res.json(loginResponse(user));
});
