const TIME_ZONE = 'Africa/Johannesburg';

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: TIME_ZONE,
});

const timeFormatter = new Intl.DateTimeFormat('en-ZA', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: TIME_ZONE,
});

const dateKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: TIME_ZONE,
});

const monthFormatter = new Intl.DateTimeFormat('en-ZA', {
  month: 'long',
  year: 'numeric',
  timeZone: TIME_ZONE,
});

const weekdayFormatter = new Intl.DateTimeFormat('en-ZA', { weekday: 'short', timeZone: TIME_ZONE });

/** "9 Dec 2026 · 14:32" */
export function formatDateTime(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return 'Date · 00:00';
  return `${dateFormatter.format(date)} · ${timeFormatter.format(date)}`;
}

/** "9 Dec 2026" */
export function formatDate(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return 'Date';
  return dateFormatter.format(date);
}

/** "9 Dec 2026" from a YYYY-MM-DD day key. */
export function formatDayKey(key: string): string {
  return formatDate(parseDateKey(key));
}

/** "R 1 250.00" from integer cents. */
export function formatRand(cents: number): string {
  const safe = Number.isFinite(cents) ? Math.round(cents) : 0;
  const sign = safe < 0 ? '-' : '';
  const [whole, fraction] = (Math.abs(safe) / 100).toFixed(2).split('.');
  return `${sign}R ${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}.${fraction}`;
}

/** "1250.50" -> 125050 cents. Returns 0 for bad input. */
export function randToCents(value: string | number): number {
  const amount = typeof value === 'number' ? value : Number(String(value).replace(/[^0-9.-]/g, ''));
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * 100);
}

/** 125050 cents -> "1250.50" for form inputs. */
export function centsToRandInput(cents: number): string {
  return (Math.max(0, Math.round(cents)) / 100).toFixed(2);
}

export function toDateKey(date: Date): string {
  return dateKeyFormatter.format(date);
}

export function todayKey(): string {
  return toDateKey(new Date());
}

export function parseDateKey(key: string): Date {
  const date = new Date(`${key}T12:00:00+02:00`);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

export function addDays(key: string, days: number): string {
  const date = parseDateKey(key);
  date.setUTCDate(date.getUTCDate() + days);
  return toDateKey(date);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parseDateKey(b).getTime() - parseDateKey(a).getTime()) / 864e5);
}

/** "December 2026" */
export function formatMonth(year: number, month: number): string {
  return monthFormatter.format(new Date(Date.UTC(year, month, 1, 12)));
}

export function monthKey(year: number, month: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

/** Six weeks of YYYY-MM-DD keys, Monday first. */
export function monthWeeks(year: number, month: number): string[][] {
  const first = new Date(Date.UTC(year, month, 1, 12));
  const offset = (first.getUTCDay() + 6) % 7;
  const start = new Date(first);
  start.setUTCDate(first.getUTCDate() - offset);

  const weeks: string[][] = [];
  for (let week = 0; week < 6; week += 1) {
    const days: string[] = [];
    for (let day = 0; day < 7; day += 1) {
      const current = new Date(start);
      current.setUTCDate(start.getUTCDate() + week * 7 + day);
      days.push(toDateKey(current));
    }
    weeks.push(days);
  }
  return weeks;
}

export function weekdayShort(key: string): string {
  return weekdayFormatter.format(parseDateKey(key));
}

export function isSameMonth(key: string, year: number, month: number): boolean {
  const date = parseDateKey(key);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month;
}

export function hoursSince(value: string): number {
  return (Date.now() - new Date(value).getTime()) / 36e5;
}
