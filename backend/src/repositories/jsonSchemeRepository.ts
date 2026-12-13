import { schemes as sharedSchemes } from '@schemesaathi/scheme-data';
import { adaptScheme } from '../adapters/schemeDataAdapter.js';
import type { Condition, Scheme } from '../types/scheme.js';
import type { SchemeFilters, SchemeRepository } from './schemeRepository.js';

export class JsonSchemeRepository implements SchemeRepository {
  constructor(private readonly schemes: readonly Scheme[] = sharedSchemes.map(adaptScheme)) {}

  getAll(): readonly Scheme[] {
    return this.schemes;
  }

  findById(id: string): Scheme | undefined {
    return this.schemes.find((scheme) => scheme.id === id);
  }

  searchAndFilter(filters: SchemeFilters): Scheme[] {
    const search = filters.search?.trim().toLowerCase();
    const state = filters.state && filters.state !== 'All' ? normalize(filters.state) : undefined;

    return this.schemes.filter((scheme) => {
      if (filters.category && filters.category !== 'All' && scheme.category !== filters.category) return false;
      if (filters.status && filters.status !== 'All' && scheme.verification.status !== filters.status) return false;
      if (state && !coversState(scheme.eligibility, state)) return false;
      if (search && !JSON.stringify(scheme).toLowerCase().includes(search)) return false;
      return true;
    });
  }

  findByIds(ids: string[]): Scheme[] {
    return ids.map((id) => this.findById(id)).filter((scheme): scheme is Scheme => scheme !== undefined);
  }
}

function coversState(condition: Condition, requestedState: string): boolean {
  if (condition.type === 'state') {
    return condition.states.some((state) => {
      const normalizedState = normalize(state);
      return normalizedState === 'allindia' || normalizedState === requestedState;
    });
  }
  if (condition.type === 'AND') {
    return condition.conditions.every((child) => coversState(child, requestedState));
  }
  if (condition.type === 'OR') {
    return condition.conditions.some((child) => coversState(child, requestedState));
  }
  return true;
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}
