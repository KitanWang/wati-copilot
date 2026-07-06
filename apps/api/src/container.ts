import { env } from './config/env.js';
import { MemoryAutomationRepository, MemorySimulationRepository, MemoryUserRepository } from './repositories/memory-repositories.js';
import { PrismaAutomationRepository, PrismaSimulationRepository, PrismaUserRepository } from './repositories/prisma-repositories.js';
import { AuthService } from './services/auth-service.js';
import { AutomationService } from './services/automation-service.js';

export interface AppServices {
  auth: AuthService;
  automation: AutomationService;
}

export const createServices = (): AppServices => {
  const users = env.STORAGE_DRIVER === 'memory' ? new MemoryUserRepository() : new PrismaUserRepository();
  const automations = env.STORAGE_DRIVER === 'memory' ? new MemoryAutomationRepository() : new PrismaAutomationRepository();
  const simulations = env.STORAGE_DRIVER === 'memory' ? new MemorySimulationRepository() : new PrismaSimulationRepository();
  return {
    auth: new AuthService(users),
    automation: new AutomationService(automations, simulations),
  };
};
