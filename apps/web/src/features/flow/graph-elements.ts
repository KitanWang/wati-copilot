import type { AutomationFlow, FlowNode } from '../../types/api';

export const toGraphElements = (flow: AutomationFlow) => ({
  nodes: flow.nodes.map((item: FlowNode) => ({ id: item.id, type: 'copilot', position: item.position, data: { label: item.label, nodeType: item.type, config: item.config } })),
  edges: flow.edges.map((item) => ({
    id: item.id, source: item.source, target: item.target, label: item.label, type: 'smoothstep', animated: item.sourceHandle !== undefined,
    style: { stroke: item.sourceHandle ? '#5d52d6' : '#91a099', strokeWidth: 2 }, labelStyle: { fill: '#495751', fontWeight: 650, fontSize: 11 },
  })),
});
