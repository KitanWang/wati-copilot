import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import type { AppServices } from '../container.js';
import type { AutomationFlow, SimulationInput } from '../domain/flow.js';
import { authenticate, parse } from './middleware.js';
import { generateSchema, listSchema, loginSchema, registerSchema, replaceFlowSchema, simulationSchema, updateAutomationSchema, uuidParamsSchema } from './schemas.js';

const userId = (value: { user?: { id: string } }) => value.user!.id;
const paramId = (value: { params: Record<string, string | string[] | undefined> }) => value.params.id as string;

export const createApiRouter = (services: AppServices) => {
  const router = Router();
  const authLimiter = rateLimit({
    windowMs: 15 * 60_000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Too many authentication attempts. Try again later.', requestId: req.id } }),
  });

  router.post('/auth/register', authLimiter, parse(registerSchema), async (req, res) => {
    res.status(201).json({ data: await services.auth.register(req.body as { name: string; email: string; password: string }) });
  });
  router.post('/auth/login', authLimiter, parse(loginSchema), async (req, res) => {
    res.json({ data: await services.auth.login(req.body as { email: string; password: string }) });
  });

  router.use(authenticate(services));
  router.get('/auth/me', async (req, res) => res.json({ data: await services.auth.me(userId(req)) }));

  router.post('/automations/generate', parse(generateSchema), async (req, res) => {
    res.status(201).json({ data: await services.automation.generate(userId(req), (req.body as { intent: string }).intent) });
  });
  router.get('/automations', parse(listSchema, 'query'), async (req, res) => {
    res.json(await services.automation.list(userId(req), req.query as never));
  });
  router.get('/automations/:id', parse(uuidParamsSchema, 'params'), async (req, res) => {
    res.json({ data: await services.automation.get(userId(req), paramId(req)) });
  });
  router.patch('/automations/:id', parse(uuidParamsSchema, 'params'), parse(updateAutomationSchema), async (req, res) => {
    res.json({ data: await services.automation.update(userId(req), paramId(req), req.body as { name?: string; intent?: string; flow?: AutomationFlow }) });
  });
  router.put('/automations/:id/flow', parse(uuidParamsSchema, 'params'), parse(replaceFlowSchema), async (req, res) => {
    res.json({ data: await services.automation.update(userId(req), paramId(req), { flow: (req.body as { flow: AutomationFlow }).flow }) });
  });
  router.delete('/automations/:id', parse(uuidParamsSchema, 'params'), async (req, res) => {
    await services.automation.remove(userId(req), paramId(req));
    res.status(204).send();
  });
  router.post('/automations/:id/validate', parse(uuidParamsSchema, 'params'), async (req, res) => {
    res.json({ data: await services.automation.validate(userId(req), paramId(req)) });
  });
  router.get('/automations/:id/explanation', parse(uuidParamsSchema, 'params'), async (req, res) => {
    const automation = await services.automation.get(userId(req), paramId(req));
    res.json({ data: { explanation: automation.explanation } });
  });
  router.post('/automations/:id/publish', parse(uuidParamsSchema, 'params'), async (req, res) => {
    res.json({ data: await services.automation.publish(userId(req), paramId(req)) });
  });
  router.post('/automations/:id/simulations', parse(uuidParamsSchema, 'params'), parse(simulationSchema), async (req, res) => {
    res.status(201).json({ data: await services.automation.simulate(userId(req), paramId(req), req.body as SimulationInput) });
  });
  router.get('/automations/:id/simulations', parse(uuidParamsSchema, 'params'), parse(listSchema.pick({ page: true, pageSize: true }), 'query'), async (req, res) => {
    const query = req.query as unknown as { page: number; pageSize: number };
    res.json(await services.automation.listSimulations(userId(req), paramId(req), query.page, query.pageSize));
  });

  return router;
};
