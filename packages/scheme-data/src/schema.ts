import type { Condition, Scheme } from "./types.js";

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isString);
}

function isOptionalNumber(value: unknown): boolean {
  return value === undefined || (typeof value === "number" && Number.isFinite(value));
}

function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export function isCondition(value: unknown): value is Condition {
  if (!isRecord(value) || !isString(value.label) || !isString(value.type)) return false;

  switch (value.type) {
    case "age":
    case "income":
      return isOptionalNumber(value.min)
        && isOptionalNumber(value.max)
        && (value.inclusive === undefined || typeof value.inclusive === "boolean");
    case "state":
      return isStringArray(value.states);
    case "occupation":
    case "education":
      return isStringArray(value.values);
    case "boolean":
      return (value.field === "isBpl" || value.field === "hasLpgConnection")
        && typeof value.value === "boolean";
    case "AND":
    case "OR":
      return Array.isArray(value.conditions) && value.conditions.every(isCondition);
    default:
      return false;
  }
}

export function validateScheme(value: unknown): string[] {
  const errors: string[] = [];
  if (!isRecord(value)) return ["Scheme record must be an object."];

  for (const key of [
    "id", "name", "department", "category", "description", "statusNote"
  ]) {
    if (!isString(value[key])) errors.push(`"${key}" must be a non-empty string.`);
  }

  if (value.geographicalCoverage !== "Delhi" && value.geographicalCoverage !== "All India") {
    errors.push('"geographicalCoverage" must be "Delhi" or "All India".');
  }
  if (!Array.isArray(value.benefits) || !isStringArray(value.benefits)) {
    errors.push('"benefits" must be a non-empty string array.');
  }
  if (!isCondition(value.eligibility)) {
    errors.push('"eligibility" must use the supported structured Condition format.');
  }
  if (!isStringArray(value.eligibilitySummary)) {
    errors.push('"eligibilitySummary" must be a non-empty string array.');
  }
  if (!isStringArray(value.manualChecks)) {
    errors.push('"manualChecks" must be a string array.');
  }
  if (value.evaluationMode !== "manual_review_required" && value.evaluationMode !== "automated_supported") {
    errors.push('"evaluationMode" is invalid.');
  }
  if (value.evaluationMode === "manual_review_required" && Array.isArray(value.manualChecks) && value.manualChecks.length === 0) {
    errors.push('A manual-review scheme must document at least one manual check.');
  }
  if (!isStringArray(value.requiredDocuments)) {
    errors.push('"requiredDocuments" must be a non-empty string array.');
  }
  if (!isStringArray(value.applicationSteps)) {
    errors.push('"applicationSteps" must be a non-empty string array.');
  }
  if (value.officialApplicationUrl !== null && !isHttpsUrl(value.officialApplicationUrl)) {
    errors.push('"officialApplicationUrl" must be an HTTPS URL or null.');
  }

  if (!Array.isArray(value.sources) || value.sources.length === 0) {
    errors.push('"sources" must contain at least one official source.');
  } else {
    value.sources.forEach((source, index) => {
      if (!isRecord(source)
        || !isString(source.title)
        || !isHttpsUrl(source.url)
        || !isString(source.checkedAt)) {
        errors.push(`"sources[${index}]" must include a title, HTTPS URL and checkedAt date.`);
      }
    });
  }

  if (!isRecord(value.verification)) {
    errors.push('"verification" must be an object.');
  } else {
    if (!["verified", "needs_review", "demo"].includes(String(value.verification.status))) {
      errors.push('"verification.status" is invalid.');
    }
    if (!isString(value.verification.lastCheckedAt)) {
      errors.push('"verification.lastCheckedAt" must be a date string.');
    }
    if (value.verification.status === "verified" && (!Array.isArray(value.sources) || value.sources.length === 0)) {
      errors.push('A verified scheme must include official sources.');
    }
  }

  if (!["active", "limited_or_review", "closed", "unknown"].includes(String(value.schemeStatus))) {
    errors.push('"schemeStatus" is invalid.');
  }
  return errors;
}

export function validateSchemes(value: unknown): string[] {
  if (!Array.isArray(value)) return ["Scheme dataset must be an array."];

  const errors: string[] = [];
  const ids = new Set<string>();

  value.forEach((scheme, index) => {
    for (const error of validateScheme(scheme)) {
      errors.push(`schemes[${index}]: ${error}`);
    }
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
    throw new Error(`Invalid scheme dataset:\n- ${errors.join("\n- ")}`);
  }
}
