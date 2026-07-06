import { describe, expect, it } from 'vitest';
import type { AutomationFlow } from '../../types/api';
import { toGraphElements } from './graph-elements';

describe('toGraphElements', () => {
  it('preserves node positions and condition handles', () => {
    const flow: AutomationFlow = {
      schemaVersion: '1.0',
      nodes: [
        { id: 'a', type: 'TRIGGER', label: 'Start', position: { x: 10, y: 20 }, config: {} },
        { id: 'b', type: 'END', label: 'End', position: { x: 30, y: 40 }, config: {} },
      ],
      edges: [{ id: 'edge', source: 'a', target: 'b', sourceHandle: 'yes', label: 'Yes' }],
      metadata: { generatedBy: 'local-copilot', generatedAt: '2026-07-06T00:00:00.000Z', originalIntent: 'test' },
    };
    const graph = toGraphElements(flow);
    expect(graph.nodes[0]?.position).toEqual({ x: 10, y: 20 });
    expect(graph.edges[0]).toMatchObject({ source: 'a', target: 'b', label: 'Yes', animated: true });
  });
});
