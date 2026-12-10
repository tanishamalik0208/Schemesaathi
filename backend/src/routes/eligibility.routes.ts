import { Router } from 'express';
import { z } from 'zod';
import { evaluateProfile } from '../services/eligibilityEngine.js';
import { getScheme, listSchemes } from '../services/schemeService.js';

export const eligibilityRouter = Router();

const profileSchema = z.object({
  age: z.number().int().min(1).max(120).optional(),
  state: z.string().min(1).optional(),
  occupation: z.string().min(1).optional(),
  education: z.string().min(1).optional(),
  annualIncome: z.number().min(0).optional(),
  gender: z.string().optional(),
  isBpl: z.boolean().optional(),
  hasLpgConnection: z.boolean().optional(),
  category: z.string().optional(),
}).strict();

eligibilityRouter.post('/eligibility/evaluate', (req, res) => {
  const parsed = z.object({ profile: profileSchema, schemeId: z.string().optional() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid profile data.', details: parsed.error.flatten() } });
  const { profile, schemeId } = parsed.data;
  if (schemeId) {
    const scheme = getScheme(schemeId);
    if (!scheme) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Scheme not found.' } });
    return res.json({ success: true, data: { schemeId, result: evaluateProfile(scheme.eligibility, profile) } });
  }
  const data = listSchemes().filter((scheme) => scheme.verification.status !== 'demo').map((scheme) => ({
    schemeId: scheme.id,
    name: scheme.name,
    verification: scheme.verification.status,
    result: evaluateProfile(scheme.eligibility, profile),
  }));
  res.json({ success: true, data });
});
