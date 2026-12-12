import type { EligibilityItem, EligibilityResult } from '../types';

function readableFieldName(field: string) {
  const knownFields: Record<string, string> = {
    age: 'Age',
    state: 'State or territory',
    occupation: 'Occupation',
    education: 'Education',
    annualIncome: 'Annual family income',
    gender: 'Gender',
    isBpl: 'BPL status',
    hasLpgConnection: 'LPG connection status',
    category: 'Category',
  };
  return knownFields[field] ?? field.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (letter) => letter.toUpperCase());
}

function Condition({ item }: { item: EligibilityItem }) {
  return (
    <li className="eligibility-condition">
      <div className="condition-heading">
        <strong>{item.label}</strong>
        <span className={`condition-status ${item.status.toLowerCase()}`}>{item.status}</span>
      </div>
      <p>{item.explanation}</p>
      {item.children && item.children.length > 0 && (
        <ul className="eligibility-conditions">
          {item.children.map((child, index) => <Condition key={`${child.label}-${index}`} item={child} />)}
        </ul>
      )}
    </li>
  );
}

export function EligibilityResults({ result, title = 'Eligibility assessment' }: { result: EligibilityResult; title?: string }) {
  const resultLabel = result.overall === 'PASS' ? 'PASS' : result.overall === 'FAIL' ? 'FAIL' : 'UNKNOWN';
  return (
    <section className="eligibility-results" aria-labelledby="eligibility-result-heading">
      <div className="eligibility-results-heading">
        <div>
          <span className="eyebrow">Stamp Slam</span>
          <h3 id="eligibility-result-heading">{title}</h3>
        </div>
        <div className={`stamp result-stamp ${result.overall.toLowerCase()}`} role="status" aria-label={`Overall result: ${resultLabel}`}>
          {resultLabel}
        </div>
      </div>
      <p className="result-summary"><strong>{result.statusLabel}</strong></p>
      <h4>Eligibility conditions</h4>
      {result.conditions.length > 0
        ? <ul className="eligibility-conditions">{result.conditions.map((item, index) => <Condition key={`${item.label}-${index}`} item={item} />)}</ul>
        : <p>Condition information not available.</p>}
      <div className="eligibility-explanations">
        <div>
          <h4>Missing information</h4>
          {result.missingFields.length > 0
            ? <ul>{result.missingFields.map((field) => <li key={field}>{readableFieldName(field)}</li>)}</ul>
            : <p>No missing information reported.</p>}
        </div>
        <div>
          <h4>Near misses</h4>
          {result.nearMisses.length > 0
            ? <ul>{result.nearMisses.map((reason, index) => <li key={`${reason}-${index}`}>{reason}</li>)}</ul>
            : <p>No near misses reported.</p>}
        </div>
      </div>
      <p className="eligibility-disclaimer">This is an informational assessment of the information supplied, not an official decision or approval guarantee. The relevant authority makes the final determination.</p>
    </section>
  );
}
