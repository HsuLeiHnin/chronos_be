import { AppError } from '../middleware/error.middleware';

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseDate(value: unknown, field: string): Date {
  let date: Date;

  if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'string') {
    const dateOnly = value.match(DATE_ONLY);
    // A bare "YYYY-MM-DD" means that calendar day, not midnight UTC.
    date = dateOnly
      ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
      : new Date(value);
  } else {
    date = new Date(NaN);
  }

  if (Number.isNaN(date.getTime())) {
    throw new AppError(400, `${field} must be a valid date`);
  }

  return date;
}

export function parseOptionalDate(value: unknown, field: string): Date | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  return parseDate(value, field);
}
