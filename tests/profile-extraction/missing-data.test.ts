import { describe, expect, it } from 'vitest';
import {
  extractProfile,
  mockProfileExtractor,
  validateExtractionResponse,
} from '../../packages/profile-extraction/src/index.js';

describe('Missing data and validation', () => {
  it('returns explicit missing fields for occupation-only input', () => {
    const result = extractProfile("I'm a student.");
    expect(result.profile.occupation).toMatchObject({ value: 'student', status: 'confirmed' });
    expect(result.profile.age).toMatchObject({ value: null, status: 'missing' });
    expect(result.profile.state).toMatchObject({ value: null, status: 'missing' });
    expect(result.profile.annualFamilyIncome).toMatchObject({ value: null, status: 'missing' });
    expect(result.missingFields).toEqual(['age', 'state', 'annualFamilyIncome']);
  });

  it('handles empty input safely', () => {
    const result = extractProfile('');
    expect(result.errors).toHaveLength(1);
    expect(result.missingFields).toEqual(['age', 'state', 'occupation', 'annualFamilyIncome']);
  });

  it('handles malformed input safely', () => {
    const result = extractProfile(null);
    expect(result.errors).toEqual(['Input must be a string.']);
    expect(validateExtractionResponse(result)).toEqual([]);
  });

  it('rejects invalid age and income values', () => {
    expect(extractProfile('I am 121 years old').profile.age.status).toBe('missing');
    expect(extractProfile('My annual family income is 200000000 lakh').profile.annualFamilyIncome.status)
      .toBe('missing');
  });

  it('rejects sensitive identifiers before extraction', () => {
    const result = extractProfile('I am 20. Aadhaar 1234 5678 9012.');
    expect(result.errors).toEqual(['Sensitive identifier-like information was rejected.']);
    expect(result.profile.age.status).toBe('missing');
    expect(JSON.stringify(result)).not.toContain('1234');
  });

  it('provides deterministic mock output', () => {
    const first = mockProfileExtractor.extract('I live in Delhi.');
    const second = mockProfileExtractor.extract('I live in Delhi.');
    expect(first).toEqual(second);
    expect(first.extractionMode).toBe('mock-rule-based');
  });

  it('supports manual fallback merge semantics', () => {
    const uncertain = extractProfile('Maybe I am 20.');
    const manualConfirmed = { value: 25, status: 'confirmed' as const };
    const merged = uncertain.profile.age.status === 'confirmed'
      ? uncertain.profile.age
      : manualConfirmed;
    expect(merged).toEqual(manualConfirmed);
  });
});
