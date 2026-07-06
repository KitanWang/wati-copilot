import type { AutomationFlow } from '../domain/flow.js';

const display = (value: unknown, fallback: string) => typeof value === 'string' || typeof value === 'number' ? String(value) : fallback;

export class FlowExplainer {
  explain(flow: AutomationFlow): string {
    const ordered = [...flow.nodes].sort((a, b) => a.position.x - b.position.x || a.position.y - b.position.y);
    const lines = ordered.map((item) => {
      switch (item.type) {
        case 'TRIGGER': return `Starts when ${display(item.config.event, 'the configured event').toLowerCase().replaceAll('_', ' ')} occurs.`;
        case 'ASK_QUESTION': return `Asks “${display(item.config.message, item.label)}” and saves the answer as ${display(item.config.variable, 'a variable')}.`;
        case 'CONDITION': return `Checks ${display(item.config.variable, 'the answer')} and sends the contact down the matching branch.`;
        case 'SEND_MESSAGE': return `Sends the contact: “${display(item.config.message, '')}”`;
        case 'ASSIGN_TEAM': return `Hands the conversation to the ${display(item.config.team, 'configured')} team.`;
        case 'API_CALL': return `Calls ${display(item.config.method, 'GET')} ${display(item.config.url, 'the configured endpoint')} using a safe mock during simulation.`;
        case 'WAIT': return `Pauses for ${display(item.config.amount, '1')} ${display(item.config.unit, 'hours').toLowerCase()}.`;
        case 'END': return 'Marks this automation run as complete.';
      }
    });
    return lines.map((line, index) => `${index + 1}. ${line}`).join('\n');
  }
}
