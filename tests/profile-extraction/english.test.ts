import { describe, expect, it } from 'vitest';
import { extractProfile } from '../../packages/profile-extraction/src/index.js';

describe('English profile extraction', () => {
  it('extracts age', () => {
    const result = extractProfile("I'm 20 years old.");
    expect(result.profile.age).toMatchObject({ value: 20, status: 'confirmed' });
  });

  it('extracts state', () => {
    const result = extractProfile('I live in Delhi.');
    expect(result.profile.state).toMatchObject({ value: 'Delhi', status: 'confirmed' });
  });

  it('extracts occupation', () => {
    const result = extractProfile('I am a student.');
    expect(result.profile.occupation).toMatchObject({ value: 'student', status: 'confirmed' });
  });

  it('extracts annual family income', () => {
    const result = extractProfile('My annual family income is 2.5 lakh.');
    expect(result.profile.annualFamilyIncome).toMatchObject({
      value: 250000,
      status: 'confirmed',
      evidence: { incomeType: 'family', period: 'annual', unit: 'lakh' },
    });
  });

  it('extracts combined profile fields', () => {
    const result = extractProfile(
      "I'm 20 years old. I live in Delhi. I am a student. My annual family income is 2 lakh.",
    );
    expect(result.profile.age).toMatchObject({ value: 20, status: 'confirmed' });
    expect(result.profile.state).toMatchObject({ value: 'Delhi', status: 'confirmed' });
    expect(result.profile.occupation).toMatchObject({ value: 'student', status: 'confirmed' });
    expect(result.profile.annualFamilyIncome).toMatchObject({
      value: 200000,
      status: 'confirmed',
    });
  });

  it('preserves individual monthly income without annual conversion', () => {
    const result = extractProfile('I earn around 15000 per month.');
    expect(result.profile.individualIncome).toMatchObject({
      value: 15000,
      status: 'unconfirmed',
      evidence: { incomeType: 'individual', period: 'monthly' },
    });
    expect(result.profile.annualFamilyIncome.status).toBe('missing');
  });

  it('normalizes direct rupee and thousand inputs', () => {
    const rupees = extractProfile('₹200000');
    expect(rupees.profile.annualFamilyIncome).toMatchObject({
      value: 200000,
      status: 'unconfirmed',
      evidence: { period: 'unknown', incomeType: 'unknown', unit: 'rupees' },
    });
    const thousand = extractProfile('50 thousand');
    expect(thousand.profile.annualFamilyIncome).toMatchObject({
      value: 50000,
      status: 'unconfirmed',
      evidence: { period: 'unknown', incomeType: 'unknown', unit: 'thousand' },
    });
  });

  it.each([
    ['200000 rupees', 200000, 'rupees'],
    ['2 lakhs', 200000, 'lakh'],
    ['2 lacs', 200000, 'lakh'],
  ])('normalizes direct income variant %s', (input, value, unit) => {
    const result = extractProfile(input);
    expect(result.profile.annualFamilyIncome).toMatchObject({
      value,
      status: 'unconfirmed',
      evidence: { period: 'unknown', incomeType: 'unknown', unit },
    });
  });

  it.each([
    ['2 lakh', 200000, 'lakh'],
    ['2 lakhs', 200000, 'lakh'],
    ['2 lac', 200000, 'lakh'],
    ['2 lacs', 200000, 'lakh'],
    ['2 lakh rupees', 200000, 'lakh'],
    ['2 लाख', 200000, 'lakh'],
    ['2 लाख रुपये', 200000, 'lakh'],
    ['50 thousand', 50000, 'thousand'],
    ['50 thousand rupees', 50000, 'thousand'],
    ['50 हजार', 50000, 'thousand'],
    ['50 हजार रुपये', 50000, 'thousand'],
  ])('normalizes annual family income variation %s', (income, value, unit) => {
    const result = extractProfile(`My annual family income is ${income}.`);
    expect(result.profile.annualFamilyIncome).toMatchObject({
      value,
      status: 'confirmed',
      evidence: { incomeType: 'family', period: 'annual', unit },
    });
  });

  it.each([
    ['Annual income 2 lakh', 200000, 'lakh'],
    ['Annual income 2 लाख', 200000, 'lakh'],
    ['Annual income 50 हजार रुपये', 50000, 'thousand'],
  ])('normalizes explicit annual period without inventing income type: %s', (input, value, unit) => {
    const result = extractProfile(input);
    expect(result.profile.annualFamilyIncome).toMatchObject({
      value,
      status: 'unconfirmed',
      evidence: {
        incomeType: 'unknown',
        period: 'annual',
        unit,
      },
    });
  });
});
