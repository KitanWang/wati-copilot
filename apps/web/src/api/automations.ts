import { api } from './client';
import type { Automation, Page, Simulation } from '../types/api';

export const automationsApi = {
  list: async (search = '') => (await api.get<Page<Automation>>('/automations', { params: { page: 1, pageSize: 50, ...(search ? { search } : {}) } })).data,
  get: async (id: string) => (await api.get<{ data: Automation }>(`/automations/${id}`)).data.data,
  generate: async (intent: string) => (await api.post<{ data: Automation }>('/automations/generate', { intent })).data.data,
  update: async (id: string, input: { name?: string; flow?: Automation['flow'] }) => (await api.patch<{ data: Automation }>(`/automations/${id}`, input)).data.data,
  remove: async (id: string) => api.delete(`/automations/${id}`),
  validate: async (id: string) => (await api.post<{ data: Automation['validation'] }>(`/automations/${id}/validate`)).data.data,
  publish: async (id: string) => (await api.post<{ data: Automation }>(`/automations/${id}/publish`)).data.data,
  simulate: async (id: string, input: { initialMessage: string; answers: Record<string, string> }) =>
    (await api.post<{ data: Simulation }>(`/automations/${id}/simulations`, input)).data.data,
};
