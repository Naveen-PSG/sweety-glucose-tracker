import express from 'express';
import { errorHandler, HttpError } from './errors.js';
import { authRouter } from './routes/auth.js';
import { readingsRouter } from './routes/readings.js';
import { reportsRouter } from './routes/reports.js';

export function createApp() {
  const app = express();
  app.use(express.json());

  app.get('/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/auth', authRouter);
  app.use('/readings', readingsRouter);
  app.use('/reports', reportsRouter);

  app.use((req, res, next) => next(new HttpError(404, 'Not found.')));
  app.use(errorHandler);
  return app;
}
