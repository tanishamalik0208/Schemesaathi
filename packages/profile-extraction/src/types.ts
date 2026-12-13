export type ProfileFieldStatus = 'confirmed' | 'unconfirmed' | 'missing';
export type ExtractionMode = 'mock-rule-based';
export type IncomeType = 'family' | 'individual' | 'unknown';
export type IncomePeriod = 'annual' | 'monthly' | 'unknown';

export interface FieldEvidence {
  confidence: number;
  explanation: string;
  source: 'rule-based';
}

export interface IncomeEvidence extends FieldEvidence {
  incomeType: IncomeType;
  period: IncomePeriod;
  unit?: 'rupees' | 'thousand' | 'lakh';
}

export interface ProfileField<T> {
  value: T | null;
  status: ProfileFieldStatus;
  evidence: FieldEvidence;
}

export interface IncomeProfileField {
  value: number | null;
  status: ProfileFieldStatus;
  evidence: IncomeEvidence;
}

export type ProfileFieldName =
  | 'age'
  | 'state'
  | 'occupation'
  | 'education'
  | 'annualFamilyIncome'
  | 'individualIncome'
  | 'gender'
  | 'category';

export type RequiredProfileFieldName =
  | 'age'
  | 'state'
  | 'occupation'
  | 'annualFamilyIncome';

export interface ExtractedProfile {
  age: ProfileField<number>;
  state: ProfileField<string>;
  occupation: ProfileField<string>;
  education: ProfileField<string>;
  annualFamilyIncome: IncomeProfileField;
  individualIncome: IncomeProfileField;
  gender: ProfileField<string>;
  category: ProfileField<string>;
}

export interface ExtractionResponse {
  profile: ExtractedProfile;
  missingFields: RequiredProfileFieldName[];
  unconfirmedFields: ProfileFieldName[];
  extractionMode: ExtractionMode;
  errors: string[];
}

export interface ProfileExtractionProvider {
  readonly mode: ExtractionMode;
  /**
   * Extracted values are candidates. A consumer should replace manual data only
   * when the field is confirmed; unconfirmed or missing values must not
   * overwrite an existing manually confirmed profile field.
   */
  extract(input: unknown): ExtractionResponse;
}
