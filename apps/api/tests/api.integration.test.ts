import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { AuthService } from '../src/services/auth-service.js';
import { AutomationService } from '../src/services/automation-service.js';
import { MemoryAutomationRepository, MemorySimulationRepository, MemoryUserRepository } from './helpers/memory-repositories.js';

const users = new MemoryUserRepository();
const automations = new MemoryAutomationRepository();
const simulations = new MemorySimulationRepository();
const app = createApp({ auth: new AuthService(users), automation: new AutomationService(automations, simulations) });

describe('automation API', () => {
  it('registers, generates, fetches, and simulates an owned flow', async () => {
    const registered = await request(app).post('/api/v1/auth/register').send({ name: 'Test User', email: 'test@example.com', password: 'Strong123' }).expect(201);
    const token = registered.body.data.token as string;

    const generated = await request(app)
      .post('/api/v1/automations/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ intent: 'When a new contact messages us, ask if they are a buyer or seller, route buyers to sales and send sellers our help article.' })
      .expect(201);
    expect(generated.body.data.validation.valid).toBe(true);

    const id = generated.body.data.id as string;
    const listed = await request(app)
      .get('/api/v1/automations?page=1&pageSize=20')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(listed.body.pagination).toMatchObject({ page: 1, pageSize: 20, total: 1 });

    const simulation = await request(app)
      .post(`/api/v1/automations/${id}/simulations`)
      .set('Authorization', `Bearer ${token}`)
      .send({ initialMessage: 'Hello', answers: { lead_type: 'buyer' } })
      .expect(201);
    expect(simulation.body.data.status).toBe('COMPLETED');

    await request(app).get(`/api/v1/automations/${id}`).expect(401);
  });

  it('returns a stable validation error envelope', async () => {
    const response = await request(app).post('/api/v1/auth/login').send({ email: 'not-an-email', password: '' }).expect(400);
    expect(response.body.error).toMatchObject({ code: 'VALIDATION_ERROR', message: 'Request validation failed.' });
    expect(response.body.error.requestId).toBeTypeOf('string');
  });
});
