// Mock restaurants for Bangkok. All names are invented, and coordinates are
// approximate points inside each neighbourhood (used for the "near me" search).
//
// Most restaurants are in the areas the app is tested in: Khet Don Mueang, Khet Bang Khen,
// Khet Lak Si, Siam, Sukhumvit and Bang Na. Everywhere else has only one or two.
//
// The first five are written out in full, with hand-written reviews. The rest are
// described briefly and expanded by `expand()`; their reviews are generated (see
// mock-reviews.ts). Each restaurant has two bookable slots a day (see the seed for
// the dates) to keep the database small.

import { MenuDish, menuFor } from './mock-menus';
import { reviewsFor } from './mock-reviews';

export interface MockReview {
  author: string;
  rating: number;
  text: string;
  daysAgo: number;
}

export interface MockRestaurant {
  name: string;
  description: string;
  address: string;
  neighborhood: string;
  city: string;
  latitude: number;
  longitude: number;
  cuisine: string;
  tags: string[];
  popularDishes: string[];
  seatingOptions: string[];
  priceRange: number;
  rating: number;
  reviewCount: number;
  opensAt: string;
  closesAt: string;
  slotTimes: string[];
  capacity: number;
  reviews: MockReview[];
  // Added from the cuisine, see mock-menus.ts.
  imageUrl?: string;
  menu?: MenuDish[];
}

const detailed: MockRestaurant[] = [
  {
    name: 'Baan Nam Chao Phraya',
    description: 'Slow-cooked central Thai classics on a riverside terrace, a short walk from the Saphan Taksin pier.',
    address: 'Soi Charoen Krung 42',
    neighborhood: 'Bang Rak',
    city: 'Bangkok',
    latitude: 13.7236,
    longitude: 100.5128,
    cuisine: 'Thai',
    tags: ['Riverside'],
    popularDishes: ['Massaman curry', 'Grilled river prawns', 'Mango sticky rice'],
    seatingOptions: ['Riverside', 'Indoor', 'Bar'],
    priceRange: 3,
    rating: 4.6,
    reviewCount: 1200,
    opensAt: '11:30',
    closesAt: '22:30',
    slotTimes: ['12:00', '19:30'],
    capacity: 24,
    reviews: [
      { author: 'Nok P.', rating: 5, daysAgo: 3, text: 'The grilled river prawns were perfectly sweet and the terrace at sunset is hard to beat. Book early for a riverside table.' },
      { author: 'Daniel K.', rating: 5, daysAgo: 9, text: 'Best massaman curry I have had in Bangkok. The staff were warm and never rushed us.' },
      { author: 'Mei L.', rating: 4, daysAgo: 16, text: 'Lovely setting and generous portions. It gets loud on Friday evenings, but the food made up for it.' },
      { author: 'Somchai R.', rating: 5, daysAgo: 24, text: 'We came for a birthday and they brought mango sticky rice with a candle. Wonderful touch.' },
      { author: 'Hannah B.', rating: 4, daysAgo: 38, text: 'Great value for the quality. Service was a little slow when the terrace filled up.' },
      { author: 'Pim A.', rating: 5, daysAgo: 55, text: 'Rich, balanced flavours and a lovely breeze off the river. The iced lemongrass tea is excellent too.' },
      { author: 'Aiko T.', rating: 4, daysAgo: 80, text: 'Cosy and authentic. I would ask for the riverside seats when booking.' },
      { author: 'Lucas F.', rating: 5, daysAgo: 120, text: 'A proper Bangkok dinner. We went back the next night.' },
    ],
  },
  {
    name: 'Yaowarat Night Kitchen',
    description: 'A small, lively Chinatown kitchen serving the day’s catch grilled over charcoal and wok-fried to order.',
    address: 'Soi Yaowarat 11',
    neighborhood: 'Yaowarat',
    city: 'Bangkok',
    latitude: 13.7391,
    longitude: 100.5100,
    cuisine: 'Seafood',
    tags: [],
    popularDishes: ['Grilled river prawns', 'Crab curry', 'Oyster omelette'],
    seatingOptions: ['Indoor', 'Bar'],
    priceRange: 2,
    rating: 4.8,
    reviewCount: 860,
    opensAt: '18:00',
    closesAt: '23:30',
    slotTimes: ['18:30', '20:30'],
    capacity: 18,
    reviews: [
      { author: 'Ploy C.', rating: 5, daysAgo: 2, text: 'The crab curry is unreal. Tiny place, big flavour.' },
      { author: 'Marcus W.', rating: 5, daysAgo: 8, text: 'The seafood platter for two was enough for three. Packed, but worth the wait.' },
      { author: 'Chloé D.', rating: 5, daysAgo: 15, text: 'The oyster omelette was the highlight. Friendly, lively atmosphere.' },
      { author: 'Arthit S.', rating: 4, daysAgo: 27, text: 'Fantastic seafood, though it is very small and gets crowded. Reserve ahead.' },
      { author: 'Priya N.', rating: 5, daysAgo: 41, text: 'Fresh, simple and cooked over charcoal exactly as it should be.' },
      { author: 'Kritsada P.', rating: 5, daysAgo: 60, text: 'Our favourite spot in Chinatown. The staff remembered us from last year.' },
      { author: 'Emma G.', rating: 4, daysAgo: 90, text: 'Great food and fair prices. Tables are close together, so it can feel tight.' },
      { author: 'Kenji H.', rating: 5, daysAgo: 130, text: 'Order the grilled prawns and the crab curry. You will not regret it.' },
    ],
  },
  {
    name: 'Rim Nam Seafood House',
    description: 'Elegant seafood dining on the Thonburi side with views across the Chao Phraya.',
    address: 'Soi Charoen Nakhon 18',
    neighborhood: 'Khlong San',
    city: 'Bangkok',
    latitude: 13.7262,
    longitude: 100.5046,
    cuisine: 'Seafood',
    tags: ['Riverside'],
    popularDishes: ['Steamed sea bass with lime', 'Tiger prawns', 'Crab fried rice'],
    seatingOptions: ['Riverside', 'Indoor'],
    priceRange: 4,
    rating: 4.7,
    reviewCount: 540,
    opensAt: '11:30',
    closesAt: '22:30',
    slotTimes: ['12:30', '19:30'],
    capacity: 30,
    reviews: [
      { author: 'Isabel V.', rating: 5, daysAgo: 4, text: 'Beautiful views over the river, and the steamed sea bass was outstanding.' },
      { author: 'Oliver J.', rating: 5, daysAgo: 11, text: 'Impeccable service. The tiger prawns were cooked perfectly.' },
      { author: 'Ananya T.', rating: 4, daysAgo: 20, text: 'An elegant evening with excellent crab fried rice. Pricey, but it is a place for special occasions.' },
      { author: 'Gabriel M.', rating: 5, daysAgo: 33, text: 'We celebrated our anniversary here. The wine pairing was spot on.' },
      { author: 'Yuki S.', rating: 5, daysAgo: 48, text: 'Fresh seafood and a calm, refined room. Worth the splurge.' },
      { author: 'Laura B.', rating: 4, daysAgo: 70, text: 'Superb food. The window tables book out quickly, so plan ahead.' },
      { author: 'Thanawat O.', rating: 5, daysAgo: 95, text: 'The best seafood meal I have had in years. Attentive without being stuffy.' },
      { author: 'Sara K.', rating: 5, daysAgo: 125, text: 'Lovely lunch by the river. The steamed sea bass is a must.' },
    ],
  },
  {
    name: 'Forno Soi Eleven',
    description: 'Wood-fired pizza and handmade pasta in a cosy courtyard just off Sukhumvit Soi 11.',
    address: 'Sukhumvit Soi 11',
    neighborhood: 'Sukhumvit',
    city: 'Bangkok',
    latitude: 13.7437,
    longitude: 100.5559,
    cuisine: 'Italian',
    tags: ['Pizza'],
    popularDishes: ['Margherita', 'Carbonara', 'Tiramisu'],
    seatingOptions: ['Indoor', 'Bar'],
    priceRange: 2,
    rating: 4.3,
    reviewCount: 410,
    opensAt: '12:00',
    closesAt: '00:00',
    slotTimes: ['12:30', '19:30'],
    capacity: 28,
    reviews: [
      { author: 'Marco B.', rating: 5, daysAgo: 5, text: 'Proper wood-fired pizza with a blistered crust. The tiramisu is the real thing.' },
      { author: 'Rita L.', rating: 4, daysAgo: 12, text: 'A cosy courtyard and a great carbonara. A little noisy, but very friendly.' },
      { author: 'Tom H.', rating: 4, daysAgo: 22, text: 'Good pizza at a fair price. The margherita is simple and well done.' },
      { author: 'Beatriz N.', rating: 5, daysAgo: 35, text: 'Handmade pasta that tastes like it came from an Italian grandmother.' },
      { author: 'Dev P.', rating: 4, daysAgo: 52, text: 'Nice atmosphere just off Sukhumvit. We waited a while for a table despite booking.' },
      { author: 'Anna S.', rating: 4, daysAgo: 75, text: 'Reliable and relaxed. Portions are generous.' },
      { author: 'Felipe R.', rating: 5, daysAgo: 100, text: 'Our go-to for a casual night out. The staff are lovely.' },
      { author: 'Chris D.', rating: 3, daysAgo: 140, text: 'The food was good, but service was slow on a busy Saturday.' },
    ],
  },
  {
    name: 'Khanom & Co',
    description: 'Neighbourhood bakery café famous for pandan custard toast, Thai milk tea and long breakfasts.',
    address: 'Soi Ari 4',
    neighborhood: 'Ari',
    city: 'Bangkok',
    latitude: 13.7794,
    longitude: 100.5444,
    cuisine: 'Bakery',
    tags: ['Breakfast', 'Café'],
    popularDishes: ['Pandan custard toast', 'Thai milk tea', 'Mango sticky rice'],
    seatingOptions: ['Indoor', 'Bar'],
    priceRange: 1,
    rating: 4.4,
    reviewCount: 980,
    opensAt: '08:00',
    closesAt: '18:00',
    slotTimes: ['09:00', '15:30'],
    capacity: 16,
    reviews: [
      { author: 'Clara M.', rating: 5, daysAgo: 1, text: 'The pandan custard toast comes out warm and the crust shatters. A perfect breakfast.' },
      { author: 'Nattapong F.', rating: 4, daysAgo: 7, text: 'Great toast and a proper Thai milk tea. It fills up by mid-morning.' },
      { author: 'Grace L.', rating: 5, daysAgo: 14, text: 'My favourite spot in Ari for a slow breakfast.' },
      { author: 'Hugo T.', rating: 4, daysAgo: 25, text: 'Lovely pastries. Seating is limited, so go early or book a table.' },
      { author: 'Sana A.', rating: 4, daysAgo: 40, text: 'A charming café with friendly staff. A bit crowded at weekends.' },
      { author: 'Fah C.', rating: 5, daysAgo: 58, text: 'The best mango sticky rice I tried on this trip. We went twice.' },
      { author: 'Elena V.', rating: 4, daysAgo: 85, text: 'Good coffee and a relaxed morning. I would come back for the custard toast.' },
      { author: 'Ben R.', rating: 4, daysAgo: 110, text: 'Pretty and welcoming. The queue moves quickly.' },
    ],
  },
];

// ---------------------------------------------------------------------------
// Short descriptions, expanded below.
// ---------------------------------------------------------------------------

type Hours = 'brunch' | 'lunchDinner' | 'allDay' | 'dinner' | 'late';

const HOURS: Record<Hours, { opensAt: string; closesAt: string; slotTimes: string[] }> = {
  brunch: { opensAt: '08:30', closesAt: '17:00', slotTimes: ['09:30', '12:00'] },
  lunchDinner: { opensAt: '11:00', closesAt: '22:00', slotTimes: ['12:00', '19:00'] },
  allDay: { opensAt: '10:00', closesAt: '22:00', slotTimes: ['12:30', '19:00'] },
  dinner: { opensAt: '17:30', closesAt: '22:30', slotTimes: ['18:30', '20:30'] },
  late: { opensAt: '18:00', closesAt: '01:00', slotTimes: ['19:30', '21:30'] },
};

interface Brief {
  name: string;
  hood: string;
  address: string;
  lat: number;
  lng: number;
  cuisine: string;
  tags?: string[];
  dishes: [string, string, string];
  price: 1 | 2 | 3 | 4;
  rating: number;
  count: number;
  hours: Hours;
  about: string;
  capacity?: number;
}

const briefs: Brief[] = [
  // Khet Don Mueang: the main test area, so it has the most variety.
  { name: 'Sanambin Sky Kitchen', hood: 'Don Mueang', address: 'Songprapha Road, Khet Don Mueang', lat: 13.914, lng: 100.6035, cuisine: 'Thai', tags: ['Family'], dishes: ['Pad kra pao', 'Tom yum goong', 'Khao man gai'], price: 2, rating: 4.3, count: 1200, hours: 'lunchDinner', about: 'Hearty Thai set meals for travellers and airport staff, five minutes from Terminal 1.' },
  { name: 'Mueang Noodle House', hood: 'Don Mueang', address: 'Soi Don Mueang 12, Khet Don Mueang', lat: 13.9085, lng: 100.599, cuisine: 'Noodles', tags: ['Street food'], dishes: ['Boat noodles', 'Crispy pork', 'Thai milk tea'], price: 1, rating: 4.5, count: 2100, hours: 'allDay', about: 'Tiny bowls of dark, herbal pork noodle soup in a busy shophouse near the old market.' },
  { name: 'Si Kan Isan Grill', hood: 'Si Kan', address: 'Si Kan Road, Khet Don Mueang', lat: 13.875, lng: 100.608, cuisine: 'Isan', tags: ['Street food'], dishes: ['Larb moo', 'Som tam', 'Grilled chicken'], price: 1, rating: 4.4, count: 1600, hours: 'dinner', about: 'Charcoal-grilled chicken and fiery northeastern salads, served with a basket of sticky rice.' },
  { name: 'Runway Brunch Café', hood: 'Don Mueang', address: 'Soi Sanambin 3, Khet Don Mueang', lat: 13.917, lng: 100.601, cuisine: 'Café', tags: ['Brunch', 'Café'], dishes: ['Eggs benedict', 'Iced Thai coffee', 'Butter croissant'], price: 2, rating: 4.2, count: 780, hours: 'brunch', about: 'A bright brunch café with a view of the runway lights and strong coffee for early flights.' },
  { name: 'Baan Rim Khlong', hood: 'Don Mueang', address: 'Vibhavadi Rangsit Road, Khet Don Mueang', lat: 13.902, lng: 100.593, cuisine: 'Thai', tags: ['Outdoor'], dishes: ['Grilled river fish', 'Papaya salad', 'Morning glory stir-fry'], price: 2, rating: 4.4, count: 640, hours: 'lunchDinner', about: 'Garden tables beside a quiet canal, known for charcoal-grilled fish and cold herbal drinks.' },
  { name: 'Tokyo Ramen Don Mueang', hood: 'Don Mueang', address: 'Soi Songprapha 10, Khet Don Mueang', lat: 13.91, lng: 100.5965, cuisine: 'Japanese', tags: ['Noodles'], dishes: ['Tonkotsu ramen', 'Gyoza', 'Karaage'], price: 2, rating: 4.3, count: 710, hours: 'lunchDinner', about: 'Rich pork-bone ramen in a small counter shop that stays busy until the last flights land.' },
  { name: 'Halal Kitchen Don Mueang', hood: 'Don Mueang', address: 'Soi Songprapha 24, Khet Don Mueang', lat: 13.905, lng: 100.5985, cuisine: 'Thai', tags: ['Halal'], dishes: ['Massaman beef', 'Chicken biryani', 'Roti with curry'], price: 1, rating: 4.5, count: 930, hours: 'lunchDinner', about: 'Halal Thai-Muslim cooking with slow-simmered curries, fresh roti and sweet milk tea.' },
  { name: 'Airport Steak & Grill', hood: 'Don Mueang', address: 'Vibhavadi Rangsit Road, Khet Don Mueang', lat: 13.896, lng: 100.589, cuisine: 'Steakhouse', tags: ['Date night'], dishes: ['Ribeye steak', 'Grilled prawns', 'Sticky toffee pudding'], price: 3, rating: 4.1, count: 520, hours: 'dinner', about: 'Charcoal-grilled steaks and seafood in a relaxed dining room, a short drive from the terminals.' },

  // Khet Bang Khen
  { name: 'Bang Khen Morning Market Kitchen', hood: 'Bang Khen', address: 'Ram Intra Road, Khet Bang Khen', lat: 13.865, lng: 100.608, cuisine: 'Thai', tags: ['Street food', 'Breakfast'], dishes: ['Jok rice porridge', 'Pa thong ko', 'Moo ping'], price: 1, rating: 4.4, count: 1500, hours: 'brunch', about: 'A breakfast counter beside the morning market, serving rice porridge, grilled pork skewers and soy milk.' },
  { name: 'Kasetsart Corner Café', hood: 'Bang Khen', address: 'Phahon Yothin Road, Khet Bang Khen', lat: 13.848, lng: 100.571, cuisine: 'Café', tags: ['Brunch', 'Café'], dishes: ['Flat white', 'Basque cheesecake', 'Sourdough toast'], price: 1, rating: 4.5, count: 1900, hours: 'brunch', about: 'A student favourite near the university gate, with cheap coffee and long opening hours.' },
  { name: 'Anusawari Seafood', hood: 'Bang Khen', address: 'Phahon Yothin Road, Khet Bang Khen', lat: 13.8695, lng: 100.5975, cuisine: 'Seafood', tags: ['Family'], dishes: ['Garlic prawns', 'Steamed sea bass', 'Tom yum goong'], price: 3, rating: 4.3, count: 880, hours: 'dinner', about: 'A family seafood hall near the Bang Khen monument, with tanks of live fish and big round tables.', capacity: 50 },
  { name: 'Mae Ploy Southern Kitchen', hood: 'Bang Khen', address: 'Phahon Yothin Soi 50, Khet Bang Khen', lat: 13.859, lng: 100.604, cuisine: 'Southern Thai', tags: [], dishes: ['Gaeng som', 'Khua kling', 'Turmeric fried fish'], price: 2, rating: 4.4, count: 560, hours: 'dinner', about: 'Bold, turmeric-heavy dishes from southern Thailand, with a proper amount of heat.' },
  { name: 'Ramen Kasetsart', hood: 'Bang Khen', address: 'Phahon Yothin Soi 38, Khet Bang Khen', lat: 13.8505, lng: 100.5735, cuisine: 'Japanese', tags: ['Noodles'], dishes: ['Tonkotsu ramen', 'Gyoza', 'Katsu curry'], price: 1, rating: 4.2, count: 1300, hours: 'lunchDinner', about: 'Big bowls of ramen at student prices, with a counter that fills up after classes.' },
  { name: 'Bang Khen Hotpot House', hood: 'Bang Khen', address: 'Ram Intra Soi 1, Khet Bang Khen', lat: 13.863, lng: 100.602, cuisine: 'Chinese', tags: [], dishes: ['Sichuan hot pot', 'Handmade dumplings', 'Sesame noodles'], price: 2, rating: 4.3, count: 740, hours: 'dinner', about: 'Bubbling hot pots with a choice of broths, thin-sliced meats and fresh vegetables.' },
  { name: 'Tipsy Garden Bang Khen', hood: 'Bang Khen', address: 'Ram Intra Road, Khet Bang Khen', lat: 13.867, lng: 100.611, cuisine: 'Pub', tags: ['Craft beer', 'Outdoor'], dishes: ['Chicken wings', 'Fish and chips', 'Beer tower'], price: 2, rating: 4.2, count: 480, hours: 'late', about: 'A leafy beer garden with live acoustic sets and a big screen for football nights.' },
  { name: 'Phra Si Vegetarian Kitchen', hood: 'Bang Khen', address: 'Phahon Yothin Soi 52, Khet Bang Khen', lat: 13.856, lng: 100.6055, cuisine: 'Vegan', tags: ['Vegan', 'Vegetarian'], dishes: ['Vegan green curry', 'Jackfruit larb', 'Tofu stir-fry'], price: 1, rating: 4.6, count: 410, hours: 'lunchDinner', about: 'Plant-based Thai home cooking at neighbourhood prices.' },

  // Khet Lak Si
  { name: 'Laksi Plaza Noodles', hood: 'Lak Si', address: 'Chaeng Watthana Road, Khet Lak Si', lat: 13.8865, lng: 100.579, cuisine: 'Noodles', tags: ['Street food'], dishes: ['Tom yum noodles', 'Pork ball soup', 'Crispy wontons'], price: 1, rating: 4.3, count: 1700, hours: 'allDay', about: 'A long-running noodle stall in the Lak Si market, famous for its tangy tom yum broth.' },
  { name: 'Chaeng Watthana Garden', hood: 'Lak Si', address: 'Chaeng Watthana Road, Khet Lak Si', lat: 13.889, lng: 100.568, cuisine: 'Thai', tags: ['Outdoor', 'Family'], dishes: ['Pad thai', 'Fried sea bass', 'Mango sticky rice'], price: 2, rating: 4.4, count: 1250, hours: 'lunchDinner', about: 'Big shared plates under shade trees, with a play corner for children.', capacity: 40 },
  { name: 'Laksi Roast Duck', hood: 'Lak Si', address: 'Soi Lak Si 4, Khet Lak Si', lat: 13.888, lng: 100.5815, cuisine: 'Chinese', tags: [], dishes: ['Roast duck rice', 'Wonton noodles', 'Char siu pork'], price: 1, rating: 4.5, count: 1600, hours: 'lunchDinner', about: 'Glossy roast ducks hang in the window of this family shop, open since the 1980s.' },
  { name: 'Government Complex Café', hood: 'Lak Si', address: 'Chaeng Watthana Road, Khet Lak Si', lat: 13.886, lng: 100.5665, cuisine: 'Café', tags: ['Café', 'Breakfast'], dishes: ['Pandan toast', 'Iced latte', 'Butter croissant'], price: 1, rating: 4.2, count: 850, hours: 'brunch', about: 'A quick coffee and toast stop for the office crowd from the government complex.' },
  { name: 'Bonsai Sushi Laksi', hood: 'Lak Si', address: 'Soi Lak Si 13, Khet Lak Si', lat: 13.8905, lng: 100.577, cuisine: 'Japanese', tags: ['Date night'], dishes: ['Salmon sashimi', 'Unagi roll', 'Chirashi bowl'], price: 3, rating: 4.4, count: 560, hours: 'dinner', about: 'A calm neighbourhood sushi bar with a small omakase menu on weekends.', capacity: 16 },
  { name: 'Mama Tomato Pizzeria', hood: 'Lak Si', address: 'Chaeng Watthana Soi 7, Khet Lak Si', lat: 13.8845, lng: 100.574, cuisine: 'Italian', tags: ['Pizza', 'Family'], dishes: ['Margherita', 'Carbonara', 'Tiramisu'], price: 2, rating: 4.3, count: 720, hours: 'lunchDinner', about: 'Wood-fired pizza and pasta in a casual room that suits families and groups.' },
  { name: 'Isan Lak Si Night', hood: 'Lak Si', address: 'Soi Lak Si 9, Khet Lak Si', lat: 13.8875, lng: 100.58, cuisine: 'Isan', tags: ['Street food', 'Late night'], dishes: ['Grilled pork neck', 'Som tam', 'Sticky rice'], price: 1, rating: 4.5, count: 1900, hours: 'late', about: 'Grilled meats and spicy salads, served until the early hours.' },

  // Siam: for testing the location filter.
  { name: 'Sticky & Sweet', hood: 'Siam', address: 'Rama I Soi 3', lat: 13.7448, lng: 100.5309, cuisine: 'Dessert', tags: ['Café'], dishes: ['Mango sticky rice', 'Coconut ice cream', 'Bua loy'], price: 1, rating: 4.5, count: 1900, hours: 'brunch', about: 'A dessert café devoted to Thai sweets, from mango sticky rice to warm coconut dumplings.' },
  { name: 'Matcha & Mochi', hood: 'Siam', address: 'Rama I Soi 2', lat: 13.7440, lng: 100.5330, cuisine: 'Café', tags: ['Café'], dishes: ['Matcha latte', 'Fresh mochi', 'Dorayaki'], price: 1, rating: 4.3, count: 1500, hours: 'brunch', about: 'A calm tea room for ceremonial matcha and handmade Japanese sweets.' },
  { name: 'Siam Square Noodle Bar', hood: 'Siam', address: 'Siam Square Soi 4', lat: 13.7452, lng: 100.5335, cuisine: 'Noodles', tags: ['Street food'], dishes: ['Tom yum noodles', 'Crab fried rice', 'Wonton soup'], price: 1, rating: 4.3, count: 2200, hours: 'allDay', about: 'A quick bowl of noodles between shops, steps from the BTS walkway.' },
  { name: 'Pathum Wan Dim Sum', hood: 'Siam', address: 'Rama I Road', lat: 13.7468, lng: 100.5305, cuisine: 'Chinese', tags: ['Family'], dishes: ['Har gow', 'Siu mai', 'Custard bun'], price: 3, rating: 4.5, count: 1100, hours: 'lunchDinner', about: 'Hand-folded dumplings and steamed buns in a bright, modern dining room.' },
  { name: 'Kasem San Kitchen', hood: 'Siam', address: 'Kasem San Soi 1', lat: 13.7485, lng: 100.529, cuisine: 'Thai', tags: ['Family'], dishes: ['Green curry', 'Pad thai', 'Mango sticky rice'], price: 2, rating: 4.4, count: 1300, hours: 'lunchDinner', about: 'Central Thai classics for shoppers, with a calm courtyard away from the crowds.' },
  { name: 'Ratchaprasong Rooftop Grill', hood: 'Siam', address: 'Ratchadamri Road', lat: 13.7466, lng: 100.5395, cuisine: 'International', tags: ['Rooftop', 'Date night'], dishes: ['Wagyu sliders', 'Tuna tartare', 'Signature cocktails'], price: 4, rating: 4.6, count: 1800, hours: 'late', about: 'A rooftop grill above the Ratchaprasong crossing, best after dark.' },
  { name: 'Chula Soi Coffee', hood: 'Siam', address: 'Chula Soi 12', lat: 13.7385, lng: 100.532, cuisine: 'Café', tags: ['Café', 'Brunch'], dishes: ['Pour-over coffee', 'Basque cheesecake', 'Egg sandwich'], price: 1, rating: 4.4, count: 1450, hours: 'brunch', about: 'A quiet coffee shop in the Chulalongkorn university quarter, full of students and laptops.' },

  // Sukhumvit
  { name: 'Thong Lo Night Stalls', hood: 'Thonglor', address: 'Sukhumvit Soi 38', lat: 13.7235, lng: 100.5805, cuisine: 'Thai', tags: ['Street food'], dishes: ['Moo ping', 'Khao man gai', 'Mango sticky rice'], price: 1, rating: 4.3, count: 3400, hours: 'dinner', about: 'A covered night-market courtyard with a dozen street-food stalls under one roof.', capacity: 40 },
  { name: 'Sakura Counter', hood: 'Thonglor', address: 'Sukhumvit Soi 55', lat: 13.7312, lng: 100.5785, cuisine: 'Japanese', tags: ['Date night'], dishes: ['Omakase sushi', 'Chirashi bowl', 'Miso soup'], price: 4, rating: 4.8, count: 520, hours: 'dinner', about: 'A ten-seat sushi counter where the chef serves omakase one piece at a time.', capacity: 10 },
  { name: 'Pier 9 Oysters', hood: 'Asok', address: 'Sukhumvit Soi 21', lat: 13.7365, lng: 100.5605, cuisine: 'Seafood', tags: [], dishes: ['Fresh oysters', 'Tom yum goong', 'Steamed crab'], price: 3, rating: 4.4, count: 480, hours: 'dinner', about: 'Raw bar and seafood grill with a daily catch chalked up on the board.' },
  { name: 'Tonkotsu Alley', hood: 'Phrom Phong', address: 'Sukhumvit Soi 33', lat: 13.7298, lng: 100.5698, cuisine: 'Japanese', tags: ['Noodles'], dishes: ['Tonkotsu ramen', 'Gyoza', 'Chashu rice bowl'], price: 2, rating: 4.5, count: 2100, hours: 'lunchDinner', about: 'A slow-simmered, milky pork broth ramen shop with a short, focused menu.' },
  { name: 'Masala Lane', hood: 'Nana', address: 'Sukhumvit Soi 11', lat: 13.7410, lng: 100.5525, cuisine: 'Indian', tags: [], dishes: ['Butter chicken', 'Garlic naan', 'Lamb biryani'], price: 2, rating: 4.5, count: 1700, hours: 'lunchDinner', about: 'North Indian curries and tandoor breads in a warm, spice-scented dining room.' },
  { name: 'Slow Mornings', hood: 'Thonglor', address: 'Sukhumvit Soi 55', lat: 13.7295, lng: 100.5770, cuisine: 'Café', tags: ['Brunch', 'Café'], dishes: ['Eggs benedict', 'Sourdough toast', 'Flat white'], price: 2, rating: 4.5, count: 1600, hours: 'brunch', about: 'A sunny brunch café with strong coffee and an all-day egg menu.' },
  { name: 'Izakaya Hana', hood: 'Ekkamai', address: 'Sukhumvit Soi 63', lat: 13.7190, lng: 100.5855, cuisine: 'Japanese', tags: ['Late night'], dishes: ['Yakitori', 'Karaage', 'Highball'], price: 3, rating: 4.4, count: 860, hours: 'late', about: 'A lively Japanese pub for skewers, small plates and cold highballs after work.' },

  // Bang Na
  { name: 'Crab House Bang Na', hood: 'Bang Na', address: 'Bang Na-Trat Road', lat: 13.6685, lng: 100.6030, cuisine: 'Seafood', tags: ['Family'], dishes: ['Chilli crab', 'Garlic prawns', 'Steamed squid'], price: 2, rating: 4.1, count: 760, hours: 'dinner', about: 'A noisy, bib-and-bucket seafood hall that fills up with families at the weekend.', capacity: 50 },
  { name: 'Bangna Night Bazaar', hood: 'Bang Na', address: 'Bang Na-Trat Road Km 3', lat: 13.67, lng: 100.61, cuisine: 'Thai', tags: ['Street food', 'Family'], dishes: ['Moo ping', 'Pad thai', 'Mango sticky rice'], price: 1, rating: 4.3, count: 2600, hours: 'dinner', about: 'A covered food court with dozens of stalls and plenty of shared tables.', capacity: 40 },
  { name: 'Udomsuk Noodle Bar', hood: 'Bang Na', address: 'Sukhumvit Soi 103', lat: 13.678, lng: 100.609, cuisine: 'Noodles', tags: ['Street food'], dishes: ['Boat noodles', 'Crispy pork', 'Thai iced tea'], price: 1, rating: 4.4, count: 1400, hours: 'allDay', about: 'A busy noodle shop by the Udom Suk BTS station.' },
  { name: 'Bearing Brunch', hood: 'Bang Na', address: 'Sukhumvit Soi 107', lat: 13.662, lng: 100.605, cuisine: 'Café', tags: ['Brunch', 'Café'], dishes: ['Eggs benedict', 'Sourdough toast', 'Flat white'], price: 2, rating: 4.3, count: 820, hours: 'brunch', about: 'A sunny brunch spot near the Bearing BTS station.' },
  { name: 'Mega Grill House', hood: 'Bang Na', address: 'Bang Na-Trat Road Km 8', lat: 13.648, lng: 100.68, cuisine: 'Steakhouse', tags: ['Family'], dishes: ['Ribeye steak', 'BBQ ribs', 'Loaded fries'], price: 3, rating: 4.2, count: 950, hours: 'dinner', about: 'Charcoal-grilled steaks and ribs in a big dining hall, with room for large groups.', capacity: 50 },
  { name: 'Seoul Chicken Bangna', hood: 'Bang Na', address: 'Bang Na-Trat Road Km 4', lat: 13.669, lng: 100.615, cuisine: 'Korean', tags: ['Late night'], dishes: ['Korean fried chicken', 'Tteokbokki', 'Kimbap'], price: 1, rating: 4.3, count: 880, hours: 'late', about: 'Crispy double-fried chicken with a choice of sauces, and cold beer until late.' },

  // Everywhere else: one or two restaurants each.
  { name: 'Skyline 52', hood: 'Silom', address: 'Silom Road', lat: 13.7260, lng: 100.5300, cuisine: 'International', tags: ['Rooftop', 'Date night'], dishes: ['Wagyu sliders', 'Tuna tartare', 'Truffle fries'], price: 4, rating: 4.5, count: 2400, hours: 'late', about: 'A rooftop bar and grill with a view across the Bangkok skyline.' },
  { name: 'Krua Mae Sri', hood: 'Silom', address: 'Silom Soi 7', lat: 13.7262, lng: 100.5301, cuisine: 'Thai', tags: ['Family'], dishes: ['Green curry', 'Pad kra pao', 'Tom yum goong'], price: 2, rating: 4.5, count: 2300, hours: 'lunchDinner', about: 'Home-style central Thai cooking in a bright shophouse, popular with office lunch crowds.' },
  { name: 'Royal Palate', hood: 'Sathorn', address: 'Sathorn Soi 1', lat: 13.7219, lng: 100.5365, cuisine: 'Thai', tags: ['Date night'], dishes: ['Royal tasting menu', 'Crab green curry', 'Coconut ice cream'], price: 4, rating: 4.8, count: 780, hours: 'dinner', about: 'Refined Thai tasting menus inspired by palace cuisine, served in a quiet teak-lined dining room.', capacity: 20 },
  { name: 'Lanna Garden Lounge', hood: 'Chatuchak', address: 'Kamphaeng Phet Road', lat: 13.7985, lng: 100.5515, cuisine: 'Northern Thai', tags: ['Outdoor'], dishes: ['Gaeng hang lay', 'Nam ngiao', 'Sticky rice'], price: 2, rating: 4.4, count: 540, hours: 'lunchDinner', about: 'Northern Thai dishes served in a leafy garden, a few minutes from Chatuchak Park.' },
];

function seatingFor(tags: string[]): string[] {
  const seats = tags.filter((tag) => ['Riverside', 'Rooftop', 'Outdoor'].includes(tag));
  return [...seats, 'Indoor'];
}

function expand(brief: Brief): MockRestaurant {
  const tags = brief.tags ?? [];
  const hours = HOURS[brief.hours];

  return {
    name: brief.name,
    description: brief.about,
    address: brief.address,
    neighborhood: brief.hood,
    city: 'Bangkok',
    latitude: brief.lat,
    longitude: brief.lng,
    cuisine: brief.cuisine,
    tags,
    popularDishes: brief.dishes,
    seatingOptions: seatingFor(tags),
    priceRange: brief.price,
    rating: brief.rating,
    reviewCount: brief.count,
    ...hours,
    capacity: brief.capacity ?? 24,
    reviews: [],
  };
}

const seen = new Map<string, number>();

// Each restaurant gets a menu for its cuisine, and the first dish's photo as its cover.
function withMenu(restaurant: MockRestaurant): MockRestaurant {
  const turn = seen.get(restaurant.cuisine) ?? 0;
  seen.set(restaurant.cuisine, turn + 1);
  const menu = menuFor(restaurant.cuisine, restaurant.tags, turn);
  return { ...restaurant, menu, imageUrl: menu[0].imageUrl };
}

function withReviews(restaurant: MockRestaurant, index: number): MockRestaurant {
  if (restaurant.reviews.length) return restaurant;
  const { popularDishes, priceRange, rating } = restaurant;
  return { ...restaurant, reviews: reviewsFor(index, popularDishes, priceRange, rating) };
}

export const restaurants: MockRestaurant[] = [...detailed, ...briefs.map(expand)].map(withMenu).map(withReviews);

// Restaurants that were mock data once but are not any more: the first Lisbon set, and the Bangkok
// ones dropped when the data was refocused on Don Mueang, Bang Khen, Lak Si, Siam, Sukhumvit and
// Bang Na. The seed removes them (with their slots and reviews) unless someone has booked them,
// so no booking is left without details.
export const legacyRestaurantNames = [
  // Lisbon
  'Cantina 197', 'Taberna da Rua', 'Casa do Mar', 'Forno Velho', 'Pastéis & Co',
  // Dropped Bangkok restaurants
  'Larb & Lime', 'Khao Soi Corner', 'Southern Spice Kitchen',
  'Pad Thai Pavilion', 'Boat Noodle Alley', 'Bangkok Wok Hei',
  'Thonburi Riverside Grill', 'Massaman House', "Grandma's Table",
  'Wagyu Yakiniku Kai', 'Seoul Grill House', 'Kimchi Bunsik',
  'Golden Dragon Dim Sum', 'Peking Duck Pavilion', 'Tandoor Terrace',
  'Trattoria Sathorn', 'Napoli Slice', 'Maison Lumphini',
  'Olive & Fig', 'Prime & Ember', 'Hanoi Corner',
  'Beirut Kitchen', 'Casa Tacos', 'Burger Yard',
  'Green Leaf Kitchen', 'Library Coffee', 'Baan Kanom Pang',
  'Ice Cream Soi', 'Rim Fah Rooftop', 'Hop Garden',
  'Blue Soi Jazz',
];
