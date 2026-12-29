import request from 'supertest';
import { describe, expect, test } from 'vitest';
import { createApp } from '../src/app.js';

const app = createApp();

describe('app basics', () => {
  test('GET /health says the server is running', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  test('an unknown path returns 404 in the error shape', async () => {
    const res = await request(app).get('/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: { message: 'Not found.' } });
  });

  test('malformed JSON returns 400 in the error shape', async () => {
    const res = await request(app)
      .post('/health')
      .set('Content-Type', 'application/json')
      .send('{ bad json');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: { message: 'Request body is not valid JSON.' } });
  });
});
