import { describe, expect, it } from 'vitest';
import { extractProfile } from '../../packages/profile-extraction/src/index.js';

describe('Ambiguous profile extraction', () => {
  it('marks approximate age as unconfirmed', () => {
    const result = extractProfile('Age approximately 20.');
    expect(result.profile.age).toMatchObject({ value: 20, status: 'unconfirmed' });
    expect(result.unconfirmedFields).toContain('age');
  });

  it('marks uncertain state as unconfirmed', () => {
    const result = extractProfile('I might be from Delhi.');
    expect(result.profile.state).toMatchObject({ value: 'Delhi', status: 'unconfirmed' });
  });

  it('marks uncertain family income as unconfirmed', () => {
    const result = extractProfile('My family income is around 2 lakh, I think.');
    expect(result.profile.annualFamilyIncome).toMatchObject({
      value: 200000,
      status: 'unconfirmed',
    });
  });

  it('marks conflicting age values as unconfirmed', () => {
    const result = extractProfile('I am 20. Maybe I am 30.');
    expect(result.profile.age).toMatchObject({ value: 20, status: 'unconfirmed' });
  });

  it('does not invent a missing value', () => {
    const result = extractProfile('Maybe I am a student.');
    expect(result.profile.occupation).toMatchObject({ value: 'student', status: 'unconfirmed' });
    expect(result.profile.age.status).toBe('missing');
  });
});
