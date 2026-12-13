import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { schemes } from '../src/index.js';
import { isCondition, validateScheme, validateSchemes } from '../src/schema.js';
import type { Condition } from '../src/types.js';

function conditionSourceIds(condition: Condition): string[] {
  const ids = [...condition.sourceIds];
  if (condition.type === 'AND' || condition.type === 'OR') {
    condition.conditions.forEach((child) => ids.push(...conditionSourceIds(child)));
  }
  return ids;
}

describe('scheme dataset', () => {
  it('imports and validates the dataset', () => {
    expect(validateSchemes(schemes)).toEqual([]);
  });

  it('parses the JSON source', () => {
    const json = readFileSync(new URL('../src/schemes.json', import.meta.url), 'utf8');
    expect(() => JSON.parse(json)).not.toThrow();
  });

  it('uses unique scheme IDs', () => {
    const ids = schemes.map((scheme) => scheme.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('uses unique source IDs across the dataset', () => {
    const ids = schemes.flatMap((scheme) => scheme.sources.map((source) => source.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('requires official sources for verified schemes', () => {
    const verified = schemes.filter((scheme) => scheme.verification.status === 'verified');
    expect(verified.length).toBe(6);
    expect(schemes.filter((scheme) => scheme.verification.status === 'needs_review')).toHaveLength(2);
    for (const scheme of verified) {
      expect(scheme.sources.length).toBeGreaterThan(0);
      expect(scheme.sources.every((source) => source.url.startsWith('https://'))).toBe(true);
    }
  });

  it('records specific supported claims', () => {
    for (const scheme of schemes) {
      for (const source of scheme.sources) {
        expect(source.supportedClaims.every((claim) =>
          !claim.startsWith('Official source for'))).toBe(true);
      }
    }
  });

  it('ties official application URLs to supporting sources', () => {
    for (const scheme of schemes) {
      const source = scheme.sources.find((item) => item.id === scheme.officialApplicationUrlSourceId);
      expect(source).toBeDefined();
      expect(source!.supportedClaims.some((claim) =>
        /application|portal|listing|registration/i.test(claim))).toBe(true);
    }
  });

  it('has valid source dates and eligibility source references', () => {
    expect(validateSchemes(schemes)).toEqual([]);
    for (const scheme of schemes) {
      for (const source of scheme.sources) {
        expect(source.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
      expect(isCondition(scheme.eligibility)).toBe(true);
      expect(conditionSourceIds(scheme.eligibility).every((id) =>
        scheme.sources.some((source) => source.id === id))).toBe(true);
    }
  });

  it('keeps unavailable information explicit', () => {
    for (const scheme of schemes) {
      expect(scheme.unknownFields).toBeInstanceOf(Array);
      expect(scheme.unknownFields.length).toBeGreaterThan(0);
    }
  });

  it('rejects invalid verification statuses', () => {
    const invalid = structuredClone(schemes[0]) as Record<string, unknown>;
    invalid.verification = { status: 'not-a-status', lastCheckedAt: '2026-12-12' };
    expect(validateScheme(invalid).some((error) => error.includes('verification.status'))).toBe(true);
  });

  it('rejects generic supported claims', () => {
    const invalid = structuredClone(schemes[0]) as Record<string, unknown>;
    const sources = invalid.sources as Array<Record<string, unknown>>;
    sources[0].supportedClaims = [`Official source for ${String(invalid.name)}`];
    expect(validateScheme(invalid).some((error) => error.includes('supportedClaims'))).toBe(true);
  });

  it('detects duplicate records', () => {
    expect(validateSchemes([schemes[0], schemes[0]]).some((error) => error.includes('Duplicate scheme id'))).toBe(true);
  });

  it('detects broken source references', () => {
    const invalid = structuredClone(schemes[0]) as Record<string, unknown>;
    const eligibility = invalid.eligibility as Record<string, unknown>;
    eligibility.sourceIds = ['missing-source'];
    expect(validateScheme(invalid).some((error) => error.includes('source reference'))).toBe(true);
  });
});
