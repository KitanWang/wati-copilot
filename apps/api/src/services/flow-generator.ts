import { randomUUID } from 'node:crypto';
import type { AutomationFlow, FlowEdge, FlowNode } from '../domain/flow.js';

const node = (type: FlowNode['type'], label: string, config: Record<string, unknown>, column: number, row: number): FlowNode => ({
  id: randomUUID(),
  type,
  label,
  config,
  position: { x: 100 + column * 300, y: 80 + row * 170 },
});

const edge = (source: FlowNode, target: FlowNode, sourceHandle?: string, label?: string): FlowEdge => ({
  id: randomUUID(),
  source: source.id,
  target: target.id,
  ...(sourceHandle ? { sourceHandle } : {}),
  ...(label ? { label } : {}),
});

const durationFrom = (intent: string) => {
  const match = intent.match(/(?:wait|after|delay(?: for)?)\s+(\d+)\s*(minute|hour|day)s?/i);
  if (!match) return { amount: 1, unit: 'HOURS' };
  return { amount: Number(match[1]), unit: `${match[2]?.toUpperCase()}S` };
};

const inferName = (intent: string) => {
  const compact = intent.replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '');
  const words = compact.split(' ').slice(0, 8).join(' ');
  return words.length > 70 ? `${words.slice(0, 67)}...` : words;
};

export class FlowGenerator {
  generate(intent: string): { name: string; flow: AutomationFlow } {
    const normalized = intent.toLowerCase();
    const generatedAt = new Date().toISOString();

    if (normalized.includes('buyer') && normalized.includes('seller')) {
      const trigger = node('TRIGGER', 'New inbound message', { event: 'INBOUND_MESSAGE' }, 0, 1);
      const ask = node('ASK_QUESTION', 'Ask buyer or seller', {
        message: 'Are you looking to buy or sell?', variable: 'lead_type', options: ['buyer', 'seller'], required: true,
      }, 1, 1);
      const condition = node('CONDITION', 'Route by lead type', {
        variable: 'lead_type', rules: [
          { operator: 'EQUALS', value: 'buyer', handle: 'buyer' },
          { operator: 'EQUALS', value: 'seller', handle: 'seller' },
        ],
      }, 2, 1);
      const sales = node('ASSIGN_TEAM', 'Assign buyer to Sales', { team: 'Sales' }, 3, 0);
      const article = node('SEND_MESSAGE', 'Send seller help article', {
        message: 'Here is our seller guide: https://example.com/seller-help',
      }, 3, 2);
      const end = node('END', 'Conversation complete', {}, 4, 1);
      return {
        name: 'Buyer and seller routing',
        flow: {
          schemaVersion: '1.0',
          nodes: [trigger, ask, condition, sales, article, end],
          edges: [
            edge(trigger, ask), edge(ask, condition), edge(condition, sales, 'buyer', 'Buyer'),
            edge(condition, article, 'seller', 'Seller'), edge(sales, end), edge(article, end),
          ],
          metadata: { generatedBy: 'local-copilot', generatedAt, originalIntent: intent },
        },
      };
    }

    const nodes: FlowNode[] = [];
    const edges: FlowEdge[] = [];
    nodes.push(node('TRIGGER', normalized.includes('order') ? 'Order event received' : 'New inbound message', {
      event: normalized.includes('order') ? 'ORDER_UPDATED' : 'INBOUND_MESSAGE',
    }, 0, 0));

    const append = (next: FlowNode) => {
      const previous = nodes.at(-1);
      nodes.push(next);
      if (previous) edges.push(edge(previous, next));
    };

    let step = 1;
    if (/ask|question|collect|find out/.test(normalized)) {
      append(node('ASK_QUESTION', 'Collect contact response', {
        message: 'How can we help you today?', variable: 'contact_response', required: true,
      }, step++, 0));
    }
    if (/wait|after|delay/.test(normalized)) {
      append(node('WAIT', 'Wait before continuing', durationFrom(intent), step++, 0));
    }
    if (/api|webhook|http/.test(normalized)) {
      append(node('API_CALL', 'Call external API', {
        method: 'POST', url: 'https://api.example.com/automation-hook', timeoutMs: 5000,
      }, step++, 0));
    }
    if (/send|reply|message|notify|welcome/.test(normalized)) {
      append(node('SEND_MESSAGE', 'Send automated message', {
        message: normalized.includes('welcome') ? 'Welcome! Thanks for messaging us.' : 'Thanks for contacting us. We are on it.',
      }, step++, 0));
    }
    if (/assign|route|team|agent|support|sales/.test(normalized)) {
      append(node('ASSIGN_TEAM', 'Assign conversation', {
        team: normalized.includes('sales') ? 'Sales' : normalized.includes('ops') ? 'Operations' : 'Support',
      }, step++, 0));
    }
    if (nodes.length === 1) {
      append(node('SEND_MESSAGE', 'Acknowledge contact', { message: 'Thanks for contacting us. How can we help?' }, step++, 0));
    }
    append(node('END', 'Automation complete', {}, step, 0));

    return {
      name: inferName(intent),
      flow: { schemaVersion: '1.0', nodes, edges, metadata: { generatedBy: 'local-copilot', generatedAt, originalIntent: intent } },
    };
  }
}
