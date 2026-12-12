import rawSchemes from "./schemes.json" with { type: "json" };
import { assertValidSchemes } from "./schema.js";
import type { Scheme } from "./types.js";

assertValidSchemes(rawSchemes);

export const schemes = rawSchemes as Scheme[];

export function getSchemeById(id: string): Scheme | undefined {
  return schemes.find((scheme) => scheme.id === id);
}

export function getSchemesByVerificationStatus(status: Scheme["verification"]["status"]): Scheme[] {
  return schemes.filter((scheme) => scheme.verification.status === status);
}

export type {
  Condition,
  EvaluationMode,
  Profile,
  Scheme,
  SchemeSource,
  SchemeStatus,
  VerificationStatus
} from "./types.js";

export { assertValidSchemes, isCondition, validateScheme, validateSchemes } from "./schema.js";
