import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { StaffLayout } from '../../components/StaffLayout';
import { BookingCalendar } from '../../components/BookingCalendar';
import { ErrorState, Modal } from '../../components/feedback';
import { FilterChip, Labeled, SegmentedToggle, fieldClasses } from '../../components/fields';
import { Button, Card, EmptyState, Icon, StatusChip, cx } from '../../components/ui';
import {
  bookingStateLabel,
  bookingStatusMeta,
  capacityState,
  type BookingDecision,
} from '../../lib/api/contract';
import {
  can,
  normalisePlate,
  type Booking,
  type BookingStatus,
  type CapacityDay,
  type Role,
} from '../../lib/data';
import {
  addDays,
  formatDayKey,
  formatMonth,
  monthWeeks,
  parseDateKey,
  todayKey,
  weekdayShort,
} from '../../lib/format';
import { useStore } from '../../lib/store';
import { api, ApiError } from '../../lib/api';

const STATUS_FILTERS: Array<{ value: BookingStatus | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'declined', label: 'Declined' },
  { value: 'cancelled', label: 'Cancelled' },
];

function mondayOf(dateKey: string): string {
  const date = parseDateKey(dateKey);
  const offset = (date.getUTCDay() + 6) % 7;
  return addDays(dateKey, -offset);
}

export default function StaffBookings() {
  const { state, dispatch } = useStore();
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [filter, setFilter] = useState<BookingStatus | 'all'>('all');
  const [cursor, setCursor] = useState(() => {
    const now = parseDateKey(todayKey());
    return { year: now.getUTCFullYear(), month: now.getUTCMonth() };
  });
  const [calMode, setCalMode] = useState<'month' | 'week'>('month');
  const [weekStart, setWeekStart] = useState(() => mondayOf(todayKey()));
  const [days, setDays] = useState<CapacityDay[]>([]);
  const [calLoading, setCalLoading] = useState(true);
  const [calError, setCalError] = useState<string | null>(null);

  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [capacityValue, setCapacityValue] = useState('');
  const [capacityWarn, setCapacityWarn] = useState(false);
  const [defaultCapacity, setDefaultCapacity] = useState('10');

  const [suggestFor, setSuggestFor] = useState<Booking | null>(null);
  const [declineFor, setDeclineFor] = useState<Booking | null>(null);
  const [actionDate, setActionDate] = useState(todayKey());
  const [actionNote, setActionNote] = useState('');
  const [overrideFor, setOverrideFor] = useState<Booking | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const canEdit = can(state.role, 'bookings-edit');
  const canEditDefault = state.role === 'owner' || state.role === 'admin';
  const setRole = (role: Role) => dispatch({ type: 'set-role', role });

  useEffect(() => {
    setDefaultCapacity(String(state.settings.defaultDailyCapacity));
  }, [state.settings.defaultDailyCapacity]);

  const loadRange = useCallback(async (year: number, month: number) => {
    setCalLoading(true);
    try {
      const weeks = monthWeeks(year, month);
      const result = await api.capacityRange(weeks[0][0], weeks[5][6]);
      setDays(result);
      setCalError(null);
    } catch (error) {
      setCalError(error instanceof ApiError ? error.message : 'Could not load the calendar.');
    } finally {
      setCalLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRange(cursor.year, cursor.month);
  }, [cursor, state.bookings, loadRange]);

  const dayMap = useMemo(() => new Map(days.map((day) => [day.date, day])), [days]);

  const bookings = useMemo(
    () =>
      [...state.bookings].sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }),
    [state.bookings],
  );

  const list = bookings.filter((booking) => filter === 'all' || booking.status === filter);
  const selectedDay = selectedDate ? dayMap.get(selectedDate) : undefined;
  const selectedBookings = selectedDate
    ? bookings.filter((booking) => booking.date === selectedDate)
    : [];

  const vehicleFor = (plate: string) =>
    state.vehicles.find((vehicle) => normalisePlate(vehicle.plate) === normalisePlate(plate));

  const decide = async (
    booking: Booking,
    action: BookingDecision,
    input: { date?: string; note?: string; override?: boolean } = {},
  ) => {
    setActionError(null);
    setFeedback(null);
    setBusyId(booking.id);
    try {
      await api.decideBooking(booking.id, action, input);
      await new Promise((resolve) => window.setTimeout(resolve, 60));
      dispatch({ type: 'reload' });
      setFeedback(
        action === 'confirm'
          ? `${booking.number} confirmed for ${formatDayKey(booking.date)}.`
          : action === 'suggest'
            ? `New date sent to the customer for ${booking.number}.`
            : action === 'decline'
              ? `${booking.number} declined.`
              : 'Booking updated.',
      );
      if (action === 'confirm' && selectedDate === booking.date) {
        setDays((current) =>
          current.map((day) =>
            day.date === booking.date ? { ...day, booked: day.booked + 1 } : day,
          ),
        );
      }
    } catch (error) {
      if (error instanceof ApiError && error.code === 'full-date' && action === 'confirm' && !input.override) {
        setOverrideFor(booking);
      } else {
        setActionError(error instanceof ApiError ? error.message : 'Could not update the booking.');
      }
    } finally {
      setBusyId(null);
    }
  };

  const openDay = (date: string) => {
    setSelectedDate(date);
    setCapacityWarn(false);
    setCapacityValue(String(dayMap.get(date)?.capacity ?? state.settings.defaultDailyCapacity));
    setActionError(null);
  };

  const saveCapacity = async () => {
    if (!selectedDate) return;
    const value = Number(capacityValue);
    if (!Number.isFinite(value) || value < 0) {
      setActionError('Enter a capacity of 0 or more.');
      return;
    }
    if (selectedDay && value < selectedDay.booked && !capacityWarn) {
      setCapacityWarn(true);
      return;
    }
    setBusyId('capacity');
    try {
      await api.setCapacity(selectedDate, value, state.role);
      setCapacityWarn(false);
      setFeedback(`Capacity for ${formatDayKey(selectedDate)} set to ${value}.`);
      setDays((current) =>
        current.map((day) =>
          day.date === selectedDate ? { ...day, capacity: value, override: true } : day,
        ),
      );
    } catch (error) {
      setActionError(error instanceof ApiError ? error.message : 'Could not save the capacity.');
    } finally {
      setBusyId(null);
    }
  };

  const resetCapacity = async () => {
    if (!selectedDate) return;
    setBusyId('capacity');
    try {
      await api.resetCapacity(selectedDate, state.role);
      setCapacityWarn(false);
      setFeedback(`Capacity for ${formatDayKey(selectedDate)} reset to the default.`);
      await loadRange(cursor.year, cursor.month);
      setCapacityValue(String(state.settings.defaultDailyCapacity));
    } catch (error) {
      setActionError(error instanceof ApiError ? error.message : 'Could not reset the capacity.');
    } finally {
      setBusyId(null);
    }
  };

  const saveDefaultCapacity = async () => {
    const value = Number(defaultCapacity);
    if (!Number.isFinite(value) || value < 1) {
      setActionError('Default capacity must be 1 or more.');
      return;
    }
    try {
      await api.setDefaultCapacity(value, state.role);
      setFeedback(`Default daily capacity set to ${value}.`);
    } catch (error) {
      setActionError(error instanceof ApiError ? error.message : 'Could not save the default.');
    }
  };

  const weekDates = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));

  return (
    <StaffLayout role={state.role} onRoleChange={setRole}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant bg-surface-container-lowest px-4 py-3 sm:px-6">
        <div className="flex flex-col">
          <h1 className="font-headline text-headline-lg text-on-surface">Booking requests</h1>
          <p className="text-body-md text-on-surface-variant">
            {canEdit ? 'Confirm, move or decline requests. Set the cars per day.' : 'Read-only view for your role.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedToggle
            label="Booking view"
            value={view}
            onChange={(next) => setView(next)}
            options={[
              { value: 'list', label: 'List', icon: 'list' },
              { value: 'calendar', label: 'Calendar', icon: 'calendar_month' },
            ]}
          />
          {view === 'calendar' && (
            <SegmentedToggle
              label="Calendar view"
              value={calMode}
              onChange={(next) => setCalMode(next)}
              options={[
                { value: 'month', label: 'Month' },
                { value: 'week', label: 'Week' },
              ]}
            />
          )}
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-4 p-4 sm:p-6">
        {(feedback || actionError || state.error) && (
          <div
            role={actionError || state.error ? 'alert' : 'status'}
            className={cx(
              'flex items-start justify-between gap-2 rounded border p-3 text-body-md',
              actionError || state.error
                ? 'border-status-overdue bg-status-overdue-container text-on-overdue-container'
                : 'border-status-done bg-status-done-container text-on-done-container',
            )}
          >
            <span className="flex items-start gap-2">
              <Icon name={actionError || state.error ? 'error' : 'check_circle'} className="text-[20px]" />
              {actionError ?? state.error ?? feedback}
            </span>
            <button
              type="button"
              onClick={() => {
                setFeedback(null);
                setActionError(null);
              }}
              aria-label="Dismiss message"
              className="underline"
            >
              Close
            </button>
          </div>
        )}

        {canEditDefault && (
          <Card className="flex flex-wrap items-end justify-between gap-3 p-3">
            <div className="flex flex-col">
              <span className="text-label-lg text-on-surface">Default daily capacity</span>
              <span className="text-label-sm text-on-surface-variant">
                Cars per day when a date has no override. Default is 10.
              </span>
            </div>
            <div className="flex items-end gap-2">
              <label className="flex flex-col gap-1">
                <span className="sr-only">Default daily capacity</span>
                <input
                  type="number"
                  min="1"
                  value={defaultCapacity}
                  onChange={(event) => setDefaultCapacity(event.target.value)}
                  className={cx(fieldClasses, 'w-24 font-mono tabular-nums')}
                />
              </label>
              <Button variant="secondary" onClick={() => void saveDefaultCapacity()}>
                Save default
              </Button>
            </div>
          </Card>
        )}

        {view === 'list' ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              {STATUS_FILTERS.map((entry) => (
                <FilterChip
                  key={entry.value}
                  active={filter === entry.value}
                  onClick={() => setFilter(entry.value)}
                  count={
                    entry.value === 'all'
                      ? bookings.length
                      : bookings.filter((booking) => booking.status === entry.value).length
                  }
                >
                  {entry.label}
                </FilterChip>
              ))}
            </div>

            {state.loading ? (
              <p className="text-body-md text-on-surface-variant">Loading bookings…</p>
            ) : list.length === 0 ? (
              <EmptyState
                icon="event_busy"
                title="No bookings in this view"
                body="Requests appear here when customers book from the customer app."
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                {list.map((booking) => {
                  const meta = bookingStatusMeta[booking.status];
                  const suggested = booking.status === 'pending' && booking.suggestedDate;
                  const vehicle = vehicleFor(booking.plate);
                  return (
                    <Card key={booking.id} className="flex flex-col gap-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex flex-col">
                          <span className="font-mono text-mono-md font-bold text-on-surface">{booking.plate}</span>
                          <span className="text-body-md text-on-surface-variant">
                            {booking.customer} · {booking.phone}
                          </span>
                        </div>
                        <StatusChip
                          tone={suggested ? 'attention' : meta.tone}
                          icon={suggested ? 'edit_calendar' : meta.icon}
                          label={bookingStateLabel(booking)}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-body-md text-on-surface-variant">
                        <span className="flex items-center gap-1">
                          <Icon name="event" className="text-[18px]" />
                          {formatDayKey(booking.date)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Icon name="build" className="text-[18px]" />
                          {booking.serviceType}
                        </span>
                        <span className="font-mono text-mono-sm">{booking.number}</span>
                        {booking.vehicle && <span className="truncate">{booking.vehicle}</span>}
                      </div>

                      {booking.notes && (
                        <p className="text-body-md text-on-surface-variant">
                          <span className="text-label-sm text-on-surface">Customer: </span>
                          {booking.notes}
                        </p>
                      )}
                      {booking.staffNote && (
                        <p className="text-body-md text-on-surface-variant">
                          <span className="text-label-sm text-on-surface">A1 note: </span>
                          {booking.staffNote}
                        </p>
                      )}
                      {suggested && (
                        <p className="rounded bg-status-attention-container px-3 py-2 text-body-md text-on-attention-container">
                          Suggested new date: {formatDayKey(booking.suggestedDate!)}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 border-t border-outline-variant pt-2">
                        {vehicle && (
                          <a
                            href={`#/staff/customers/${vehicle.id}`}
                            className="text-label-sm text-primary underline"
                          >
                            Open car
                          </a>
                        )}
                        {canEdit && booking.status === 'pending' && (
                          <>
                            <Button
                              className="min-h-[36px] px-3 text-label-sm"
                              disabled={busyId === booking.id}
                              onClick={() => void decide(booking, 'confirm')}
                            >
                              <Icon name="check" className="text-[16px]" />
                              Confirm
                            </Button>
                            <Button
                              variant="secondary"
                              className="min-h-[36px] px-3 text-label-sm"
                              disabled={busyId === booking.id}
                              onClick={() => {
                                setSuggestFor(booking);
                                setActionDate(booking.suggestedDate ?? booking.date);
                                setActionNote('');
                                setActionError(null);
                              }}
                            >
                              <Icon name="edit_calendar" className="text-[16px]" />
                              Suggest another date
                            </Button>
                            <Button
                              variant="secondary"
                              className="min-h-[36px] px-3 text-label-sm"
                              disabled={busyId === booking.id}
                              onClick={() => {
                                setDeclineFor(booking);
                                setActionNote('');
                                setActionError(null);
                              }}
                            >
                              Decline
                            </Button>
                          </>
                        )}
                        {canEdit && booking.status === 'confirmed' && (
                          <Button
                            variant="secondary"
                            className="min-h-[36px] px-3 text-label-sm"
                            disabled={busyId === booking.id}
                            onClick={() => {
                              setSuggestFor(booking);
                              setActionDate(booking.date);
                              setActionNote('');
                              setActionError(null);
                            }}
                          >
                            <Icon name="edit_calendar" className="text-[16px]" />
                            Suggest another date
                          </Button>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        ) : calError ? (
          <ErrorState body={calError} onRetry={() => void loadRange(cursor.year, cursor.month)} />
        ) : calMode === 'month' ? (
          <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
            <div className="xl:col-span-8">
              <BookingCalendar
                year={cursor.year}
                month={cursor.month}
                days={days}
                mode="staff"
                selected={selectedDate}
                onSelect={openDay}
                onMonthChange={(year, month) => setCursor({ year, month })}
                loading={calLoading}
              />
            </div>
            <Card className="flex flex-col gap-2 p-3 xl:col-span-4">
              <h2 className="text-headline-sm text-on-surface">
                {selectedDate ? formatDayKey(selectedDate) : 'Pick a day'}
              </h2>
              <p className="text-body-md text-on-surface-variant">
                Tap a day to see the cars booked and set that day&rsquo;s capacity.
              </p>
              {selectedDate && selectedDay && (
                <>
                  <div className="flex items-center justify-between gap-2 rounded border border-outline-variant bg-surface-container-low p-2">
                    <span className="font-mono text-mono-md tabular-nums text-on-surface">
                      {selectedDay.booked} / {selectedDay.capacity} cars
                    </span>
                    <StatusChip
                      tone={capacityState(selectedDay).key === 'full' || capacityState(selectedDay).key === 'over' ? 'overdue' : 'progress'}
                      icon={capacityState(selectedDay).icon}
                      label={capacityState(selectedDay).label}
                    />
                  </div>
                  <Button variant="secondary" onClick={() => openDay(selectedDate)}>
                    Open day panel
                  </Button>
                </>
              )}
            </Card>
          </div>
        ) : (
          <Card className="flex flex-col gap-3 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setWeekStart((current) => addDays(current, -7))}
                  aria-label="Previous week"
                  className="inline-flex h-10 w-10 items-center justify-center rounded border border-outline-variant hover:bg-surface-container-low"
                >
                  <Icon name="chevron_left" className="text-[20px]" />
                </button>
                <span aria-live="polite" className="min-w-[180px] text-center text-title-md text-on-surface">
                  {formatDayKey(weekStart)} – {formatDayKey(addDays(weekStart, 6))}
                </span>
                <button
                  type="button"
                  onClick={() => setWeekStart((current) => addDays(current, 7))}
                  aria-label="Next week"
                  className="inline-flex h-10 w-10 items-center justify-center rounded border border-outline-variant hover:bg-surface-container-low"
                >
                  <Icon name="chevron_right" className="text-[20px]" />
                </button>
              </div>
              <Button
                variant="secondary"
                className="min-h-[36px] px-3 text-label-sm"
                onClick={() => setWeekStart(mondayOf(todayKey()))}
              >
                <Icon name="today" className="text-[16px]" />
                Today
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {weekDates.map((date) => {
                const info = dayMap.get(date);
                const booked = info?.booked ?? 0;
                const capacity = info?.capacity ?? state.settings.defaultDailyCapacity;
                const full = booked >= capacity;
                const stateInfo = capacityState({ date, booked, capacity, override: info?.override ?? false });
                return (
                  <button
                    key={date}
                    type="button"
                    onClick={() => openDay(date)}
                    className={cx(
                      'flex flex-col gap-1 rounded border p-2 text-left',
                      full
                        ? 'border-status-overdue bg-status-overdue-container text-on-overdue-container'
                        : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary',
                    )}
                  >
                    <span className="flex items-center justify-between gap-1 text-label-sm">
                      <span>{weekdayShort(date)}</span>
                      <span className="font-mono">{formatDayKey(date).replace(/\s\w+$/, '')}</span>
                    </span>
                    <span className="font-mono text-mono-md tabular-nums">
                      {booked} / {capacity}
                    </span>
                    <span className="flex items-center gap-1 text-[11px] font-bold">
                      <Icon name={stateInfo.icon} className="text-[14px]" />
                      {stateInfo.label}
                    </span>
                    <span className="text-[11px]">
                      {bookings.filter((booking) => booking.date === date).length} requests
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>
        )}
      </main>

      <Modal
        open={Boolean(selectedDate)}
        onClose={() => setSelectedDate(null)}
        title={selectedDate ? formatDayKey(selectedDate) : 'Day'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelectedDate(null)}>
              Close
            </Button>
          </>
        }
      >
        {selectedDay && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-outline-variant bg-surface-container-low p-3">
              <div className="flex flex-col">
                <span className="text-label-sm text-on-surface-variant">Cars booked</span>
                <span className="font-mono text-title-md tabular-nums text-on-surface">
                  {selectedDay.booked} / {selectedDay.capacity}
                </span>
              </div>
              <StatusChip
                tone={
                  capacityState(selectedDay).key === 'full' || capacityState(selectedDay).key === 'over'
                    ? 'overdue'
                    : 'progress'
                }
                icon={capacityState(selectedDay).icon}
                label={capacityState(selectedDay).label}
              />
              {selectedDay.override && (
                <span className="flex items-center gap-1 text-label-sm text-on-surface-variant">
                  <Icon name="tune" className="text-[16px]" />
                  Custom capacity
                </span>
              )}
            </div>

            {canEdit ? (
              <div className="flex flex-col gap-2 rounded border border-outline-variant p-3">
                <Labeled label="Capacity for this day" htmlFor="day-capacity">
                  <input
                    id="day-capacity"
                    type="number"
                    min="0"
                    value={capacityValue}
                    onChange={(event) => {
                      setCapacityValue(event.target.value);
                      setCapacityWarn(false);
                    }}
                    className={cx(fieldClasses, 'font-mono tabular-nums')}
                  />
                </Labeled>
                {capacityWarn && (
                  <div role="alert" className="rounded border border-status-attention bg-status-attention-container p-2 text-body-md text-on-attention-container">
                    {selectedDay.booked} cars are already booked. A capacity of {capacityValue} is
                    lower than that. Save anyway?
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => void saveCapacity()} disabled={busyId === 'capacity'}>
                    {capacityWarn ? 'Save anyway' : 'Save capacity'}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => void resetCapacity()}
                    disabled={busyId === 'capacity' || !selectedDay.override}
                  >
                    Reset to default
                  </Button>
                </div>
              </div>
            ) : (
              <p className="rounded border border-outline-variant bg-surface-container-low p-3 text-body-md text-on-surface-variant">
                Mechanics see this calendar read-only.
              </p>
            )}

            <div className="flex flex-col gap-2">
              <h3 className="text-title-md text-on-surface">Cars on this day</h3>
              {selectedBookings.length === 0 ? (
                <p className="text-body-md text-on-surface-variant">No bookings on this day.</p>
              ) : (
                selectedBookings.map((booking) => {
                  const vehicle = vehicleFor(booking.plate);
                  const meta = bookingStatusMeta[booking.status];
                  return (
                    <div
                      key={booking.id}
                      className="flex flex-col gap-1 rounded border border-outline-variant bg-surface-container-lowest p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-mono-md font-bold text-on-surface">
                          {booking.plate}
                        </span>
                        <StatusChip tone={meta.tone} icon={meta.icon} label={meta.label} />
                      </div>
                      <span className="text-body-md text-on-surface-variant">
                        {booking.vehicle || 'Car details not recorded'} · {booking.serviceType}
                      </span>
                      <span className="text-label-sm text-on-surface-variant">
                        {booking.customer} · {booking.phone} · {booking.number}
                      </span>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        {vehicle && (
                          <a
                            href={`#/staff/customers/${vehicle.id}`}
                            className="text-label-sm text-primary underline"
                          >
                            Open car
                          </a>
                        )}
                        {canEdit && booking.status === 'pending' && (
                          <>
                            <Button
                              className="min-h-[36px] px-3 text-label-sm"
                              disabled={busyId === booking.id}
                              onClick={() => void decide(booking, 'confirm')}
                            >
                              Confirm
                            </Button>
                            <Button
                              variant="secondary"
                              className="min-h-[36px] px-3 text-label-sm"
                              disabled={busyId === booking.id}
                              onClick={() => {
                                setDeclineFor(booking);
                                setActionNote('');
                              }}
                            >
                              Decline
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(suggestFor)}
        onClose={() => setSuggestFor(null)}
        title={`Suggest another date for ${suggestFor?.number ?? ''}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSuggestFor(null)}>
              Cancel
            </Button>
            <Button
              disabled={!suggestFor || busyId === suggestFor?.id}
              onClick={() => {
                if (!suggestFor) return;
                if (!actionDate || actionDate < todayKey()) {
                  setActionError('Pick a date from today onwards.');
                  return;
                }
                const target = suggestFor;
                setSuggestFor(null);
                void decide(target, 'suggest', { date: actionDate, note: actionNote });
              }}
            >
              Send new date
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Labeled label="New date" htmlFor="suggest-date">
            <input
              id="suggest-date"
              type="date"
              min={todayKey()}
              value={actionDate}
              onChange={(event) => setActionDate(event.target.value)}
              className={fieldClasses}
            />
          </Labeled>
          <Labeled label="Note for the customer" htmlFor="suggest-note" hint="Optional. Shows in the customer app.">
            <textarea
              id="suggest-note"
              rows={3}
              value={actionNote}
              onChange={(event) => setActionNote(event.target.value)}
              className={cx(fieldClasses, 'py-2')}
            />
          </Labeled>
        </div>
      </Modal>

      <Modal
        open={Boolean(declineFor)}
        onClose={() => setDeclineFor(null)}
        title={`Decline ${declineFor?.number ?? ''}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeclineFor(null)}>
              Cancel
            </Button>
            <Button
              disabled={!declineFor || busyId === declineFor?.id}
              onClick={() => {
                if (!declineFor) return;
                const target = declineFor;
                setDeclineFor(null);
                void decide(target, 'decline', { note: actionNote });
              }}
            >
              Decline request
            </Button>
          </>
        }
      >
        <Labeled
          label="Reason for the customer"
          htmlFor="decline-note"
          hint="Optional, but a short note helps the customer pick a new date."
        >
          <textarea
            id="decline-note"
            rows={3}
            value={actionNote}
            onChange={(event) => setActionNote(event.target.value)}
            className={cx(fieldClasses, 'py-2')}
          />
        </Labeled>
      </Modal>

      <Modal
        open={Boolean(overrideFor)}
        onClose={() => setOverrideFor(null)}
        title="That day is full"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOverrideFor(null)}>
              Cancel
            </Button>
            <Button
              variant="attention"
              onClick={() => {
                if (!overrideFor) return;
                const target = overrideFor;
                setOverrideFor(null);
                void decide(target, 'confirm', { override: true });
              }}
            >
              Confirm anyway
            </Button>
          </>
        }
      >
        <p className="text-body-md text-on-surface-variant">
          {overrideFor
            ? `${formatDayKey(overrideFor.date)} is full. Only confirm if the workshop can take one more car.`
            : ''}
        </p>
      </Modal>

      {actionError && (
        <p role="alert" className="sr-only">
          {actionError}
        </p>
      )}
    </StaffLayout>
  );
}
