import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { ZodError } from 'zod';
import type { AppServices } from '../container.js';
import { logger } from '../lib/logger.js';
import { AppError } from '../shared/app-error.js';

export const authenticate = (services: AppServices): RequestHandler => (req, _res, next) => {
  const header = req.header('authorization');
  if (!header?.startsWith('Bearer ')) return next(new AppError(401, 'AUTH_REQUIRED', 'A Bearer token is required.'));
  try {
    req.user = services.auth.verify(header.slice(7));
    next();
  } catch (error) {
    next(error);
  }
};

export const parse = <T>(schema: ZodType<T>, source: 'body' | 'query' | 'params' = 'body'): RequestHandler => (req, _res, next) => {
  try {
    Object.defineProperty(req, source, { value: schema.parse(req[source]), configurable: true, enumerable: true, writable: true });
    next();
  } catch (error) {
    next(error);
  }
};

export const notFoundHandler: RequestHandler = (req, _res, next) => next(new AppError(404, 'ROUTE_NOT_FOUND', `No route matches ${req.method} ${req.path}.`));

export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, _next) => {
  void _next;
  if (error instanceof ZodError) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Request validation failed.', details: error.issues, requestId: req.id } });
    return;
  }
  if (error instanceof AppError) {
    res.status(error.statusCode).json({ error: { code: error.code, message: error.message, ...(error.details !== undefined ? { details: error.details } : {}), requestId: req.id } });
    return;
  }
  const maybePrisma = error as { code?: string };
  if (maybePrisma.code === 'P2002') {
    res.status(409).json({ error: { code: 'CONFLICT', message: 'A unique value already exists.', requestId: req.id } });
    return;
  }
  logger.error({ err: error, requestId: req.id }, 'Unhandled request error');
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.', requestId: req.id } });
};
