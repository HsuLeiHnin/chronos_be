import crypto from 'crypto';
import { Prisma } from '@prisma/client';
import prisma from '../config/database';
import { AppError } from '../middleware/error.middleware';
import { RESTAURANT_TIME_ZONE, minutesOfDay } from '../utils/time';

const bookingInclude = {
  event: true,
  restaurantBooking: { include: { restaurant: true, timeSlot: true } },
} satisfies Prisma.BookingInclude;

type Tx = Prisma.TransactionClient;

// A booking can be cancelled until this long before it starts.
const CANCELLATION_CUTOFF_MINUTES = 60;
const DINING_DURATION_MS = 90 * 60 * 1000;

export const CANCEL_CLOSED_MESSAGE = 'A booking can only be cancelled up to 1 hour before it starts';

/** Whether the user can still cancel: confirmed, and before `cancellableUntil`. */
export function canCancel(booking: { status: string; cancellableUntil: Date | null }, now = Date.now()): boolean {
  return booking.status === 'CONFIRMED' && (booking.cancellableUntil === null || booking.cancellableUntil.getTime() >= now);
}

// Adds `canCancel` so the app can hide or disable the cancel button.
function describeBooking<T extends { status: string; cancellableUntil: Date | null }>(booking: T) {
  return { ...booking, canCancel: canCancel(booking) };
}

export interface RestaurantBookingInput {
  timeSlotId: string;
  partySize: number;
  guestName: string;
  guestPhone?: string;
  specialRequest?: string;
  seating?: string;
  /** Create a calendar event for the booking. */
  addToSchedule: boolean;
  reminderMinutes?: number;
}

function newConfirmationId(): string {
  return `BK-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

function mealName(date: Date): string {
  const hour = Math.floor(minutesOfDay(date, RESTAURANT_TIME_ZONE) / 60);
  if (hour < 11) return 'Breakfast';
  if (hour < 16) return 'Lunch';
  return 'Dinner';
}

export class BookingService {
  // Generic across booking types.
  async list(userId: string) {
    const bookings = await prisma.booking.findMany({
      where: { userId },
      include: bookingInclude,
      orderBy: { createdAt: 'desc' },
    });

    return bookings.map(describeBooking);
  }

  async createRestaurantBooking(userId: string, restaurantId: string, input: RestaurantBookingInput) {
    const { timeSlotId, partySize, guestName, guestPhone, specialRequest, seating, addToSchedule, reminderMinutes } =
      input;

    return prisma.$transaction(async (tx) => {
      const restaurant = await tx.restaurant.findUnique({
        where: { id: restaurantId },
      });

      if (!restaurant) {
        throw new AppError(404, 'Restaurant not found');
      }

      const slot = await tx.timeSlot.findUnique({
        where: { id: timeSlotId },
      });

      if (!slot) {
        throw new AppError(404, 'Time slot not found');
      }

      if (slot.restaurantId !== restaurantId) {
        throw new AppError(400, 'Time slot does not belong to the specified restaurant');
      }

      if (slot.date.getTime() <= Date.now()) {
        throw new AppError(400, 'Time slot is in the past');
      }

      if (seating && !restaurant.seatingOptions.includes(seating)) {
        throw new AppError(400, `seating must be one of: ${restaurant.seatingOptions.join(', ') || 'none offered'}`);
      }

      // Claim the seats atomically: the UPDATE only matches while enough
      // capacity is left, and Postgres row-locks it, so concurrent requests can
      // never oversell the slot.
      const claimed = await tx.$executeRaw`
        UPDATE "time_slots"
        SET "booked" = "booked" + ${partySize}
        WHERE "id" = ${timeSlotId} AND "booked" + ${partySize} <= "capacity"
      `;

      if (claimed === 0) {
        return { soldOut: true as const };
      }

      const confirmationId = newConfirmationId();

      const event = addToSchedule
        ? await tx.event.create({
            data: {
              userId,
              title: `${mealName(slot.date)} — ${restaurant.name}`,
              description: `Table for ${partySize}${seating ? ` · ${seating}` : ''}`,
              location: [restaurant.address, restaurant.neighborhood].filter(Boolean).join(', ') || null,
              category: 'DINING',
              startTime: slot.date,
              endTime: new Date(slot.date.getTime() + DINING_DURATION_MS),
              reminderMinutes: reminderMinutes ?? null,
            },
          })
        : null;

      const booking = await tx.booking.create({
        data: {
          userId,
          type: 'RESTAURANT',
          confirmationId,
          guestName,
          guestPhone,
          specialRequest,
          cancellableUntil: new Date(slot.date.getTime() - CANCELLATION_CUTOFF_MINUTES * 60 * 1000),
          eventId: event?.id,
          restaurantBooking: { create: { restaurantId, timeSlotId, partySize, seating } },
        },
        include: bookingInclude,
      });

      return { soldOut: false as const, booking: describeBooking(booking), event };
    });
  }

  // Generic across booking types: cancelling keeps the row (status = CANCELLED)
  // so history is preserved, removes the calendar event and frees the inventory.
  async cancel(id: string, userId: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id },
        include: { restaurantBooking: true },
      });

      if (!booking) {
        throw new AppError(404, 'Booking not found');
      }

      if (booking.userId !== userId) {
        throw new AppError(403, 'You can only cancel your own bookings');
      }

      if (booking.status === 'CANCELLED') {
        throw new AppError(409, 'Booking is already cancelled');
      }

      if (!canCancel(booking)) {
        throw new AppError(409, CANCEL_CLOSED_MESSAGE);
      }

      // Only one of two simultaneous cancels can flip the status (the row is locked and
      // the condition is checked again), so the seats are released exactly once.
      const { count } = await tx.booking.updateMany({
        where: { id, status: 'CONFIRMED' },
        data: { status: 'CANCELLED', eventId: null },
      });

      if (count === 0) {
        throw new AppError(409, 'Booking is already cancelled');
      }

      if (booking.eventId) {
        await tx.event.deleteMany({ where: { id: booking.eventId } });
      }

      await this.releaseInventory(tx, booking);
    });
  }

  // One case per booking type; add HOTEL / FLIGHT here when they exist.
  private async releaseInventory(
    tx: Tx,
    booking: Prisma.BookingGetPayload<{ include: { restaurantBooking: true } }>,
  ): Promise<void> {
    switch (booking.type) {
      case 'RESTAURANT': {
        const details = booking.restaurantBooking;
        if (!details) return;

        // Release the seats (never below zero).
        await tx.$executeRaw`
          UPDATE "time_slots"
          SET "booked" = GREATEST("booked" - ${details.partySize}, 0)
          WHERE "id" = ${details.timeSlotId}
        `;
        return;
      }
      default:
        throw new AppError(400, `Cancelling ${booking.type} bookings is not supported yet`);
    }
  }
}
