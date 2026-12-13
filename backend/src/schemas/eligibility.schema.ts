import { z } from 'zod';
import { schemeIdSchema } from './scheme.schema.js';

export const profileSchema = z.object({
  age: z.number().int().min(1).max(120).optional(),
  state: z.string().trim().min(1).max(100).optional(),
  occupation: z.string().trim().min(1).max(100).optional(),
  education: z.string().trim().min(1).max(100).optional(),
  annualIncome: z.number().finite().min(0).optional(),
  gender: z.string().trim().max(100).optional(),
  isBpl: z.boolean().optional(),
  hasLpgConnection: z.boolean().optional(),
  category: z.string().trim().max(100).optional(),
  confirmedFields: z.array(z.string().trim().min(1).max(100)).optional(),
}).strict();

export const eligibilityRequestSchema = z.object({
  profile: profileSchema,
  schemeId: schemeIdSchema.optional(),
}).strict();
