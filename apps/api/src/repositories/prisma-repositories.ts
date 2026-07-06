import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import type { AutomationFlow, SimulationInput, TranscriptEntry, ValidationResult } from '../domain/flow.js';
import type { AutomationRecord, SimulationRecord, UserRecord } from '../domain/models.js';
import type { AutomationRepository, SimulationRepository, UserRepository } from './contracts.js';

const json = (value: unknown) => value as Prisma.InputJsonValue;
const flow = (value: Prisma.JsonValue) => value as unknown as AutomationFlow;
const validation = (value: Prisma.JsonValue) => value as unknown as ValidationResult;

const mapUser = (row: Awaited<ReturnType<typeof prisma.user.findFirst>> & object): UserRecord => ({
  ...row,
  role: row.role,
});

const mapAutomation = (row: Awaited<ReturnType<typeof prisma.automation.findFirst>> & object): AutomationRecord => ({
  ...row,
  status: row.status,
  flow: flow(row.flow),
  validation: validation(row.validation),
});

const mapSimulation = (row: Awaited<ReturnType<typeof prisma.simulation.findFirst>> & object): SimulationRecord => ({
  ...row,
  status: row.status,
  input: row.input as unknown as SimulationInput,
  transcript: row.transcript as unknown as TranscriptEntry[],
  visitedNodes: row.visitedNodes as unknown as string[],
});

export class PrismaUserRepository implements UserRepository {
  async findByEmail(email: string) {
    const row = await prisma.user.findUnique({ where: { email } });
    return row ? mapUser(row) : null;
  }

  async findById(id: string) {
    const row = await prisma.user.findUnique({ where: { id } });
    return row ? mapUser(row) : null;
  }

  async create(input: { name: string; email: string; passwordHash: string }) {
    return mapUser(await prisma.user.create({ data: input }));
  }
}

export class PrismaAutomationRepository implements AutomationRepository {
  async create(input: {
    ownerId: string;
    name: string;
    intent: string;
    flow: AutomationFlow;
    explanation: string;
    validation: ValidationResult;
  }) {
    const row = await prisma.automation.create({
      data: { ...input, flow: json(input.flow), validation: json(input.validation) },
    });
    return mapAutomation(row);
  }

  async findOwnedById(id: string, ownerId: string) {
    const row = await prisma.automation.findFirst({ where: { id, ownerId } });
    return row ? mapAutomation(row) : null;
  }

  async listOwned(ownerId: string, options: { page: number; pageSize: number; search?: string; status?: string }) {
    const where: Prisma.AutomationWhereInput = {
      ownerId,
      ...(options.search ? { OR: [{ name: { contains: options.search, mode: 'insensitive' } }, { intent: { contains: options.search, mode: 'insensitive' } }] } : {}),
      ...(options.status ? { status: options.status as Prisma.EnumAutomationStatusFilter } : {}),
    };
    const [rows, total] = await prisma.$transaction([
      prisma.automation.findMany({ where, orderBy: { updatedAt: 'desc' }, skip: (options.page - 1) * options.pageSize, take: options.pageSize }),
      prisma.automation.count({ where }),
    ]);
    return {
      data: rows.map(mapAutomation),
      pagination: { page: options.page, pageSize: options.pageSize, total, totalPages: Math.ceil(total / options.pageSize) },
    };
  }

  async updateOwned(
    id: string,
    ownerId: string,
    input: Partial<Pick<AutomationRecord, 'name' | 'intent' | 'flow' | 'explanation' | 'validation' | 'status'>>,
  ) {
    const existing = await prisma.automation.findFirst({ where: { id, ownerId } });
    if (!existing) return null;
    const data: Prisma.AutomationUpdateInput = { version: { increment: 1 } };
    if (input.name !== undefined) data.name = input.name;
    if (input.intent !== undefined) data.intent = input.intent;
    if (input.explanation !== undefined) data.explanation = input.explanation;
    if (input.status !== undefined) data.status = input.status;
    if (input.flow !== undefined) data.flow = json(input.flow);
    if (input.validation !== undefined) data.validation = json(input.validation);
    const row = await prisma.automation.update({
      where: { id },
      data,
    });
    return mapAutomation(row);
  }

  async deleteOwned(id: string, ownerId: string) {
    const result = await prisma.automation.deleteMany({ where: { id, ownerId } });
    return result.count === 1;
  }
}

export class PrismaSimulationRepository implements SimulationRepository {
  async create(input: {
    automationId: string;
    userId: string;
    status: 'COMPLETED' | 'FAILED';
    input: SimulationInput;
    transcript: TranscriptEntry[];
    visitedNodes: string[];
    error?: string;
  }) {
    const row = await prisma.simulation.create({
      data: {
        ...input,
        input: json(input.input),
        transcript: json(input.transcript),
        visitedNodes: json(input.visitedNodes),
        error: input.error ?? null,
      },
    });
    return mapSimulation(row);
  }

  async listOwned(automationId: string, userId: string, page: number, pageSize: number) {
    const where = { automationId, userId };
    const [rows, total] = await prisma.$transaction([
      prisma.simulation.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      prisma.simulation.count({ where }),
    ]);
    return {
      data: rows.map(mapSimulation),
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    };
  }
}
