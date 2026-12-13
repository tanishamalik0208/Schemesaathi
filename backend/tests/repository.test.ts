import { describe, expect, it } from 'vitest';
import { schemes as sharedSchemes } from '@schemesaathi/scheme-data';
import type { Condition as SharedCondition, Scheme as SharedScheme } from '@schemesaathi/scheme-data';
import { adaptCondition, adaptScheme } from '../src/adapters/schemeDataAdapter.js';
import { JsonSchemeRepository } from '../src/repositories/jsonSchemeRepository.js';
import type { Condition, Scheme } from '../src/types/scheme.js';

function makeScheme(id: string, eligibility: Condition): Scheme {
  return {
    id,
    name: id,
    department: 'Test department',
    category: 'Test',
    description: 'Repository test fixture.',
    benefits: [],
    eligibility,
    eligibilitySummary: [],
    documents: [],
    applicationProcess: [],
    applicationUrl: null,
    informationSources: [],
    verification: { status: 'demo', lastCheckedAt: '2026-01-01', sources: [] },
    status: 'Active',
    lastCheckedAt: '2026-01-01',
    disclaimer: 'Test fixture only.',
  };
}

function stateRule(...states: string[]): Condition {
  return { type: 'state', states, label: 'State coverage' };
}

function matchingIds(schemes: Scheme[], state: string): string[] {
  return new JsonSchemeRepository(schemes).searchAndFilter({ state }).map((scheme) => scheme.id);
}

describe('JSON scheme repository state filtering', () => {
  it('loads and adapts the shared verified dataset by default', () => {
    const repository = new JsonSchemeRepository();
    expect(repository.getAll()).toHaveLength(sharedSchemes.length);
    expect(repository.getAll().map((scheme) => scheme.id)).toEqual(sharedSchemes.map((scheme) => scheme.id));

    const source = sharedSchemes[0];
    const adapted = repository.findById(source.id);
    expect(adapted).toMatchObject({
      id: source.id,
      name: source.name,
      department: source.department,
      documents: source.requiredDocuments,
      applicationProcess: source.applicationSteps,
      applicationUrl: source.officialApplicationUrl,
      schemeStatus: source.schemeStatus,
      sources: source.sources,
    });
    expect(adapted?.eligibility.sourceIds).toEqual(source.eligibility.sourceIds);
  });

  it('preserves nested condition sourceIds and full source metadata', () => {
    const source = structuredClone(sharedSchemes[0]);
    const adapted = adaptScheme(source);

    expect(adapted.eligibility.sourceIds).toEqual(source.eligibility.sourceIds);
    expect(adapted.eligibility.type).toBe('AND');
    if (adapted.eligibility.type === 'AND') {
      expect(adapted.eligibility.conditions.map((condition) => condition.sourceIds))
        .toEqual(source.eligibility.type === 'AND'
          ? source.eligibility.conditions.map((condition) => condition.sourceIds)
          : []);
    }
    expect(adapted.sources).toEqual(source.sources);
  });

  it('maps unsupported runtime conditions to an UNKNOWN-safe condition', () => {
    const unsupported = {
      type: 'future-condition',
      label: 'Future condition',
      sourceIds: ['source-one'],
    } as unknown as SharedCondition;

    expect(adaptCondition(unsupported)).toEqual({
      type: 'unsupported',
      label: 'Future condition',
      sourceIds: ['source-one'],
      reason: 'This eligibility condition type (future-condition) is not supported by the current evaluation engine.',
    });
  });

  it.each([
    ['active', 'Active'],
    ['limited_or_review', 'Limited / review'],
    ['closed', 'Closed'],
    ['unknown', 'Unknown'],
  ] as const)('maps %s schemeStatus to %s display status', (schemeStatus, displayStatus) => {
    const source = structuredClone(sharedSchemes[0]);
    source.schemeStatus = schemeStatus;
    const adapted = adaptScheme(source);

    expect(adapted.schemeStatus).toBe(schemeStatus);
    expect(adapted.status).toBe(displayStatus);
  });

  it.each([undefined, 'unexpected'])('rejects missing or unexpected scheme statuses', (schemeStatus) => {
    const source = structuredClone(sharedSchemes[0]) as unknown as Record<string, unknown>;
    source.schemeStatus = schemeStatus;

    expect(() => adaptScheme(source as unknown as SharedScheme)).toThrow();
  });

  it('requires all state conditions in AND groups while ignoring non-state conditions', () => {
    const schemes = [
      makeScheme('delhi-and-age', {
        type: 'AND',
        label: 'Delhi and adult',
        conditions: [
          stateRule('Delhi'),
          { type: 'age', min: 18, label: 'Adult applicant' },
        ],
      }),
      makeScheme('conflicting-and', {
        type: 'AND',
        label: 'Conflicting states',
        conditions: [stateRule('Delhi'), stateRule('Punjab')],
      }),
    ];

    expect(matchingIds(schemes, 'Delhi')).toEqual(['delhi-and-age']);
    expect(matchingIds(schemes, 'Punjab')).toEqual([]);
  });

  it('matches any covered branch in OR groups and keeps unrestricted branches available', () => {
    const schemes = [
      makeScheme('delhi-or-punjab', {
        type: 'OR',
        label: 'Delhi or Punjab',
        conditions: [stateRule('Delhi'), stateRule('Punjab')],
      }),
      makeScheme('delhi-or-occupation', {
        type: 'OR',
        label: 'Delhi or farmer',
        conditions: [
          stateRule('Delhi'),
          { type: 'occupation', values: ['farmer'], label: 'Farmer' },
        ],
      }),
      makeScheme('all-india', stateRule('All India')),
      makeScheme('no-state-rule', { type: 'age', min: 18, label: 'Adult applicant' }),
    ];

    expect(matchingIds(schemes, 'Delhi')).toEqual(['delhi-or-punjab', 'delhi-or-occupation', 'all-india', 'no-state-rule']);
    expect(matchingIds(schemes, 'Punjab')).toEqual(['delhi-or-punjab', 'delhi-or-occupation', 'all-india', 'no-state-rule']);
    expect(matchingIds(schemes, 'Haryana')).toEqual(['delhi-or-occupation', 'all-india', 'no-state-rule']);
  });
});
