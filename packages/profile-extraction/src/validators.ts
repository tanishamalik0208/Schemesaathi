import type {
  ExtractionResponse,
  IncomePeriod,
  ProfileFieldName,
  ProfileFieldStatus,
  RequiredProfileFieldName,
} from './types.js';

export const SUPPORTED_STATES = [
  'Delhi',
  'Punjab',
  'Haryana',
  'Uttar Pradesh',
  'Bihar',
  'Maharashtra',
  'Rajasthan',
] as const;

export const SUPPORTED_OCCUPATIONS = [
  'student',
  'farmer',
  'self-employed',
  'employed',
  'unemployed',
  'teacher',
  'other',
] as const;

export function validateAge(value: unknown): string[] {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 120) {
    return ['Age must be an integer between 1 and 120.'];
  }
  return [];
}

export function validateState(value: unknown): string[] {
  if (typeof value !== 'string' || !SUPPORTED_STATES.some((state) => state === value)) {
    return ['State is not supported.'];
  }
  return [];
}

export function validateOccupation(value: unknown): string[] {
  if (typeof value !== 'string' || !SUPPORTED_OCCUPATIONS.some((occupation) => occupation === value)) {
    return ['Occupation is not supported.'];
  }
  return [];
}

export function validateIncome(value: unknown): string[] {
  if (
    typeof value !== 'number'
    || !Number.isFinite(value)
    || value < 0
    || value > 100_000_000
  ) {
    return ['Income must be a finite number between 0 and 100000000.'];
  }
  return [];
}

export function validateIncomePeriod(value: unknown): string[] {
  const periods: IncomePeriod[] = ['annual', 'monthly', 'unknown'];
  return periods.includes(value as IncomePeriod) ? [] : ['Income period is invalid.'];
}

export function validateFieldStatus(value: unknown): string[] {
  const statuses: ProfileFieldStatus[] = ['confirmed', 'unconfirmed', 'missing'];
  return statuses.includes(value as ProfileFieldStatus) ? [] : ['Field status is invalid.'];
}

export function validateExtractionResponse(value: unknown): string[] {
  if (!value || typeof value !== 'object') return ['Extraction response must be an object.'];
  const response = value as Partial<ExtractionResponse>;
  const errors: string[] = [];

  if (!response.profile || typeof response.profile !== 'object') {
    errors.push('Extraction response profile is missing.');
  }
  if (!Array.isArray(response.missingFields)) errors.push('missingFields must be an array.');
  if (!Array.isArray(response.unconfirmedFields)) errors.push('unconfirmedFields must be an array.');
  if (response.extractionMode !== 'mock-rule-based') errors.push('Extraction mode is invalid.');
  if (!Array.isArray(response.errors)) errors.push('errors must be an array.');
  if (Array.isArray(response.errors) && response.errors.some((error) => typeof error !== 'string')) {
    errors.push('errors must contain only strings.');
  }

  if (response.profile) {
    const profile = response.profile as unknown as Record<string, unknown>;
    const profileFields: ProfileFieldName[] = [
      'age',
      'state',
      'occupation',
      'education',
      'annualFamilyIncome',
      'individualIncome',
      'gender',
      'category',
    ];
    for (const field of profileFields) {
      const item = profile[field];
      if (!item || typeof item !== 'object') {
        errors.push(`profile.${field} is missing.`);
        continue;
      }
      const fieldObject = item as Record<string, unknown>;
      errors.push(...validateFieldStatus(fieldObject.status).map((error) => `profile.${field}: ${error}`));
      if (fieldObject.status === 'missing' && fieldObject.value !== null) {
        errors.push(`profile.${field}: missing fields must have null values.`);
      }
      if (fieldObject.status === 'confirmed' && fieldObject.value === null) {
        errors.push(`profile.${field}: confirmed fields cannot have null values.`);
      }
      if (fieldObject.status === 'unconfirmed' && fieldObject.value === null) {
        errors.push(`profile.${field}: unconfirmed fields cannot have null values.`);
      }
      if (fieldObject.value !== null && fieldObject.status !== 'missing') {
        if (field === 'age') errors.push(...validateAge(fieldObject.value).map((error) => `profile.age: ${error}`));
        if (field === 'state') errors.push(...validateState(fieldObject.value).map((error) => `profile.state: ${error}`));
        if (field === 'occupation') {
          errors.push(...validateOccupation(fieldObject.value).map((error) => `profile.occupation: ${error}`));
        }
        if (field === 'annualFamilyIncome' || field === 'individualIncome') {
          errors.push(...validateIncome(fieldObject.value).map((error) => `profile.${field}: ${error}`));
        }
      }
      const evidence = fieldObject.evidence;
      if (!evidence || typeof evidence !== 'object') {
        errors.push(`profile.${field}: evidence is missing.`);
      } else {
        const evidenceObject = evidence as Record<string, unknown>;
        if (typeof evidenceObject.confidence !== 'number'
          || !Number.isFinite(evidenceObject.confidence)
          || evidenceObject.confidence < 0
          || evidenceObject.confidence > 1) {
          errors.push(`profile.${field}: evidence.confidence is invalid.`);
        }
        if (typeof evidenceObject.explanation !== 'string' || evidenceObject.explanation.length === 0) {
          errors.push(`profile.${field}: evidence.explanation is invalid.`);
        }
        if (evidenceObject.source !== 'rule-based') {
          errors.push(`profile.${field}: evidence.source is invalid.`);
        }
        if (fieldObject.status === 'missing' && evidenceObject.confidence !== 0) {
          errors.push(`profile.${field}: missing fields must have zero confidence.`);
        }
        if (fieldObject.status === 'confirmed'
          && (typeof evidenceObject.confidence !== 'number' || evidenceObject.confidence <= 0.5)) {
          errors.push(`profile.${field}: confirmed fields require confidence above 0.5.`);
        }
        if (fieldObject.status === 'unconfirmed'
          && (typeof evidenceObject.confidence !== 'number'
            || evidenceObject.confidence <= 0
            || evidenceObject.confidence >= 1)) {
          errors.push(`profile.${field}: unconfirmed fields require confidence between 0 and 1.`);
        }
        if (field === 'annualFamilyIncome' || field === 'individualIncome') {
          errors.push(
            ...validateIncomePeriod(evidenceObject.period)
              .map((error) => `profile.${field}: evidence.${error}`),
          );
          const incomeType = evidenceObject.incomeType;
          if (incomeType !== 'family' && incomeType !== 'individual' && incomeType !== 'unknown') {
            errors.push(`profile.${field}: evidence.incomeType is invalid.`);
          }
          const unit = evidenceObject.unit;
          if (unit !== undefined && unit !== 'rupees' && unit !== 'thousand' && unit !== 'lakh') {
            errors.push(`profile.${field}: evidence.unit is invalid.`);
          }
        }
      }
    }

    const requiredFields: RequiredProfileFieldName[] = ['age', 'state', 'occupation', 'annualFamilyIncome'];
    const actualMissing = requiredFields.filter((field) =>
      (profile[field] as Record<string, unknown> | undefined)?.status === 'missing');
    const actualUnconfirmed = profileFields.filter((field) =>
      (profile[field] as Record<string, unknown> | undefined)?.status === 'unconfirmed');

    if (Array.isArray(response.missingFields)) {
      const listedMissing = response.missingFields as unknown[];
      const missingSet = new Set(listedMissing);
      if (listedMissing.length !== missingSet.size) {
        errors.push('missingFields contains duplicate fields.');
      }
      for (const field of listedMissing) {
        if (!requiredFields.includes(field as RequiredProfileFieldName)) {
          errors.push(`missingFields contains unsupported field: ${String(field)}.`);
        } else if (
          (profile[field as RequiredProfileFieldName] as Record<string, unknown> | undefined)?.status
          !== 'missing'
        ) {
          errors.push(`missingFields contains ${String(field)}, but its field is not missing.`);
        }
      }
      for (const field of actualMissing) {
        if (!missingSet.has(field)) {
          errors.push(`missingFields is missing ${field}.`);
        }
      }
    }

    if (Array.isArray(response.unconfirmedFields)) {
      const listedUnconfirmed = response.unconfirmedFields as unknown[];
      const unconfirmedSet = new Set(listedUnconfirmed);
      if (listedUnconfirmed.length !== unconfirmedSet.size) {
        errors.push('unconfirmedFields contains duplicate fields.');
      }
      for (const field of listedUnconfirmed) {
        if (!profileFields.includes(field as ProfileFieldName)) {
          errors.push(`unconfirmedFields contains unsupported field: ${String(field)}.`);
        } else if (
          (profile[field as ProfileFieldName] as Record<string, unknown> | undefined)?.status
          !== 'unconfirmed'
        ) {
          errors.push(`unconfirmedFields contains ${String(field)}, but its field is not unconfirmed.`);
        }
      }
      for (const field of actualUnconfirmed) {
        if (!unconfirmedSet.has(field)) {
          errors.push(`unconfirmedFields is missing ${field}.`);
        }
      }
    }
  }
  return errors;
}
