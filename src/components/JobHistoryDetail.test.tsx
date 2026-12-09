import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { JobHistoryDetail } from './JobHistoryDetail';
import type { Job } from '../lib/data';

const job: Job = {
  id: 'job-test',
  number: 'A1-2609-0078',
  plate: 'BC 12 XY GP',
  customer: 'Thabo Mokoena',
  phone: '082 555 0143',
  vehicle: 'Toyota Hilux 2.4 GD-6',
  year: 2021,
  service: 'Brake overhaul',
  services: ['Brake overhaul', 'Brake fluid flush'],
  mechanic: 'Johan Smit',
  stage: 'collected',
  createdAt: '2026-09-01T08:00:00.000Z',
  completedAt: '2026-09-02T14:00:00.000Z',
  collectedAt: '2026-09-02T16:00:00.000Z',
  updatedAt: '2026-09-02T16:00:00.000Z',
  history: {
    'checked-in': '2026-09-01T08:00:00.000Z',
    diagnosis: '2026-09-01T09:00:00.000Z',
    'in-repair': '2026-09-01T12:00:00.000Z',
    'quality-check': '2026-09-02T14:00:00.000Z',
    ready: '2026-09-02T14:00:00.000Z',
    collected: '2026-09-02T16:00:00.000Z',
  },
  approvals: [
    {
      id: 'appr-1',
      partCode: 'BP-2214',
      description: 'Front brake pads (set)',
      quantity: 1,
      unitPrice: 125000,
      labour: 45000,
      note: 'Pads were worn.',
      status: 'approved',
      sentAt: '2026-09-01T10:00:00.000Z',
      respondedAt: '2026-09-01T10:30:00.000Z',
    },
  ],
  photos: [
    { id: 'ph-1', at: '2026-09-01T11:00:00.000Z', visibleToCustomer: true },
    { id: 'ph-2', at: '2026-09-01T11:30:00.000Z', visibleToCustomer: false },
  ],
  notes: [
    {
      id: 'note-1',
      author: 'Johan Smit',
      role: 'mechanic',
      text: 'Brake test passed.',
      at: '2026-09-02T14:00:00.000Z',
      visibleToCustomer: true,
    },
    {
      id: 'note-2',
      author: 'Johan Smit',
      role: 'mechanic',
      text: 'Internal: rear discs 60 percent worn.',
      at: '2026-09-02T15:00:00.000Z',
      visibleToCustomer: false,
    },
  ],
  total: 170000,
};

describe('JobHistoryDetail', () => {
  it('shows the car, status, timeline, approved line and total', () => {
    render(<JobHistoryDetail job={job} viewer="customer" />);
    expect(screen.getByText('Toyota Hilux 2.4 GD-6')).toBeInTheDocument();
    expect(screen.getAllByText('Collected').length).toBeGreaterThan(0);
    expect(screen.getByText('Brake overhaul')).toBeInTheDocument();
    expect(screen.getByText('Front brake pads (set)')).toBeInTheDocument();
    expect(screen.getByText('R 1 250.00')).toBeInTheDocument();
    expect(screen.getByText('R 450.00')).toBeInTheDocument();
    expect(screen.getAllByText('R 1 700.00').length).toBeGreaterThan(0);
    expect(screen.getByText('Brake test passed.')).toBeInTheDocument();
  });

  it('hides internal notes and photos from the customer', () => {
    render(<JobHistoryDetail job={job} viewer="customer" />);
    expect(screen.queryByText('Internal: rear discs 60 percent worn.')).not.toBeInTheDocument();
    expect(screen.getAllByText('Photo placeholder')).toHaveLength(1);
  });

  it('shows internal items to staff and marks them', () => {
    render(<JobHistoryDetail job={job} viewer="staff" role="reception" />);
    expect(screen.getByText('Internal: rear discs 60 percent worn.')).toBeInTheDocument();
    expect(screen.getByText('Internal note, not shown to the customer')).toBeInTheDocument();
  });

  it('hides prices from a mechanic', () => {
    render(<JobHistoryDetail job={job} viewer="staff" role="mechanic" />);
    expect(screen.queryByText('R 1 250.00')).not.toBeInTheDocument();
    expect(screen.queryByText('R 1 700.00')).not.toBeInTheDocument();
  });
});
