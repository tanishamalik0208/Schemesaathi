import type { EligibilityResult, Profile, Scheme } from '../types';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body?.error?.message ?? 'Could not complete the request.');
  return body.data as T;
}

export const api = {
  schemes: (params = '') => request<Scheme[]>(`/api/schemes${params}`),
  scheme: (id: string) => request<Scheme>(`/api/schemes/${id}`),
  categories: () => request<string[]>('/api/schemes/categories'),
  extract: (text: string) => request<{ profile: Profile; unconfirmed: string[]; missing: string[]; mode: string }>('/api/profile/extract', {
    method: 'POST',
    body: JSON.stringify({ text }),
  }),
  evaluate: (profile: Profile, schemeId?: string) => request<{ schemeId: string; result: EligibilityResult } | Array<{ schemeId: string; name: string; verification: string; result: EligibilityResult }>>('/api/eligibility/evaluate', {
    method: 'POST',
    body: JSON.stringify({ profile, schemeId }),
  }),
  compare: (ids: string[]) => request<Scheme[]>('/api/schemes/compare', {
    method: 'POST',
    body: JSON.stringify({ ids }),
  }),
};
