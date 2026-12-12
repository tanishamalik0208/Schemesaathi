/**
 * Eligibility contracts mirror backend/src/types/scheme.ts.
 * sourceIds add package-local traceability without changing the backend shape.
 */
export interface Profile {
  age?: number;
  state?: string;
  occupation?: string;
  education?: string;
  annualIncome?: number;
  gender?: string;
  isBpl?: boolean;
  hasLpgConnection?: boolean;
  category?: string;
  confirmedFields?: string[];
}

export type BooleanProfileField = 'isBpl' | 'hasLpgConnection';

interface ConditionBase {
  label: string;
  sourceIds: string[];
}

export type Condition =
  | ({ type: 'age'; min?: number; max?: number; inclusive?: boolean } & ConditionBase)
  | ({ type: 'income'; max?: number; min?: number; inclusive?: boolean } & ConditionBase)
  | ({ type: 'state'; states: string[] } & ConditionBase)
  | ({ type: 'occupation'; values: string[] } & ConditionBase)
  | ({ type: 'education'; values: string[] } & ConditionBase)
  | ({ type: 'boolean'; field: BooleanProfileField; value: boolean } & ConditionBase)
  | ({ type: 'AND'; conditions: Condition[] } & ConditionBase)
  | ({ type: 'OR'; conditions: Condition[] } & ConditionBase);

export type VerificationStatus = 'verified' | 'needs_review' | 'demo';
export type SchemeStatus = 'active' | 'limited_or_review' | 'closed' | 'unknown';
export type EvaluationMode = 'manual_review_required' | 'automated_supported';
export type ApplicationWindowStatus = 'open' | 'closed' | 'not_applicable' | 'unknown';
export type ApplicationAvailability = 'available' | 'unavailable' | 'unknown';

export interface SchemeSource {
  id: string;
  title: string;
  url: string;
  publisher: string;
  checkedAt: string;
  supportedClaims: string[];
}

export interface Scheme {
  id: string;
  name: string;
  department: string;
  category: string;
  geographicalCoverage: 'Delhi' | 'All India';
  description: string;
  benefits: string[];
  eligibility: Condition;
  eligibilitySummary: string[];
  manualChecks: string[];
  evaluationMode: EvaluationMode;
  requiredDocuments: string[];
  applicationSteps: string[];
  officialApplicationUrl: string | null;
  officialApplicationUrlSourceId: string | null;
  sources: SchemeSource[];
  verification: {
    status: VerificationStatus;
    lastCheckedAt: string;
  };
  schemeStatus: SchemeStatus;
  statusNote: string;
  applicationWindow: ApplicationWindowStatus;
  applicationAvailability: ApplicationAvailability;
  unknownFields: string[];
}
