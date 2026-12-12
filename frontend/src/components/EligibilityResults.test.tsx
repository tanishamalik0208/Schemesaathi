import { render, screen } from '@testing-library/react';
import { EligibilityResults } from './EligibilityResults';
import type { EligibilityResult } from '../types';

const result = (overrides: Partial<EligibilityResult> = {}): EligibilityResult => ({
  overall: 'PASS',
  statusLabel: 'Matches listed criteria',
  stamp: 'potential-match',
  conditions: [{
    label: 'Age requirement',
    status: 'PASS',
    explanation: 'The supplied age satisfies this requirement.',
  }],
  missingFields: [],
  nearMisses: [],
  ...overrides,
});

describe('eligibility result explanation', () => {
  it('renders a PASS assessment with its evaluated condition', () => {
    render(<EligibilityResults result={result()} />);
    expect(screen.getByRole('status', { name: 'Overall result: PASS' })).toBeInTheDocument();
    expect(screen.getByText('Age requirement')).toBeInTheDocument();
    expect(screen.getByText('PASS', { selector: '.condition-status' })).toBeInTheDocument();
    expect(screen.getByText(/not an official decision or approval guarantee/i)).toBeInTheDocument();
  });

  it('renders a FAIL assessment and returned near-miss explanation', () => {
    render(<EligibilityResults result={result({
      overall: 'FAIL',
      statusLabel: 'Does not appear to match',
      stamp: 'no-match',
      conditions: [{ label: 'Income requirement', status: 'FAIL', explanation: 'Income exceeds the stated limit.' }],
      nearMisses: ['Income exceeds the stated limit.'],
    })} />);
    expect(screen.getByRole('status', { name: 'Overall result: FAIL' })).toBeInTheDocument();
    expect(screen.getByText('FAIL', { selector: '.condition-status' })).toBeInTheDocument();
    expect(screen.getAllByText('Income exceeds the stated limit.')).toHaveLength(2);
    expect(screen.getByRole('heading', { name: 'Near misses' })).toBeInTheDocument();
  });

  it('preserves UNKNOWN when required profile information is missing', () => {
    render(<EligibilityResults result={result({
      overall: 'UNKNOWN',
      statusLabel: 'More information is needed',
      stamp: 'more-information',
      conditions: [{ label: 'State requirement', status: 'UNKNOWN', explanation: 'State is missing.', missingField: 'state' }],
      missingFields: ['state'],
    })} />);
    expect(screen.getByRole('status', { name: 'Overall result: UNKNOWN' })).toBeInTheDocument();
    expect(screen.getByText('UNKNOWN', { selector: '.condition-status' })).toBeInTheDocument();
    expect(screen.getByText('State or territory')).toBeInTheDocument();
    expect(screen.queryByText('FAIL', { selector: '.condition-status' })).not.toBeInTheDocument();
  });

  it('reports absent condition, missing-information, and near-miss details explicitly', () => {
    render(<EligibilityResults result={result({ conditions: [], missingFields: [], nearMisses: [] })} />);
    expect(screen.getByText('Condition information not available.')).toBeInTheDocument();
    expect(screen.getByText('No missing information reported.')).toBeInTheDocument();
    expect(screen.getByText('No near misses reported.')).toBeInTheDocument();
  });
});
