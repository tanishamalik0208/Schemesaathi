import type { RequestHandler } from 'express';
import { ApiError } from '../errors/ApiError.js';
import { eligibilityRequestSchema } from '../schemas/eligibility.schema.js';
import type { createEligibilityService } from '../services/eligibilityService.js';

type EligibilityService = ReturnType<typeof createEligibilityService>;

export function createEligibilityController(service: EligibilityService) {
  const evaluate: RequestHandler = (req, res, next) => {
    const parsed = eligibilityRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed.', parsed.error.issues.map((issue) => ({
        path: issue.path.map(String),
        message: issue.message,
        code: issue.code,
      }))));
    }
    try {
      res.json({ success: true, data: service.evaluate(parsed.data.profile, parsed.data.schemeId) });
    } catch (error) {
      next(error);
    }
  };

  return { evaluate };
}
