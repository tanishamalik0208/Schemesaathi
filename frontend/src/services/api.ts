import type { EligibilityResult, Profile, ProfileExtractionResult, ProfileField, Scheme } from '../types';

/*
 * Profile extraction integration contract:
 * POST text -> { profile: Profile, unconfirmed: ProfileField[], missing: ProfileField[], mode: 'mock' }
 * Set VITE_PROFILE_EXTRACTION_URL to a trusted same-origin endpoint in production.
 * Browser code must never contain or accept secret API credentials.
 */
function extractWithMock(text: string): ProfileExtractionResult {
  const normalized = text.toLowerCase();
  const profile: Profile = {};
  const unconfirmed: ProfileField[] = [];

  const ageMatch = normalized.match(/\b(?:age(?:d)?\s*)?(1[0-9]|[2-9][0-9]|120)\b/);
  if (ageMatch) { profile.age = Number(ageMatch[0]); unconfirmed.push('age'); }

  const states = ['delhi', 'maharashtra', 'karnataka', 'tamil nadu', 'uttar pradesh', 'rajasthan', 'gujarat', 'west bengal'];
  const state = states.find((item) => normalized.includes(item));
  if (state) { profile.state = state.replace(/\b\w/g, (letter) => letter.toUpperCase()); unconfirmed.push('state'); }

  if (/\bstudent\b/.test(normalized)) { profile.occupation = 'student'; unconfirmed.push('occupation'); }
  else if (/\bfarm(er|ing)\b/.test(normalized)) { profile.occupation = 'farmer'; unconfirmed.push('occupation'); }
  else if (/\bself-employed\b/.test(normalized)) { profile.occupation = 'self-employed'; unconfirmed.push('occupation'); }
  else if (/\bemployed\b/.test(normalized)) { profile.occupation = 'employed'; unconfirmed.push('occupation'); }

  if (/\bpostgraduate\b|\bmasters\b|\bmaster's\b/.test(normalized)) { profile.education = 'Postgraduate'; unconfirmed.push('education'); }
  else if (/\bgraduate\b|\bcollege\b/.test(normalized)) { profile.education = 'Graduate'; unconfirmed.push('education'); }
  else if (/\bschool\b/.test(normalized)) { profile.education = 'School'; unconfirmed.push('education'); }
  else if (/\bstudent\b/.test(normalized)) { profile.education = 'Student'; unconfirmed.push('education'); }

  const incomeMatch = normalized.match(/(?:income|earning)[^\d]*(\d[\d,]*)/);
  if (incomeMatch) { profile.annualIncome = Number(incomeMatch[1].replace(/,/g, '')); unconfirmed.push('annualIncome'); }

  const fields: ProfileField[] = ['age', 'state', 'occupation', 'education', 'annualIncome'];
  return { profile, unconfirmed, missing: fields.filter((field) => !unconfirmed.includes(field)), mode: 'mock' };
}

async function extractProfile(text: string): Promise<ProfileExtractionResult> {
  const extractionUrl = import.meta.env.VITE_PROFILE_EXTRACTION_URL as string | undefined;
  if (!extractionUrl) return extractWithMock(text);
  try {
    const response = await fetch(extractionUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (!response.ok) throw new Error('Profile extraction is unavailable.');
    const body = await response.json();
    if (!body?.profile || !Array.isArray(body.unconfirmed) || !Array.isArray(body.missing)) {
      throw new Error('The extraction service returned an invalid response.');
    }
    return { ...body, mode: 'mock' } as ProfileExtractionResult;
  } catch {
    throw new Error('Profile extraction could not be reached. You can use the manual form.');
  }
}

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
  extract: extractProfile,
  evaluate: (profile: Profile, schemeId?: string) => request<{ schemeId: string; result: EligibilityResult } | Array<{ schemeId: string; name: string; verification: string; result: EligibilityResult }>>('/api/eligibility/evaluate', {
    method: 'POST',
    body: JSON.stringify({ profile, schemeId }),
  }),
  compare: (ids: string[]) => request<Scheme[]>('/api/schemes/compare', {
    method: 'POST',
    body: JSON.stringify({ ids }),
  }),
};
