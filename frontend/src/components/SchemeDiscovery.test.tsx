import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import type { Scheme } from '../types';

const verifiedScheme: Scheme = {
  id: 'education-support',
  name: 'Education Support Scheme',
  department: 'Department of Education',
  category: 'Education',
  description: 'Support for eligible learners.',
  benefits: ['Annual study stipend'],
  eligibilitySummary: ['Applicants must be enrolled in education.'],
  documents: ['Proof of enrollment'],
  applicationProcess: ['Apply through the listed portal.'],
  applicationUrl: 'https://example.test/apply',
  informationSources: [{ title: 'Department information', url: 'https://example.test/source' }],
  verification: {
    status: 'verified',
    lastCheckedAt: '2026-12-10',
    sources: [{ title: 'Department information', url: 'https://example.test/source' }],
  },
  lastCheckedAt: '2026-12-10',
  disclaimer: 'Confirm details with the department.',
};

const reviewedScheme: Scheme = {
  ...verifiedScheme,
  id: 'review-needed',
  name: 'Scheme Needing Review',
  category: 'Health',
  department: 'Department of Health',
  description: 'Health coverage information.',
  benefits: [],
  eligibilitySummary: [],
  verification: { status: 'verified', lastCheckedAt: '2026-12-10', sources: [] },
  informationSources: [],
};

const demoScheme: Scheme = {
  ...verifiedScheme,
  id: 'illustrative-record',
  name: 'Illustrative Demo Record',
  category: 'Sample',
  department: 'Illustrative department',
  description: 'Sample information only.',
  benefits: ['Illustrative benefit'],
  eligibilitySummary: ['Illustrative criterion'],
  verification: { status: 'demo', sources: [] },
  informationSources: [],
  applicationUrl: null,
};

const jsonResponse = (data: unknown, status = 200) => new Response(
  JSON.stringify(status >= 400 ? { success: false, error: { message: 'Scheme service unavailable.' } } : { success: true, data }),
  { status, headers: { 'Content-Type': 'application/json' } },
);

function renderDirectory() {
  return render(<MemoryRouter initialEntries={['/schemes']}><App /></MemoryRouter>);
}

describe('scheme discovery and details', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = new URL(String(input), 'http://localhost');
      if (url.pathname === '/api/schemes' && url.searchParams.has('location')) {
        return jsonResponse([verifiedScheme]);
      }
      if (url.pathname === '/api/schemes') return jsonResponse([verifiedScheme, reviewedScheme, demoScheme]);
      if (url.pathname === `/api/schemes/${verifiedScheme.id}`) return jsonResponse(verifiedScheme);
      return jsonResponse([]);
    });
  });

  afterEach(() => vi.restoreAllMocks());

  it('lists schemes and clearly marks source-backed, review-needed, and demo records', async () => {
    renderDirectory();
    expect(await screen.findByText('3 schemes found')).toBeInTheDocument();
    expect(screen.getByText('Education Support Scheme')).toBeInTheDocument();
    expect(screen.getByText('VERIFIED')).toBeInTheDocument();
    expect(screen.getByText('NEEDS REVIEW')).toBeInTheDocument();
    expect(screen.getByText('DEMO · ILLUSTRATIVE')).toBeInTheDocument();
    expect(screen.getByLabelText(/not a verified government scheme record/i)).toBeInTheDocument();
    expect(screen.getByText('Illustrative sample data — not a verified government scheme record.')).toBeInTheDocument();
    expect(screen.getAllByText('Last checked: 2026-12-10')).toHaveLength(3);
  });

  it('searches department, description, category, benefits, and eligibility summaries', async () => {
    renderDirectory();
    await screen.findByText('3 schemes found');
    const search = screen.getByRole('searchbox', { name: /search schemes/i });
    for (const query of ['Education Support Scheme', 'Department of Education', 'eligible learners', 'Education', 'study stipend', 'enrolled in education']) {
      fireEvent.change(search, { target: { value: query } });
      await waitFor(() => expect(screen.getByText('1 scheme found')).toBeInTheDocument());
      expect(screen.getByText('Education Support Scheme')).toBeInTheDocument();
      fireEvent.change(search, { target: { value: '' } });
      await waitFor(() => expect(screen.getByText('3 schemes found')).toBeInTheDocument());
    }
  });

  it('combines state, category, and search filters without a page reload', async () => {
    renderDirectory();
    await screen.findByText('3 schemes found');
    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by category' }), { target: { value: 'Education' } });
    fireEvent.change(screen.getByRole('searchbox', { name: /search schemes/i }), { target: { value: 'stipend' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Filter by state or territory' }), { target: { value: 'Delhi' } });
    expect(await screen.findByText('1 scheme found')).toBeInTheDocument();
    expect(screen.getByText('Education Support Scheme')).toBeInTheDocument();
    expect(vi.mocked(fetch)).toHaveBeenCalledWith(
      expect.stringContaining('location=Delhi'),
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('shows an empty state and clears filters back to the full listing', async () => {
    renderDirectory();
    await screen.findByText('3 schemes found');
    fireEvent.change(screen.getByRole('searchbox', { name: /search schemes/i }), { target: { value: 'no matching scheme' } });
    expect(await screen.findByText('No schemes match these filters')).toBeInTheDocument();
    const clearButtons = screen.getAllByRole('button', { name: /clear filters/i });
    fireEvent.click(clearButtons[clearButtons.length - 1]);
    expect(await screen.findByText('3 schemes found')).toBeInTheDocument();
  });

  it('saves a scheme and exposes comparison for multiple selections', async () => {
    renderDirectory();
    await screen.findByText('3 schemes found');
    const educationCard = screen.getByRole('heading', { name: 'Education Support Scheme' }).closest('article');
    const healthCard = screen.getByRole('heading', { name: 'Scheme Needing Review' }).closest('article');
    expect(educationCard).not.toBeNull();
    expect(healthCard).not.toBeNull();
    const saveButton = within(educationCard!).getByRole('button', { name: 'Save Education Support Scheme' });
    fireEvent.click(saveButton);
    expect(within(educationCard!).getByRole('button', { name: 'Remove Education Support Scheme from saved schemes' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(within(educationCard!).getByRole('button', { name: 'Compare' }));
    fireEvent.click(within(healthCard!).getByRole('button', { name: 'Compare' }));
    expect(screen.getByRole('link', { name: /compare 2 selected schemes/i })).toBeInTheDocument();
  });

  it('shows loading and API error states with a retry action', async () => {
    vi.mocked(fetch).mockImplementationOnce(() => new Promise((resolve) => {
      window.setTimeout(() => resolve(jsonResponse({}, 503)), 10);
    }));
    renderDirectory();
    expect(screen.getByText('Updating results…')).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent('Scheme service unavailable.');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('opens demo details, labels unavailable information, and skips eligibility assessment', async () => {
    vi.mocked(fetch).mockImplementation(async (input) => {
      const url = new URL(String(input), 'http://localhost');
      if (url.pathname === '/api/schemes') return jsonResponse([demoScheme]);
      if (url.pathname === `/api/schemes/${demoScheme.id}`) return jsonResponse(demoScheme);
      return jsonResponse([]);
    });
    renderDirectory();
    fireEvent.click(await screen.findByRole('link', { name: 'View details' }));
    expect(await screen.findByRole('heading', { name: 'Illustrative Demo Record' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to discovery/i })).toBeInTheDocument();
    expect(screen.getAllByText('Information not available.')).toHaveLength(2);
    expect(screen.getByText('Source information not available.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Last verification date' })).toBeInTheDocument();
    expect(screen.getByText('Last recorded check: 2026-12-10')).toBeInTheDocument();
    expect(screen.getAllByText('DEMO · ILLUSTRATIVE')).toHaveLength(2);
    expect(screen.getByText('Illustrative sample data — not a verified government scheme record.')).toBeInTheDocument();
    expect(screen.getByText('Eligibility assessment is unavailable for illustrative demo records.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Evaluate eligibility' })).not.toBeInTheDocument();
  });

  it('maps the backend MATCH decision to an explicitly labelled PASS result', async () => {
    vi.mocked(fetch).mockImplementation(async (input) => {
      const url = new URL(String(input), 'http://localhost');
      if (url.pathname === '/api/schemes') return jsonResponse([verifiedScheme]);
      if (url.pathname === `/api/schemes/${verifiedScheme.id}`) return jsonResponse(verifiedScheme);
      if (url.pathname === '/api/eligibility/evaluate') return jsonResponse({
        schemeId: verifiedScheme.id,
        result: {
          overall: 'MATCH',
          statusLabel: 'Matches listed criteria',
          stamp: 'potential-match',
          conditions: [{ label: 'Supplied requirement', status: 'PASS', explanation: 'The service returned a pass.' }],
          missingFields: [],
          nearMisses: [],
        },
      });
      return jsonResponse([]);
    });
    renderDirectory();
    fireEvent.click(await screen.findByRole('link', { name: 'View details' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Evaluate eligibility' }));
    expect(await screen.findByRole('status', { name: 'Overall result: PASS' })).toBeInTheDocument();
  });

  it('displays an API loading failure instead of an empty successful listing', async () => {
    vi.mocked(fetch).mockImplementationOnce(async () => jsonResponse({}, 503));
    renderDirectory();
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Scheme service unavailable.'));
    expect(screen.queryByText('No schemes match these filters')).not.toBeInTheDocument();
  });

  it('surfaces invalid API listing data as an error', async () => {
    vi.mocked(fetch).mockImplementationOnce(async () => jsonResponse([{ name: 'Incomplete response' }]));
    renderDirectory();
    expect(await screen.findByRole('alert')).toHaveTextContent('The scheme service returned an invalid listing.');
  });
});
