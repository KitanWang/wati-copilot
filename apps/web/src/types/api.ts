export type NodeType = 'TRIGGER' | 'SEND_MESSAGE' | 'ASK_QUESTION' | 'CONDITION' | 'API_CALL' | 'ASSIGN_TEAM' | 'WAIT' | 'END';

export interface FlowNode {
  id: string;
  type: NodeType;
  label: string;
  position: { x: number; y: number };
  config: Record<string, unknown>;
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  label?: string;
}

export interface AutomationFlow {
  schemaVersion: '1.0';
  nodes: FlowNode[];
  edges: FlowEdge[];
  metadata: { generatedBy: 'local-copilot'; generatedAt: string; originalIntent: string };
}

export interface ValidationIssue {
  code: string;
  severity: 'ERROR' | 'WARNING' | 'INFO';
  message: string;
  suggestion: string;
  nodeId?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: number;
  warnings: number;
  issues: ValidationIssue[];
  checkedAt: string;
}

export interface Automation {
  id: string;
  ownerId: string;
  name: string;
  intent: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  version: number;
  flow: AutomationFlow;
  explanation: string;
  validation: ValidationResult;
  createdAt: string;
  updatedAt: string;
}

export interface User { id: string; name: string; email: string; role: 'USER' | 'ADMIN' }

export interface AuthResponse { user: User; token: string }

export interface TranscriptEntry {
  step: number;
  nodeId: string;
  nodeType: NodeType;
  actor: 'SYSTEM' | 'CONTACT' | 'AGENT';
  message: string;
  timestamp: string;
}

export interface Simulation {
  id: string;
  automationId: string;
  status: 'COMPLETED' | 'FAILED';
  transcript: TranscriptEntry[];
  visitedNodes: string[];
  error: string | null;
  createdAt: string;
}

export interface Page<T> {
  data: T[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

export interface ApiErrorBody { error: { code: string; message: string; details?: unknown; requestId?: string } }
