import { randomUUID } from 'node:crypto';
import type { AutomationRecord, Page, SimulationRecord, UserRecord } from '../domain/models.js';
import type { AutomationRepository, SimulationRepository, UserRepository } from './contracts.js';

const seededAt = new Date('2026-07-06T00:00:00.000Z');

export class MemoryUserRepository implements UserRepository {
  private readonly rows: UserRecord[] = [{
    id: '00000000-0000-4000-8000-000000000001',
    name: 'Wati Demo',
    email: 'demo@wati.io',
    passwordHash: '$2b$12$7W98AcDt5l6oju5oX6hr0.GPHNXG.jQD/rlDkoFpogt0BV1m5Lr5K',
    role: 'USER',
    createdAt: seededAt,
    updatedAt: seededAt,
  }];

  findByEmail(email: string) { return Promise.resolve(this.rows.find((item) => item.email === email) ?? null); }
  findById(id: string) { return Promise.resolve(this.rows.find((item) => item.id === id) ?? null); }
  create(input: { name: string; email: string; passwordHash: string }) {
    const now = new Date();
    const row: UserRecord = { id: randomUUID(), role: 'USER', ...input, createdAt: now, updatedAt: now };
    this.rows.push(row);
    return Promise.resolve(row);
  }
}

export class MemoryAutomationRepository implements AutomationRepository {
  private readonly rows: AutomationRecord[] = [];

  create(input: Omit<AutomationRecord, 'id' | 'status' | 'version' | 'createdAt' | 'updatedAt'>) {
    const now = new Date();
    const row: AutomationRecord = { id: randomUUID(), status: 'DRAFT', version: 1, ...input, createdAt: now, updatedAt: now };
    this.rows.push(row);
    return Promise.resolve(row);
  }
  findOwnedById(id: string, ownerId: string) { return Promise.resolve(this.rows.find((item) => item.id === id && item.ownerId === ownerId) ?? null); }
  listOwned(ownerId: string, options: { page: number; pageSize: number; search?: string; status?: string }): Promise<Page<AutomationRecord>> {
    const matching = this.rows.filter((item) => item.ownerId === ownerId
      && (!options.search || item.name.toLowerCase().includes(options.search.toLowerCase()) || item.intent.toLowerCase().includes(options.search.toLowerCase()))
      && (!options.status || item.status === options.status));
    return Promise.resolve({ data: matching.slice((options.page - 1) * options.pageSize, options.page * options.pageSize), pagination: { page: options.page, pageSize: options.pageSize, total: matching.length, totalPages: Math.ceil(matching.length / options.pageSize) } });
  }
  async updateOwned(id: string, ownerId: string, input: Partial<Pick<AutomationRecord, 'name' | 'intent' | 'flow' | 'explanation' | 'validation' | 'status'>>) {
    const row = await this.findOwnedById(id, ownerId);
    if (!row) return null;
    Object.assign(row, input, { version: row.version + 1, updatedAt: new Date() });
    return row;
  }
  deleteOwned(id: string, ownerId: string) {
    const index = this.rows.findIndex((item) => item.id === id && item.ownerId === ownerId);
    if (index < 0) return Promise.resolve(false);
    this.rows.splice(index, 1);
    return Promise.resolve(true);
  }
}

export class MemorySimulationRepository implements SimulationRepository {
  private readonly rows: SimulationRecord[] = [];

  create(input: Omit<SimulationRecord, 'id' | 'createdAt' | 'error'> & { error?: string }) {
    const row: SimulationRecord = { id: randomUUID(), ...input, error: input.error ?? null, createdAt: new Date() };
    this.rows.push(row);
    return Promise.resolve(row);
  }
  listOwned(automationId: string, userId: string, page: number, pageSize: number): Promise<Page<SimulationRecord>> {
    const matching = this.rows.filter((item) => item.automationId === automationId && item.userId === userId);
    return Promise.resolve({ data: matching.slice((page - 1) * pageSize, page * pageSize), pagination: { page, pageSize, total: matching.length, totalPages: Math.ceil(matching.length / pageSize) } });
  }
}
