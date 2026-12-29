import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import { createApp } from '../src/app.js';
import { requireAuth } from '../src/auth.js';
import { config } from '../src/config.js';
import { query } from '../src/db.js';
import { errorHandler } from '../src/errors.js';
import { createUser, resetDb } from './helpers.js';

const app = createApp();
const valid = { name: 'Demo', email: 'demo@example.com', password: 'secret123' };

beforeEach(resetDb);

describe('POST /auth/register', () => {
  test('creates the user and returns a token without the password hash', async () => {
    const res = await request(app).post('/auth/register').send(valid);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      token: expect.any(String),
      user: { id: expect.any(Number), name: 'Demo', email: 'demo@example.com' },
    });
  });

  test('stores the password as a bcrypt hash', async () => {
    await createUser({ password: 'secret123' });
    const { rows } = await query('SELECT password_hash FROM users');
    expect(rows[0].password_hash).toMatch(/^\$2/);
    expect(rows[0].password_hash).not.toContain('secret123');
  });

  test.each([
    ['blank name', { name: '   ' }, 'name', 'Please enter your name.'],
    ['missing email', { email: undefined }, 'email', 'Please enter a valid email address.'],
    ['invalid email', { email: 'demo@' }, 'email', 'Please enter a valid email address.'],
    ['short password', { password: 'short12' }, 'password', 'Password must be at least 8 characters.'],
    ['password over 72 bytes', { password: 'é'.repeat(37) }, 'password', 'Password is too long.'],
  ])('rejects %s', async (_name, change, field, message) => {
    const res = await request(app).post('/auth/register').send({ ...valid, ...change });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: { message, field } });
  });

  test('treats the same email with different case or spaces as taken', async () => {
    await createUser({ email: 'demo@example.com' });
    const res = await request(app)
      .post('/auth/register')
      .send({ ...valid, email: ' Demo@Example.com ' });
    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      error: { message: 'An account with this email already exists.', field: 'email' },
    });
  });
});

describe('POST /auth/login', () => {
  beforeEach(() => createUser(valid));

  test('logs in, ignoring email case and spaces', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: ' DEMO@example.com ', password: 'secret123' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      token: expect.any(String),
      user: { id: expect.any(Number), name: 'Demo', email: 'demo@example.com' },
    });
  });

  test.each([
    ['wrong password', { email: 'demo@example.com', password: 'wrong-password' }],
    ['unknown email', { email: 'nobody@example.com', password: 'secret123' }],
    ['empty body', {}],
  ])('rejects %s with the same message', async (_name, body) => {
    const res = await request(app).post('/auth/login').send(body);
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: { message: 'Incorrect email or password.' } });
  });
});

describe('requireAuth', () => {
  const protectedApp = express();
  protectedApp.get('/me', requireAuth, (req, res) => res.json({ userId: req.userId }));
  protectedApp.use(errorHandler);

  test('passes the user id on for a valid token', async () => {
    const { token, user } = await createUser();
    const res = await request(protectedApp).get('/me').set('Authorization', `Bearer ${token}`);
    expect(res.body).toEqual({ userId: user.id });
  });

  test.each([
    ['missing', undefined],
    ['invalid', 'Bearer not-a-token'],
    ['expired', `Bearer ${jwt.sign({}, config.jwtSecret, { subject: '1', expiresIn: -10 })}`],
  ])('returns 401 when the token is %s', async (_name, header) => {
    const req = request(protectedApp).get('/me');
    if (header) req.set('Authorization', header);
    const res = await req;
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: { message: 'Please log in to continue.' } });
  });
});
