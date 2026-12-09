import { describe, expect, it } from 'vitest';
import { bookingStateLabel, capacityState } from './api/contract';
import type { Booking, CapacityDay } from './data';

function booking(patch: Partial<Booking>): Booking {
  return {
    id: 'bk-1',
    number: 'B-2612-01',
    plate: 'BC 12 XY GP',
    customer: 'Thabo Mokoena',
    phone: '082 555 0143',
    vehicle: 'Toyota Hilux',
    serviceType: 'Major service',
    date: '2026-12-12',
    notes: '',
    status: 'pending',
    createdAt: '2026-12-09T08:00:00.000Z',
    updatedAt: '2026-12-09T08:00:00.000Z',
    ...patch,
  };
}

describe('booking states', () => {
  it('shows the request received message while pending', () => {
    expect(bookingStateLabel(booking({ status: 'pending' }))).toBe(
      'Request received, A1 will confirm',
    );
  });

  it('shows the suggested date state', () => {
    expect(bookingStateLabel(booking({ status: 'pending', suggestedDate: '2026-12-20' }))).toBe(
      'A1 suggests another date',
    );
  });

  it('shows confirmed, declined and cancelled', () => {
    expect(bookingStateLabel(booking({ status: 'confirmed' }))).toBe('Confirmed');
    expect(bookingStateLabel(booking({ status: 'declined' }))).toBe('Declined');
    expect(bookingStateLabel(booking({ status: 'cancelled' }))).toBe('Cancelled');
  });
});

describe('calendar capacity states', () => {
  const day = (booked: number, capacity: number): CapacityDay => ({
    date: '2026-12-12',
    booked,
    capacity,
    override: false,
  });

  it('labels a full day', () => {
    const state = capacityState(day(10, 10));
    expect(state.key).toBe('full');
    expect(state.label).toBe('Fully booked');
  });

  it('labels an over capacity day', () => {
    const state = capacityState(day(12, 10));
    expect(state.key).toBe('over');
    expect(state.label).toBe('Over capacity');
    expect(state.icon).toBe('error');
  });

  it('labels a day with space', () => {
    expect(capacityState(day(3, 10)).key).toBe('available');
  });
});
