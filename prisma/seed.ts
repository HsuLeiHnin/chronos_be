import prisma from '../src/config/database';
import { legacyRestaurantNames, restaurants } from './mock-restaurants';
import { RESTAURANT_TIME_ZONE, zonedDateParts, zonedDateTime } from '../src/utils/time';

// Kept small on purpose (50 restaurants x 2 slots x 3 days = 300 rows) because of the
// database size limit. Raise it, or re-run the seed, to get slots for later days.
const DAYS_AHEAD = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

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
    const today = zonedDateParts(new Date(), RESTAURANT_TIME_ZONE);
    for (let day = 0; day < DAYS_AHEAD; day++) {
      for (const time of slotTimes) {
        const [hours, minutes] = time.split(':').map(Number);
        const date = zonedDateTime(today.year, today.month, today.day + day, hours, minutes, RESTAURANT_TIME_ZONE);

        slots.push({ restaurantId: restaurant.id, date, capacity });
      }
    }
  }

  console.log(`Ensured ${restaurants.length} restaurants, added ${newReviews} reviews`);

  const { count: removed } = await prisma.restaurant.deleteMany({
    where: { name: { in: legacyRestaurantNames }, bookings: { none: {} } },
  });
  const kept = await prisma.restaurant.count({ where: { name: { in: legacyRestaurantNames } } });

  console.log(`Removed ${removed} old Lisbon restaurants${kept ? `, kept ${kept} that have bookings` : ''}`);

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
