import prisma from '../src/config/database';
import { legacyRestaurantNames, restaurants } from './mock-restaurants';
import { RESTAURANT_TIME_ZONE, zonedDateTime } from '../src/utils/time';

// Slots exist for these days only (Bangkok dates), 2 per restaurant per day, to keep the database
// small: 52 restaurants x 2 slots x 7 days = 728 rows. Change the dates and re-run the seed to
// get slots for other days; slots that already exist are left alone.
const FIRST_SLOT_DAY = '2026-12-06';
const LAST_SLOT_DAY = '2026-12-12';
const DAY_MS = 24 * 60 * 60 * 1000;

// Every calendar day from FIRST_SLOT_DAY to LAST_SLOT_DAY (month is 0-based; Date.UTC fixes overflow).
function slotDays() {
  const [fromYear, fromMonth, fromDay] = FIRST_SLOT_DAY.split('-').map(Number);
  const [toYear, toMonth, toDay] = LAST_SLOT_DAY.split('-').map(Number);
  const count = Math.round((Date.UTC(toYear, toMonth - 1, toDay) - Date.UTC(fromYear, fromMonth - 1, fromDay)) / DAY_MS) + 1;

  return Array.from({ length: count }, (_, i) => {
    const date = new Date(Date.UTC(fromYear, fromMonth - 1, fromDay + i));
    return { year: date.getUTCFullYear(), month: date.getUTCMonth(), day: date.getUTCDate() };
  });
}

async function seed() {
  console.log('Seeding database...');

  // Non-destructive: users, events and bookings are never touched. Restaurants
  // are matched by name and refreshed; slots rely on the (restaurantId, date)
  // unique constraint, so re-running only adds slots that are missing.
  const slots: { restaurantId: string; date: Date; capacity: number }[] = [];
  let newReviews = 0;

  for (const { slotTimes, capacity, reviews, ...data } of restaurants) {
    const existing = await prisma.restaurant.findFirst({ where: { name: data.name } });
    const restaurant = existing
      ? await prisma.restaurant.update({ where: { id: existing.id }, data })
      : await prisma.restaurant.create({ data });

    // Reviews are only added to a restaurant that has none, so re-running the
    // seed never duplicates them.
    if ((await prisma.review.count({ where: { restaurantId: restaurant.id } })) === 0) {
      const { count } = await prisma.review.createMany({
        data: reviews.map((review) => ({
          restaurantId: restaurant.id,
          authorName: review.author,
          rating: review.rating,
          text: review.text,
          createdAt: new Date(Date.now() - review.daysAgo * DAY_MS),
        })),
      });
      newReviews += count;
    }

    // Slot times are Bangkok wall-clock times, whatever time zone this script runs in.
    for (const { year, month, day } of slotDays()) {
      for (const time of slotTimes) {
        const [hours, minutes] = time.split(':').map(Number);
        const date = zonedDateTime(year, month, day, hours, minutes, RESTAURANT_TIME_ZONE);

        slots.push({ restaurantId: restaurant.id, date, capacity });
      }
    }
  }

  console.log(`Ensured ${restaurants.length} restaurants, added ${newReviews} reviews`);

  const { count: removed } = await prisma.restaurant.deleteMany({
    where: { name: { in: legacyRestaurantNames }, bookings: { none: {} } },
  });
  const kept = await prisma.restaurant.count({ where: { name: { in: legacyRestaurantNames } } });

  console.log(`Removed ${removed} old restaurants${kept ? `, kept ${kept} that have bookings` : ''}`);

  const { count } = await prisma.timeSlot.createMany({
    data: slots.map((slot) => ({ ...slot, booked: 0 })),
    skipDuplicates: true,
  });

  console.log(`Created ${count} new time slots`);
  console.log('Seeding completed!');
}

seed()
  .catch((e) => {
    console.error('Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
