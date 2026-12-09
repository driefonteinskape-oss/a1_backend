import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BookingCalendar } from './BookingCalendar';
import type { CapacityDay } from '../lib/data';
import { addDays, parseDateKey, todayKey } from '../lib/format';

function renderCalendar(days: CapacityDay[], mode: 'customer' | 'staff' = 'customer') {
  const now = parseDateKey(todayKey());
  return render(
    <BookingCalendar
      year={now.getUTCFullYear()}
      month={now.getUTCMonth()}
      days={days}
      mode={mode}
      onSelect={() => {}}
      onMonthChange={() => {}}
    />,
  );
}

describe('BookingCalendar', () => {
  const fullDate = addDays(todayKey(), 5);
  const pastDate = addDays(todayKey(), -2);
  const openDate = addDays(todayKey(), 6);

  const days: CapacityDay[] = [
    { date: fullDate, booked: 10, capacity: 10, override: false },
    { date: pastDate, booked: 0, capacity: 10, override: false },
    { date: openDate, booked: 3, capacity: 10, override: true },
  ];

  it('disables a full day and labels it Fully booked', () => {
    renderCalendar(days);
    const full = screen.getByRole('button', { name: /Fully booked/ });
    expect(full).toBeDisabled();
    expect(full).toHaveTextContent('Fully booked');
  });

  it('disables a past day and labels it unavailable', () => {
    renderCalendar(days);
    const past = screen.getAllByRole('button', { name: /past date/ })[0];
    expect(past).toBeDisabled();
    expect(past).toHaveTextContent('Unavailable');
  });

  it('keeps an available day enabled and shows booked over capacity', () => {
    renderCalendar(days);
    const open = screen.getByRole('button', { name: new RegExp(`3 of 10 cars booked`) });
    expect(open).toBeEnabled();
    expect(open).toHaveTextContent('3 / 10');
    expect(open).toHaveTextContent('Available');
  });

  it('marks a custom capacity day', () => {
    renderCalendar(days);
    const open = screen.getByRole('button', { name: /3 of 10 cars booked/ });
    expect(open).toHaveAttribute('title', 'Custom capacity for this day');
  });

  it('keeps full days tappable for staff', () => {
    renderCalendar(days, 'staff');
    expect(screen.getByRole('button', { name: /Fully booked/ })).toBeEnabled();
  });
});
