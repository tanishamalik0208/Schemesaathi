import type { Scheme } from '../types/scheme.js';

export interface SchemeFilters {
  search?: string;
  category?: string;
  state?: string;
  status?: string;
}

export interface SchemeRepository {
  getAll(): readonly Scheme[];
  findById(id: string): Scheme | undefined;
  searchAndFilter(filters: SchemeFilters): Scheme[];
  findByIds(ids: string[]): Scheme[];
}
