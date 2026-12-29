import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import request from 'supertest';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db.js';
import { as, createUser, resetDb } from './helpers.js';

const app = createApp();

describe('unusual requests get a 4xx error, not a 500', () => {
  let user;

  beforeAll(async () => {
    await resetDb();
    user = await createUser();
  });

  test('a slot sent as a list', async () => {
    const res = await as(user).post('/readings', {
      date: '2026-10-15',
      slot: ['after_dinner'],
      value: 120,
    });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Please choose a time slot.');
  });

  test('a badly encoded URL', async () => {
    const res = await as(user).put('/readings/%ZZ', {});
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: { message: 'The request could not be processed.' } });
  });

  test('a very large body', async () => {
    const res = await request(app).post('/auth/login').send({ email: 'a'.repeat(200_000) });
    expect(res.status).toBe(413);
  });

  test('a very long email', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ name: 'Demo', email: `${'a'.repeat(250)}@example.com`, password: 'secret123' });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Please enter a valid email address.');
  });

  test('a null character, which PostgreSQL cannot store', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'demo\u0000@example.com', password: 'secret123' });
    expect(res.status).toBe(401);
  });
});

describe('server process', () => {
  test('keeps running when PostgreSQL drops an idle connection', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => pool.emit('error', new Error('connection lost'))).not.toThrow();
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });

  test('fails clearly when the port is already in use', async () => {
    const blocker = createServer().listen(0);
    await once(blocker, 'listening');
    const child = spawn(process.execPath, ['src/index.js'], {
      env: { ...process.env, NODE_ENV: 'test', PORT: String(blocker.address().port) },
    });
    let output = '';
    child.stdout.on('data', (data) => (output += data));
    const [exitCode] = await once(child, 'exit');
    blocker.close();
    expect(exitCode).not.toBe(0);
    expect(output).not.toContain('is running');
  });
});
