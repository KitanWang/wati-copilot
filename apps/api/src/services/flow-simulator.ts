import type { AutomationFlow, FlowEdge, FlowNode, SimulationInput, SimulationResult, TranscriptEntry } from '../domain/flow.js';

const text = (value: unknown, fallback = '') => typeof value === 'string' ? value : fallback;

export class FlowSimulator {
  run(flow: AutomationFlow, input: SimulationInput): SimulationResult {
    const trigger = flow.nodes.find((item) => item.type === 'TRIGGER');
    if (!trigger) return { status: 'FAILED', transcript: [], visitedNodes: [], error: 'Flow has no trigger.' };

    const transcript: TranscriptEntry[] = [];
    const visitedNodes: string[] = [];
    const variables: Record<string, string> = { initial_message: input.initialMessage };
    let current: FlowNode | undefined = trigger;
    let steps = 0;

    const log = (nodeItem: FlowNode, actor: TranscriptEntry['actor'], message: string) => transcript.push({
      step: transcript.length + 1,
      nodeId: nodeItem.id,
      nodeType: nodeItem.type,
      actor,
      message,
      timestamp: new Date().toISOString(),
    });

    try {
      while (current && steps++ < 50) {
        visitedNodes.push(current.id);
        let selected: FlowEdge | undefined;
        switch (current.type) {
          case 'TRIGGER':
            log(current, 'CONTACT', input.initialMessage);
            break;
          case 'SEND_MESSAGE':
            log(current, 'SYSTEM', text(current.config.message, current.label));
            break;
          case 'ASK_QUESTION': {
            const variable = text(current.config.variable, 'answer');
            const answer = input.answers[variable] ?? text((current.config.options as string[] | undefined)?.[0], 'yes');
            variables[variable] = answer;
            log(current, 'SYSTEM', text(current.config.message, current.label));
            log(current, 'CONTACT', answer);
            break;
          }
          case 'CONDITION': {
            const variable = text(current.config.variable);
            const value = (variables[variable] ?? '').toLowerCase();
            const rules = Array.isArray(current.config.rules) ? current.config.rules as Array<Record<string, unknown>> : [];
            const rule = rules.find((candidate) => {
              const expected = text(candidate.value).toLowerCase();
              return candidate.operator === 'CONTAINS' ? value.includes(expected) : value === expected;
            });
            const handle = text(rule?.handle, 'fallback');
            selected = flow.edges.find((item) => item.source === current?.id && item.sourceHandle === handle)
              ?? flow.edges.find((item) => item.source === current?.id && item.sourceHandle === 'fallback');
            log(current, 'SYSTEM', `Condition evaluated ${variable} = “${value}”; selected ${selected?.label ?? handle}.`);
            break;
          }
          case 'API_CALL': {
            const url = text(current.config.url);
            const mock = input.mockApiResponses?.[url] ?? { status: 200, body: { ok: true } };
            log(current, 'SYSTEM', `Mocked ${text(current.config.method, 'GET')} ${url} -> ${mock.status}.`);
            break;
          }
          case 'ASSIGN_TEAM':
            log(current, 'AGENT', `Conversation assigned to ${text(current.config.team, 'Support')}.`);
            break;
          case 'WAIT':
            log(current, 'SYSTEM', `Simulation skipped a wait of ${typeof current.config.amount === 'number' ? current.config.amount : 1} ${text(current.config.unit, 'hours').toLowerCase()}.`);
            break;
          case 'END':
            log(current, 'SYSTEM', 'Automation completed.');
            return { status: 'COMPLETED', transcript, visitedNodes };
        }
        selected ??= flow.edges.find((item) => item.source === current?.id);
        current = selected ? flow.nodes.find((item) => item.id === selected?.target) : undefined;
      }
      if (steps >= 50) throw new Error('Execution stopped after 50 steps; the flow may contain a cycle.');
      throw new Error('Execution reached a dead end before an End node.');
    } catch (error) {
      return { status: 'FAILED', transcript, visitedNodes, error: error instanceof Error ? error.message : 'Simulation failed.' };
    }
  }
}
