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

/** "15:00" */
export function formatClock(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone, hourCycle: 'h23', hour: '2-digit', minute: '2-digit' }).format(date);
}
