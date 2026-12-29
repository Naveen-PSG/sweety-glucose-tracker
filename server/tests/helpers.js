import request from 'supertest';
import { migrate } from '../scripts/migrate.js';
import { createApp } from '../src/app.js';
import { query } from '../src/db.js';

export async function resetDb() {
  await migrate();
  await query('TRUNCATE users, readings RESTART IDENTITY CASCADE');
}

let userCount = 0;

// Registers a new user through the API and returns { token, user }.
export async function createUser(overrides = {}) {
  userCount += 1;
  const res = await request(createApp())
    .post('/auth/register')
    .send({
      name: 'Test User',
      email: `user${userCount}@example.com`,
      password: 'secret123',
      ...overrides,
    });
  if (res.status !== 201) throw new Error(`Could not create user: ${res.text}`);
  return res.body;
}

// Sends a request as the given user, e.g. as(user).post('/readings', {...}).
export function as({ token }) {
  const send = (method) => (path, body) =>
    request(createApp())[method](path).set('Authorization', `Bearer ${token}`).send(body);
  return { get: send('get'), post: send('post'), put: send('put'), delete: send('delete') };
}
