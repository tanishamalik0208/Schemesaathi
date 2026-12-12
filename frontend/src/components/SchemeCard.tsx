import { Bookmark, Check, CircleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import type { Scheme } from '../types';

export type SchemeVerificationStatus = 'verified' | 'needs_review' | 'demo';

export function schemeVerificationStatus(scheme: Scheme): SchemeVerificationStatus {
  const status = scheme.verification?.status;
  if (status === 'demo') return 'demo';
  const sources = [...(scheme.verification?.sources ?? []), ...(scheme.informationSources ?? [])];
  const hasRecordedSource = sources.some((source) => /^https?:\/\//i.test(source.url) && Boolean(source.title.trim()));
  return status === 'verified' && hasRecordedSource ? 'verified' : 'needs_review';
}

export function VerificationBadge({ scheme }: { scheme: Scheme }) {
  const status = schemeVerificationStatus(scheme);
  const label = status === 'verified' ? 'VERIFIED' : status === 'demo' ? 'DEMO · ILLUSTRATIVE' : 'NEEDS REVIEW';
  return (
    <span className={`badge ${status}`} aria-label={status === 'demo' ? 'DEMO: illustrative data, not a verified government scheme record' : `Information status: ${label}`}>
      {status === 'verified' ? <Check size={13} aria-hidden="true" /> : <CircleAlert size={13} aria-hidden="true" />}
      {label}
    </span>
  );
}

export function SchemeCard({
  scheme,
  onCompare,
  compared = false,
}: {
  scheme: Scheme;
  onCompare?: (id: string) => void;
  compared?: boolean;
}) {
  const { savedIds, toggleSaved } = useApp();
  const saved = savedIds.includes(scheme.id);
  const benefits = scheme.benefits ?? [];
  const eligibility = scheme.eligibilitySummary ?? [];
  const lastCheckedAt = scheme.verification?.lastCheckedAt ?? scheme.lastCheckedAt;
  return (
    <article className={`scheme-card${schemeVerificationStatus(scheme) === 'demo' ? ' demo-card' : ''}`}>
      <div className="scheme-card-top">
        <span className="category-tag">{scheme.category || 'Category unavailable'}</span>
        <VerificationBadge scheme={scheme} />
      </div>
      {schemeVerificationStatus(scheme) === 'demo' && (
        <p className="demo-note">Illustrative sample data — not a verified government scheme record.</p>
      )}
      <h3>{scheme.name}</h3>
      <p className="department">{scheme.department || 'Department information not available'}</p>
      <p>{scheme.description || 'Description not available.'}</p>
      <div className="scheme-card-facts">
        <div>
          <strong>Main benefits</strong>
          {benefits.length > 0
            ? <ul className="benefit-list">{benefits.slice(0, 2).map((benefit, index) => <li key={`${benefit}-${index}`}>{benefit}</li>)}</ul>
            : <p className="unavailable-note">Information not available</p>}
        </div>
        <div>
          <strong>Eligibility summary</strong>
          {eligibility.length > 0
            ? <ul className="eligibility-summary">{eligibility.slice(0, 2).map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>
            : <p className="unavailable-note">Information not available</p>}
        </div>
      </div>
      <p className="last-checked">{lastCheckedAt ? `Last checked: ${lastCheckedAt}` : 'Last-checked date not available'}</p>
      <div className="card-actions">
        <Link className="secondary-button" to={`/scheme/${encodeURIComponent(scheme.id)}`}>View details</Link>
        <button
          type="button"
          className={saved ? 'icon-button saved' : 'icon-button'}
          onClick={() => toggleSaved(scheme.id)}
          aria-label={`${saved ? 'Remove' : 'Save'} ${scheme.name}${saved ? ' from saved schemes' : ''}`}
          aria-pressed={saved}
        >
          <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
        {onCompare && (
          <button type="button" className={compared ? 'text-button compared' : 'text-button'} onClick={() => onCompare(scheme.id)} aria-pressed={compared}>
            {compared ? 'Compared' : 'Compare'}
          </button>
        )}
      </div>
    </article>
  );
}
