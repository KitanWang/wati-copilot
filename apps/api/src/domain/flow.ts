export const NODE_TYPES = [
  'TRIGGER',
  'SEND_MESSAGE',
  'ASK_QUESTION',
  'CONDITION',
  'API_CALL',
  'ASSIGN_TEAM',
  'WAIT',
  'END',
] as const;

export type NodeType = (typeof NODE_TYPES)[number];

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
  metadata: {
    generatedBy: 'local-copilot';
    generatedAt: string;
    originalIntent: string;
  };
}

export type IssueSeverity = 'ERROR' | 'WARNING' | 'INFO';

export interface ValidationIssue {
  code: string;
  severity: IssueSeverity;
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

export interface TranscriptEntry {
  step: number;
  nodeId: string;
  nodeType: NodeType;
  actor: 'SYSTEM' | 'CONTACT' | 'AGENT';
  message: string;
  timestamp: string;
}

export interface SimulationInput {
  initialMessage: string;
  answers: Record<string, string>;
  mockApiResponses?: Record<string, { status: number; body: unknown }>;
}

export interface SimulationResult {
  status: 'COMPLETED' | 'FAILED';
  transcript: TranscriptEntry[];
  visitedNodes: string[];
  error?: string;
}
