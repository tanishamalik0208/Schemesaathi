import { Pencil, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ProfileField } from '../types';

const fields: Array<{ key: ProfileField; label: string }> = [
  { key: 'age', label: 'Age' },
  { key: 'state', label: 'State' },
  { key: 'occupation', label: 'Occupation' },
  { key: 'education', label: 'Education' },
  { key: 'annualIncome', label: 'Annual family income' },
];

function displayValue(key: ProfileField, value: string | number | undefined) {
  if (value === undefined || value === '') return 'Missing';
  if (key === 'annualIncome') return `₹${Number(value).toLocaleString('en-IN')}`;
  if (typeof value === 'string') return value.charAt(0).toUpperCase() + value.slice(1);
  return String(value);
}

export function SaathiNotes({ onEdit }: { onEdit: () => void }) {
  const { profile, profileStatus, confirmProfileField } = useApp();

  return (
    <div className="notes-content">
      <div className="notes-status-list">
        {fields.map(({ key, label }) => {
          const value = profile[key];
          const status = value === undefined || value === '' ? 'missing' : profileStatus[key] === 'confirmed' ? 'confirmed' : 'unconfirmed';
          return (
            <article className={`note-row ${status}`} key={key}>
              <div>
                <span className="note-label">{label}</span>
                <strong>{displayValue(key, value)}</strong>
              </div>
              <div className="note-actions">
                <span className="status-badge" aria-label={`${label}: ${status}`}>
                  {status === 'confirmed' && <Check size={12} />}
                  {status === 'missing' ? 'Missing' : status === 'confirmed' ? 'Confirmed' : 'Unconfirmed'}
                </span>
                {status === 'unconfirmed' && <button type="button" className="icon-button note-confirm" onClick={() => confirmProfileField(key)} aria-label={`Confirm ${label}`}><Check size={15} /></button>}
              </div>
            </article>
          );
        })}
      </div>
      <button type="button" className="secondary-button full" onClick={onEdit}><Pencil size={16} /> Edit profile</button>
    </div>
  );
}
