import { EventCategory, Prisma } from '@prisma/client';
import prisma from '../config/database';
import { AppError } from '../middleware/error.middleware';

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
  booking: { select: { id: true, type: true, status: true, confirmationId: true } },
} satisfies Prisma.EventInclude;

export class EventService {
  async getById(id: string, userId: string) {
    // Another user's event looks the same as a missing one.
    const event = await prisma.event.findFirst({ where: { id, userId }, include: withBooking });

    if (!event) {
      throw new AppError(404, 'Event not found');
    }

    return event;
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

    const startTime = input.startTime ?? event.startTime;
    const endTime = input.endTime ?? event.endTime;

    if (endTime <= startTime) {
      throw new AppError(400, 'endTime must be after startTime');
    }

    return prisma.event.update({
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

  async remove(id: string, userId: string): Promise<void> {
    const event = await prisma.event.findUnique({ where: { id } });

    if (!event) {
      throw new AppError(404, 'Event not found');
    }

    if (event.userId !== userId) {
      throw new AppError(403, 'You can only delete your own events');
    }

    await prisma.event.delete({ where: { id } });
  }
}
