import type {
  ApplicationAvailability,
  ApplicationWindowStatus,
  EligibilityOperator,
  EligibilityValue,
  Scheme,
  SchemeStatus,
  VerificationStatus,
} from './types.js';

export interface ValidationError {
  schemeId: string | null;
  field: string;
  message: string;
}

export class DatasetValidationError extends Error {
  readonly errors: ValidationError[];

  constructor(errors: ValidationError[]) {
    super(`Scheme dataset validation failed with ${errors.length} error(s):\n${errors
      .map((error) => `${error.schemeId ?? '<dataset>'}.${error.field}: ${error.message}`)
      .join('\n')}`);
    this.name = 'DatasetValidationError';
    this.errors = errors;
  }
}

const verificationStatuses: VerificationStatus[] = ['verified', 'needs_review', 'demo'];
const schemeStatuses: SchemeStatus[] = ['active', 'inactive', 'discontinued', 'unknown'];
const applicationWindows: ApplicationWindowStatus[] = ['open', 'closed', 'not_applicable', 'unknown'];
const applicationAvailability: ApplicationAvailability[] = ['available', 'unavailable', 'unknown'];
const eligibilityOperators: EligibilityOperator[] = [
  'equals',
  'not_equals',
  'greater_than',
  'greater_than_or_equal',
  'less_than',
  'less_than_or_equal',
  'in',
  'not_in',
  'between',
  'exists',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isValidHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && Boolean(url.hostname);
  } catch {
    return false;
  }
}

function isValidEligibilityValue(value: unknown): value is EligibilityValue {
  if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return true;
  }
  return Array.isArray(value) && value.every((item) => typeof item === 'string' || typeof item === 'number');
}

function validateEligibilityValue(
  operator: EligibilityOperator,
  value: unknown,
): boolean {
  if (!isValidEligibilityValue(value)) return false;
  if (operator === 'exists') return typeof value === 'boolean';
  if (operator === 'between') {
    return Array.isArray(value) && value.length === 2 && value.every((item) => typeof item === 'number');
  }
  if (operator === 'in' || operator === 'not_in') {
    return Array.isArray(value) && value.length > 0;
  }
  if (operator === 'greater_than' || operator === 'greater_than_or_equal'
    || operator === 'less_than' || operator === 'less_than_or_equal') {
    return typeof value === 'number';
  }
  return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean';
}

function validateSourceReferences(
  errors: ValidationError[],
  schemeId: string,
  field: string,
  sourceIds: unknown,
  validSourceIds: Set<string>,
) {
  if (!Array.isArray(sourceIds) || sourceIds.length === 0) {
    errors.push({ schemeId, field, message: 'At least one source reference is required.' });
    return;
  }
  for (const sourceId of sourceIds) {
    if (!isNonEmptyString(sourceId) || !validSourceIds.has(sourceId)) {
      errors.push({ schemeId, field, message: `Unknown source reference: ${String(sourceId)}.` });
    }
  }
}

export function validateSchemes(input: unknown): ValidationError[] {
  const errors: ValidationError[] = [];
  if (!Array.isArray(input)) {
    errors.push({ schemeId: null, field: 'dataset', message: 'Dataset must be an array.' });
    return errors;
  }

  const seenIds = new Set<string>();
  input.forEach((candidate, index) => {
    const schemeId = isRecord(candidate) && isNonEmptyString(candidate.id)
      ? candidate.id
      : `index-${index}`;
    if (!isRecord(candidate)) {
      errors.push({ schemeId, field: 'scheme', message: 'Scheme record must be an object.' });
      return;
    }
    if (seenIds.has(schemeId)) {
      errors.push({ schemeId, field: 'id', message: 'Scheme ID is duplicated.' });
    }
    seenIds.add(schemeId);

    for (const field of ['id', 'name', 'department', 'category', 'description']) {
      if (!isNonEmptyString(candidate[field])) {
        errors.push({ schemeId, field, message: 'A non-empty string is required.' });
      }
    }

    const sources = candidate.sources;
    const sourceIds = new Set<string>();
    if (!Array.isArray(sources)) {
      errors.push({ schemeId, field: 'sources', message: 'Sources must be an array.' });
    } else {
      sources.forEach((source, sourceIndex) => {
        const sourceField = `sources[${sourceIndex}]`;
        if (!isRecord(source)) {
          errors.push({ schemeId, field: sourceField, message: 'Source must be an object.' });
          return;
        }
        for (const field of ['id', 'title', 'publisher']) {
          if (!isNonEmptyString(source[field])) {
            errors.push({ schemeId, field: `${sourceField}.${field}`, message: 'A non-empty string is required.' });
          }
        }
        if (isNonEmptyString(source.id)) {
          if (sourceIds.has(source.id)) {
            errors.push({ schemeId, field: `${sourceField}.id`, message: 'Source ID is duplicated.' });
          }
          sourceIds.add(source.id);
        }
        if (!isValidHttpsUrl(source.url)) {
          errors.push({ schemeId, field: `${sourceField}.url`, message: 'A valid HTTPS URL is required.' });
        }
        if (!isValidDate(source.checkedAt)) {
          errors.push({ schemeId, field: `${sourceField}.checkedAt`, message: 'A valid YYYY-MM-DD date is required.' });
        }
        if (!Array.isArray(source.supportedClaims)
          || source.supportedClaims.length === 0
          || !source.supportedClaims.every(isNonEmptyString)) {
          errors.push({ schemeId, field: `${sourceField}.supportedClaims`, message: 'At least one non-empty claim is required.' });
        }
      });
    }

    const verification = candidate.verification;
    if (!isRecord(verification)) {
      errors.push({ schemeId, field: 'verification', message: 'Verification metadata is required.' });
    } else {
      if (!verificationStatuses.includes(verification.status as VerificationStatus)) {
        errors.push({ schemeId, field: 'verification.status', message: 'Invalid verification status.' });
      }
      if (!isValidDate(verification.lastCheckedAt)) {
        errors.push({ schemeId, field: 'verification.lastCheckedAt', message: 'A valid YYYY-MM-DD date is required.' });
      }
      if (verification.status === 'verified' && sourceIds.size === 0) {
        errors.push({ schemeId, field: 'sources', message: 'A verified scheme requires an official source.' });
      }
    }

    if (!schemeStatuses.includes(candidate.schemeStatus as SchemeStatus)) {
      errors.push({ schemeId, field: 'schemeStatus', message: 'Invalid scheme status.' });
    }
    if (!applicationWindows.includes(candidate.applicationWindow as ApplicationWindowStatus)) {
      errors.push({ schemeId, field: 'applicationWindow', message: 'Invalid application-window status.' });
    }
    if (!applicationAvailability.includes(candidate.applicationAvailability as ApplicationAvailability)) {
      errors.push({ schemeId, field: 'applicationAvailability', message: 'Invalid application availability.' });
    }

    if (candidate.officialApplicationUrl !== null && !isValidHttpsUrl(candidate.officialApplicationUrl)) {
      errors.push({ schemeId, field: 'officialApplicationUrl', message: 'A valid HTTPS URL or null is required.' });
    }
    if (candidate.officialApplicationUrl !== null) {
      validateSourceReferences(
        errors,
        schemeId,
        'officialApplicationUrlSourceId',
        [candidate.officialApplicationUrlSourceId],
        sourceIds,
      );
    } else if (candidate.officialApplicationUrlSourceId !== null) {
      errors.push({ schemeId, field: 'officialApplicationUrlSourceId', message: 'Must be null when the application URL is null.' });
    }

    const arrays = ['benefits', 'eligibility', 'requiredDocuments', 'applicationSteps', 'unknownFields'];
    for (const field of arrays) {
      if (!Array.isArray(candidate[field])) {
        errors.push({ schemeId, field, message: 'An array is required.' });
      }
    }

    if (Array.isArray(candidate.benefits)) {
      candidate.benefits.forEach((benefit, benefitIndex) => {
        const field = `benefits[${benefitIndex}]`;
        if (!isRecord(benefit)) {
          errors.push({ schemeId, field, message: 'Benefit must be an object.' });
          return;
        }
        for (const item of ['id', 'title', 'description']) {
          if (!isNonEmptyString(benefit[item])) {
            errors.push({ schemeId, field: `${field}.${item}`, message: 'A non-empty string is required.' });
          }
        }
        if (benefit.amount !== null && typeof benefit.amount !== 'number') {
          errors.push({ schemeId, field: `${field}.amount`, message: 'A number or null is required.' });
        }
        if (benefit.currency !== null && !isNonEmptyString(benefit.currency)) {
          errors.push({ schemeId, field: `${field}.currency`, message: 'A non-empty string or null is required.' });
        }
        validateSourceReferences(errors, schemeId, `${field}.sourceIds`, benefit.sourceIds, sourceIds);
      });
    }

    if (Array.isArray(candidate.eligibility)) {
      candidate.eligibility.forEach((rule, ruleIndex) => {
        const field = `eligibility[${ruleIndex}]`;
        if (!isRecord(rule)) {
          errors.push({ schemeId, field, message: 'Eligibility rule must be an object.' });
          return;
        }
        for (const item of ['id', 'field', 'explanation']) {
          if (!isNonEmptyString(rule[item])) {
            errors.push({ schemeId, field: `${field}.${item}`, message: 'A non-empty string is required.' });
          }
        }
        if (!eligibilityOperators.includes(rule.operator as EligibilityOperator)) {
          errors.push({ schemeId, field: `${field}.operator`, message: 'Invalid eligibility operator.' });
        } else if (!validateEligibilityValue(rule.operator as EligibilityOperator, rule.value)) {
          errors.push({ schemeId, field: `${field}.value`, message: 'Value does not match the eligibility operator.' });
        }
        if (typeof rule.mandatory !== 'boolean') {
          errors.push({ schemeId, field: `${field}.mandatory`, message: 'A boolean is required.' });
        }
        validateSourceReferences(errors, schemeId, `${field}.sourceIds`, rule.sourceIds, sourceIds);
      });
    }

    if (Array.isArray(candidate.requiredDocuments)) {
      candidate.requiredDocuments.forEach((document, documentIndex) => {
        const field = `requiredDocuments[${documentIndex}]`;
        if (!isRecord(document)) {
          errors.push({ schemeId, field, message: 'Document requirement must be an object.' });
          return;
        }
        for (const item of ['id', 'name']) {
          if (!isNonEmptyString(document[item])) {
            errors.push({ schemeId, field: `${field}.${item}`, message: 'A non-empty string is required.' });
          }
        }
        if (document.required !== null && typeof document.required !== 'boolean') {
          errors.push({ schemeId, field: `${field}.required`, message: 'A boolean or null is required.' });
        }
        if (document.notes !== null && !isNonEmptyString(document.notes)) {
          errors.push({ schemeId, field: `${field}.notes`, message: 'A non-empty string or null is required.' });
        }
        validateSourceReferences(errors, schemeId, `${field}.sourceIds`, document.sourceIds, sourceIds);
      });
    }

    if (Array.isArray(candidate.applicationSteps)) {
      candidate.applicationSteps.forEach((step, stepIndex) => {
        const field = `applicationSteps[${stepIndex}]`;
        if (!isRecord(step)) {
          errors.push({ schemeId, field, message: 'Application step must be an object.' });
          return;
        }
        for (const item of ['id', 'step']) {
          if (!isNonEmptyString(step[item])) {
            errors.push({ schemeId, field: `${field}.${item}`, message: 'A non-empty string is required.' });
          }
        }
        if (step.details !== null && !isNonEmptyString(step.details)) {
          errors.push({ schemeId, field: `${field}.details`, message: 'A non-empty string or null is required.' });
        }
        validateSourceReferences(errors, schemeId, `${field}.sourceIds`, step.sourceIds, sourceIds);
      });
    }

    if (Array.isArray(candidate.unknownFields)
      && !candidate.unknownFields.every(isNonEmptyString)) {
      errors.push({ schemeId, field: 'unknownFields', message: 'Every unknown field must be a non-empty string.' });
    }
  });

  return errors;
}

export function assertValidDataset(input: unknown): asserts input is Scheme[] {
  const errors = validateSchemes(input);
  if (errors.length > 0) throw new DatasetValidationError(errors);
}
