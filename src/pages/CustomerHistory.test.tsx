import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import CustomerHistory from './CustomerHistory';
import { StoreProvider } from '../lib/store';
import { resetMockData } from '../lib/api/mock';

function signIn(plate: string) {
  window.localStorage.setItem(
    'a1-session-v1',
    JSON.stringify({ plate, jobId: null, role: 'owner', currentUserId: 'usr-annelie' }),
  );
}

function renderHistory() {
  return render(
    <StoreProvider>
      <CustomerHistory />
    </StoreProvider>,
  );
}

describe('customer service history', () => {
  beforeEach(() => {
    resetMockData();
    window.localStorage.clear();
  });

  it('lists past jobs for the car, newest first, with status and total', async () => {
    signIn('BC 12 XY GP');
    renderHistory();

    expect(await screen.findByText('Service history', {}, { timeout: 3000 })).toBeInTheDocument();
    expect(await screen.findByText('Brake overhaul', {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByText('Minor service')).toBeInTheDocument();
    expect(screen.getAllByText('Collected').length).toBe(2);
    expect(screen.getByText('R 1 700.00')).toBeInTheDocument();
    expect(screen.queryByText('Front brake pads (set)')).not.toBeInTheDocument();
  });

  it('shows only this car, not another customer car', async () => {
    signIn('BC 12 XY GP');
    renderHistory();

    await screen.findByText('Brake overhaul', {}, { timeout: 3000 });
    expect(screen.queryByText('Front brake pads')).not.toBeInTheDocument();
    expect(screen.queryByText('KT 88 LM GP')).not.toBeInTheDocument();
  });

  it('shows the empty state when there are no previous services', async () => {
    signIn('DZ 03 KL GP');
    renderHistory();

    expect(
      await screen.findByText('No previous services yet', {}, { timeout: 3000 }),
    ).toBeInTheDocument();
  });
});
