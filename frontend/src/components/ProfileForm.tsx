import { useState } from 'react';
import { Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ProfileField } from '../types';

export function ProfileForm({ onAssess }: { onAssess: () => void }) {
  const { profile, profileStatus, updateProfileField, confirmAllProfileFields } = useApp();
  const [errors, setErrors] = useState<Partial<Record<ProfileField, string>>>({});

  function validate(field: ProfileField, value: string): string | undefined {
    if (!value) return undefined;
    if (field === 'age' && (Number(value) < 1 || Number(value) > 120)) return 'Enter an age between 1 and 120.';
    if (field === 'annualIncome' && Number(value) < 0) return 'Income cannot be negative.';
    return undefined;
  }

  function change(field: ProfileField, value: string) {
    setErrors((current) => ({ ...current, [field]: validate(field, value) }));
    updateProfileField(field, value ? (field === 'age' || field === 'annualIncome' ? Number(value) : value) : undefined);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const invalid = (['age', 'annualIncome'] as ProfileField[]).find((field) =>
      errors[field] || (field === 'age' && profile.age !== undefined && (profile.age < 1 || profile.age > 120)) ||
      (field === 'annualIncome' && profile.annualIncome !== undefined && profile.annualIncome < 0),
    );
    if (invalid) return;
    confirmAllProfileFields();
    onAssess();
  }

  return (
    <form className="profile-form" onSubmit={submit} noValidate>
      <label htmlFor="profile-age">Age
        <input id="profile-age" type="number" min="1" max="120" value={profile.age ?? ''} onChange={(event) => change('age', event.target.value)} aria-invalid={Boolean(errors.age)} aria-describedby={errors.age ? 'age-error' : undefined} />
        {errors.age && <small id="age-error" className="field-error">{errors.age}</small>}
      </label>
      <label htmlFor="profile-state">State
        <input id="profile-state" value={profile.state ?? ''} onChange={(event) => change('state', event.target.value)} placeholder="For example, Delhi" />
      </label>
      <label htmlFor="profile-occupation">Occupation
        <select id="profile-occupation" value={profile.occupation ?? ''} onChange={(event) => change('occupation', event.target.value)}>
          <option value="">Select</option><option value="student">Student</option><option value="farmer">Farmer</option><option value="self-employed">Self-employed</option><option value="employed">Employed</option><option value="unemployed">Unemployed</option>
        </select>
      </label>
      <label htmlFor="profile-education">Education
        <select id="profile-education" value={profile.education ?? ''} onChange={(event) => change('education', event.target.value)}>
          <option value="">Select</option><option value="School">School</option><option value="Student">Student</option><option value="Graduate">Graduate</option><option value="Postgraduate">Postgraduate</option>
        </select>
      </label>
      <label htmlFor="profile-income">Annual family income (₹)
        <input id="profile-income" type="number" min="0" value={profile.annualIncome ?? ''} onChange={(event) => change('annualIncome', event.target.value)} aria-invalid={Boolean(errors.annualIncome)} aria-describedby={errors.annualIncome ? 'income-error' : undefined} />
        {errors.annualIncome && <small id="income-error" className="field-error">{errors.annualIncome}</small>}
      </label>
      <button className="primary-button full" type="submit">
        <Check size={17} /> Confirm & assess schemes
      </button>
      {Object.values(profileStatus).length > 0 && <small className="form-note">Changes to a field require confirmation in Saathi's Notes.</small>}
    </form>
  );
}
