import { Router } from 'express';
import { z } from 'zod';
import { categories, compareSchemes, getScheme, listSchemes } from '../services/schemeService.js';

export const schemeRouter = Router();

schemeRouter.get('/schemes/categories', (_req, res) => {
  res.json({ success: true, data: categories() });
});

schemeRouter.get('/schemes', (req, res) => {
  const data = listSchemes({
    search: typeof req.query.search === 'string' ? req.query.search : undefined,
    category: typeof req.query.category === 'string' ? req.query.category : undefined,
    location: typeof req.query.location === 'string' ? req.query.location : undefined,
    status: typeof req.query.status === 'string' ? req.query.status : undefined,
  });
  res.json({ success: true, data });
});

schemeRouter.post('/schemes/compare', (req, res) => {
  const parsed = z.object({ ids: z.array(z.string().min(1)).min(2).max(3) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Provide 2 to 3 scheme IDs.' } });
  const data = compareSchemes(parsed.data.ids);
  res.json({ success: true, data });
});

schemeRouter.get('/schemes/:id', (req, res) => {
  const scheme = getScheme(req.params.id);
  if (!scheme) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Scheme not found.' } });
  res.json({ success: true, data: scheme });
});
