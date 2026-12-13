import type { Condition, Profile, StatusLabel } from '../types/scheme.js';

export interface ConditionResult {
  label: string;
  status: StatusLabel;
  explanation: string;
  missingField?: string;
  children?: ConditionResult[];
}

export interface EligibilityResult {
  overall: 'MATCH' | 'UNKNOWN' | 'FAIL';
  statusLabel: 'Matches listed criteria' | 'Possibly matched — more information needed' | 'Does not appear to match';
  stamp: 'potential-match' | 'more-information' | 'no-match';
  conditions: ConditionResult[];
  missingFields: string[];
  nearMisses: string[];
}

const stateAliases: Record<string, string> = {
  delhi: 'delhi', 'nct of delhi': 'delhi', 'new delhi': 'delhi',
  newdelhi: 'delhi', nctofdelhi: 'delhi',
  allindia: 'all india', 'india': 'all india',
};

export function normaliseState(value: string): string {
  const key = value.trim().toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, '');
  return stateAliases[key] ?? value.trim().toLowerCase();
}

function combine(children: ConditionResult[], op: 'AND' | 'OR'): StatusLabel {
  if (op === 'AND') {
    if (children.some((child) => child.status === 'FAIL')) return 'FAIL';
    if (children.every((child) => child.status === 'PASS')) return 'PASS';
    return 'UNKNOWN';
  }
  if (children.some((child) => child.status === 'PASS')) return 'PASS';
  if (children.every((child) => child.status === 'FAIL')) return 'FAIL';
  return 'UNKNOWN';
}

export function evaluateCondition(condition: Condition, profile: Profile): ConditionResult {
  switch (condition.type) {
    case 'AND':
    case 'OR': {
      const children = condition.conditions.map((child) => evaluateCondition(child, profile));
      const status = combine(children, condition.type);
      return {
        label: condition.label,
        status,
        explanation: status === 'PASS'
          ? 'All required alternatives are satisfied.' : status === 'FAIL'
          ? 'One or more required criteria do not match.' : 'More information is needed for this set of criteria.',
        children,
      };
    }
    case 'age': {
      if (profile.age === undefined || profile.age === null) return unknown(condition.label, 'age', 'Age is missing.');
      const minOk = condition.min === undefined || profile.age >= condition.min;
      const maxOk = condition.max === undefined || profile.age <= condition.max;
      const pass = minOk && maxOk;
      return {
        label: condition.label,
        status: pass ? 'PASS' : 'FAIL',
        explanation: pass
          ? `Your stated age (${profile.age}) satisfies the age range.`
          : `Your stated age (${profile.age}) is outside the listed age range.`,
      };
    }
    case 'income': {
      if (profile.annualIncome === undefined || profile.annualIncome === null) return unknown(condition.label, 'annualIncome', 'Annual family income is missing.');
      const minOk = condition.min === undefined || (condition.inclusive !== false ? profile.annualIncome >= condition.min : profile.annualIncome > condition.min);
      const maxOk = condition.max === undefined || (condition.inclusive !== false ? profile.annualIncome <= condition.max : profile.annualIncome < condition.max);
      const pass = minOk && maxOk;
      return {
        label: condition.label,
        status: pass ? 'PASS' : 'FAIL',
        explanation: pass ? 'Your stated income satisfies this income criterion.' : 'Your stated income is outside this income criterion.',
      };
    }
    case 'state': {
      if (!profile.state) return unknown(condition.label, 'state', 'State is missing.');
      const state = normaliseState(profile.state);
      const coveredStates = condition.states.map(normaliseState);
      const pass = coveredStates.includes('all india') || coveredStates.includes(state);
      return {
        label: condition.label,
        status: pass ? 'PASS' : 'FAIL',
        explanation: pass ? `Your state (${profile.state}) is in the stated coverage.` : `Your state (${profile.state}) is outside the listed coverage.`,
      };
    }
    case 'occupation': {
      if (!profile.occupation) return unknown(condition.label, 'occupation', 'Occupation is missing.');
      const pass = condition.values.some((value) => value.toLowerCase() === profile.occupation!.toLowerCase());
      return {
        label: condition.label,
        status: pass ? 'PASS' : 'FAIL',
        explanation: pass ? `Your occupation (${profile.occupation}) matches.` : `Your occupation (${profile.occupation}) does not match this criterion.`,
      };
    }
    case 'education': {
      if (!profile.education) return unknown(condition.label, 'education', 'Education level is missing.');
      const pass = condition.values.some((value) => value.toLowerCase() === profile.education!.toLowerCase());
      return {
        label: condition.label,
        status: pass ? 'PASS' : 'FAIL',
        explanation: pass ? `Your education level (${profile.education}) matches.` : `Your education level (${profile.education}) does not match.`,
      };
    }
    case 'boolean': {
      const value = profile[condition.field];
      if (value === undefined) return unknown(condition.label, String(condition.field), 'This confirmation is missing.');
      const pass = value === condition.value;
      return {
        label: condition.label,
        status: pass ? 'PASS' : 'FAIL',
        explanation: pass ? 'The stated condition is satisfied.' : 'The stated condition is not satisfied.',
      };
    }
    case 'unsupported':
      return {
        label: condition.label,
        status: 'UNKNOWN',
        explanation: condition.reason,
      };
    default:
      return assertNever(condition);
  }
}

function assertNever(value: never): never {
  throw new Error(`Unhandled scheme condition type: ${JSON.stringify(value)}`);
}

function unknown(label: string, missingField: string, explanation: string): ConditionResult {
  return { label, status: 'UNKNOWN', explanation, missingField };
}

export function evaluateProfile(condition: Condition, profile: Profile): EligibilityResult {
  const root = evaluateCondition(condition, profile);
  const flat: ConditionResult[] = [];
  const collect = (node: ConditionResult) => {
    flat.push(node);
    node.children?.forEach(collect);
  };
  collect(root);
  const missingFields = [...new Set(flat.filter((item) => item.status === 'UNKNOWN').map((item) => item.missingField).filter(Boolean) as string[])];
  const nearMisses = flat.filter((item) => item.status === 'FAIL').map((item) => item.explanation);
  const overall = root.status === 'PASS' ? 'MATCH' : root.status === 'UNKNOWN' ? 'UNKNOWN' : 'FAIL';
  return {
    overall,
    statusLabel: overall === 'MATCH'
      ? 'Matches listed criteria'
      : overall === 'UNKNOWN'
      ? 'Possibly matched — more information needed'
      : 'Does not appear to match',
    stamp: overall === 'MATCH' ? 'potential-match' : overall === 'UNKNOWN' ? 'more-information' : 'no-match',
    conditions: root.children ?? [root],
    missingFields,
    nearMisses,
  };
}
