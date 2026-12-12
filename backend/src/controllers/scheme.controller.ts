import type { RequestHandler } from 'express';
import { ApiError } from '../errors/ApiError.js';
import { comparisonRequestSchema, schemeIdSchema, schemeListQuerySchema } from '../schemas/scheme.schema.js';
import type { createSchemeService } from '../services/schemeService.js';

type SchemeService = ReturnType<typeof createSchemeService>;

export function createSchemeController(service: SchemeService) {
  const categories: RequestHandler = (_req, res) => {
    res.json({ success: true, data: service.categories() });
  };

  const list: RequestHandler = (req, res, next) => {
    const parsed = schemeListQuerySchema.safeParse(req.query);
    if (!parsed.success) return next(validationError(parsed.error.issues));
    const { state, location, ...params } = parsed.data;
    const result = service.list({ ...params, state: state ?? location });
    res.json({
      success: true,
      data: result.schemes,
      ...(result.pagination ? { meta: { pagination: result.pagination } } : {}),
    });
  };

  const compare: RequestHandler = (req, res, next) => {
    const parsed = comparisonRequestSchema.safeParse(req.body);
    if (!parsed.success) return next(validationError(parsed.error.issues));
    try {
      res.json({ success: true, data: service.compare(parsed.data.ids) });
    } catch (error) {
      next(error);
    }
  };

  const get: RequestHandler = (req, res, next) => {
    const parsed = schemeIdSchema.safeParse(req.params.id);
    if (!parsed.success) return next(validationError(parsed.error.issues));
    const scheme = service.get(parsed.data);
    if (!scheme) return next(new ApiError(404, 'NOT_FOUND', 'Scheme not found.'));
    res.json({ success: true, data: scheme });
  };

  return { categories, list, compare, get };
}

function validationError(issues: { path: PropertyKey[]; message: string; code: string }[]): ApiError {
  return new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed.', issues.map((issue) => ({
    path: issue.path.map(String),
    message: issue.message,
    code: issue.code,
  })));
}
