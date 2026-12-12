import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { schemes } from '../src/index.js';
import { validateSchemes } from '../src/schema.js';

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

  it('requires official sources for verified schemes', () => {
    const verified = schemes.filter((scheme) => scheme.verification.status === 'verified');
    expect(verified.length).toBeGreaterThanOrEqual(8);
    for (const scheme of verified) {
      expect(scheme.sources.length).toBeGreaterThan(0);
      expect(scheme.sources.every((source) => source.url.startsWith('https://'))).toBe(true);
    }
  });

  it('has valid source dates and eligibility source references', () => {
    expect(validateSchemes(schemes)).toEqual([]);
    for (const scheme of schemes) {
      for (const source of scheme.sources) {
        expect(source.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
      for (const rule of scheme.eligibility) {
        expect(rule.sourceIds.every((id) => scheme.sources.some((source) => source.id === id))).toBe(true);
      }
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
    expect(validateSchemes([invalid]).some((error) => error.field === 'verification.status')).toBe(true);
  });

  it('detects duplicate records', () => {
    expect(validateSchemes([schemes[0], schemes[0]]).some((error) => error.field === 'id')).toBe(true);
  });

  it('detects broken source references', () => {
    const invalid = structuredClone(schemes[0]) as Record<string, unknown>;
    const benefit = (invalid.benefits as Array<Record<string, unknown>>)[0];
    benefit.sourceIds = ['missing-source'];
    expect(validateSchemes([invalid]).some((error) => error.field === 'benefits[0].sourceIds')).toBe(true);
  });
});
