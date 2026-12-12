import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

describe('SchemeSaathi UI', () => {
  it('renders the landing page and primary action', async () => {
    render(<MemoryRouter><App /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: /Government schemes made simpler/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Find My Schemes/i })).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByText(/scheme/i).length).toBeGreaterThan(0));
  });
});
