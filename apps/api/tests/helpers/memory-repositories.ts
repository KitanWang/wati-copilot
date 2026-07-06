import { randomUUID } from 'node:crypto';
import type { AutomationRecord, Page, SimulationRecord, UserRecord } from '../../src/domain/models.js';
import type { AutomationRepository, SimulationRepository, UserRepository } from '../../src/repositories/contracts.js';

export class MemoryUserRepository implements UserRepository {
  readonly rows: UserRecord[] = [];
  async findByEmail(email: string) { return this.rows.find((item) => item.email === email) ?? null; }
  async findById(id: string) { return this.rows.find((item) => item.id === id) ?? null; }
  async create(input: { name: string; email: string; passwordHash: string }) {
    const now = new Date();
    const row: UserRecord = { id: randomUUID(), role: 'USER', ...input, createdAt: now, updatedAt: now };
    this.rows.push(row);
    return row;
  }
}

export class MemoryAutomationRepository implements AutomationRepository {
  readonly rows: AutomationRecord[] = [];
  async create(input: Omit<AutomationRecord, 'id' | 'status' | 'version' | 'createdAt' | 'updatedAt'>) {
    const now = new Date();
    const row: AutomationRecord = { id: randomUUID(), status: 'DRAFT', version: 1, ...input, createdAt: now, updatedAt: now };
    this.rows.push(row);
    return row;
  }
  async findOwnedById(id: string, ownerId: string) { return this.rows.find((item) => item.id === id && item.ownerId === ownerId) ?? null; }
  async listOwned(ownerId: string, options: { page: number; pageSize: number; search?: string; status?: string }): Promise<Page<AutomationRecord>> {
    const matching = this.rows.filter((item) => item.ownerId === ownerId && (!options.search || item.name.toLowerCase().includes(options.search.toLowerCase())) && (!options.status || item.status === options.status));
    return { data: matching.slice((options.page - 1) * options.pageSize, options.page * options.pageSize), pagination: { page: options.page, pageSize: options.pageSize, total: matching.length, totalPages: Math.ceil(matching.length / options.pageSize) } };
  }
  async updateOwned(id: string, ownerId: string, input: Partial<Pick<AutomationRecord, 'name' | 'intent' | 'flow' | 'explanation' | 'validation' | 'status'>>) {
    const row = await this.findOwnedById(id, ownerId);
    if (!row) return null;
    Object.assign(row, input, { version: row.version + 1, updatedAt: new Date() });
    return row;
  }
  async deleteOwned(id: string, ownerId: string) {
    const index = this.rows.findIndex((item) => item.id === id && item.ownerId === ownerId);
    if (index < 0) return false;
    this.rows.splice(index, 1);
    return true;
  }
}

export class MemorySimulationRepository implements SimulationRepository {
  readonly rows: SimulationRecord[] = [];
  async create(input: Omit<SimulationRecord, 'id' | 'createdAt' | 'error'> & { error?: string }) {
    const row: SimulationRecord = { id: randomUUID(), ...input, error: input.error ?? null, createdAt: new Date() };
    this.rows.push(row);
    return row;
  }
  async listOwned(automationId: string, userId: string, page: number, pageSize: number): Promise<Page<SimulationRecord>> {
    const matching = this.rows.filter((item) => item.automationId === automationId && item.userId === userId);
    return { data: matching.slice((page - 1) * pageSize, page * pageSize), pagination: { page, pageSize, total: matching.length, totalPages: Math.ceil(matching.length / pageSize) } };
  }
}
