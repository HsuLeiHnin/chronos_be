// Time-zone helpers built on Intl, so no date library is needed.

export function safeTimezone(timezone?: string): string {
  if (!timezone) return 'UTC';

  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone });
    return timezone;
  } catch {
    return 'UTC';
  }
}

function parts(date: Date, timeZone: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('en-GB', { timeZone, hourCycle: 'h23', ...options }).formatToParts(date);
}

/** "2026-11-26 14:05" in the given time zone. */
export function formatLocalIso(date: Date, timeZone: string): string {
  const p = Object.fromEntries(
    parts(date, timeZone, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).map(
      (x) => [x.type, x.value],
    ),
  );
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
}

/** UTC offset such as "+07:00" for the given time zone at that moment. */
export function utcOffset(date: Date, timeZone: string): string {
  const name = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
    .formatToParts(date)
    .find((x) => x.type === 'timeZoneName')?.value;

  const offset = name?.replace('GMT', '');
  return offset ? offset : '+00:00';
}

/** "Fri 28 Nov, 15:00" */
export function formatHuman(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hourCycle: 'h23',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
    .format(date)
    .replace(',', '');
}

// ---------------------------------------------------------------------------
// Restaurant local time
// ---------------------------------------------------------------------------
// Opening hours and slot times are wall-clock times where the restaurants are.
// Never use getHours()/setHours() for them: those follow the server's own time
// zone, which is UTC on most hosts.

/** All mock restaurants are in Bangkok. */
export const RESTAURANT_TIME_ZONE = 'Asia/Bangkok';

function offsetMs(date: Date, timeZone: string): number {
  const match = utcOffset(date, timeZone).match(/^([+-])(\d{2}):(\d{2})$/);
  if (!match) return 0;
  const ms = (Number(match[2]) * 60 + Number(match[3])) * 60_000;
  return match[1] === '-' ? -ms : ms;
}

/** The instant when the clock in `timeZone` shows that date and time. Month is 0-based; days may overflow. */
export function zonedDateTime(year: number, month: number, day: number, hours: number, minutes: number, timeZone: string): Date {
  const wallClock = Date.UTC(year, month, day, hours, minutes);
  const guess = new Date(wallClock - offsetMs(new Date(wallClock), timeZone));
  // Second pass in case the offset differs at the result (daylight saving change).
  return new Date(wallClock - offsetMs(guess, timeZone));
}

/** Calendar date shown in `timeZone` at that instant (month 0-based). */
export function zonedDateParts(date: Date, timeZone: string): { year: number; month: number; day: number } {
  const p = Object.fromEntries(
    parts(date, timeZone, { year: 'numeric', month: 'numeric', day: 'numeric' }).map((x) => [x.type, Number(x.value)]),
  );
  return { year: p.year, month: p.month - 1, day: p.day };
}

/** Minutes since midnight on the clock in `timeZone`, e.g. 15:30 -> 930. */
export function minutesOfDay(date: Date, timeZone: string): number {
  const p = Object.fromEntries(parts(date, timeZone, { hour: '2-digit', minute: '2-digit' }).map((x) => [x.type, Number(x.value)]));
  return p.hour * 60 + p.minute;
}

/** "15:00" */
export function formatClock(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone, hourCycle: 'h23', hour: '2-digit', minute: '2-digit' }).format(date);
}
