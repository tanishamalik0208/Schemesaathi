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
});
