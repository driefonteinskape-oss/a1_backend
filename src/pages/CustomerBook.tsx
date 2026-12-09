import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { BookingCalendar } from '../components/BookingCalendar';
import { CustomerLayout } from '../components/CustomerLayout';
import { ErrorState } from '../components/feedback';
import { Labeled, fieldClasses } from '../components/fields';
import { Button, Card, EmptyState, Icon, StatusChip, cx } from '../components/ui';
import { bookingStateLabel, bookingStatusMeta } from '../lib/api/contract';
import { SERVICE_TYPES, normalisePlate, type Booking, type CapacityDay } from '../lib/data';
import {
  formatDayKey,
  formatMonth,
  monthWeeks,
  parseDateKey,
  todayKey,
} from '../lib/format';
import { navigate } from '../lib/router';
import { useStore } from '../lib/store';
import { api, ApiError } from '../lib/api';

function errorTextFor(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}

function BookingCard({
  booking,
  busy,
  onCancel,
  onAccept,
  onPickAgain,
}: {
  booking: Booking;
  busy: boolean;
  onCancel: (booking: Booking) => void;
  onAccept: (booking: Booking) => void;
  onPickAgain: (booking: Booking) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const meta = bookingStatusMeta[booking.status];
  const suggested = booking.status === 'pending' && booking.suggestedDate;

  return (
    <Card className="flex flex-col gap-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col">
          <span className="text-title-md text-on-surface">{booking.serviceType}</span>
          <span className="font-mono text-mono-sm text-on-surface-variant">{booking.number}</span>
        </div>
        <StatusChip
          tone={suggested ? 'attention' : meta.tone}
          icon={suggested ? 'edit_calendar' : meta.icon}
          label={bookingStateLabel(booking)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-body-md text-on-surface-variant">
        <span className="flex items-center gap-1">
          <Icon name="event" className="text-[18px]" />
          {formatDayKey(booking.date)}
        </span>
        {booking.vehicle && <span>{booking.vehicle}</span>}
      </div>

      {booking.status === 'declined' && (
        <p className="rounded bg-status-overdue-container px-3 py-2 text-body-md text-on-overdue-container">
          A1 declined this date.{booking.staffNote ? ` ${booking.staffNote}` : ''} Pick another date.
        </p>
      )}
      {suggested && (
        <p className="rounded bg-status-attention-container px-3 py-2 text-body-md text-on-attention-container">
          A1 suggests {formatDayKey(booking.suggestedDate!)}.
          {booking.staffNote ? ` ${booking.staffNote}` : ''}
        </p>
      )}
      {booking.status === 'cancelled' && (
        <p className="rounded bg-surface-container-low px-3 py-2 text-body-md text-on-surface-variant">
          You cancelled this booking.
        </p>
      )}

      {booking.notes && (
        <p className="text-body-md text-on-surface-variant">
          <span className="text-label-sm text-on-surface">Your notes: </span>
          {booking.notes}
        </p>
      )}

      {suggested && (
        <div className="flex flex-wrap gap-2">
          <Button className="min-h-[40px]" disabled={busy} onClick={() => onAccept(booking)}>
            <Icon name="check" className="text-[18px]" />
            Accept {formatDayKey(booking.suggestedDate!)}
          </Button>
          <Button variant="secondary" className="min-h-[40px]" onClick={() => onPickAgain(booking)}>
            Choose another date
          </Button>
        </div>
      )}

      {(booking.status === 'pending' || booking.status === 'confirmed') && (
        <div className="flex flex-wrap items-center gap-2">
          {confirming ? (
            <>
              <span className="text-label-sm text-on-surface">Cancel this booking?</span>
              <Button
                variant="secondary"
                className="min-h-[36px] px-3 text-label-sm"
                disabled={busy}
                onClick={() => {
                  onCancel(booking);
                  setConfirming(false);
                }}
              >
                Yes, cancel
              </Button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="text-label-sm text-on-surface-variant underline"
              >
                Keep it
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="text-label-sm text-on-surface-variant underline"
            >
              Cancel booking
            </button>
          )}
        </div>
      )}
    </Card>
  );
}

export default function CustomerBook() {
  const { state, reload } = useStore();
  const plate = state.sessionPlate;

  const now = parseDateKey(todayKey());
  const [cursor, setCursor] = useState({ year: now.getUTCFullYear(), month: now.getUTCMonth() });
  const [days, setDays] = useState<CapacityDay[]>([]);
  const [calLoading, setCalLoading] = useState(true);
  const [calError, setCalError] = useState<string | null>(null);

  const [date, setDate] = useState<string | null>(null);
  const [serviceType, setServiceType] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<Booking | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!state.loading && !plate) navigate('/');
  }, [state.loading, plate]);

  const loadRange = useCallback(async (year: number, month: number) => {
    setCalLoading(true);
    try {
      const weeks = monthWeeks(year, month);
      const result = await api.capacityRange(weeks[0][0], weeks[5][6]);
      setDays(result);
      setCalError(null);
    } catch (error) {
      setCalError(errorTextFor(error));
    } finally {
      setCalLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRange(cursor.year, cursor.month);
  }, [cursor, state.bookings, loadRange]);

  const myBookings = useMemo(() => {
    if (!plate) return [];
    return state.bookings
      .filter((booking) => normalisePlate(booking.plate) === normalisePlate(plate))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [state.bookings, plate]);

  if (!plate) return null;

  const dayInfo = days.find((entry) => entry.date === date);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setSuccess(null);
    if (!date) {
      setFormError('Pick a preferred date on the calendar first.');
      return;
    }
    if (!serviceType) {
      setFormError('Choose a service type.');
      return;
    }
    setSubmitting(true);
    try {
      const booking = await api.createBooking({ plate, date, serviceType, notes });
      setSuccess(booking);
      setDate(null);
      setServiceType('');
      setNotes('');
      await reload();
      void loadRange(cursor.year, cursor.month);
    } catch (error) {
      setFormError(errorTextFor(error));
      void loadRange(cursor.year, cursor.month);
    } finally {
      setSubmitting(false);
    }
  };

  const changeBooking = async (booking: Booking, action: 'cancel' | 'accept') => {
    setBookingError(null);
    setBusyId(booking.id);
    try {
      await api.decideBooking(booking.id, action, {});
      await reload();
      void loadRange(cursor.year, cursor.month);
    } catch (error) {
      setBookingError(errorTextFor(error));
      void loadRange(cursor.year, cursor.month);
    } finally {
      setBusyId(null);
    }
  };

  const pickAgain = (booking: Booking) => {
    if (booking.suggestedDate) setDate(booking.suggestedDate);
    setSuccess(null);
    document.getElementById('book-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <CustomerLayout>
      <main className="flex flex-1 flex-col gap-4 p-4 pb-28">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg-mobile text-on-surface">Book a service</h1>
          <p className="text-body-md text-on-surface-variant">
            Pick a date. A1 will confirm your booking. We do not use time slots.
          </p>
        </div>

        {calError ? (
          <ErrorState body={calError} onRetry={() => void loadRange(cursor.year, cursor.month)} />
        ) : (
          <BookingCalendar
            year={cursor.year}
            month={cursor.month}
            days={days}
            mode="customer"
            selected={date}
            onSelect={setDate}
            onMonthChange={(year, month) => setCursor({ year, month })}
            loading={calLoading}
          />
        )}

        <form id="book-form" onSubmit={submit} className="flex flex-col gap-3" noValidate>
          <Card className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-headline-sm text-on-surface">Your request</h2>
              <span className="text-label-sm text-on-surface-variant">
                {formatMonth(cursor.year, cursor.month)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded border border-outline-variant bg-surface-container-low p-3">
              <div className="flex items-center gap-2">
                <Icon name="event" className="text-[22px] text-primary" />
                <div className="flex flex-col">
                  <span className="text-label-sm text-on-surface-variant">Preferred date</span>
                  <span className="font-mono text-mono-md text-on-surface">
                    {date ? formatDayKey(date) : 'Pick a date above'}
                  </span>
                </div>
              </div>
              {date && (
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  {dayInfo ? `${dayInfo.booked} / ${dayInfo.capacity} booked` : ''}
                </span>
              )}
            </div>

            <Labeled label="Service type" htmlFor="service-type">
              <select
                id="service-type"
                value={serviceType}
                onChange={(event) => setServiceType(event.target.value)}
                className={fieldClasses}
                required
              >
                <option value="">Choose a service</option>
                {SERVICE_TYPES.map((service) => (
                  <option key={service} value={service}>
                    {service}
                  </option>
                ))}
              </select>
            </Labeled>

            <Labeled label="Notes for A1" htmlFor="booking-notes" hint="Optional. Tell us what you notice.">
              <textarea
                id="booking-notes"
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="For example: a noise when braking"
                className={cx(fieldClasses, 'py-2')}
              />
            </Labeled>

            {formError && (
              <div role="alert" className="flex items-start gap-2 rounded border border-status-overdue bg-status-overdue-container p-3">
                <Icon name="error" className="shrink-0 text-[22px] text-on-overdue-container" />
                <p className="text-body-md text-on-overdue-container">{formError}</p>
              </div>
            )}

            {success && (
              <div role="status" className="flex items-start gap-2 rounded border border-status-done bg-status-done-container p-3">
                <Icon name="check_circle" className="shrink-0 text-[22px] text-on-done-container" />
                <div className="flex flex-col">
                  <p className="text-body-md text-on-done-container">
                    Request received, A1 will confirm.
                  </p>
                  <span className="font-mono text-mono-sm text-on-done-container">
                    {success.number} · {formatDayKey(success.date)}
                  </span>
                </div>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={submitting || !date || !serviceType}>
              <Icon name="send" className="text-[20px]" />
              {submitting ? 'Sending request…' : 'Request this date'}
            </Button>
          </Card>
        </form>

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-headline-sm text-on-surface">My bookings</h2>
            <span className="text-label-sm text-on-surface-variant">
              {myBookings.length} {myBookings.length === 1 ? 'booking' : 'bookings'}
            </span>
          </div>

          {bookingError && <ErrorState title="Could not update the booking" body={bookingError} />}

          {state.loading ? (
            <p className="text-body-md text-on-surface-variant">Loading your bookings…</p>
          ) : myBookings.length === 0 ? (
            <EmptyState
              icon="event_available"
              title="No bookings yet"
              body="Pick a date above. A1 will confirm your request and you can follow it here."
            />
          ) : (
            myBookings.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                busy={busyId === booking.id}
                onCancel={(entry) => void changeBooking(entry, 'cancel')}
                onAccept={(entry) => void changeBooking(entry, 'accept')}
                onPickAgain={pickAgain}
              />
            ))
          )}
        </section>
      </main>
    </CustomerLayout>
  );
}
