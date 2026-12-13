import { ApiError } from '../errors/ApiError.js';
import type { SchemeFilters, SchemeRepository } from '../repositories/schemeRepository.js';

export interface SchemeListParams extends SchemeFilters {
  page?: number;
  limit?: number;
}

export interface SchemeListResult {
  schemes: ReturnType<SchemeRepository['searchAndFilter']>;
  pagination?: { page: number; limit: number; total: number; totalPages: number };
}

export function createSchemeService(repository: SchemeRepository) {
  return {
    list(params: SchemeListParams = {}): SchemeListResult {
      const matches = repository.searchAndFilter(params);
      if (params.page === undefined && params.limit === undefined) return { schemes: matches };

      const page = params.page ?? 1;
      const limit = params.limit ?? 10;
      const start = (page - 1) * limit;
      return {
        schemes: matches.slice(start, start + limit),
        pagination: { page, limit, total: matches.length, totalPages: Math.ceil(matches.length / limit) },
      };
    },

    get(id: string) {
      return repository.findById(id);
    },

    compare(ids: string[]) {
      const schemes = repository.findByIds(ids);
      if (schemes.length !== ids.length) {
        const foundIds = new Set(schemes.map((scheme) => scheme.id));
        const missingIds = ids.filter((id) => !foundIds.has(id));
        throw new ApiError(404, 'NOT_FOUND', 'One or more schemes were not found.', missingIds);
      }
      return schemes;
    },

    categories() {
      return ['All', ...new Set(repository.getAll().map((scheme) => scheme.category))];
    },
  };
}
