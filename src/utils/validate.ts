import { z } from 'zod';
import { AppError } from '../middleware/error.middleware';

// Parses `data` with a zod schema and turns the first problem into a 400.
export function parseBody<T extends z.ZodType>(schema: T, data: unknown): z.output<T> {
  const result = schema.safeParse(data ?? {});

  if (!result.success) {
    const issue = result.error.issues[0];
    const path = issue.path.join('.');
    throw new AppError(400, path ? `${path}: ${issue.message}` : issue.message);
  }

  return result.data;
}

export const passwordSchema = z
  .string()
  .min(8, 'must be at least 8 characters')
  .max(128, 'must be at most 128 characters')
  .regex(/\d/, 'must contain a number');

// ISO date-time string -> Date.
export const dateTimeSchema = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'must be a valid date')
  .transform((value) => new Date(value));
