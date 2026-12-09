import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StoreProvider } from '../lib/store';
import type { Role } from '../lib/data';
import { StaffLayout } from './StaffLayout';

function renderLayout(role: Role) {
  return render(
    <StoreProvider>
      <StaffLayout role={role} onRoleChange={() => {}}>
        <div>content</div>
      </StaffLayout>
    </StoreProvider>,
  );
}

describe('role-based staff navigation', () => {
  it('hides Users & roles and Create job from a mechanic', () => {
    renderLayout('mechanic');
    expect(screen.queryAllByText('Users & roles')).toHaveLength(0);
    expect(screen.queryAllByText('Create job')).toHaveLength(0);
    expect(screen.getAllByText('Booking requests').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Parts database').length).toBeGreaterThan(0);
  });

  it('shows Create job to reception but not Users & roles', () => {
    renderLayout('reception');
    expect(screen.getAllByText('Create job').length).toBeGreaterThan(0);
    expect(screen.queryAllByText('Users & roles')).toHaveLength(0);
  });

  it('shows every item to an owner', () => {
    renderLayout('owner');
    expect(screen.getAllByText('Create job').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Users & roles').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Customers & cars').length).toBeGreaterThan(0);
  });

  it('shows every item to an admin', () => {
    renderLayout('admin');
    expect(screen.getAllByText('Users & roles').length).toBeGreaterThan(0);
  });
});
