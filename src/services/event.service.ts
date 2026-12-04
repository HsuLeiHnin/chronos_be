import { EventCategory, Prisma } from '@prisma/client';
import prisma from '../config/database';
import { AppError } from '../middleware/error.middleware';
import { BookingService, CANCEL_CLOSED_MESSAGE, canCancel } from './booking.service';

export interface CreateEventInput {
  userId: string;
  title: string;
  description?: string;
  location?: string;
  category?: EventCategory;
  startTime: Date;
  endTime: Date;
  /** Minutes before startTime to remind the user. */
  reminderMinutes?: number;
}

export interface UpdateEventInput {
  title?: string;
  /** null clears the value. */
  description?: string | null;
  location?: string | null;
  category?: EventCategory;
  startTime?: Date;
  endTime?: Date;
  reminderMinutes?: number | null;
}

// Shown with a single event so the app can link to the booking behind it.
const withBooking = {
  booking: { select: { id: true, type: true, status: true, confirmationId: true, cancellableUntil: true } },
} satisfies Prisma.EventInclude;

// `booking.canCancel` tells the app whether deleting the event (which cancels the
// booking) is still possible.
function present<T extends { booking: { status: string; cancellableUntil: Date | null } | null }>(event: T) {
  return { ...event, booking: event.booking && { ...event.booking, canCancel: canCancel(event.booking) } };
}

// Events can't be created in the past. A little slack keeps an event that starts "now" from
// being rejected because of clock drift or a time picker that rounds down.
const PAST_GRACE_MS = 5 * 60 * 1000;

export function isInPast(date: Date): boolean {
  return date.getTime() < Date.now() - PAST_GRACE_MS;
}

export interface RemoveEventOptions {
  /** Confirms that deleting an event with an upcoming booking also cancels the booking. */
  cancelBooking?: boolean;
}

export class EventService {
  private bookingService = new BookingService();

  async getById(id: string, userId: string) {
    // Another user's event looks the same as a missing one.
    const event = await prisma.event.findFirst({ where: { id, userId }, include: withBooking });

    if (!event) {
      throw new AppError(404, 'Event not found');
    }

    return present(event);
  }

  async update(id: string, userId: string, input: UpdateEventInput) {
    const event = await this.getById(id, userId);

    // An event created by a booking has to keep matching it. Time and place can
    // only change by cancelling the booking and booking again. Sending the
    // current value again (a form that submits every field) is fine.
    if (event.booking) {
      const locked: string[] = [];

      if (input.startTime !== undefined && input.startTime.getTime() !== event.startTime.getTime()) {
        locked.push('startTime');
      }
      if (input.endTime !== undefined && input.endTime.getTime() !== event.endTime.getTime()) {
        locked.push('endTime');
      }
      if (input.location !== undefined && input.location !== event.location) {
        locked.push('location');
      }
      if (input.category !== undefined && input.category !== event.category) {
        locked.push('category');
      }

      if (locked.length > 0) {
        throw new AppError(
          409,
          `This event belongs to a booking, so its ${locked.join(' and ')} can't be changed. Cancel the booking and book again.`,
        );
      }
    }

    // Moving an event into the past is refused too. Re-sending the current start time (a form
    // that submits every field) is fine, so old events can still be renamed.
    if (input.startTime !== undefined && input.startTime.getTime() !== event.startTime.getTime() && isInPast(input.startTime)) {
      throw new AppError(400, 'startTime cannot be in the past');
    }

    const startTime = input.startTime ?? event.startTime;
    const endTime = input.endTime ?? event.endTime;

    if (endTime <= startTime) {
      throw new AppError(400, 'endTime must be after startTime');
    }

    const updated = await prisma.event.update({
      where: { id },
      data: {
        title: input.title,
        description: input.description,
        location: input.location,
        category: input.category,
        startTime: input.startTime,
        endTime: input.endTime,
        reminderMinutes: input.reminderMinutes,
      },
      include: withBooking,
    });

    return present(updated);
  }

  async list(userId: string, from?: Date, to?: Date, category?: EventCategory) {
    const where: Prisma.EventWhereInput = { userId };

    if (category) {
      where.category = category;
    }

    if (from || to) {
      where.startTime = {
        ...(from && { gte: from }),
        ...(to && { lte: to }),
      };
    }

    return prisma.event.findMany({
      where,
      orderBy: { startTime: 'asc' },
    });
  }

  async create(input: CreateEventInput) {
    const { userId, title, description, location, category, startTime, endTime, reminderMinutes } = input;

    if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
      throw new AppError(400, 'startTime and endTime must be valid dates');
    }

    if (isInPast(startTime)) {
      throw new AppError(400, 'startTime cannot be in the past');
    }

    if (endTime <= startTime) {
      throw new AppError(400, 'endTime must be after startTime');
    }

    return prisma.event.create({
      data: {
        userId,
        title,
        description,
        location,
        category,
        startTime,
        endTime,
        reminderMinutes,
      },
    });
  }

  // An event with an upcoming booking can only be deleted by cancelling the booking, which
  // the caller has to confirm (`cancelBooking`). Cancelling is not possible in the last
  // hour. Once the booking has started, only the calendar entry is removed.
  async remove(id: string, userId: string, options: RemoveEventOptions = {}): Promise<{ cancelledBookingId?: string }> {
    const event = await prisma.event.findUnique({ where: { id } });

    if (!event) {
      throw new AppError(404, 'Event not found');
    }

    if (event.userId !== userId) {
      throw new AppError(403, 'You can only delete your own events');
    }

    const booking = await prisma.booking.findFirst({ where: { eventId: id, status: 'CONFIRMED' } });

    if (booking && event.startTime.getTime() > Date.now()) {
      if (!canCancel(booking)) {
        throw new AppError(409, `This event belongs to a booking. ${CANCEL_CLOSED_MESSAGE}.`);
      }

      if (!options.cancelBooking) {
        throw new AppError(
          409,
          'This event belongs to a booking. Deleting it cancels the booking too. Send cancelBooking=true to confirm.',
        );
      }

      // Cancels the booking, frees the seats and deletes the event in one transaction.
      await this.bookingService.cancel(booking.id, userId);
      return { cancelledBookingId: booking.id };
    }

    await prisma.event.delete({ where: { id } });
    return {};
  }
}
