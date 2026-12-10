import { Router } from 'express';
import { z } from 'zod';
import { extractProfile } from '../services/profileExtractor.js';

export const extractionRouter = Router();
extractionRouter.post('/profile/extract', (req, res) => {
  const parsed = z.object({ text: z.string().trim().min(2).max(3000) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please provide a text description.' } });
  const extracted = extractProfile(parsed.data.text);
  res.json({
    success: true,
    data: {
      profile: extracted.profile,
      unconfirmed: extracted.unconfirmed,
      missing: extracted.missing,
      mode: 'mock-rule-based',
    },
  });
});
