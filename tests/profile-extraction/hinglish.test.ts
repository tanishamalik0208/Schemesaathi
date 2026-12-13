import { describe, expect, it } from 'vitest';
import { extractProfile } from '../../packages/profile-extraction/src/index.js';

describe('Hinglish profile extraction', () => {
  it('extracts mixed-language age and state', () => {
    const result = extractProfile('Meri age 20 years hai. Main Delhi se hu.');
    expect(result.profile.age).toMatchObject({ value: 20, status: 'confirmed' });
    expect(result.profile.state).toMatchObject({ value: 'Delhi', status: 'confirmed' });
  });

  it('handles Roman Hindi spelling variations', () => {
    const result = extractProfile('Main kisan hu.');
    expect(result.profile.occupation).toMatchObject({ value: 'farmer', status: 'confirmed' });
  });

  it('extracts BTech student occupation and education', () => {
    const result = extractProfile('Main BTech student hu.');
    expect(result.profile.occupation).toMatchObject({ value: 'student', status: 'confirmed' });
    expect(result.profile.education).toMatchObject({ value: 'BTech', status: 'confirmed' });
  });

  it('normalizes family income and year period', () => {
    const result = extractProfile('Family income 2 lakh per year hai.');
    expect(result.profile.annualFamilyIncome).toMatchObject({
      value: 200000,
      status: 'confirmed',
      evidence: { incomeType: 'family', period: 'annual', unit: 'lakh' },
    });
  });

  it('marks approximate income as unconfirmed', () => {
    const result = extractProfile('Mere ghar ki annual income around 2 lakh hai.');
    expect(result.profile.annualFamilyIncome).toMatchObject({
      value: 200000,
      status: 'unconfirmed',
    });
  });
});
