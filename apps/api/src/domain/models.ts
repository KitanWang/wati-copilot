import type { AutomationFlow, SimulationInput, TranscriptEntry, ValidationResult } from './flow.js';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'USER' | 'ADMIN';
  createdAt: Date;
  updatedAt: Date;
}

export interface AutomationRecord {
  id: string;
  ownerId: string;
  name: string;
  intent: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  version: number;
  flow: AutomationFlow;
  explanation: string;
  validation: ValidationResult;
  createdAt: Date;
  updatedAt: Date;
}

export interface SimulationRecord {
  id: string;
  automationId: string;
  userId: string;
  status: 'COMPLETED' | 'FAILED';
  input: SimulationInput;
  transcript: TranscriptEntry[];
  visitedNodes: string[];
  error: string | null;
  createdAt: Date;
}

export interface Page<T> {
  data: T[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}
