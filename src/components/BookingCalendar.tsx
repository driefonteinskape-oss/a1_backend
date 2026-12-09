import type { CapacityDay } from '../lib/data';
import {
  formatMonth,
  isSameMonth,
  monthWeeks,
  parseDateKey,
  todayKey,
  weekdayShort,
} from '../lib/format';
import { Icon, cx } from './ui';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function toneFor(booked: number, capacity: number): string {
  const remaining = capacity - booked;
  if (remaining <= 0) return 'bg-status-overdue';
  if (remaining === 1) return 'bg-status-attention';
  return 'bg-status-progress';
}

function DayCell({
  date,
  day,
  year,
  month,
  mode,
  selected,
  onSelect,
}: {
  date: string;
  day?: CapacityDay;
  year: number;
  month: number;
  mode: 'customer' | 'staff';
  selected: boolean;
  onSelect: (date: string) => void;
}) {
  const today = todayKey();
  const past = date < today;
  const missing = !day;
  const booked = day?.booked ?? 0;
  const capacity = day?.capacity ?? 0;
  const remaining = capacity - booked;
  const full = !missing && capacity > 0 && remaining <= 0;
  const nearly = !missing && capacity > 0 && remaining === 1;
  const disabled = past || missing || (mode === 'customer' && full);
  const inMonth = isSameMonth(date, year, month);
  const fill = capacity > 0 ? Math.min(100, Math.round((booked / capacity) * 100)) : 0;

  const stateLabel = past
    ? 'Unavailable, past date'
    : missing
      ? 'Unavailable'
      : full
        ? remaining < 0
          ? 'Over capacity'
          : 'Fully booked'
        : nearly
          ? 'Nearly full'
          : 'Available';

  return (
    <button
      type="button"
      onClick={() => onSelect(date)}
      disabled={disabled}
      aria-label={`${parseDateKey(date).toLocaleDateString('en-ZA', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })}. ${stateLabel}. ${booked} of ${capacity} cars booked.`}
      aria-pressed={mode === 'staff' ? selected : undefined}
      title={day?.override ? 'Custom capacity for this day' : undefined}
      className={cx(
        'relative flex min-h-[74px] flex-col gap-0.5 rounded border p-1 text-left transition-colors duration-state',
        !inMonth && 'opacity-60',
        selected && 'ring-2 ring-primary',
        past || missing
          ? 'cursor-not-allowed border-dashed border-outline-variant bg-surface-container-low text-outline'
          : full && mode === 'customer'
            ? 'cursor-not-allowed border-status-overdue bg-status-overdue-container text-on-overdue-container'
            : full
              ? 'border-status-overdue bg-status-overdue-container text-on-overdue-container hover:brightness-[0.98]'
              : nearly
                ? 'border-status-attention bg-status-attention-container text-on-attention-container hover:brightness-[0.98]'
                : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary hover:bg-surface-container-low',
      )}
    >
      <span className="flex w-full items-center justify-between gap-1">
        <span className="font-mono text-mono-sm font-bold tabular-nums">{parseDateKey(date).getUTCDate()}</span>
        {day?.override && (
          <span className="flex items-center gap-0.5 text-[9px] font-bold uppercase">
            <Icon name="tune" className="text-[12px]" />
            <span className="hidden sm:inline">Set</span>
            <span className="sr-only">Custom capacity</span>
          </span>
        )}
      </span>

      <span className="font-mono text-[10px] tabular-nums">
        {capacity > 0 ? `${booked} / ${capacity}` : '—'}
      </span>

      <span aria-hidden="true" className="h-1 w-full overflow-hidden rounded-full bg-white/60">
        <span className={cx('block h-full', toneFor(booked, capacity))} style={{ width: `${fill}%` }} />
      </span>

      <span className="mt-auto flex items-center gap-0.5 text-[9px] font-bold leading-tight">
        {past || missing ? (
          <>
            <Icon name="block" className="text-[11px]" />
            <span>Unavailable</span>
          </>
        ) : full ? (
          <>
            <Icon name="event_busy" className="text-[11px]" />
            <span>Fully booked</span>
          </>
        ) : nearly ? (
          <>
            <Icon name="warning" className="text-[11px]" />
            <span>Nearly full</span>
          </>
        ) : (
          <>
            <Icon name="event_available" className="text-[11px]" />
            <span>Available</span>
          </>
        )}
      </span>
    </button>
  );
}

export function BookingCalendar({
  year,
  month,
  days,
  mode,
  selected,
  onSelect,
  onMonthChange,
  loading = false,
}: {
  year: number;
  month: number;
  days: CapacityDay[];
  mode: 'customer' | 'staff';
  selected?: string | null;
  onSelect: (date: string) => void;
  onMonthChange: (year: number, month: number) => void;
  loading?: boolean;
}) {
  const weeks = monthWeeks(year, month);
  const byDate = new Map(days.map((day) => [day.date, day]));

  const move = (delta: number) => {
    const next = new Date(Date.UTC(year, month + delta, 1, 12));
    onMonthChange(next.getUTCFullYear(), next.getUTCMonth());
  };

  const goToday = () => {
    const now = parseDateKey(todayKey());
    onMonthChange(now.getUTCFullYear(), now.getUTCMonth());
  };

  return (
    <section className="flex flex-col gap-2 rounded border border-outline-variant bg-surface-container-lowest p-2 sm:p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => move(-1)}
            aria-label="Previous month"
            className="inline-flex h-10 w-10 items-center justify-center rounded border border-outline-variant text-on-surface hover:bg-surface-container-low"
          >
            <Icon name="chevron_left" className="text-[20px]" />
          </button>
          <h3 aria-live="polite" className="min-w-[150px] text-center text-title-md text-on-surface">
            {formatMonth(year, month)}
          </h3>
          <button
            type="button"
            onClick={() => move(1)}
            aria-label="Next month"
            className="inline-flex h-10 w-10 items-center justify-center rounded border border-outline-variant text-on-surface hover:bg-surface-container-low"
          >
            <Icon name="chevron_right" className="text-[20px]" />
          </button>
        </div>
        <button
          type="button"
          onClick={goToday}
          className="inline-flex min-h-[36px] items-center gap-1 rounded border border-outline-variant px-3 text-label-sm text-on-surface hover:bg-surface-container-low"
        >
          <Icon name="today" className="text-[16px]" />
          Today
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1" role="row">
        {weeks[0].map((date, index) => (
          <div key={date} className="pb-1 text-center text-label-sm text-on-surface-variant">
            <span className="hidden sm:inline">{WEEKDAYS[index]}</span>
            <span className="sm:hidden">{weekdayShort(date)}</span>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-7 gap-1" aria-hidden="true">
          {Array.from({ length: 42 }).map((_, index) => (
            <div key={index} className="min-h-[74px] animate-pulse rounded bg-surface-container-low" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          {weeks.map((week) => (
            <div key={week[0]} className="grid grid-cols-7 gap-1">
              {week.map((date) => (
                <DayCell
                  key={date}
                  date={date}
                  day={byDate.get(date)}
                  year={year}
                  month={month}
                  mode={mode}
                  selected={selected === date}
                  onSelect={onSelect}
                />
              ))}
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-outline-variant pt-2 text-label-sm text-on-surface-variant">
        <span className="flex items-center gap-1">
          <Icon name="event_available" className="text-[16px] text-status-progress" />
          Available
        </span>
        <span className="flex items-center gap-1">
          <Icon name="warning" className="text-[16px] text-status-attention" />
          Nearly full
        </span>
        <span className="flex items-center gap-1">
          <Icon name="event_busy" className="text-[16px] text-status-overdue" />
          Fully booked
        </span>
        <span className="flex items-center gap-1">
          <Icon name="tune" className="text-[16px]" />
          Custom capacity
        </span>
      </div>
    </section>
  );
}
