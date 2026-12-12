/**
 * Eligibility contracts intentionally mirror backend/src/types/scheme.ts.
 * Keep these unions aligned with the backend until a shared package is agreed.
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

export type BooleanProfileField = "isBpl" | "hasLpgConnection";

export type Condition =
  | { type: "age"; min?: number; max?: number; inclusive?: boolean; label: string }
  | { type: "income"; max?: number; min?: number; inclusive?: boolean; label: string }
  | { type: "state"; states: string[]; label: string }
  | { type: "occupation"; values: string[]; label: string }
  | { type: "education"; values: string[]; label: string }
  | { type: "boolean"; field: BooleanProfileField; value: boolean; label: string }
  | { type: "AND"; conditions: Condition[]; label: string }
  | { type: "OR"; conditions: Condition[]; label: string };

export type VerificationStatus = "verified" | "needs_review" | "demo";
export type SchemeStatus = "active" | "limited_or_review" | "closed" | "unknown";
export type EvaluationMode = "manual_review_required" | "automated_supported";

export interface SchemeSource {
  title: string;
  url: string;
  checkedAt: string;
}

export interface Scheme {
  id: string;
  name: string;
  department: string;
  category: string;
  geographicalCoverage: "Delhi" | "All India";
  description: string;
  benefits: string[];
  eligibility: Condition;
  eligibilitySummary: string[];
  /**
   * Conditions that the current backend Profile/Condition model cannot fully
   * evaluate (for example caste, board percentile, birth place or institution).
   */
  manualChecks: string[];
  /**
   * manual_review_required means an automated partial match must never be
   * presented as confirmed eligibility.
   */
  evaluationMode: EvaluationMode;
  requiredDocuments: string[];
  applicationSteps: string[];
  officialApplicationUrl: string | null;
  sources: SchemeSource[];
  verification: {
    status: VerificationStatus;
    lastCheckedAt: string;
  };
  schemeStatus: SchemeStatus;
  statusNote: string;
}
