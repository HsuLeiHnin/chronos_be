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

export class EventService {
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
