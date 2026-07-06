import { describe, expect, it } from 'vitest';
import type { AutomationFlow } from '../src/domain/flow.js';
import { FlowExplainer } from '../src/services/flow-explainer.js';
import { FlowGenerator } from '../src/services/flow-generator.js';
import { FlowSimulator } from '../src/services/flow-simulator.js';
import { FlowValidator } from '../src/services/flow-validator.js';

describe('flow generation and execution', () => {
  const generated = new FlowGenerator().generate('When a new contact messages us, ask if they are a buyer or seller, route buyers to sales and send sellers our help article.');

  it('builds a structured branched flow using Wati node vocabulary', () => {
    expect(generated.flow.nodes.map((item) => item.type)).toEqual(['TRIGGER', 'ASK_QUESTION', 'CONDITION', 'ASSIGN_TEAM', 'SEND_MESSAGE', 'END']);
    expect(generated.flow.edges).toHaveLength(6);
    expect(new FlowValidator().validate(generated.flow)).toMatchObject({ valid: true, errors: 0 });
    expect(new FlowExplainer().explain(generated.flow)).toContain('Hands the conversation to the Sales team');
  });

  it('takes the buyer branch without visiting the seller message', () => {
    const result = new FlowSimulator().run(generated.flow, { initialMessage: 'Hello', answers: { lead_type: 'buyer' } });
    expect(result.status).toBe('COMPLETED');
    expect(result.transcript.some((entry) => entry.message.includes('assigned to Sales'))).toBe(true);
    expect(result.transcript.some((entry) => entry.message.includes('seller guide'))).toBe(false);
  });

  it('takes the seller branch and sends the article', () => {
    const result = new FlowSimulator().run(generated.flow, { initialMessage: 'Hello', answers: { lead_type: 'seller' } });
    expect(result.status).toBe('COMPLETED');
    expect(result.transcript.some((entry) => entry.message.includes('seller guide'))).toBe(true);
  });
});

describe('flow validation', () => {
  it('reports unreachable nodes and dead ends', () => {
    const flow: AutomationFlow = {
      schemaVersion: '1.0',
      nodes: [
        { id: 'trigger', type: 'TRIGGER', label: 'Start', position: { x: 0, y: 0 }, config: {} },
        { id: 'orphan', type: 'SEND_MESSAGE', label: 'Orphan', position: { x: 1, y: 1 }, config: { message: 'hi' } },
      ],
      edges: [],
      metadata: { generatedBy: 'local-copilot', generatedAt: new Date().toISOString(), originalIntent: 'test' },
    };
    const result = new FlowValidator().validate(flow);
    expect(result.valid).toBe(false);
    expect(result.issues.map((item) => item.code)).toEqual(expect.arrayContaining(['UNREACHABLE_NODE', 'DEAD_END', 'MISSING_END']));
  });
});
