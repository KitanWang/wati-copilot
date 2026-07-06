import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yaml';
import type { AppServices } from './container.js';
import { createServices } from './container.js';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './http/middleware.js';
import { createApiRouter } from './http/routes.js';
import { logger } from './lib/logger.js';

export const createApp = (services: AppServices = createServices()) => {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(pinoHttp({ logger, genReqId: (req, res) => {
    const id = req.headers['x-request-id']?.toString() ?? randomUUID();
    res.setHeader('x-request-id', id);
    return id;
  } }));
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({ origin: env.CORS_ORIGIN.split(',').map((value) => value.trim()), credentials: false, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] }));
  app.use(express.json({ limit: '256kb' }));
  app.use(rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    limit: env.RATE_LIMIT_MAX,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Too many requests. Retry after the quota resets.', requestId: req.id } }),
  }));

  app.get('/health/live', (_req, res) => res.json({ status: 'ok', service: 'wati-copilot-api', timestamp: new Date().toISOString() }));

  const openapiPath = path.resolve(process.cwd(), '../../docs/openapi.yaml');
  try {
    const yaml = readFileSync(openapiPath, 'utf8');
    const specification = YAML.parse(yaml) as Record<string, unknown>;
    app.get('/api/v1/openapi.yaml', (_req, res) => res.type('text/yaml').send(yaml));
    app.use('/docs', swaggerUi.serve, swaggerUi.setup(specification, { customSiteTitle: 'Wati Copilot API' }));
  } catch (error) {
    logger.warn({ err: error, openapiPath }, 'OpenAPI file unavailable; docs route disabled');
  }

  app.use('/api/v1', createApiRouter(services));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
};
