import type {
  Condition as SharedCondition,
  Scheme as SharedScheme,
} from '@schemesaathi/scheme-data';
import type { Condition, Scheme, SchemeSource } from '../types/scheme.js';

const disclaimer = 'SchemeSaathi provides informational guidance only. Confirm details with the relevant authority.';

export function adaptCondition(condition: SharedCondition): Condition {
  const sourceIds = [...condition.sourceIds];
  switch (condition.type) {
    case 'age':
    case 'income':
      return { ...condition, sourceIds };
    case 'state':
    case 'occupation':
    case 'education':
    case 'boolean':
      return { ...condition, sourceIds };
    case 'AND':
    case 'OR':
      return {
        ...condition,
        sourceIds,
        conditions: condition.conditions.map(adaptCondition),
      };
  }
}

export function adaptScheme(source: SharedScheme): Scheme {
  const sources: SchemeSource[] = source.sources.map((item) => ({ ...item }));
  const status = source.schemeStatus === 'active' ? 'Active' : 'Limited / review';

  return {
    id: source.id,
    name: source.name,
    department: source.department,
    category: source.category,
    description: source.description,
    benefits: [...source.benefits],
    eligibility: adaptCondition(source.eligibility),
    eligibilitySummary: [...source.eligibilitySummary],
    documents: [...source.requiredDocuments],
    applicationProcess: [...source.applicationSteps],
    applicationUrl: source.officialApplicationUrl,
    informationSources: sources.map(({ title, url }) => ({ title, url })),
    verification: {
      status: source.verification.status,
      lastCheckedAt: source.verification.lastCheckedAt,
      sources: sources.map(({ title, url, checkedAt }) => ({ title, url, checkedAt })),
    },
    status,
    lastCheckedAt: source.verification.lastCheckedAt,
    disclaimer,
    geographicalCoverage: source.geographicalCoverage,
    manualChecks: [...source.manualChecks],
    evaluationMode: source.evaluationMode,
    schemeStatus: source.schemeStatus,
    statusNote: source.statusNote,
    applicationWindow: source.applicationWindow,
    applicationAvailability: source.applicationAvailability,
    unknownFields: [...source.unknownFields],
    sources,
  };
}
