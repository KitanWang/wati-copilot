import type { AutomationFlow, SimulationInput } from '../domain/flow.js';
import type { AutomationRepository, SimulationRepository } from '../repositories/contracts.js';
import { AppError, notFound } from '../shared/app-error.js';
import { FlowExplainer } from './flow-explainer.js';
import { FlowGenerator } from './flow-generator.js';
import { FlowSimulator } from './flow-simulator.js';
import { FlowValidator } from './flow-validator.js';

export class AutomationService {
  constructor(
    private readonly automations: AutomationRepository,
    private readonly simulations: SimulationRepository,
    private readonly generator = new FlowGenerator(),
    private readonly validator = new FlowValidator(),
    private readonly explainer = new FlowExplainer(),
    private readonly simulator = new FlowSimulator(),
  ) {}

  async generate(userId: string, intent: string) {
    const generated = this.generator.generate(intent);
    const validation = this.validator.validate(generated.flow);
    const explanation = this.explainer.explain(generated.flow);
    return this.automations.create({ ownerId: userId, intent, name: generated.name, flow: generated.flow, explanation, validation });
  }

  list(userId: string, options: { page: number; pageSize: number; search?: string; status?: string }) {
    return this.automations.listOwned(userId, options);
  }

  async get(userId: string, id: string) {
    const automation = await this.automations.findOwnedById(id, userId);
    if (!automation) throw notFound('Automation');
    return automation;
  }

  async update(userId: string, id: string, input: { name?: string; intent?: string; flow?: AutomationFlow }) {
    await this.get(userId, id);
    const derived = input.flow ? {
      validation: this.validator.validate(input.flow),
      explanation: this.explainer.explain(input.flow),
    } : {};
    const updated = await this.automations.updateOwned(id, userId, { ...input, ...derived, status: 'DRAFT' });
    if (!updated) throw notFound('Automation');
    return updated;
  }

  async remove(userId: string, id: string) {
    if (!(await this.automations.deleteOwned(id, userId))) throw notFound('Automation');
  }

  async validate(userId: string, id: string) {
    const automation = await this.get(userId, id);
    const result = this.validator.validate(automation.flow);
    await this.automations.updateOwned(id, userId, { validation: result });
    return result;
  }

  async publish(userId: string, id: string) {
    const automation = await this.get(userId, id);
    const validation = this.validator.validate(automation.flow);
    if (!validation.valid) throw new AppError(422, 'FLOW_INVALID', 'Fix validation errors before publishing.', validation);
    const updated = await this.automations.updateOwned(id, userId, { status: 'PUBLISHED', validation });
    if (!updated) throw notFound('Automation');
    return updated;
  }

  async simulate(userId: string, id: string, input: SimulationInput) {
    const automation = await this.get(userId, id);
    const result = this.simulator.run(automation.flow, input);
    return this.simulations.create({
      automationId: id,
      userId,
      input,
      status: result.status,
      transcript: result.transcript,
      visitedNodes: result.visitedNodes,
      ...(result.error ? { error: result.error } : {}),
    });
  }

  async listSimulations(userId: string, id: string, page: number, pageSize: number) {
    await this.get(userId, id);
    return this.simulations.listOwned(id, userId, page, pageSize);
  }
}
