import { describe, expect, it } from 'vitest';
import {
  extractProfile,
  mergeProfileField,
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

  it.each([
    ['PAN ABCDE1234F', 'ABCDE1234F'],
    ['bank account 1234567890123456', '1234567890123456'],
  ])('rejects sensitive identifier-like input: %s', (input, sensitiveValue) => {
    const result = extractProfile(`I am 20. ${input}.`);
    expect(result.errors).toEqual(['Sensitive identifier-like information was rejected.']);
    expect(result.profile.age.status).toBe('missing');
    expect(JSON.stringify(result)).not.toContain(sensitiveValue);
  });

  it('provides deterministic mock output', () => {
    const first = mockProfileExtractor.extract('I live in Delhi.');
    const second = mockProfileExtractor.extract('I live in Delhi.');
    expect(first).toEqual(second);
    expect(first.extractionMode).toBe('mock-rule-based');
  });

  it('supports manual fallback merge semantics', () => {
    const manualConfirmed = {
      value: 25,
      status: 'confirmed' as const,
      evidence: { confidence: 1, explanation: 'Manual entry.', source: 'rule-based' as const },
    };
    const uncertain = extractProfile('Maybe I am 20.');
    const missing = extractProfile('I live in Delhi.');
    expect(mergeProfileField(manualConfirmed, uncertain.profile.age)).toEqual(manualConfirmed);
    expect(mergeProfileField(manualConfirmed, missing.profile.age)).toEqual(manualConfirmed);

    const manualMissing = {
      value: null,
      status: 'missing' as const,
      evidence: { confidence: 0, explanation: 'Missing.', source: 'rule-based' as const },
    };
    expect(mergeProfileField(manualMissing, uncertain.profile.age)).toEqual(uncertain.profile.age);
  });

  it('rejects missingFields inconsistencies', () => {
    const result = extractProfile("I'm a student.");
    const malformed = structuredClone(result);
    malformed.missingFields = ['age', 'state'];
    expect(validateExtractionResponse(malformed).some((error) =>
      error.includes('missingFields is missing annualFamilyIncome'))).toBe(true);

    malformed.missingFields = ['age', 'state', 'occupation', 'annualFamilyIncome'];
    expect(validateExtractionResponse(malformed).some((error) =>
      error.includes('but its field is not missing'))).toBe(true);
  });

  it('rejects unconfirmedFields inconsistencies', () => {
    const result = extractProfile('Maybe I am 20.');
    const malformed = structuredClone(result);
    malformed.unconfirmedFields = [];
    expect(validateExtractionResponse(malformed).some((error) =>
      error.includes('unconfirmedFields is missing age'))).toBe(true);

    malformed.unconfirmedFields = ['age', 'age'];
    expect(validateExtractionResponse(malformed).some((error) =>
      error.includes('duplicate fields'))).toBe(true);
  });

  it('rejects status and value inconsistencies', () => {
    const result = extractProfile('I am 20.');
    const malformed = structuredClone(result);
    malformed.profile.age.status = 'missing';
    malformed.profile.age.value = 20;
    expect(validateExtractionResponse(malformed).some((error) =>
      error.includes('missing fields must have null values'))).toBe(true);

    malformed.profile.age.status = 'unconfirmed';
    malformed.profile.age.value = null;
    expect(validateExtractionResponse(malformed).some((error) =>
      error.includes('unconfirmed fields cannot have null values'))).toBe(true);
  });
});
