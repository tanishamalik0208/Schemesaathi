export type StatusLabel = 'PASS' | 'FAIL' | 'UNKNOWN';

interface ConditionBase {
  label: string;
  sourceIds?: string[];
}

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

export type Condition =
  | ({ type: 'age'; min?: number; max?: number; inclusive?: boolean } & ConditionBase)
  | ({ type: 'income'; max?: number; min?: number; inclusive?: boolean } & ConditionBase)
  | ({ type: 'state'; states: string[] } & ConditionBase)
  | ({ type: 'occupation'; values: string[] } & ConditionBase)
  | ({ type: 'education'; values: string[] } & ConditionBase)
  | ({ type: 'boolean'; field: keyof Profile; value: boolean } & ConditionBase)
  | ({ type: 'AND'; conditions: Condition[] } & ConditionBase)
  | ({ type: 'OR'; conditions: Condition[] } & ConditionBase)
  | ({ type: 'unsupported'; reason: string } & ConditionBase);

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
  description: string;
  benefits: string[];
  eligibility: Condition;
  eligibilitySummary: string[];
  documents: string[];
  applicationProcess: string[];
  applicationUrl: string | null;
  informationSources: { title: string; url: string }[];
  verification: {
    status: 'verified' | 'needs_review' | 'demo';
    lastCheckedAt: string;
    sources: { title: string; url: string; checkedAt: string }[];
  };
  status: 'Active' | 'Limited / review' | 'Closed' | 'Unknown';
  lastCheckedAt: string;
  disclaimer: string;
  geographicalCoverage?: 'Delhi' | 'All India';
  manualChecks?: string[];
  evaluationMode?: 'manual_review_required' | 'automated_supported';
  schemeStatus?: 'active' | 'limited_or_review' | 'closed' | 'unknown';
  statusNote?: string;
  applicationWindow?: 'open' | 'closed' | 'not_applicable' | 'unknown';
  applicationAvailability?: 'available' | 'unavailable' | 'unknown';
  unknownFields?: string[];
  sources?: SchemeSource[];
}
