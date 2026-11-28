import { Prisma } from '@prisma/client';
import prisma from '../config/database';
import { AppError } from '../middleware/error.middleware';

export interface SearchRestaurantsInput {
  date?: Date;
  /** Preferred time "HH:mm"; only slots within TIME_WINDOW_MINUTES of it are returned. */
  time?: string;
  partySize?: number;
  price?: number;
  /** Free text such as "Alfama" or "Alfama, Lisbon"; every comma-separated part must match. */
  location?: string;
  /** Filter chips such as ["Portuguese", "Riverside"]; matched against cuisine and tags (all must match). */
  tags?: string[];
}

const DAY_MS = 24 * 60 * 60 * 1000;
const TIME_WINDOW_MINUTES = 90;

function dayRange(date: Date): { gte: Date; lt: Date } {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return { gte: start, lt: new Date(start.getTime() + DAY_MS) };
}

// A slot is bookable for `partySize` guests if the seats are left and it's in the future.
function describeSlot<T extends { capacity: number; booked: number; date: Date }>(slot: T, partySize = 1) {
  const remaining = Math.max(slot.capacity - slot.booked, 0);
  return { ...slot, remaining, bookable: remaining >= partySize && slot.date.getTime() > Date.now() };
}

// Minutes since midnight for an "HH:mm" string, or undefined if it isn't one.
function parseTime(time?: string): number | undefined {
  const match = time?.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return undefined;
  return Number(match[1]) * 60 + Number(match[2]);
}

export class RestaurantService {
  async search(input: SearchRestaurantsInput) {
    const { date, time, price, location, tags } = input;
    const partySize = input.partySize ?? 1;

    const where: Prisma.RestaurantWhereInput = {};

    if (price !== undefined) {
      where.priceRange = price;
    }

    const locationParts = location
      ?.split(',')
      .map((part) => part.trim())
      .filter(Boolean);

    if (locationParts?.length) {
      where.AND = locationParts.map((part) => ({
        OR: [
          { neighborhood: { contains: part, mode: 'insensitive' as const } },
          { city: { contains: part, mode: 'insensitive' as const } },
          { address: { contains: part, mode: 'insensitive' as const } },
        ],
      }));
    }

    const restaurants = await prisma.restaurant.findMany({
      where,
      include: {
        timeSlots: {
          where: { date: date ? dayRange(date) : { gte: new Date() } },
          orderBy: { date: 'asc' },
        },
      },
      orderBy: [{ rating: { sort: 'desc', nulls: 'last' } }, { name: 'asc' }],
    });

    const wanted = (tags ?? []).map((tag) => tag.trim().toLowerCase()).filter(Boolean);
    const preferred = parseTime(time);

    // `capacity - booked >= partySize` compares columns, which Prisma's `where`
    // can't express, so slot availability (and tag matching) is done here.
    return restaurants
      .filter((restaurant) => {
        const labels = [restaurant.cuisine, ...restaurant.tags].filter(Boolean).map((l) => l!.toLowerCase());
        return wanted.every((tag) => labels.includes(tag));
      })
      .map((restaurant) => {
        const timeSlots = restaurant.timeSlots
          .map((slot) => describeSlot(slot, partySize))
          .filter((slot) => slot.bookable)
          .filter((slot) => {
            if (preferred === undefined) return true;
            const minutes = slot.date.getHours() * 60 + slot.date.getMinutes();
            return Math.abs(minutes - preferred) <= TIME_WINDOW_MINUTES;
          });

        return { ...restaurant, timeSlots };
      })
      .filter((restaurant) => restaurant.timeSlots.length > 0);
  }

  async getById(id: string) {
    const restaurant = await prisma.restaurant.findUnique({ where: { id } });

    if (!restaurant) {
      throw new AppError(404, 'Restaurant not found');
    }

    return restaurant;
  }

  async getSlots(restaurantId: string, date?: Date, availableOnly = false, partySize = 1) {
    await this.getById(restaurantId);

    const where: Prisma.TimeSlotWhereInput = { restaurantId };

    if (date) {
      where.date = dayRange(date);
    }

    const slots = await prisma.timeSlot.findMany({
      where,
      orderBy: { date: 'asc' },
    });

    const described = slots.map((slot) => describeSlot(slot, partySize));
    return availableOnly ? described.filter((slot) => slot.bookable) : described;
  }
}
