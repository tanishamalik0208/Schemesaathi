export type StatusLabel = 'PASS' | 'FAIL' | 'UNKNOWN';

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
  | { type: 'age'; min?: number; max?: number; inclusive?: boolean; label: string }
  | { type: 'income'; max?: number; min?: number; inclusive?: boolean; label: string }
  | { type: 'state'; states: string[]; label: string }
  | { type: 'occupation'; values: string[]; label: string }
  | { type: 'education'; values: string[]; label: string }
  | { type: 'boolean'; field: keyof Profile; value: boolean; label: string }
  | { type: 'AND'; conditions: Condition[]; label: string }
  | { type: 'OR'; conditions: Condition[]; label: string };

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
  status: 'Active' | 'Limited / review';
  lastCheckedAt: string;
  disclaimer: string;
}
