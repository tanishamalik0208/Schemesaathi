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

  it('evaluates uncertainty per extracted field', () => {
    const uncertainAge = extractProfile('Maybe I am 20. I live in Delhi.');
    expect(uncertainAge.profile.age.status).toBe('unconfirmed');
    expect(uncertainAge.profile.state.status).toBe('confirmed');

    const uncertainState = extractProfile('I am 20. Maybe I live in Delhi.');
    expect(uncertainState.profile.age.status).toBe('confirmed');
    expect(uncertainState.profile.state.status).toBe('unconfirmed');

    const commaSeparated = extractProfile('Maybe I am 20, I live in Delhi.');
    expect(commaSeparated.profile.age.status).toBe('unconfirmed');
    expect(commaSeparated.profile.state.status).toBe('confirmed');

    const commaSeparatedReverse = extractProfile('I am 20, Maybe I live in Delhi.');
    expect(commaSeparatedReverse.profile.age.status).toBe('confirmed');
    expect(commaSeparatedReverse.profile.state.status).toBe('unconfirmed');
  });

  it('does not let uncertainty in one income field affect another', () => {
    const result = extractProfile(
      'Maybe I earn 15000 per month. My annual family income is 2 lakh.',
    );
    expect(result.profile.individualIncome.status).toBe('unconfirmed');
    expect(result.profile.annualFamilyIncome).toMatchObject({
      value: 200000,
      status: 'confirmed',
    });
  });

  it('marks trailing uncertainty as unconfirmed for the relevant field', () => {
    const familyIncome = extractProfile('My family income is 2 lakh, I think.');
    expect(familyIncome.profile.annualFamilyIncome).toMatchObject({
      value: 200000,
      status: 'unconfirmed',
    });

    const state = extractProfile('I live in Delhi, maybe.');
    expect(state.profile.state).toMatchObject({
      value: 'Delhi',
      status: 'unconfirmed',
    });

    const age = extractProfile('I am 20, perhaps.');
    expect(age.profile.age).toMatchObject({
      value: 20,
      status: 'unconfirmed',
    });
  });

  it('keeps trailing uncertainty scoped to the preceding field', () => {
    const result = extractProfile('I am 20, perhaps. I live in Delhi.');
    expect(result.profile.age.status).toBe('unconfirmed');
    expect(result.profile.state).toMatchObject({
      value: 'Delhi',
      status: 'confirmed',
    });
  });
});
