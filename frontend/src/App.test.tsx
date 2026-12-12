import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

describe('SchemeSaathi UI', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the landing page and primary action', async () => {
    render(<MemoryRouter><App /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: /Government schemes made simpler/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Find My Schemes/i })).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByText(/scheme/i).length).toBeGreaterThan(0));
  });

  it('resets scroll position when navigating to another route', async () => {
    const scrollTo = vi.mocked(window.scrollTo);
    render(<MemoryRouter><App /></MemoryRouter>);
    scrollTo.mockClear();

    fireEvent.click(screen.getByRole('link', { name: /Find My Schemes/i }));

    await waitFor(() => expect(scrollTo).toHaveBeenLastCalledWith(0, 0));
  });

  it('sends a chat message and extracts only explicit mock details', async () => {
    render(<MemoryRouter initialEntries={['/discover']}><App /></MemoryRouter>);
    const input = await screen.findByRole('textbox', { name: /Describe your situation/i });
    fireEvent.change(input, { target: { value: 'I am a 20 year old student from Delhi' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));
    expect(await screen.findByText('I am a 20 year old student from Delhi')).toBeInTheDocument();
    expect(await screen.findByText(/Demo mode — simulated profile extraction/i)).toBeInTheDocument();
  });

  it('prevents empty chat submissions', async () => {
    render(<MemoryRouter initialEntries={['/discover']}><App /></MemoryRouter>);
    const send = await screen.findByRole('button', { name: /Send/i });
    expect(send).toBeDisabled();
  });

  it('validates impossible age and negative income values', async () => {
    render(<MemoryRouter initialEntries={['/discover']}><App /></MemoryRouter>);
    fireEvent.change(await screen.findByLabelText('Age'), { target: { value: '121' } });
    expect(await screen.findByText(/age between 1 and 120/i)).toBeInTheDocument();
    fireEvent.change(screen.getByRole('spinbutton', { name: /Annual family income/i }), { target: { value: '-1' } });
    expect(await screen.findByText(/Income cannot be negative/i)).toBeInTheDocument();
  });

  it('shows missing and unconfirmed profile statuses and allows confirmation', async () => {
    render(<MemoryRouter initialEntries={['/discover']}><App /></MemoryRouter>);
    expect((await screen.findAllByText('Missing')).length).toBeGreaterThan(0);
    const input = screen.getByRole('textbox', { name: /Describe your situation/i });
    fireEvent.change(input, { target: { value: 'I am a 20 year old student from Delhi' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));
    await waitFor(() => expect(screen.getAllByText('Unconfirmed').length).toBeGreaterThan(0));
    const confirmAge = screen.getByRole('button', { name: /Confirm Age/i });
    fireEvent.click(confirmAge);
    expect(await screen.findByText('Confirmed')).toBeInTheDocument();
  });
});
