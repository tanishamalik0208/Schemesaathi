import type {
  ApplicationAvailability,
  ApplicationWindowStatus,
  Condition,
  Scheme,
  SchemeStatus,
  VerificationStatus,
} from './types.js';

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isString);
}

function isSpecificClaim(value: unknown): value is string {
  return isString(value) && !/^Official source for\b/i.test(value);
}

function isOptionalNumber(value: unknown): boolean {
  return value === undefined || (typeof value === 'number' && Number.isFinite(value));
}

function isValidDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && Boolean(url.hostname);
  } catch {
    return false;
  }
}

function hasSourceIds(value: UnknownRecord): boolean {
  return isStringArray(value.sourceIds) && value.sourceIds.length > 0;
}

export function isCondition(value: unknown): value is Condition {
  if (!isRecord(value) || !isString(value.label) || !isString(value.type) || !hasSourceIds(value)) {
    return false;
  }

  switch (value.type) {
    case 'age':
    case 'income':
      return isOptionalNumber(value.min)
        && isOptionalNumber(value.max)
        && (value.inclusive === undefined || typeof value.inclusive === 'boolean');
    case 'state':
      return isStringArray(value.states);
    case 'occupation':
    case 'education':
      return isStringArray(value.values);
    case 'boolean':
      return (value.field === 'isBpl' || value.field === 'hasLpgConnection')
        && typeof value.value === 'boolean';
    case 'AND':
    case 'OR':
      return Array.isArray(value.conditions) && value.conditions.every(isCondition);
    default:
      return false;
  }
}

function conditionSourceIds(condition: Condition): string[] {
  const ids = [...condition.sourceIds];
  if (condition.type === 'AND' || condition.type === 'OR') {
    condition.conditions.forEach((child) => ids.push(...conditionSourceIds(child)));
  }
  return ids;
}

function validateSourceReferences(
  errors: string[],
  schemeId: string,
  sourceIds: string[],
  validSourceIds: Set<string>,
) {
  sourceIds.forEach((sourceId) => {
    if (!validSourceIds.has(sourceId)) {
      errors.push(`${schemeId}: eligibility source reference "${sourceId}" does not resolve.`);
    }
  });
}

export function validateScheme(value: unknown): string[] {
  const errors: string[] = [];
  if (!isRecord(value)) return ['Scheme record must be an object.'];

  const schemeId = isString(value.id) ? value.id : '<unknown>';
  for (const key of [
    'id',
    'name',
    'department',
    'category',
    'description',
    'statusNote',
  ]) {
    if (!isString(value[key])) errors.push(`${schemeId}: "${key}" must be a non-empty string.`);
  }

  if (value.geographicalCoverage !== 'Delhi' && value.geographicalCoverage !== 'All India') {
    errors.push(`${schemeId}: "geographicalCoverage" must be "Delhi" or "All India".`);
  }
  if (!isStringArray(value.benefits)) {
    errors.push(`${schemeId}: "benefits" must be a string array.`);
  }
  if (!isCondition(value.eligibility)) {
    errors.push(`${schemeId}: "eligibility" must use the supported structured Condition format.`);
  }
  if (!isStringArray(value.eligibilitySummary)) {
    errors.push(`${schemeId}: "eligibilitySummary" must be a string array.`);
  }
  if (!isStringArray(value.manualChecks)) {
    errors.push(`${schemeId}: "manualChecks" must be a string array.`);
  }
  if (value.evaluationMode !== 'manual_review_required' && value.evaluationMode !== 'automated_supported') {
    errors.push(`${schemeId}: "evaluationMode" is invalid.`);
  }
  if (!isStringArray(value.requiredDocuments)) {
    errors.push(`${schemeId}: "requiredDocuments" must be a string array.`);
  }
  if (!isStringArray(value.applicationSteps)) {
    errors.push(`${schemeId}: "applicationSteps" must be a string array.`);
  }
  if (!isStringArray(value.unknownFields)) {
    errors.push(`${schemeId}: "unknownFields" must be a string array.`);
  }
  if (value.officialApplicationUrl !== null && !isHttpsUrl(value.officialApplicationUrl)) {
    errors.push(`${schemeId}: "officialApplicationUrl" must be an HTTPS URL or null.`);
  }

  const sourceIds = new Set<string>();
  if (!Array.isArray(value.sources) || value.sources.length === 0) {
    errors.push(`${schemeId}: "sources" must contain at least one official source.`);
  } else {
    value.sources.forEach((source, index) => {
      if (!isRecord(source)) {
        errors.push(`${schemeId}: "sources[${index}]" must be an object.`);
        return;
      }
      for (const key of ['id', 'title', 'publisher']) {
        if (!isString(source[key])) {
          errors.push(`${schemeId}: "sources[${index}].${key}" must be a non-empty string.`);
        }
      }
      if (isString(source.id)) {
        if (sourceIds.has(source.id)) {
          errors.push(`${schemeId}: duplicate source id "${source.id}".`);
        }
        sourceIds.add(source.id);
      }
      if (!isHttpsUrl(source.url)) {
        errors.push(`${schemeId}: "sources[${index}].url" must be an HTTPS URL.`);
      }
      if (!isValidDate(source.checkedAt)) {
        errors.push(`${schemeId}: "sources[${index}].checkedAt" must be a valid YYYY-MM-DD date.`);
      }
      if (!Array.isArray(source.supportedClaims)
        || source.supportedClaims.length === 0
        || !source.supportedClaims.every(isSpecificClaim)) {
        errors.push(`${schemeId}: "sources[${index}].supportedClaims" must contain specific supported claims.`);
      }
    });
  }

  if (isCondition(value.eligibility)) {
    validateSourceReferences(errors, schemeId, conditionSourceIds(value.eligibility), sourceIds);
  }

  if (value.officialApplicationUrl !== null) {
    if (!isString(value.officialApplicationUrlSourceId) || !sourceIds.has(value.officialApplicationUrlSourceId)) {
      errors.push(`${schemeId}: "officialApplicationUrlSourceId" must reference a source.`);
    }
  } else if (value.officialApplicationUrlSourceId !== null) {
    errors.push(`${schemeId}: "officialApplicationUrlSourceId" must be null when URL is null.`);
  }

  if (!isRecord(value.verification)) {
    errors.push(`${schemeId}: "verification" must be an object.`);
  } else {
    if (!['verified', 'needs_review', 'demo'].includes(String(value.verification.status))) {
      errors.push(`${schemeId}: "verification.status" is invalid.`);
    }
    if (!isValidDate(value.verification.lastCheckedAt)) {
      errors.push(`${schemeId}: "verification.lastCheckedAt" must be a valid YYYY-MM-DD date.`);
    }
    if (value.verification.status === 'verified' && sourceIds.size === 0) {
      errors.push(`${schemeId}: a verified scheme must include official sources.`);
    }
  }

  const schemeStatuses: SchemeStatus[] = ['active', 'limited_or_review', 'closed', 'unknown'];
  if (!schemeStatuses.includes(value.schemeStatus as SchemeStatus)) {
    errors.push(`${schemeId}: "schemeStatus" is invalid.`);
  }
  const applicationWindows: ApplicationWindowStatus[] = ['open', 'closed', 'not_applicable', 'unknown'];
  if (!applicationWindows.includes(value.applicationWindow as ApplicationWindowStatus)) {
    errors.push(`${schemeId}: "applicationWindow" is invalid.`);
  }
  const applicationAvailability: ApplicationAvailability[] = ['available', 'unavailable', 'unknown'];
  if (!applicationAvailability.includes(value.applicationAvailability as ApplicationAvailability)) {
    errors.push(`${schemeId}: "applicationAvailability" is invalid.`);
  }
  return errors;
}

export function validateSchemes(value: unknown): string[] {
  if (!Array.isArray(value)) return ['Scheme dataset must be an array.'];

  const errors: string[] = [];
  const ids = new Set<string>();
  value.forEach((scheme, index) => {
    validateScheme(scheme).forEach((error) => errors.push(`schemes[${index}]: ${error}`));
    if (isRecord(scheme) && isString(scheme.id)) {
      if (ids.has(scheme.id)) errors.push(`Duplicate scheme id: ${scheme.id}`);
      ids.add(scheme.id);
    }
  });
  return errors;
}

export function assertValidSchemes(value: unknown): asserts value is Scheme[] {
  const errors = validateSchemes(value);
  if (errors.length > 0) {
    throw new Error(`Invalid scheme dataset:\n- ${errors.join('\n- ')}`);
  }
}
