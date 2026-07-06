import type { AutomationFlow, ValidationIssue, ValidationResult } from '../domain/flow.js';

export class FlowValidator {
  validate(flow: AutomationFlow): ValidationResult {
    const issues: ValidationIssue[] = [];
    const ids = new Set<string>();
    for (const item of flow.nodes) {
      if (ids.has(item.id)) issues.push({ code: 'DUPLICATE_NODE_ID', severity: 'ERROR', nodeId: item.id, message: 'Two nodes share the same ID.', suggestion: 'Assign a unique ID to every node.' });
      ids.add(item.id);
    }

    const triggers = flow.nodes.filter((item) => item.type === 'TRIGGER');
    if (triggers.length !== 1) issues.push({ code: 'TRIGGER_COUNT', severity: 'ERROR', message: `Expected exactly one trigger but found ${triggers.length}.`, suggestion: 'Keep one entry trigger per automation.' });

    for (const item of flow.edges) {
      if (!ids.has(item.source) || !ids.has(item.target)) issues.push({ code: 'DANGLING_EDGE', severity: 'ERROR', message: 'An edge references a missing node.', suggestion: 'Reconnect or remove the dangling edge.' });
    }

    if (triggers[0]) {
      const reachable = new Set<string>();
      const queue = [triggers[0].id];
      while (queue.length) {
        const current = queue.shift();
        if (!current || reachable.has(current)) continue;
        reachable.add(current);
        flow.edges.filter((item) => item.source === current).forEach((item) => queue.push(item.target));
      }
      flow.nodes.filter((item) => !reachable.has(item.id)).forEach((item) => issues.push({ code: 'UNREACHABLE_NODE', severity: 'ERROR', nodeId: item.id, message: `“${item.label}” cannot be reached from the trigger.`, suggestion: 'Connect it to the active flow or delete it.' }));
    }

    for (const item of flow.nodes) {
      const outgoing = flow.edges.filter((candidate) => candidate.source === item.id);
      if (item.type !== 'END' && outgoing.length === 0) issues.push({ code: 'DEAD_END', severity: 'ERROR', nodeId: item.id, message: `“${item.label}” stops without an End node.`, suggestion: 'Connect this node to the next step or an End node.' });
      if (item.type === 'CONDITION' && outgoing.length < 2) issues.push({ code: 'CONDITION_BRANCHES', severity: 'ERROR', nodeId: item.id, message: 'A condition needs at least two branches.', suggestion: 'Add matching and fallback paths.' });
      if (item.type === 'API_CALL' && typeof item.config.url === 'string' && item.config.url.startsWith('http://')) issues.push({ code: 'INSECURE_API_URL', severity: 'WARNING', nodeId: item.id, message: 'The API call uses unencrypted HTTP.', suggestion: 'Use HTTPS before publishing.' });
      if (item.type === 'API_CALL') issues.push({ code: 'API_FAILURE_PATH', severity: 'WARNING', nodeId: item.id, message: 'The API call has no explicit failure branch.', suggestion: 'Add retry and fallback handling in V2.' });
      if (item.type === 'WAIT' && Number(item.config.amount ?? 0) <= 0) issues.push({ code: 'INVALID_WAIT', severity: 'ERROR', nodeId: item.id, message: 'Wait duration must be positive.', suggestion: 'Set a duration greater than zero.' });
      if (item.type === 'ASK_QUESTION' && !item.config.variable) issues.push({ code: 'MISSING_VARIABLE', severity: 'ERROR', nodeId: item.id, message: 'The answer is not stored in a variable.', suggestion: 'Provide a variable name for the response.' });
    }

    if (!flow.nodes.some((item) => item.type === 'END')) issues.push({ code: 'MISSING_END', severity: 'WARNING', message: 'The automation has no explicit End node.', suggestion: 'Add an End node to make completion observable.' });

    const errors = issues.filter((item) => item.severity === 'ERROR').length;
    const warnings = issues.filter((item) => item.severity === 'WARNING').length;
    return { valid: errors === 0, errors, warnings, issues, checkedAt: new Date().toISOString() };
  }
}
