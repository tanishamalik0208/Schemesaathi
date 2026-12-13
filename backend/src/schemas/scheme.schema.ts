import { z } from 'zod';

const pageNumberSchema = z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().positive());

export const schemeIdSchema = z.string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/);

export const schemeListQuerySchema = z.object({
  search: z.string().trim().min(1).max(200).optional(),
  category: z.string().trim().min(1).max(100).optional(),
  state: z.string().trim().min(1).max(100).optional(),
  location: z.string().trim().min(1).max(100).optional(),
  status: z.enum(['All', 'verified', 'needs_review', 'demo']).optional(),
  page: pageNumberSchema.optional(),
  limit: pageNumberSchema.pipe(z.number().max(100)).optional(),
}).strict().superRefine((query, context) => {
  if (query.state && query.location && query.state.toLowerCase() !== query.location.toLowerCase()) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['state'], message: 'Use either state or location, not conflicting values.' });
  }
});

export const comparisonRequestSchema = z.object({
  ids: z.array(schemeIdSchema).min(2).max(3).optional(),
  schemeIds: z.array(schemeIdSchema).min(2).max(3).optional(),
}).strict().superRefine((request, context) => {
  if (Boolean(request.ids) === Boolean(request.schemeIds)) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: 'Provide either ids or schemeIds.' });
    return;
  }
  const ids = request.schemeIds ?? request.ids ?? [];
  if (new Set(ids).size !== ids.length) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: [request.schemeIds ? 'schemeIds' : 'ids'], message: 'Scheme IDs must be unique.' });
  }
}).transform((request) => ({ ids: request.schemeIds ?? request.ids ?? [] }));
