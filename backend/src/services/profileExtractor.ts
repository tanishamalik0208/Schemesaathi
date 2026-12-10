import type { Profile } from '../types/scheme.js';

const stateAliases: Record<string, string> = {
  delhi: 'Delhi',
  punjab: 'Punjab',
  haryana: 'Haryana',
  up: 'Uttar Pradesh',
  'uttar pradesh': 'Uttar Pradesh',
  bihar: 'Bihar',
  maharashtra: 'Maharashtra',
  rajasthan: 'Rajasthan',
};

export function extractProfile(text: string): { profile: Profile; unconfirmed: string[]; missing: string[] } {
  const lower = text.toLowerCase();
  const profile: Profile = { confirmedFields: [] };
  const unconfirmed: string[] = [];

  const age = lower.match(/\b(?:i am|i'm|meri age|umr)\s*(\d{1,3})\b|(\d{1,3})\s*(?:years? old|saal)\b/);
  if (age) {
    const value = Number(age[1] ?? age[2]);
    if (value >= 1 && value <= 120) {
      profile.age = value;
      profile.confirmedFields?.push('age');
    }
  }

  for (const [alias, canonical] of Object.entries(stateAliases)) {
    if (lower.includes(alias)) {
      profile.state = canonical;
      profile.confirmedFields?.push('state');
      break;
    }
  }

  if (/student|studying|college|university|विद्यार्थी|छात्र/.test(lower)) {
    profile.occupation = 'student';
    profile.education = /graduate|graduation|ba |bsc |btech|engineering|diploma/.test(lower) ? 'Graduate' : 'Student';
    profile.confirmedFields?.push('occupation');
  } else if (/farmer|kisaan|किसान|agriculture/.test(lower)) {
    profile.occupation = 'farmer';
    profile.confirmedFields?.push('occupation');
  } else if (/business|entrepreneur|self-employed|व्यापार/.test(lower)) {
    profile.occupation = 'self-employed';
    profile.confirmedFields?.push('occupation');
  }

  const income = lower.match(/(?:income|earning|कमाई|आय)[^\d]{0,20}(\d+(?:\.\d+)?)\s*(lakh|lac|lakhs|lacs|rupees|₹|thousand)?/);
  if (income) {
    let value = Number(income[1]);
    const unit = income[2];
    if (unit?.includes('lakh') || unit === 'lac' || unit === 'lacs') value *= 100000;
    if (unit === 'thousand') value *= 1000;
    profile.annualIncome = value;
    profile.confirmedFields?.push('annualIncome');
  }

  if (/maybe|perhaps|not sure|probably|शायद|पता नहीं/.test(lower)) unconfirmed.push('Some extracted details are uncertain');
  const missing = ['age', 'state', 'occupation', 'annualIncome'].filter((field) => {
    const key = field as keyof Profile;
    return profile[key] === undefined;
  });
  return { profile, unconfirmed, missing };
}
