import { describe, expect, it } from 'vitest';
import { extractProfile } from '../../packages/profile-extraction/src/index.js';

describe('Hindi profile extraction', () => {
  it('extracts age', () => {
    const result = extractProfile('मेरी उम्र 20 साल है।');
    expect(result.profile.age).toMatchObject({ value: 20, status: 'confirmed' });
  });

  it('extracts state', () => {
    const result = extractProfile('मैं दिल्ली से हूँ।');
    expect(result.profile.state).toMatchObject({ value: 'Delhi', status: 'confirmed' });
  });

  it('extracts occupation', () => {
    const result = extractProfile('मैं विद्यार्थी हूँ।');
    expect(result.profile.occupation).toMatchObject({ value: 'student', status: 'confirmed' });
  });

  it('extracts farmer occupation', () => {
    const result = extractProfile('मैं किसान हूँ।');
    expect(result.profile.occupation).toMatchObject({ value: 'farmer', status: 'confirmed' });
  });

  it('extracts family income with canonical units', () => {
    const result = extractProfile('मेरे परिवार की सालाना आय 2 लाख रुपये है।');
    expect(result.profile.annualFamilyIncome).toMatchObject({
      value: 200000,
      status: 'confirmed',
      evidence: { incomeType: 'family', period: 'annual', unit: 'lakh' },
    });
  });

  it('normalizes decimal lakh and thousand income values', () => {
    const decimal = extractProfile('मेरे परिवार की सालाना आय 2.5 लाख रुपये है।');
    expect(decimal.profile.annualFamilyIncome).toMatchObject({
      value: 250000,
      status: 'confirmed',
      evidence: { incomeType: 'family', period: 'annual', unit: 'lakh' },
    });

    const thousand = extractProfile('मेरे परिवार की सालाना आय 50 हजार रुपये है।');
    expect(thousand.profile.annualFamilyIncome).toMatchObject({
      value: 50000,
      status: 'confirmed',
      evidence: { incomeType: 'family', period: 'annual', unit: 'thousand' },
    });
  });

  it('normalizes the हज़ार spelling and Hindi individual monthly income', () => {
    const hazaar = extractProfile('मेरे परिवार की सालाना आय 50 हज़ार रुपये है।');
    expect(hazaar.profile.annualFamilyIncome).toMatchObject({
      value: 50000,
      status: 'confirmed',
      evidence: { incomeType: 'family', period: 'annual', unit: 'thousand' },
    });

    const individual = extractProfile('मैं 15000 प्रति माह कमाता हूँ।');
    expect(individual.profile.individualIncome).toMatchObject({
      value: 15000,
      status: 'confirmed',
      evidence: { incomeType: 'individual', period: 'monthly', unit: undefined },
    });
  });
});
