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

function isAmbiguous(text: string): boolean {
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
  const matches = [
    ...text.matchAll(/\b(?:i am|i'm|meri age|meri umar|age|umr)\s*(?:is\s*)?(?:approximately|around|roughly|about)?\s*(\d{1,3})\b/giu),
    ...text.matchAll(/\b(\d{1,3})\s*(?:years?\s*old|saal|سال)\b/giu),
    ...text.matchAll(/(?:उम्र|आयु)\s*(\d{1,3})\s*(?:साल)?/gu),
    ...text.matchAll(/(?:मैं|main)\s*(\d{1,3})\s*(?:साल|saal)/gu),
  ];
  const values = matches
    .map((match) => Number(match[1]))
    .filter((value) => validateAge(value).length === 0);
  if (values.length === 0) return { value: null, ambiguous: false };
  const unique = [...new Set(values)];
  const ambiguous = isAmbiguous(text) || unique.length > 1;
  return { value: unique[0], ambiguous };
}

function extractState(text: string): { value: string | null; ambiguous: boolean } {
  const normalized = text.toLowerCase();
  const values: string[] = [];
  for (const [pattern, canonical] of stateAliases) {
    if (pattern.test(normalized)) {
      values.push(canonical);
    }
  }
  if (values.length === 0) return { value: null, ambiguous: false };
  return {
    value: values[0],
    ambiguous: isAmbiguous(text) || new Set(values).size > 1,
  };
}

function extractOccupation(text: string): { value: string | null; ambiguous: boolean } {
  const normalized = text.toLowerCase();
  const values: string[] = [];
  for (const [pattern, canonical] of occupationAliases) {
    if (pattern.test(normalized) && SUPPORTED_OCCUPATIONS.includes(canonical as typeof SUPPORTED_OCCUPATIONS[number])) {
      values.push(canonical);
    }
  }
  if (values.length === 0) return { value: null, ambiguous: false };
  return {
    value: values[0],
    ambiguous: isAmbiguous(text) || new Set(values).size > 1,
  };
}

function extractEducation(text: string): { value: string | null; ambiguous: boolean } {
  const normalized = text.toLowerCase();
  const patterns: Array<[RegExp, string]> = [
    [/\bbtech\b|बीटेक/u, 'BTech'],
    [/\b(?:bca|bsc|bachelor|graduate|graduation|ba)\b|स्नातक/u, 'Graduate'],
    [/\b(?:diploma|polytechnic)\b|डिप्लोमा/u, 'Diploma'],
  ];
  for (const [pattern, canonical] of patterns) {
    if (pattern.test(normalized)) return { value: canonical, ambiguous: isAmbiguous(text) };
  }
  return { value: null, ambiguous: false };
}

function extractGender(text: string): { value: string | null; ambiguous: boolean } {
  const normalized = text.toLowerCase();
  const patterns: Array<[RegExp, string]> = [
    [/\b(?:i am|i'm|main)\s+(?:a\s+)?(?:male|man|boy)\b|मैं लड़का हूँ/u, 'male'],
    [/\b(?:i am|i'm|main)\s+(?:a\s+)?(?:female|woman|girl)\b|मैं लड़की हूँ/u, 'female'],
  ];
  for (const [pattern, canonical] of patterns) {
    if (pattern.test(normalized)) return { value: canonical, ambiguous: isAmbiguous(text) };
  }
  return { value: null, ambiguous: false };
}

function extractCategory(text: string): { value: string | null; ambiguous: boolean } {
  const match = text.match(/\b(?:category|caste)\s*(?:is|:)?\s*(general|obc|sc|st)\b/iu);
  if (match) return { value: match[1].toLowerCase(), ambiguous: isAmbiguous(text) };
  return { value: null, ambiguous: false };
}

function parseIncomeNumber(text: string): {
  value: number | null;
  unit?: 'rupees' | 'thousand' | 'lakh';
  ambiguous: boolean;
} {
  const contextMatch = text.match(
    /(?:income|earning|earn|family|ghar|parivar|आय|कमाई)[^0-9]{0,40}(?:(₹|rs\.?|rupees?)\s*)?(\d+(?:\.\d+)?)\s*(lakh|lakhs|lac|lacs|thousand|hazaar|हज़ार|हजार|लाख|rupees?|₹)?/iu,
  );
  const directMatch = text.match(
    /^(?:(₹|rs\.?|rupees?)\s*)?(\d+(?:\.\d+)?)\s*(lakh|lakhs|lac|lacs|thousand|hazaar|हज़ार|हजार|लाख|rupees?|₹)?$/iu,
  );
  const match = contextMatch ?? directMatch;
  if (!match) return { value: null, ambiguous: false };
  const rawValue = Number(match[2]);
  const rawUnit = (match[3] ?? match[1])?.toLowerCase();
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
    ambiguous: isAmbiguous(text) || new Set(rawNumbers).size > 1,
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

function extractIncome(text: string): {
  annualFamilyIncome: ExtractedProfile['annualFamilyIncome'];
  individualIncome: ExtractedProfile['individualIncome'];
} {
  const normalized = text.toLowerCase();
  const familyPattern =
    /\b(?:family|household|ghar|ghar ki|mere ghar|mere parivar|parivar|परिवार)\b|परिवार/u;
  const individualPattern =
    /\b(?:i earn|i make|my income|my earning|main kamaata|main kamaati|meri kamaai|मेरी कमाई)\b|मैं कम/u;
  const annualPattern =
    /\b(?:annual|per year|yearly|saalana|salan|सालाना)\b|सालाना/u;
  const monthlyPattern =
    /\b(?:monthly|per month|month|mahina|mahine|महीना|महीने)\b|महीना/u;

  const family = familyPattern.test(normalized);
  const individual = individualPattern.test(normalized);
  const annual = annualPattern.test(normalized);
  const monthly = monthlyPattern.test(normalized);
  const parsed = parseIncomeNumber(text);

  const annualFamilyIncome = missingIncome();
  const individualIncome = missingIncome();
  if (parsed.value === null) return { annualFamilyIncome, individualIncome };

  if (family && annual) {
    annualFamilyIncome.value = parsed.value;
    annualFamilyIncome.status = parsed.ambiguous ? 'unconfirmed' : 'confirmed';
    annualFamilyIncome.evidence = incomeEvidence('family', 'annual', parsed.unit, parsed.ambiguous);
  } else if (family && !annual && !monthly) {
    annualFamilyIncome.value = parsed.value;
    annualFamilyIncome.status = 'unconfirmed';
    annualFamilyIncome.evidence = incomeEvidence('family', 'unknown', parsed.unit, true);
  } else if (individual && monthly) {
    individualIncome.value = parsed.value;
    individualIncome.status = parsed.ambiguous ? 'unconfirmed' : 'confirmed';
    individualIncome.evidence = incomeEvidence('individual', 'monthly', parsed.unit, parsed.ambiguous);
  } else if (individual && annual) {
    individualIncome.value = parsed.value;
    individualIncome.status = parsed.ambiguous ? 'unconfirmed' : 'confirmed';
    individualIncome.evidence = incomeEvidence('individual', 'annual', parsed.unit, parsed.ambiguous);
  } else if (individual && !annual && !monthly) {
    individualIncome.value = parsed.value;
    individualIncome.status = 'unconfirmed';
    individualIncome.evidence = incomeEvidence('individual', 'unknown', parsed.unit, true);
  } else if (!family && !individual) {
    annualFamilyIncome.value = parsed.value;
    annualFamilyIncome.status = 'unconfirmed';
    annualFamilyIncome.evidence = incomeEvidence('unknown', 'unknown', parsed.unit, true);
  }
  return { annualFamilyIncome, individualIncome };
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
