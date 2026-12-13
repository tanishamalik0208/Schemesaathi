import type { ErrorRequestHandler } from 'express';
import { ApiError } from '../errors/ApiError.js';

export const errorMiddleware: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ApiError) {
    res.status(error.statusCode).json({
      success: false,
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
      },
    });
    return;
  }

  if (isRequestError(error)) {
    const statusCode = error.type === 'entity.too.large' ? 413 : 400;
    res.status(statusCode).json({
      success: false,
      error: {
        code: statusCode === 413 ? 'PAYLOAD_TOO_LARGE' : 'INVALID_JSON',
        message: statusCode === 413 ? 'Request body is too large.' : 'Request body must contain valid JSON.',
      },
    });
    return;
  }

  console.error('Unhandled API error', error);
  res.status(500).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' },
  });
};

function isRequestError(error: unknown): error is { status: number; type?: string } {
  return typeof error === 'object' && error !== null && 'status' in error &&
    'type' in error && typeof error.status === 'number' &&
    (error.type === 'entity.parse.failed' || error.type === 'entity.too.large');
}
