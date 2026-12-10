import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { eligibilityRouter } from './routes/eligibility.routes.js';
import { extractionRouter } from './routes/extraction.routes.js';
import { healthRouter } from './routes/health.routes.js';
import { schemeRouter } from './routes/scheme.routes.js';

export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',').map((item) => item.trim()) ?? ['http://localhost:5173'] }));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', rateLimit({ windowMs: 60_000, limit: 100, standardHeaders: 'draft-7', legacyHeaders: false }));
  app.use('/api', healthRouter);
  app.use('/api', schemeRouter);
  app.use('/api', eligibilityRouter);
  app.use('/api', extractionRouter);
  app.use((_req, res) => res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Route not found.' } }));
  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Unhandled API error');
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' } });
  });
  return app;
}
