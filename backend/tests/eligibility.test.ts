import { describe, expect, it } from 'vitest';
import { evaluateCondition, evaluateProfile, normaliseState } from '../src/services/eligibilityEngine.js';
import type { Condition } from '../src/types/scheme.js';

describe('eligibility engine', () => {
  it('passes age at minimum and maximum boundaries', () => {
    const rule: Condition = { type: 'age', min: 18, max: 60, label: 'Age' };
    expect(evaluateCondition(rule, { age: 18 }).status).toBe('PASS');
    expect(evaluateCondition(rule, { age: 60 }).status).toBe('PASS');
    expect(evaluateCondition(rule, { age: 17 }).status).toBe('FAIL');
    expect(evaluateCondition(rule, { age: 61 }).status).toBe('FAIL');
  });

  it('returns UNKNOWN for missing income instead of PASS', () => {
    const rule: Condition = { type: 'income', max: 300000, label: 'Income' };
    expect(evaluateCondition(rule, {}).status).toBe('UNKNOWN');
    expect(evaluateCondition(rule, { annualIncome: 300000 }).status).toBe('PASS');
    expect(evaluateCondition(rule, { annualIncome: 300001 }).status).toBe('FAIL');
  });

  it('supports nested AND and OR rules', () => {
    const rule: Condition = {
      type: 'AND',
      label: 'Nested',
      conditions: [
        { type: 'state', states: ['Delhi'], label: 'State' },
        { type: 'OR', label: 'Student or farmer', conditions: [
          { type: 'occupation', values: ['student'], label: 'Student' },
          { type: 'occupation', values: ['farmer'], label: 'Farmer' },
        ] },
      ],
    };
    expect(evaluateProfile(rule, { state: 'Delhi', occupation: 'student' }).overall).toBe('MATCH');
    expect(evaluateProfile(rule, { state: 'Mumbai', occupation: 'student' }).overall).toBe('FAIL');
    expect(evaluateProfile(rule, {}).missingFields).toContain('state');
  });

  it('normalises common Delhi state names', () => {
    expect(normaliseState('New Delhi')).toBe('delhi');
    expect(normaliseState('NCT of Delhi')).toBe('delhi');
  });

  it('treats All India as wildcard coverage and preserves state-specific matching', () => {
    const allIndia: Condition = { type: 'state', states: ['All India'], label: 'National coverage' };
    const delhiOnly: Condition = { type: 'state', states: ['Delhi'], label: 'Delhi coverage' };

    expect(evaluateCondition(allIndia, { state: 'Delhi' }).status).toBe('PASS');
    expect(evaluateCondition(allIndia, { state: 'Punjab' }).status).toBe('PASS');
    expect(evaluateCondition(delhiOnly, { state: 'Delhi' }).status).toBe('PASS');
    expect(evaluateCondition(delhiOnly, { state: 'Punjab' }).status).toBe('FAIL');
    expect(evaluateCondition(allIndia, {}).status).toBe('UNKNOWN');
  });

  it('evaluates occupation, education and boolean conditions', () => {
    const occupation: Condition = {
      type: 'occupation',
      values: ['student', 'farmer'],
      label: 'Occupation',
    };
    const education: Condition = {
      type: 'education',
      values: ['Graduate'],
      label: 'Education',
    };
    const boolean: Condition = {
      type: 'boolean',
      field: 'isBpl',
      value: true,
      label: 'BPL status',
    };

    expect(evaluateCondition(occupation, { occupation: 'student' }).status).toBe('PASS');
    expect(evaluateCondition(occupation, { occupation: 'employed' }).status).toBe('FAIL');
    expect(evaluateCondition(education, { education: 'Graduate' }).status).toBe('PASS');
    expect(evaluateCondition(education, {}).status).toBe('UNKNOWN');
    expect(evaluateCondition(boolean, { isBpl: true }).status).toBe('PASS');
    expect(evaluateCondition(boolean, { isBpl: false }).status).toBe('FAIL');
  });

  it('returns UNKNOWN for unsupported conditions without inventing eligibility', () => {
    const unsupported: Condition = {
      type: 'unsupported',
      label: 'Future condition',
      reason: 'This condition is unsupported.',
    };

    expect(evaluateCondition(unsupported, {}).status).toBe('UNKNOWN');
    expect(evaluateProfile(unsupported, {}).overall).toBe('UNKNOWN');
  });
});
