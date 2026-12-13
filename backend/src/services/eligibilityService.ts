import type { Profile } from '../types/scheme.js';
import { ApiError } from '../errors/ApiError.js';
import type { SchemeRepository } from '../repositories/schemeRepository.js';
import { evaluateProfile } from './eligibilityEngine.js';

export function createEligibilityService(repository: SchemeRepository) {
  return {
    evaluate(profile: Profile, schemeId?: string) {
      if (schemeId) {
        const scheme = repository.findById(schemeId);
        if (!scheme) throw new ApiError(404, 'NOT_FOUND', 'Scheme not found.');
        return {
          schemeId: scheme.id,
          scheme: {
            id: scheme.id,
            name: scheme.name,
            category: scheme.category,
            verification: scheme.verification,
          },
          result: evaluateProfile(scheme.eligibility, profile),
        };
      }

      return repository.searchAndFilter({}).filter((scheme) => scheme.verification.status !== 'demo').map((scheme) => ({
        schemeId: scheme.id,
        name: scheme.name,
        verification: scheme.verification.status,
        result: evaluateProfile(scheme.eligibility, profile),
      }));
    },
  };
}
