import type {
  ExtractionResponse,
  ExtractedProfile,
  IncomeEvidence,
  IncomePeriod,
  IncomeType,
  ProfileField,
  ProfileFieldName,
  RequiredProfileFieldName,
} from './types.js';
import {
  SUPPORTED_OCCUPATIONS,
  validateAge,
  validateIncome,
  validateOccupation,
  validateState,
} from './validators.js';

const REQUIRED_FIELDS: RequiredProfileFieldName[] = [
  'age',
  'state',
  'occupation',
  'annualFamilyIncome',
];

const MISSING_EVIDENCE = {
  confidence: 0,
  explanation: 'No supported information was found.',
  source: 'rule-based' as const,
};

function missingField<T>(): ProfileField<T> {
  return { value: null, status: 'missing', evidence: MISSING_EVIDENCE };
}

function missingIncome(): ExtractedProfile['annualFamilyIncome'] {
  return {
    value: null,
    status: 'missing',
    evidence: { ...MISSING_EVIDENCE, incomeType: 'unknown', period: 'unknown' },
  };
}

function makeProfile(): ExtractedProfile {
  return {
    age: missingField<number>(),
    state: missingField<string>(),
    occupation: missingField<string>(),
    education: missingField<string>(),
    annualFamilyIncome: missingIncome(),
    individualIncome: missingIncome(),
    gender: missingField<string>(),
    category: missingField<string>(),
  };
}

const stateAliases: Array<[RegExp, string]> = [
  [/\b(?:uttar\s*pradesh|up|u\.p\.)\b|उत्तर प्रदेश|यूपी/u, 'Uttar Pradesh'],
  [/\b(?:new\s*)?delhi\b|दिल्ली/u, 'Delhi'],
  [/\bpunjab\b|पंजाब/u, 'Punjab'],
  [/\bharyana\b|हरियाणा/u, 'Haryana'],
  [/\bbihar\b|बिहार/u, 'Bihar'],
  [/\bmaharashtra\b|महाराष्ट्र/u, 'Maharashtra'],
  [/\brajasthan\b|राजस्थान/u, 'Rajasthan'],
];

const occupationAliases: Array<[RegExp, string]> = [
  [/\b(?:student|studying|college|university|studant|studen)\b|विद्यार्थी|छात्र/u, 'student'],
  [/\b(?:farmer|farming|kisaan|kisan)\b|किसान/u, 'farmer'],
  [/\b(?:business|entrepreneur|self-employed|vyapari|vyapar)\b|व्यापार|व्यापारी/u, 'self-employed'],
  [/\b(?:employed|employee|job|worker)\b|नौकरी/u, 'employed'],
  [/\b(?:unemployed|jobless)\b|बेरोजगार/u, 'unemployed'],
  [/\b(?:teacher|professor|educator)\b|शिक्षक/u, 'teacher'],
];

const uncertaintyPattern =
  /\b(?:maybe|perhaps|probably|might|uncertain|not sure|i think|approximately|around|roughly|guess)\b|शायद|पता नहीं|लगभग/u;

const sensitiveIdentifierPattern =
  /\b(?:\d[ -]?){11}\d\b|[A-Z]{5}\d{4}[A-Z]\b|\b\d{9,18}\b/iu;

const trailingUncertaintyPattern =
  /^(?:maybe|perhaps|probably|might|uncertain|not sure|i think|approximately|around|roughly|guess|शायद|पता नहीं|लगभग)$/iu;

function splitClauses(text: string): string[] {
  const clauses = text
    .split(
      /(?:[;,，;。！？\n]|(?<![A-Z])[.!?](?=\s|$)|(?:\s+(?:[Aa][Nn][Dd]|[Bb][Uu][Tt]|[Ww][Hh][Ee][Rr][Ee][Aa][Ss]|[Oo][Rr])\s+)|(?:\s+(?:और|लेकिन)\s+))/u,
    )
    .map((clause) => clause.trim())
    .filter(Boolean);

  const scopedClauses: string[] = [];
  for (const clause of clauses) {
    if (
      trailingUncertaintyPattern.test(clause)
      && scopedClauses.length > 0
    ) {
      scopedClauses[scopedClauses.length - 1] += ` ${clause}`;
    } else {
      scopedClauses.push(clause);
    }
  }
  return scopedClauses;
}

function isAmbiguousClause(text: string): boolean {
  return uncertaintyPattern.test(text.toLowerCase());
}

function fieldEvidence(explanation: string, confidence: number): ProfileField<string>['evidence'] {
  return { confidence, explanation, source: 'rule-based' };
}

function setField<T>(
  target: ProfileField<T>,
  value: T,
  ambiguous: boolean,
  explanation: string,
): void {
  target.value = value;
  target.status = ambiguous ? 'unconfirmed' : 'confirmed';
  target.evidence = fieldEvidence(
    ambiguous ? `${explanation} The statement is uncertain.` : explanation,
    ambiguous ? 0.55 : 0.95,
  );
}

function extractAge(text: string): { value: number | null; ambiguous: boolean } {
  const values: number[] = [];
  let ambiguous = false;
  for (const clause of splitClauses(text)) {
    const matches = [
      ...clause.matchAll(/\b(?:i am|i'm|meri age|meri umar|age|umr)\s*(?:is\s*)?(?:approximately|around|roughly|about)?\s*(\d{1,3})\b/giu),
      ...clause.matchAll(/\b(\d{1,3})\s*(?:years?\s*old|saal|سال)\b/giu),
      ...clause.matchAll(/(?:उम्र|आयु)\s*(\d{1,3})\s*(?:साल)?/gu),
      ...clause.matchAll(/(?:मैं|main)\s*(\d{1,3})\s*(?:साल|saal)/gu),
    ];
    const clauseValues = matches
      .map((match) => Number(match[1]))
      .filter((value) => validateAge(value).length === 0);
    values.push(...clauseValues);
    if (clauseValues.length > 0) ambiguous ||= isAmbiguousClause(clause);
  }
  if (values.length === 0) return { value: null, ambiguous: false };
  const unique = [...new Set(values)];
  return { value: unique[0], ambiguous: ambiguous || unique.length > 1 };
}

function extractState(text: string): { value: string | null; ambiguous: boolean } {
  const values: string[] = [];
  let ambiguous = false;
  for (const clause of splitClauses(text)) {
    const normalized = clause.toLowerCase();
    let matchedClause = false;
    for (const [pattern, canonical] of stateAliases) {
      if (pattern.test(normalized)) {
        values.push(canonical);
        matchedClause = true;
      }
    }
    if (matchedClause) ambiguous ||= isAmbiguousClause(clause);
  }
  if (values.length === 0) return { value: null, ambiguous: false };
  return {
    value: values[0],
    ambiguous: ambiguous || new Set(values).size > 1,
  };
}

function extractOccupation(text: string): { value: string | null; ambiguous: boolean } {
  const values: string[] = [];
  let ambiguous = false;
  for (const clause of splitClauses(text)) {
    const normalized = clause.toLowerCase();
    let matchedClause = false;
    for (const [pattern, canonical] of occupationAliases) {
      if (pattern.test(normalized) && SUPPORTED_OCCUPATIONS.includes(canonical as typeof SUPPORTED_OCCUPATIONS[number])) {
        values.push(canonical);
        matchedClause = true;
      }
    }
    if (matchedClause) ambiguous ||= isAmbiguousClause(clause);
  }
  if (values.length === 0) return { value: null, ambiguous: false };
  return {
    value: values[0],
    ambiguous: ambiguous || new Set(values).size > 1,
  };
}

function extractEducation(text: string): { value: string | null; ambiguous: boolean } {
  const patterns: Array<[RegExp, string]> = [
    [/\bbtech\b|बीटेक/u, 'BTech'],
    [/\b(?:bca|bsc|bachelor|graduate|graduation|ba)\b|स्नातक/u, 'Graduate'],
    [/\b(?:diploma|polytechnic)\b|डिप्लोमा/u, 'Diploma'],
  ];
  const values: string[] = [];
  let ambiguous = false;
  for (const clause of splitClauses(text)) {
    const normalized = clause.toLowerCase();
    let matchedClause = false;
    for (const [pattern, canonical] of patterns) {
      if (pattern.test(normalized)) {
        values.push(canonical);
        matchedClause = true;
      }
    }
    if (matchedClause) ambiguous ||= isAmbiguousClause(clause);
  }
  if (values.length === 0) return { value: null, ambiguous: false };
  return { value: values[0], ambiguous: ambiguous || new Set(values).size > 1 };
}

function extractGender(text: string): { value: string | null; ambiguous: boolean } {
  const patterns: Array<[RegExp, string]> = [
    [/\b(?:i am|i'm|main)\s+(?:a\s+)?(?:male|man|boy)\b|मैं लड़का हूँ/u, 'male'],
    [/\b(?:i am|i'm|main)\s+(?:a\s+)?(?:female|woman|girl)\b|मैं लड़की हूँ/u, 'female'],
  ];
  const values: string[] = [];
  let ambiguous = false;
  for (const clause of splitClauses(text)) {
    const normalized = clause.toLowerCase();
    let matchedClause = false;
    for (const [pattern, canonical] of patterns) {
      if (pattern.test(normalized)) {
        values.push(canonical);
        matchedClause = true;
      }
    }
    if (matchedClause) ambiguous ||= isAmbiguousClause(clause);
  }
  if (values.length === 0) return { value: null, ambiguous: false };
  return { value: values[0], ambiguous: ambiguous || new Set(values).size > 1 };
}

function extractCategory(text: string): { value: string | null; ambiguous: boolean } {
  const values: string[] = [];
  let ambiguous = false;
  for (const clause of splitClauses(text)) {
    const match = clause.match(/\b(?:category|caste)\s*(?:is|:)?\s*(general|obc|sc|st)\b/iu);
    if (match) {
      values.push(match[1].toLowerCase());
      ambiguous ||= isAmbiguousClause(clause);
    }
  }
  if (values.length === 0) return { value: null, ambiguous: false };
  return { value: values[0], ambiguous: ambiguous || new Set(values).size > 1 };
}

function parseIncomeNumber(text: string): {
  value: number | null;
  unit?: 'rupees' | 'thousand' | 'lakh';
  ambiguous: boolean;
} {
  const contextMatch = text.match(
    /(?:income|earning|earn|family|ghar|parivar|आय|कमाई)[^0-9]{0,40}(?:(₹|rs\.?|rupees?)\s*)?(\d+(?:\.\d+)?)\s*(lakh|lakhs|lac|lacs|thousand|hazaar|हज़ार|हजार|लाख|rupees?|₹)?/iu,
  );
  const postNumberMatch = text.match(
    /(\d+(?:\.\d+)?)\s*(lakh|lakhs|lac|lacs|thousand|hazaar|हज़ार|हजार|लाख|rupees?|₹)?[^0-9]{0,40}(?:kamaata|kamaati|kamata|kamati|कमाता|कमाती|income|earning|आय|कमाई)/iu,
  );
  const directMatch = text.match(
    /^(?:(₹|rs\.?|rupees?)\s*)?(\d+(?:\.\d+)?)\s*(lakh|lakhs|lac|lacs|thousand|hazaar|हज़ार|हजार|लाख|rupees?|₹)?$/iu,
  );
  let rawValue: number;
  let rawUnit: string | undefined;
  if (contextMatch) {
    rawValue = Number(contextMatch[2]);
    rawUnit = (contextMatch[3] ?? contextMatch[1])?.toLowerCase();
  } else if (postNumberMatch) {
    rawValue = Number(postNumberMatch[1]);
    rawUnit = postNumberMatch[2]?.toLowerCase();
  } else if (directMatch) {
    rawValue = Number(directMatch[2]);
    rawUnit = (directMatch[3] ?? directMatch[1])?.toLowerCase();
  } else {
    return { value: null, ambiguous: false };
  }
  let multiplier = 1;
  let unit: 'rupees' | 'thousand' | 'lakh' | undefined;
  if (rawUnit && /lakh|lac|लाख/u.test(rawUnit)) {
    multiplier = 100_000;
    unit = 'lakh';
  } else if (rawUnit && /thousand|hazaar|हज़ार|हजार/u.test(rawUnit)) {
    multiplier = 1_000;
    unit = 'thousand';
  } else if (rawUnit && /rupee|₹|rs/u.test(rawUnit)) {
    unit = 'rupees';
  }
  const value = rawValue * multiplier;
  const incomeStart = text.search(/income|earning|earn|family|ghar|parivar|आय|कमाई/i);
  const incomeSegment = incomeStart >= 0 ? text.slice(incomeStart) : text;
  const rawNumbers = [...incomeSegment.matchAll(/(\d+(?:\.\d+)?)/g)]
    .map((numberMatch) => Number(numberMatch[1]));
  return {
    value: validateIncome(value).length === 0 ? value : null,
    unit,
    ambiguous: isAmbiguousClause(text) || new Set(rawNumbers).size > 1,
  };
}

function incomeEvidence(
  incomeType: IncomeType,
  period: IncomePeriod,
  unit: IncomeEvidence['unit'],
  ambiguous: boolean,
): IncomeEvidence {
  return {
    confidence: ambiguous ? 0.55 : 0.95,
    explanation: ambiguous
      ? 'The income statement is uncertain or ambiguous.'
      : 'Income was parsed from an explicit supported pattern.',
    source: 'rule-based',
    incomeType,
    period,
    unit,
  };
}

interface IncomeCandidate {
  value: number;
  unit?: IncomeEvidence['unit'];
  ambiguous: boolean;
  incomeType: IncomeType;
  period: IncomePeriod;
}

function extractIncomeClause(clause: string): IncomeCandidate | null {
  const normalized = clause.toLowerCase();
  const familyPattern =
    /\b(?:family|household|ghar|ghar ki|mere ghar|mere parivar|parivar|परिवार)\b|परिवार/u;
  const individualPattern =
    /\b(?:i earn|i make|my income|my earning)\b|(?:main|meri)\b.*(?:kamaata|kamaati|kamata|kamati|kamaai|kamai)\b|(?:मैं|main).*?(?:कमाता|कमाती|kamaata|kamaati|kamata|kamati)|मैं कम/u;
  const annualPattern =
    /\b(?:annual|per year|yearly|saalana|salan|prati saal|prati varsh)\b|(?:सालाना|प्रति वर्ष|वार्षिक)/u;
  const monthlyPattern =
    /\b(?:monthly|per month|month|mahina|mahine|prati mah|prati maah)\b|(?:महीना|महीने|प्रति माह|हर महीने)/u;

  const parsed = parseIncomeNumber(clause);
  if (parsed.value === null) return null;

  const family = familyPattern.test(normalized);
  const individual = individualPattern.test(normalized);
  const annual = annualPattern.test(normalized);
  const monthly = monthlyPattern.test(normalized);
  let incomeType: IncomeType = 'unknown';
  if (family && !individual) incomeType = 'family';
  else if (individual && !family) incomeType = 'individual';

  let period: IncomePeriod = 'unknown';
  if (annual && !monthly) period = 'annual';
  else if (monthly && !annual) period = 'monthly';

  return {
    value: parsed.value,
    unit: parsed.unit,
    ambiguous: parsed.ambiguous || incomeType === 'unknown' || period === 'unknown',
    incomeType,
    period,
  };
}

function aggregateIncome(candidates: IncomeCandidate[]): ExtractedProfile['annualFamilyIncome'] {
  const field = missingIncome();
  if (candidates.length === 0) return field;

  const values = new Set(candidates.map((candidate) => candidate.value));
  const types = new Set(candidates.map((candidate) => candidate.incomeType));
  const periods = new Set(candidates.map((candidate) => candidate.period));
  const units = new Set(candidates.map((candidate) => candidate.unit));
  const ambiguous =
    candidates.some((candidate) => candidate.ambiguous)
    || values.size > 1
    || types.size > 1
    || periods.size > 1
    || units.size > 1;
  const first = candidates[0];

  field.value = first.value;
  field.status = ambiguous ? 'unconfirmed' : 'confirmed';
  field.evidence = incomeEvidence(
    types.size === 1 ? first.incomeType : 'unknown',
    periods.size === 1 ? first.period : 'unknown',
    units.size === 1 ? first.unit : undefined,
    ambiguous,
  );
  return field;
}

function extractIncome(text: string): {
  annualFamilyIncome: ExtractedProfile['annualFamilyIncome'];
  individualIncome: ExtractedProfile['individualIncome'];
} {
  const candidates = splitClauses(text)
    .map(extractIncomeClause)
    .filter((candidate): candidate is IncomeCandidate => candidate !== null);
  return {
    annualFamilyIncome: aggregateIncome(
      candidates.filter((candidate) => candidate.incomeType !== 'individual'),
    ),
    individualIncome: aggregateIncome(
      candidates.filter((candidate) => candidate.incomeType === 'individual'),
    ),
  };
}

function addFieldLists(profile: ExtractedProfile): {
  missingFields: RequiredProfileFieldName[];
  unconfirmedFields: ProfileFieldName[];
} {
  const missingFields = REQUIRED_FIELDS.filter((field) => profile[field].status === 'missing');
  const unconfirmedFields = (
    Object.keys(profile) as ProfileFieldName[]
  ).filter((field) => profile[field].status === 'unconfirmed');
  return { missingFields, unconfirmedFields };
}

export function mergeProfileField<T>(
  manual: ProfileField<T>,
  extracted: ProfileField<T>,
): ProfileField<T> {
  if (manual.status === 'confirmed') return manual;
  if (extracted.status === 'confirmed') return extracted;
  if (manual.status === 'missing') return extracted;
  return manual;
}

export function extractProfile(input: unknown): ExtractionResponse {
  if (typeof input !== 'string') {
    return {
      profile: makeProfile(),
      missingFields: [...REQUIRED_FIELDS],
      unconfirmedFields: [],
      extractionMode: 'mock-rule-based',
      errors: ['Input must be a string.'],
    };
  }
  const text = input.trim();
  if (text.length === 0) {
    return {
      profile: makeProfile(),
      missingFields: [...REQUIRED_FIELDS],
      unconfirmedFields: [],
      extractionMode: 'mock-rule-based',
      errors: ['Input cannot be empty.'],
    };
  }
  if (sensitiveIdentifierPattern.test(text)) {
    return {
      profile: makeProfile(),
      missingFields: [...REQUIRED_FIELDS],
      unconfirmedFields: [],
      extractionMode: 'mock-rule-based',
      errors: ['Sensitive identifier-like information was rejected.'],
    };
  }

  const profile = makeProfile();
  const age = extractAge(text);
  if (age.value !== null) setField(profile.age, age.value, age.ambiguous, 'Age was extracted.');
  const state = extractState(text);
  if (state.value !== null && validateState(state.value).length === 0) {
    setField(profile.state, state.value, state.ambiguous, 'State was extracted.');
  }
  const occupation = extractOccupation(text);
  if (occupation.value !== null && validateOccupation(occupation.value).length === 0) {
    setField(profile.occupation, occupation.value, occupation.ambiguous, 'Occupation was extracted.');
  }
  const education = extractEducation(text);
  if (education.value !== null) {
    setField(profile.education, education.value, education.ambiguous, 'Education was extracted.');
  }
  const gender = extractGender(text);
  if (gender.value !== null) setField(profile.gender, gender.value, gender.ambiguous, 'Gender was extracted.');
  const category = extractCategory(text);
  if (category.value !== null) setField(profile.category, category.value, category.ambiguous, 'Category was extracted.');

  const income = extractIncome(text);
  profile.annualFamilyIncome = income.annualFamilyIncome;
  profile.individualIncome = income.individualIncome;

  const lists = addFieldLists(profile);
  return {
    profile,
    missingFields: lists.missingFields,
    unconfirmedFields: lists.unconfirmedFields,
    extractionMode: 'mock-rule-based',
    errors: [],
  };
}
