import prisma from '../src/config/database';

const DAYS_AHEAD = 14;

// Mock restaurant data that matches the Chronos design (Lisbon).
const restaurants = [
  {
    name: 'Cantina 197',
    description: "Slow-cooked Portuguese classics on a riverside terrace, a short walk down from Alfama's old streets.",
    address: 'Rua dos Remédios 197',
    neighborhood: 'Alfama',
    city: 'Lisbon',
    cuisine: 'Portuguese',
    tags: ['Riverside'],
    popularDishes: ['Bacalhau', 'Octopus', 'Pastéis'],
    seatingOptions: ['Riverside', 'Indoor', 'Bar'],
    priceRange: 3,
    rating: 4.6,
    reviewCount: 1200,
    opensAt: '12:00',
    closesAt: '23:00',
    slotTimes: ['12:30', '19:00', '20:00', '21:30'],
    capacity: 24,
  },
  {
    name: 'Taberna da Rua',
    description: 'A small, lively tavern serving the day’s catch grilled over charcoal.',
    address: 'Rua de São Miguel 45',
    neighborhood: 'Alfama',
    city: 'Lisbon',
    cuisine: 'Seafood',
    tags: [],
    popularDishes: ['Grilled sardines', 'Clams', 'Seafood rice'],
    seatingOptions: ['Indoor', 'Bar'],
    priceRange: 2,
    rating: 4.8,
    reviewCount: 860,
    opensAt: '18:00',
    closesAt: '23:30',
    slotTimes: ['18:30', '19:45', '21:00'],
    capacity: 18,
  },
  {
    name: 'Casa do Mar',
    description: 'Elegant seafood dining with views over the Tagus.',
    address: 'Rua Augusta 112',
    neighborhood: 'Baixa',
    city: 'Lisbon',
    cuisine: 'Seafood',
    tags: ['Riverside'],
    popularDishes: ['Lobster rice', 'Sea bass', 'Oysters'],
    seatingOptions: ['Riverside', 'Indoor'],
    priceRange: 4,
    rating: 4.7,
    reviewCount: 540,
    opensAt: '12:00',
    closesAt: '23:00',
    slotTimes: ['13:00', '19:30', '21:00'],
    capacity: 30,
  },
  {
    name: 'Forno Velho',
    description: 'Wood-fired pizza and handmade pasta in a cosy Bairro Alto cellar.',
    address: 'Travessa da Queimada 8',
    neighborhood: 'Bairro Alto',
    city: 'Lisbon',
    cuisine: 'Italian',
    tags: ['Pizza'],
    popularDishes: ['Margherita', 'Carbonara', 'Tiramisu'],
    seatingOptions: ['Indoor', 'Bar'],
    priceRange: 2,
    rating: 4.3,
    reviewCount: 410,
    opensAt: '12:00',
    closesAt: '00:00',
    slotTimes: ['12:30', '19:00', '20:30'],
    capacity: 28,
  },
  {
    name: 'Pastéis & Co',
    description: 'Neighbourhood bakery famous for warm custard tarts and long breakfasts.',
    address: 'Rua Garrett 30',
    neighborhood: 'Chiado',
    city: 'Lisbon',
    cuisine: 'Bakery',
    tags: ['Breakfast', 'Café'],
    popularDishes: ['Pastel de nata', 'Torrada', 'Galão'],
    seatingOptions: ['Indoor', 'Bar'],
    priceRange: 1,
    rating: 4.4,
    reviewCount: 980,
    opensAt: '08:00',
    closesAt: '18:00',
    slotTimes: ['09:00', '10:30', '15:30'],
    capacity: 16,
  },
];

async function seed() {
  console.log('Seeding database...');

  // Non-destructive: users, events and bookings are never touched. Restaurants
  // are matched by name and refreshed; slots rely on the (restaurantId, date)
  // unique constraint, so re-running only adds slots that are missing.
  const slots: { restaurantId: string; date: Date; capacity: number }[] = [];

  for (const { slotTimes, capacity, ...data } of restaurants) {
    const existing = await prisma.restaurant.findFirst({ where: { name: data.name } });
    const restaurant = existing
      ? await prisma.restaurant.update({ where: { id: existing.id }, data })
      : await prisma.restaurant.create({ data });

    for (let day = 0; day < DAYS_AHEAD; day++) {
      for (const time of slotTimes) {
        const [hours, minutes] = time.split(':').map(Number);
        const date = new Date();
        date.setDate(date.getDate() + day);
        date.setHours(hours, minutes, 0, 0);

        slots.push({ restaurantId: restaurant.id, date, capacity });
      }
    }
  }

  console.log(`Ensured ${restaurants.length} restaurants`);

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
