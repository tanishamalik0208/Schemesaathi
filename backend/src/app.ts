import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { createEligibilityRouter } from './routes/eligibility.routes.js';
import { extractionRouter } from './routes/extraction.routes.js';
import { healthRouter } from './routes/health.routes.js';
import { createSchemeRouter } from './routes/scheme.routes.js';
import { errorMiddleware } from './middleware/error.middleware.js';
import { JsonSchemeRepository } from './repositories/jsonSchemeRepository.js';
import type { SchemeRepository } from './repositories/schemeRepository.js';
import { createEligibilityService } from './services/eligibilityService.js';
import { createSchemeService } from './services/schemeService.js';

export function createApp(repository: SchemeRepository = new JsonSchemeRepository()) {
  const app = express();
  const schemeService = createSchemeService(repository);
  const eligibilityService = createEligibilityService(repository);

  app.use(helmet());
  app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',').map((item) => item.trim()) ?? ['http://localhost:5173'] }));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', rateLimit({
    windowMs: 60_000,
    limit: 100,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => res.status(429).json({
      success: false,
      error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' },
    }),
  }));
  app.use('/api', healthRouter);
  app.use('/api', createSchemeRouter(schemeService));
  app.use('/api', createEligibilityRouter(eligibilityService));
  app.use('/api', extractionRouter);
  app.use((_req, res) => res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Route not found.' } }));
  app.use(errorMiddleware);
  return app;
}
