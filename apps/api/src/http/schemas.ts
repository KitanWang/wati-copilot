import { z } from 'zod';
import { NODE_TYPES } from '../domain/flow.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().max(254),
  password: z.string().min(8).max(128).regex(/[A-Za-z]/, 'Password must include a letter').regex(/\d/, 'Password must include a number'),
}).strict();

export const loginSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(128),
}).strict();

export const generateSchema = z.object({
  intent: z.string().trim().min(15).max(4000),
}).strict();

const flowNodeSchema = z.object({
  id: z.uuid(),
  type: z.enum(NODE_TYPES),
  label: z.string().trim().min(1).max(120),
  position: z.object({ x: z.number().finite(), y: z.number().finite() }).strict(),
  config: z.record(z.string(), z.unknown()),
}).strict();

const flowEdgeSchema = z.object({
  id: z.uuid(),
  source: z.uuid(),
  target: z.uuid(),
  sourceHandle: z.string().max(80).optional(),
  label: z.string().max(80).optional(),
}).strict();

export const flowSchema = z.object({
  schemaVersion: z.literal('1.0'),
  nodes: z.array(flowNodeSchema).min(1).max(200),
  edges: z.array(flowEdgeSchema).max(500),
  metadata: z.object({
    generatedBy: z.literal('local-copilot'),
    generatedAt: z.iso.datetime(),
    originalIntent: z.string().max(4000),
  }).strict(),
}).strict();

export const updateAutomationSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  intent: z.string().trim().min(15).max(4000).optional(),
  flow: flowSchema.optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'Provide at least one field');

export const replaceFlowSchema = z.object({ flow: flowSchema }).strict();

export const simulationSchema = z.object({
  initialMessage: z.string().trim().min(1).max(1000),
  answers: z.record(z.string().max(80), z.string().max(1000)).default({}),
  mockApiResponses: z.record(z.url(), z.object({ status: z.number().int().min(100).max(599), body: z.unknown() })).optional(),
}).strict();

export const uuidParamsSchema = z.object({ id: z.uuid() });

export const listSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(120).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional(),
});
