export type VerificationStatus = 'verified' | 'needs_review' | 'demo';

export type SchemeStatus = 'active' | 'inactive' | 'discontinued' | 'unknown';

export type ApplicationWindowStatus = 'open' | 'closed' | 'not_applicable' | 'unknown';

export type ApplicationAvailability = 'available' | 'unavailable' | 'unknown';

export type EligibilityOperator =
  | 'equals'
  | 'not_equals'
  | 'greater_than'
  | 'greater_than_or_equal'
  | 'less_than'
  | 'less_than_or_equal'
  | 'in'
  | 'not_in'
  | 'between'
  | 'exists';

export type EligibilityValue =
  | string
  | number
  | boolean
  | string[]
  | number[]
  | null;

export interface SchemeSource {
  id: string;
  title: string;
  url: string;
  publisher: string;
  checkedAt: string;
  supportedClaims: string[];
}

export interface Benefit {
  id: string;
  title: string;
  description: string;
  amount: number | null;
  currency: string | null;
  sourceIds: string[];
}

export interface EligibilityRule {
  id: string;
  field: string;
  operator: EligibilityOperator;
  value: EligibilityValue;
  explanation: string;
  sourceIds: string[];
  mandatory: boolean;
}

export interface DocumentRequirement {
  id: string;
  name: string;
  required: boolean | null;
  notes: string | null;
  sourceIds: string[];
}

export interface ApplicationStep {
  id: string;
  step: string;
  details: string | null;
  sourceIds: string[];
}

export interface VerificationMetadata {
  status: VerificationStatus;
  lastCheckedAt: string;
}

export interface Scheme {
  id: string;
  name: string;
  department: string;
  category: string;
  description: string;
  benefits: Benefit[];
  eligibility: EligibilityRule[];
  requiredDocuments: DocumentRequirement[];
  applicationSteps: ApplicationStep[];
  officialApplicationUrl: string | null;
  officialApplicationUrlSourceId: string | null;
  sources: SchemeSource[];
  verification: VerificationMetadata;
  schemeStatus: SchemeStatus;
  applicationWindow: ApplicationWindowStatus;
  applicationAvailability: ApplicationAvailability;
  unknownFields: string[];
}
