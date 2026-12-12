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

export type ProfileField = 'age' | 'state' | 'occupation' | 'education' | 'annualIncome';
export type ProfileFieldStatus = 'confirmed' | 'unconfirmed';
export type ProfileStatusMap = Partial<Record<ProfileField, ProfileFieldStatus>>;

export interface ProfileExtractionResult {
  profile: Profile;
  unconfirmed: ProfileField[];
  missing: ProfileField[];
  mode: 'mock';
}

export interface Scheme {
  id: string;
  name: string;
  department: string;
  category: string;
  description: string;
  benefits?: string[];
  eligibilitySummary?: string[];
  documents?: string[];
  applicationProcess?: string[];
  applicationUrl?: string | null;
  informationSources?: { title: string; url: string }[];
  verification?: {
    status?: 'verified' | 'needs_review' | 'demo';
    lastCheckedAt?: string;
    sources?: { title: string; url: string; checkedAt?: string }[];
  };
  status?: 'Active' | 'Limited / review';
  lastCheckedAt?: string;
  disclaimer?: string;
}

export interface EligibilityItem {
  label: string;
  status: 'PASS' | 'FAIL' | 'UNKNOWN';
  explanation: string;
  missingField?: string;
  children?: EligibilityItem[];
}

export interface EligibilityResult {
  overall: 'PASS' | 'UNKNOWN' | 'FAIL';
  statusLabel: string;
  stamp: 'potential-match' | 'more-information' | 'no-match';
  conditions: EligibilityItem[];
  missingFields: string[];
  nearMisses: string[];
}
