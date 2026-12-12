import type { EligibilityResult, Profile, ProfileExtractionResult, ProfileField, Scheme } from '../types';

export type SchemeFilters = {
  search?: string;
  category?: string;
  state?: string;
  status?: 'verified' | 'needs_review' | 'demo';
};

type SchemeEligibilityResponse = {
  schemeId: string;
  result: EligibilityResult;
};

type EligibilityListItem = SchemeEligibilityResponse & {
  name: string;
  verification: string;
};

/*
 * Current backend integration contract:
 * GET /api/schemes accepts search, category, location, and status query parameters;
 * GET /api/schemes/:id returns one scheme; POST /api/eligibility/evaluate accepts
 * { profile, schemeId? } and returns one result or a list. Backend MATCH means UI PASS.
 */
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isScheme(value: unknown): value is Scheme {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.name !== 'string' ||
    typeof value.department !== 'string' || typeof value.category !== 'string' ||
    typeof value.description !== 'string') return false;
  const arrays = ['benefits', 'eligibilitySummary', 'documents', 'applicationProcess'] as const;
  if (arrays.some((key) => value[key] !== undefined && !isStringArray(value[key]))) return false;
  if (value.applicationUrl !== undefined && value.applicationUrl !== null && typeof value.applicationUrl !== 'string') return false;
  if (value.informationSources !== undefined && (!Array.isArray(value.informationSources) ||
    !value.informationSources.every((source) => isRecord(source) && typeof source.title === 'string' && typeof source.url === 'string'))) return false;
  if (value.verification !== undefined) {
    if (!isRecord(value.verification)) return false;
    const status = value.verification.status;
    if (status !== undefined && !['verified', 'needs_review', 'demo'].includes(String(status))) return false;
    if (value.verification.sources !== undefined && (!Array.isArray(value.verification.sources) ||
      !value.verification.sources.every((source) => isRecord(source) && typeof source.title === 'string' && typeof source.url === 'string'))) return false;
  }
  return true;
}

function isSchemeArray(value: unknown): value is Scheme[] {
  return Array.isArray(value) && value.every(isScheme);
}

function mapEligibilityResult(value: unknown): EligibilityResult {
  if (!isRecord(value) || !['MATCH', 'PASS', 'FAIL', 'UNKNOWN'].includes(String(value.overall)) ||
    typeof value.statusLabel !== 'string' || !Array.isArray(value.conditions) ||
    !isStringArray(value.missingFields) || !isStringArray(value.nearMisses) ||
    !['potential-match', 'more-information', 'no-match'].includes(String(value.stamp))) {
    throw new Error('The eligibility service returned an invalid response.');
  }

  const mapCondition = (condition: unknown): EligibilityResult['conditions'][number] => {
    if (!isRecord(condition) || typeof condition.label !== 'string' ||
      !['PASS', 'FAIL', 'UNKNOWN'].includes(String(condition.status)) ||
      typeof condition.explanation !== 'string' ||
      (condition.missingField !== undefined && typeof condition.missingField !== 'string') ||
      (condition.children !== undefined && !Array.isArray(condition.children))) {
      throw new Error('The eligibility service returned an invalid condition.');
    }
    return {
      label: condition.label,
      status: condition.status as EligibilityResult['conditions'][number]['status'],
      explanation: condition.explanation,
      ...(typeof condition.missingField === 'string' ? { missingField: condition.missingField } : {}),
      ...(Array.isArray(condition.children) ? { children: condition.children.map(mapCondition) } : {}),
    };
  };

  return {
    overall: value.overall === 'MATCH' ? 'PASS' : value.overall as EligibilityResult['overall'],
    statusLabel: value.statusLabel,
    stamp: value.stamp as EligibilityResult['stamp'],
    conditions: value.conditions.map(mapCondition),
    missingFields: value.missingFields,
    nearMisses: value.nearMisses,
  };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    signal: init?.signal,
  });
  const body: unknown = await response.json();
  if (!response.ok) {
    const message = isRecord(body) && isRecord(body.error) && typeof body.error.message === 'string'
      ? body.error.message
      : 'Could not complete the request.';
    throw new Error(message);
  }
  if (!isRecord(body) || !('data' in body)) throw new Error('The service returned an invalid response.');
  return body.data as T;
}

function schemeQuery(filters: SchemeFilters = {}) {
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.category && filters.category !== 'All') params.set('category', filters.category);
  if (filters.state?.trim()) params.set('location', filters.state.trim());
  if (filters.status) params.set('status', filters.status);
  return params.size ? `?${params}` : '';
}

async function listSchemes(filters: SchemeFilters = {}, signal?: AbortSignal): Promise<Scheme[]> {
  const data = await request<unknown>(`/api/schemes${schemeQuery(filters)}`, { signal });
  if (!isSchemeArray(data)) throw new Error('The scheme service returned an invalid listing.');
  return data;
}

async function getScheme(id: string, signal?: AbortSignal): Promise<Scheme> {
  const data = await request<unknown>(`/api/schemes/${encodeURIComponent(id)}`, { signal });
  if (!isScheme(data)) throw new Error('The scheme service returned invalid details.');
  return data;
}

async function getEligibility(profile: Profile, schemeId?: string): Promise<SchemeEligibilityResponse | EligibilityListItem[]> {
  const data = await request<unknown>('/api/eligibility/evaluate', {
    method: 'POST',
    body: JSON.stringify({ profile, schemeId }),
  });
  if (Array.isArray(data)) {
    return data.map((item) => {
      if (!isRecord(item) || typeof item.schemeId !== 'string' ||
        typeof item.name !== 'string' || typeof item.verification !== 'string') {
        throw new Error('The eligibility service returned an invalid listing.');
      }
      return { schemeId: item.schemeId, name: item.name, verification: item.verification, result: mapEligibilityResult(item.result) };
    });
  }
  if (!isRecord(data) || typeof data.schemeId !== 'string') {
    throw new Error('The eligibility service returned an invalid result.');
  }
  return { schemeId: data.schemeId, result: mapEligibilityResult(data.result) };
}

export const api = {
  schemes: (params = '') => request<unknown>(`/api/schemes${params}`).then((data) => {
    if (!isSchemeArray(data)) throw new Error('The scheme service returned an invalid listing.');
    return data;
  }),
  listSchemes,
  searchSchemes: (query: string, signal?: AbortSignal) => listSchemes({ search: query }, signal),
  filterSchemes: (filters: SchemeFilters, signal?: AbortSignal) => listSchemes(filters, signal),
  scheme: getScheme,
  categories: async () => {
    const data = await request<unknown>('/api/schemes/categories');
    if (!isStringArray(data)) throw new Error('The scheme service returned invalid categories.');
    return data;
  },
  extract: extractProfile,
  evaluate: getEligibility,
  compare: async (ids: string[]) => {
    const data = await request<unknown>('/api/schemes/compare', { method: 'POST', body: JSON.stringify({ ids }) });
    if (!isSchemeArray(data)) throw new Error('The scheme service returned an invalid comparison.');
    return data;
  },
};
