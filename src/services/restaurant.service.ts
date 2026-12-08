import { Prisma } from '@prisma/client';
import prisma from '../config/database';
import { AppError } from '../middleware/error.middleware';
import { distanceKm } from '../utils/geo';
import { RESTAURANT_TIME_ZONE, minutesOfDay, zonedDateTime } from '../utils/time';

export interface SearchRestaurantsInput {
  date?: Date;
  /** Preferred time "HH:mm" in restaurant time; only slots within TIME_WINDOW_MINUTES of it are returned. */
  time?: string;
  partySize?: number;
  price?: number;
  /**
   * A place the user typed or picked, such as "Thonglor" or "Silom, Bangkok"; every comma-separated
   * part must be found in the neighbourhood, city or address, ignoring case and spaces ("Laksi" finds
   * "Lak Si"). It replaces the user's position as the
   * search area (see `near`).
   */
  location?: string;
  /** Also keep restaurants whose name contains the whole `location` text, for a search box that takes either. */
  matchName?: boolean;
  /**
   * The user's position. Without `location` it is the search centre: only restaurants within
   * `radiusKm` are returned. With `location` it is only used to add `distanceKm` and sort nearest first.
   */
  near?: { lat: number; lng: number; radiusKm: number };
  /** Filter chips such as ["Portuguese", "Riverside"]; matched against cuisine and tags (all must match). */
  tags?: string[];
}

const TIME_WINDOW_MINUTES = 90;

// The whole calendar day in restaurant time. parseDate turns "YYYY-MM-DD" into that day's
// midnight in the server's time zone, so the server-local getters give back the day asked for.
function dayRange(date: Date): { gte: Date; lt: Date } {
  const [year, month, day] = [date.getFullYear(), date.getMonth(), date.getDate()];
  return {
    gte: zonedDateTime(year, month, day, 0, 0, RESTAURANT_TIME_ZONE),
    lt: zonedDateTime(year, month, day + 1, 0, 0, RESTAURANT_TIME_ZONE),
  };
}

// A slot is bookable for `partySize` guests if the seats are left and it's in the future.
function describeSlot<T extends { capacity: number; booked: number; date: Date }>(slot: T, partySize = 1) {
  const remaining = Math.max(slot.capacity - slot.booked, 0);
  return { ...slot, remaining, bookable: remaining >= partySize && slot.date.getTime() > Date.now() };
}

// Place names are compared without case, spaces, dots and dashes, so "Laksi" finds "Lak Si",
// "Bangkhen" finds "Bang Khen" and "Don Muang" finds "Don Mueang".
function squash(text: string): string {
  return text.toLowerCase().replace(/[\s.\-_'’]/g, '').replace(/muang/g, 'mueang');
}

// Minutes since midnight for an "HH:mm" string, or undefined if it isn't one.
function parseTime(time?: string): number | undefined {
  const match = time?.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return undefined;
  return Number(match[1]) * 60 + Number(match[2]);
}

export type ReviewSort = 'newest' | 'highest' | 'lowest';

export interface ListReviewsInput {
  limit: number;
  offset: number;
  sort: ReviewSort;
}

// The id is the last sort key so equal ratings and dates always page in the same order.
const reviewOrder: Record<ReviewSort, Prisma.ReviewOrderByWithRelationInput[]> = {
  newest: [{ createdAt: 'desc' }, { id: 'asc' }],
  highest: [{ rating: 'desc' }, { createdAt: 'desc' }, { id: 'asc' }],
  lowest: [{ rating: 'asc' }, { createdAt: 'desc' }, { id: 'asc' }],
};

export class RestaurantService {
  async getReviews(restaurantId: string, { limit, offset, sort }: ListReviewsInput) {
    await this.getById(restaurantId);

    const where = { restaurantId };

    const [reviews, total] = await prisma.$transaction([
      prisma.review.findMany({
        where,
        orderBy: reviewOrder[sort],
        skip: offset,
        take: limit,
        select: { id: true, authorName: true, rating: true, text: true, createdAt: true },
      }),
      prisma.review.count({ where }),
    ]);

    return { reviews, total, limit, offset };
  }

  async search(input: SearchRestaurantsInput) {
    const { date, time, price, location, matchName, tags, near } = input;
    const partySize = input.partySize ?? 1;

    const where: Prisma.RestaurantWhereInput = {};

    if (price !== undefined) {
      where.priceRange = price;
    }

    const locationParts = location
      ?.split(',')
      .map((part) => part.trim())
      .filter(Boolean);
    const named = matchName && location ? squash(location) : '';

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
    const results = restaurants
      .filter((restaurant) => {
        if (!locationParts?.length) return true;
        if (named && squash(restaurant.name).includes(named)) return true;
        const places = [restaurant.neighborhood, restaurant.city, restaurant.address].filter(Boolean).map((p) => squash(p!));
        return locationParts.every((part) => places.some((place) => place.includes(squash(part))));
      })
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
            const minutes = minutesOfDay(slot.date, RESTAURANT_TIME_ZONE);
            return Math.abs(minutes - preferred) <= TIME_WINDOW_MINUTES;
          });

        return { ...restaurant, timeSlots };
      })
      .filter((restaurant) => restaurant.timeSlots.length > 0);

    if (!near) return results;

    // A place the user gave wins over their position: nothing is cut off by distance, and the
    // position only adds `distanceKm` and puts the nearest first. Without a place, the position
    // is the search centre and `radiusKm` applies.
    const placeGiven = Boolean(locationParts?.length);

    return results
      .flatMap((restaurant) => {
        if (restaurant.latitude === null || restaurant.longitude === null) {
          // Can't be placed on the map: skipped by "near me", but listed (last) for a typed place.
          return placeGiven ? [{ ...restaurant, rawKm: Infinity }] : [];
        }

        const km = distanceKm(near.lat, near.lng, restaurant.latitude, restaurant.longitude);

        if (!placeGiven && km > near.radiusKm) return [];

        return [{ ...restaurant, distanceKm: Math.round(km * 10) / 10, rawKm: km }];
      })
      .sort((a, b) => a.rawKm - b.rawKm || a.name.localeCompare(b.name))
      .map(({ rawKm, ...restaurant }) => restaurant);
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
