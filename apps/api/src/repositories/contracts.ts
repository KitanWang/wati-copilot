import type { AutomationFlow, SimulationInput, TranscriptEntry, ValidationResult } from '../domain/flow.js';
import type { AutomationRecord, Page, SimulationRecord, UserRecord } from '../domain/models.js';

export interface UserRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
  create(input: { name: string; email: string; passwordHash: string }): Promise<UserRecord>;
}

export interface AutomationRepository {
  create(input: {
    ownerId: string;
    name: string;
    intent: string;
    flow: AutomationFlow;
    explanation: string;
    validation: ValidationResult;
  }): Promise<AutomationRecord>;
  findOwnedById(id: string, ownerId: string): Promise<AutomationRecord | null>;
  listOwned(ownerId: string, options: { page: number; pageSize: number; search?: string; status?: string }): Promise<Page<AutomationRecord>>;
  updateOwned(
    id: string,
    ownerId: string,
    input: Partial<Pick<AutomationRecord, 'name' | 'intent' | 'flow' | 'explanation' | 'validation' | 'status'>>,
  ): Promise<AutomationRecord | null>;
  deleteOwned(id: string, ownerId: string): Promise<boolean>;
}

export interface SimulationRepository {
  create(input: {
    automationId: string;
    userId: string;
    status: 'COMPLETED' | 'FAILED';
    input: SimulationInput;
    transcript: TranscriptEntry[];
    visitedNodes: string[];
    error?: string;
  }): Promise<SimulationRecord>;
  listOwned(automationId: string, userId: string, page: number, pageSize: number): Promise<Page<SimulationRecord>>;
}
