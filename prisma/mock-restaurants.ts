// Mock restaurants for Bangkok. All names are invented, and coordinates are
// approximate points inside each neighbourhood (used for the "near me" search).
//
// The first five are written out in full, with sample reviews. The rest are
// described briefly and expanded by `expand()`; they have no reviews, because
// reviews are not used by the app yet. Each restaurant has two bookable slots a
// day to keep the database small.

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
  // Thai
  { name: 'Krua Mae Sri', hood: 'Silom', address: 'Silom Soi 7', lat: 13.7262, lng: 100.5301, cuisine: 'Thai', tags: ['Family'], dishes: ['Green curry', 'Pad kra pao', 'Tom yum goong'], price: 2, rating: 4.5, count: 2300, hours: 'lunchDinner', about: 'Home-style central Thai cooking in a bright shophouse, popular with office lunch crowds.' },
  { name: 'Larb & Lime', hood: 'Ratchathewi', address: 'Phetchaburi Soi 15', lat: 13.7608, lng: 100.5352, cuisine: 'Isan', tags: ['Street food'], dishes: ['Larb moo', 'Som tam', 'Grilled pork neck'], price: 1, rating: 4.4, count: 1800, hours: 'lunchDinner', about: 'Fiery northeastern Thai food: sharp salads, charcoal-grilled meats and sticky rice.' },
  { name: 'Khao Soi Corner', hood: 'Phra Khanong', address: 'Sukhumvit Soi 71', lat: 13.7155, lng: 100.5925, cuisine: 'Northern Thai', tags: [], dishes: ['Khao soi', 'Sai ua sausage', 'Nam prik ong'], price: 1, rating: 4.6, count: 1400, hours: 'lunchDinner', about: 'A small Chiang Mai-style kitchen built around a rich, creamy coconut curry noodle soup.' },
  { name: 'Southern Spice Kitchen', hood: 'Sathorn', address: 'Sathorn Soi 12', lat: 13.7210, lng: 100.5265, cuisine: 'Southern Thai', tags: [], dishes: ['Gaeng som', 'Khua kling', 'Roti with curry'], price: 2, rating: 4.3, count: 620, hours: 'dinner', about: 'Bold, turmeric-heavy dishes from southern Thailand, with a proper amount of heat.' },
  { name: 'Royal Palate', hood: 'Sathorn', address: 'Sathorn Soi 1', lat: 13.7219, lng: 100.5365, cuisine: 'Thai', tags: ['Date night'], dishes: ['Royal tasting menu', 'Crab green curry', 'Coconut ice cream'], price: 4, rating: 4.8, count: 780, hours: 'dinner', about: 'Refined Thai tasting menus inspired by palace cuisine, served in a quiet teak-lined dining room.', capacity: 20 },
  { name: 'Pad Thai Pavilion', hood: 'Old Town', address: 'Tanao Road', lat: 13.7525, lng: 100.5000, cuisine: 'Thai', tags: ['Street food'], dishes: ['Pad thai', 'Hoi tod', 'Thai iced tea'], price: 1, rating: 4.2, count: 3100, hours: 'allDay', about: 'Wok-fried noodles and crispy mussel pancakes a short walk from the Grand Palace.' },
  { name: 'Boat Noodle Alley', hood: 'Victory Monument', address: 'Phahonyothin Soi 1', lat: 13.7650, lng: 100.5385, cuisine: 'Noodles', tags: ['Street food'], dishes: ['Boat noodles', 'Crispy pork', 'Thai milk tea'], price: 1, rating: 4.4, count: 2700, hours: 'allDay', about: 'Tiny bowls of dark, herbal pork noodle soup, ordered by the dozen.' },
  { name: 'Sticky & Sweet', hood: 'Siam', address: 'Rama I Soi 3', lat: 13.7448, lng: 100.5309, cuisine: 'Dessert', tags: ['Café'], dishes: ['Mango sticky rice', 'Coconut ice cream', 'Bua loy'], price: 1, rating: 4.5, count: 1900, hours: 'brunch', about: 'A dessert café devoted to Thai sweets, from mango sticky rice to warm coconut dumplings.' },
  { name: 'Lanna Garden Lounge', hood: 'Chatuchak', address: 'Kamphaeng Phet Road', lat: 13.7985, lng: 100.5515, cuisine: 'Northern Thai', tags: ['Outdoor'], dishes: ['Gaeng hang lay', 'Nam ngiao', 'Sticky rice'], price: 2, rating: 4.4, count: 540, hours: 'lunchDinner', about: 'Northern Thai dishes served in a leafy garden, a few minutes from Chatuchak Park.' },
  { name: 'Bangkok Wok Hei', hood: 'Hua Lamphong', address: 'Rama IV Road', lat: 13.7375, lng: 100.5178, cuisine: 'Chinese', tags: [], dishes: ['Wok-fried morning glory', 'Crab fried rice', 'Roast duck noodles'], price: 2, rating: 4.3, count: 900, hours: 'dinner', about: 'Thai-Chinese wok cooking over roaring flames, loud, fast and full of smoky flavour.' },
  { name: 'Thonburi Riverside Grill', hood: 'Thonburi', address: 'Wongwian Yai Road', lat: 13.7220, lng: 100.4975, cuisine: 'Thai', tags: ['Riverside'], dishes: ['Grilled snakehead fish', 'Papaya salad', 'Tiger prawns'], price: 3, rating: 4.5, count: 650, hours: 'dinner', about: 'Charcoal-grilled river fish and prawns on a wooden deck over the water.' },
  { name: 'Massaman House', hood: 'Bang Rak', address: 'Charoen Krung Soi 36', lat: 13.7300, lng: 100.5160, cuisine: 'Thai', tags: ['Halal'], dishes: ['Massaman beef', 'Roti', 'Chicken biryani'], price: 1, rating: 4.5, count: 1100, hours: 'lunchDinner', about: 'Halal Thai-Muslim cooking with slow-simmered curries and fresh roti.' },
  { name: "Grandma's Table", hood: 'Lat Phrao', address: 'Lat Phrao Soi 64', lat: 13.8040, lng: 100.5660, cuisine: 'Thai', tags: ['Family'], dishes: ['Pad thai', 'Fried chicken', 'Mango sticky rice'], price: 2, rating: 4.3, count: 1450, hours: 'lunchDinner', about: 'Big shared plates and set menus, with high chairs and plenty of room for the whole family.', capacity: 40 },
  { name: 'Thong Lo Night Stalls', hood: 'Thonglor', address: 'Sukhumvit Soi 38', lat: 13.7235, lng: 100.5805, cuisine: 'Thai', tags: ['Street food'], dishes: ['Moo ping', 'Khao man gai', 'Mango sticky rice'], price: 1, rating: 4.3, count: 3400, hours: 'dinner', about: 'A covered night-market courtyard with a dozen street-food stalls under one roof.', capacity: 40 },

  // Seafood
  { name: 'Pier 9 Oysters', hood: 'Asok', address: 'Sukhumvit Soi 21', lat: 13.7365, lng: 100.5605, cuisine: 'Seafood', tags: [], dishes: ['Fresh oysters', 'Tom yum goong', 'Steamed crab'], price: 3, rating: 4.4, count: 480, hours: 'dinner', about: 'Raw bar and seafood grill with a daily catch chalked up on the board.' },
  { name: 'Crab House Bang Na', hood: 'Bang Na', address: 'Bang Na-Trat Road', lat: 13.6685, lng: 100.6030, cuisine: 'Seafood', tags: ['Family'], dishes: ['Chilli crab', 'Garlic prawns', 'Steamed squid'], price: 2, rating: 4.1, count: 760, hours: 'dinner', about: 'A noisy, bib-and-bucket seafood hall that fills up with families at the weekend.', capacity: 50 },

  // Japanese
  { name: 'Sakura Counter', hood: 'Thonglor', address: 'Sukhumvit Soi 55', lat: 13.7312, lng: 100.5785, cuisine: 'Japanese', tags: ['Date night'], dishes: ['Omakase sushi', 'Chirashi bowl', 'Miso soup'], price: 4, rating: 4.8, count: 520, hours: 'dinner', about: 'A ten-seat sushi counter where the chef serves omakase one piece at a time.', capacity: 10 },
  { name: 'Tonkotsu Alley', hood: 'Phrom Phong', address: 'Sukhumvit Soi 33', lat: 13.7298, lng: 100.5698, cuisine: 'Japanese', tags: ['Noodles'], dishes: ['Tonkotsu ramen', 'Gyoza', 'Chashu rice bowl'], price: 2, rating: 4.5, count: 2100, hours: 'lunchDinner', about: 'A slow-simmered, milky pork broth ramen shop with a short, focused menu.' },
  { name: 'Izakaya Hana', hood: 'Ekkamai', address: 'Sukhumvit Soi 63', lat: 13.7190, lng: 100.5855, cuisine: 'Japanese', tags: ['Late night'], dishes: ['Yakitori', 'Karaage', 'Highball'], price: 3, rating: 4.4, count: 860, hours: 'late', about: 'A lively Japanese pub for skewers, small plates and cold highballs after work.' },
  { name: 'Matcha & Mochi', hood: 'Siam', address: 'Rama I Soi 2', lat: 13.7440, lng: 100.5330, cuisine: 'Café', tags: ['Café'], dishes: ['Matcha latte', 'Fresh mochi', 'Dorayaki'], price: 1, rating: 4.3, count: 1500, hours: 'brunch', about: 'A calm tea room for ceremonial matcha and handmade Japanese sweets.' },
  { name: 'Wagyu Yakiniku Kai', hood: 'Phrom Phong', address: 'Sukhumvit Soi 24', lat: 13.7310, lng: 100.5690, cuisine: 'Japanese', tags: ['Date night'], dishes: ['Wagyu platter', 'Beef tongue', 'Garlic rice'], price: 4, rating: 4.7, count: 880, hours: 'dinner', about: 'Grill premium wagyu at your own table, with a long list of sakes to match.' },

  // Korean
  { name: 'Seoul Grill House', hood: 'Phrom Phong', address: 'Sukhumvit Soi 26', lat: 13.7280, lng: 100.5690, cuisine: 'Korean', tags: [], dishes: ['Samgyeopsal', 'Kimchi stew', 'Bibimbap'], price: 3, rating: 4.4, count: 1100, hours: 'dinner', about: 'Korean barbecue with tabletop grills, endless banchan and a soju list.' },
  { name: 'Kimchi Bunsik', hood: 'On Nut', address: 'Sukhumvit Soi 77', lat: 13.7062, lng: 100.6012, cuisine: 'Korean', tags: ['Street food'], dishes: ['Tteokbokki', 'Kimbap', 'Korean corn dog'], price: 1, rating: 4.2, count: 700, hours: 'lunchDinner', about: 'Cheap and cheerful Korean snack-bar food, in the style of a Seoul street stall.' },

  // Chinese
  { name: 'Golden Dragon Dim Sum', hood: 'Yaowarat', address: 'Ratchawong Road', lat: 13.7405, lng: 100.5085, cuisine: 'Chinese', tags: ['Family'], dishes: ['Har gow', 'Siu mai', 'Char siu bao'], price: 2, rating: 4.5, count: 1300, hours: 'brunch', about: 'Trolleys of steamed dumplings and buns in a Chinatown banquet hall.', capacity: 40 },
  { name: 'Peking Duck Pavilion', hood: 'Huai Khwang', address: 'Pracha Songkhro Road', lat: 13.7775, lng: 100.5740, cuisine: 'Chinese', tags: [], dishes: ['Peking duck', 'Hand-pulled noodles', 'Mapo tofu'], price: 3, rating: 4.4, count: 640, hours: 'dinner', about: 'Duck carved at the table, plus northern Chinese noodles and Sichuan favourites.' },

  // Indian
  { name: 'Masala Lane', hood: 'Nana', address: 'Sukhumvit Soi 11', lat: 13.7410, lng: 100.5525, cuisine: 'Indian', tags: [], dishes: ['Butter chicken', 'Garlic naan', 'Lamb biryani'], price: 2, rating: 4.5, count: 1700, hours: 'lunchDinner', about: 'North Indian curries and tandoor breads in a warm, spice-scented dining room.' },
  { name: 'Tandoor Terrace', hood: 'Pahurat', address: 'Chakkraphet Road', lat: 13.7435, lng: 100.5010, cuisine: 'Indian', tags: ['Vegetarian'], dishes: ['Tandoori chicken', 'Paneer tikka', 'Masala dosa'], price: 2, rating: 4.3, count: 800, hours: 'dinner', about: 'A family-run kitchen in Bangkok’s Little India, with a large vegetarian menu.' },

  // European
  { name: 'Trattoria Sathorn', hood: 'Sathorn', address: 'Sathorn Soi 8', lat: 13.7230, lng: 100.5275, cuisine: 'Italian', tags: [], dishes: ['Handmade tagliatelle', 'Mushroom risotto', 'Panna cotta'], price: 3, rating: 4.5, count: 540, hours: 'dinner', about: 'Regional Italian cooking from a small, candle-lit dining room.' },
  { name: 'Napoli Slice', hood: 'Thonglor', address: 'Sukhumvit Soi 53', lat: 13.7260, lng: 100.5790, cuisine: 'Italian', tags: ['Pizza'], dishes: ['Pizza napoletana', 'Burrata', 'Tiramisu'], price: 2, rating: 4.3, count: 760, hours: 'lunchDinner', about: 'Wood-fired Neapolitan pizza with a soft, charred crust and simple toppings.' },
  { name: 'Maison Lumphini', hood: 'Lumphini', address: 'Wireless Road', lat: 13.7340, lng: 100.5470, cuisine: 'French', tags: ['Date night'], dishes: ['Duck confit', 'French onion soup', 'Crème brûlée'], price: 4, rating: 4.6, count: 410, hours: 'dinner', about: 'A classic French bistro with white tablecloths and a long wine list.', capacity: 24 },
  { name: 'Olive & Fig', hood: 'Ploenchit', address: 'Ploenchit Road', lat: 13.7430, lng: 100.5465, cuisine: 'Mediterranean', tags: [], dishes: ['Greek salad', 'Lamb kofta', 'Baklava'], price: 3, rating: 4.3, count: 430, hours: 'lunchDinner', about: 'Light Mediterranean plates for sharing, with grilled meats and fresh mezze.' },
  { name: 'Prime & Ember', hood: 'Asok', address: 'Sukhumvit Soi 23', lat: 13.7390, lng: 100.5610, cuisine: 'Steakhouse', tags: ['Date night'], dishes: ['Dry-aged ribeye', 'Truffle fries', 'Sticky toffee pudding'], price: 4, rating: 4.6, count: 450, hours: 'dinner', about: 'Dry-aged steaks cooked over charcoal, with a classic American-style menu.' },

  // Other cuisines
  { name: 'Hanoi Corner', hood: 'Ari', address: 'Phahonyothin Soi 7', lat: 13.7810, lng: 100.5428, cuisine: 'Vietnamese', tags: [], dishes: ['Pho', 'Banh mi', 'Fresh spring rolls'], price: 1, rating: 4.3, count: 950, hours: 'lunchDinner', about: 'Northern Vietnamese noodle soups and crisp baguette sandwiches.' },
  { name: 'Beirut Kitchen', hood: 'Nana', address: 'Sukhumvit Soi 3/1', lat: 13.7415, lng: 100.5545, cuisine: 'Middle Eastern', tags: ['Halal'], dishes: ['Hummus', 'Chicken shawarma', 'Falafel'], price: 2, rating: 4.4, count: 1050, hours: 'lunchDinner', about: 'Levantine mezze and grills in Bangkok’s Arab quarter.' },
  { name: 'Casa Tacos', hood: 'Thonglor', address: 'Sukhumvit Soi 49', lat: 13.7340, lng: 100.5790, cuisine: 'Mexican', tags: ['Late night'], dishes: ['Tacos al pastor', 'Guacamole', 'Churros'], price: 2, rating: 4.2, count: 690, hours: 'late', about: 'Tacos, margaritas and loud music until late.' },
  { name: 'Burger Yard', hood: 'Saphan Khwai', address: 'Phahonyothin Soi 5', lat: 13.7935, lng: 100.5495, cuisine: 'Burgers', tags: ['Family'], dishes: ['Smash burger', 'Loaded fries', 'Chocolate milkshake'], price: 2, rating: 4.1, count: 1250, hours: 'allDay', about: 'Smashed-patty burgers and thick shakes, with a big shaded patio.' },
  { name: 'Green Leaf Kitchen', hood: 'Rama 9', address: 'Rama IX Road', lat: 13.7570, lng: 100.5650, cuisine: 'Vegan', tags: ['Vegan', 'Vegetarian'], dishes: ['Jackfruit larb', 'Vegan green curry', 'Banana blossom salad'], price: 2, rating: 4.6, count: 630, hours: 'lunchDinner', about: 'Plant-based Thai cooking that does not miss the meat.' },

  // Cafés and bakeries
  { name: 'Slow Mornings', hood: 'Thonglor', address: 'Sukhumvit Soi 55', lat: 13.7295, lng: 100.5770, cuisine: 'Café', tags: ['Brunch', 'Café'], dishes: ['Eggs benedict', 'Sourdough toast', 'Flat white'], price: 2, rating: 4.5, count: 1600, hours: 'brunch', about: 'A sunny brunch café with strong coffee and an all-day egg menu.' },
  { name: 'Library Coffee', hood: 'Phaya Thai', address: 'Phaya Thai Road', lat: 13.7560, lng: 100.5345, cuisine: 'Café', tags: ['Café'], dishes: ['Pour-over coffee', 'Butter croissant', 'Basque cheesecake'], price: 1, rating: 4.4, count: 1200, hours: 'brunch', about: 'A quiet, book-lined coffee shop for laptops and long conversations.' },
  { name: 'Baan Kanom Pang', hood: 'Old Town', address: 'Phra Athit Road', lat: 13.7570, lng: 100.5000, cuisine: 'Bakery', tags: ['Breakfast', 'Café'], dishes: ['Pandan bun', 'Coconut bread', 'Thai tea'], price: 1, rating: 4.3, count: 800, hours: 'brunch', about: 'A riverside neighbourhood bakery with warm buns straight from the oven.' },
  { name: 'Ice Cream Soi', hood: 'Sam Yan', address: 'Rama IV Soi 5', lat: 13.7320, lng: 100.5290, cuisine: 'Dessert', tags: ['Café', 'Family'], dishes: ['Coconut gelato', 'Thai tea ice cream', 'Bubble waffle'], price: 1, rating: 4.2, count: 900, hours: 'brunch', about: 'Handmade gelato in Thai flavours, popular after a trip to the night market.' },

  // Bars, rooftops and nightlife
  { name: 'Skyline 52', hood: 'Silom', address: 'Silom Road', lat: 13.7260, lng: 100.5300, cuisine: 'International', tags: ['Rooftop', 'Date night'], dishes: ['Wagyu sliders', 'Tuna tartare', 'Truffle fries'], price: 4, rating: 4.5, count: 2400, hours: 'late', about: 'A rooftop bar and grill with a view across the Bangkok skyline.' },
  { name: 'Rim Fah Rooftop', hood: 'Bang Rak', address: 'Charoen Krung Road', lat: 13.7200, lng: 100.5135, cuisine: 'International', tags: ['Rooftop', 'Riverside'], dishes: ['Chicken satay', 'Oysters', 'Signature cocktails'], price: 4, rating: 4.4, count: 1900, hours: 'late', about: 'Cocktails and small plates on a riverside rooftop, best at sunset.' },
  { name: 'Hop Garden', hood: 'Ekkamai', address: 'Ekkamai Soi 10', lat: 13.7200, lng: 100.5880, cuisine: 'Pub', tags: ['Craft beer', 'Outdoor'], dishes: ['Craft beer flight', 'Fish and chips', 'Chicken wings'], price: 2, rating: 4.2, count: 580, hours: 'late', about: 'A beer garden with a rotating list of local craft brews and pub food.' },
  { name: 'Blue Soi Jazz', hood: 'Victory Monument', address: 'Phayathai Soi 3', lat: 13.7658, lng: 100.5382, cuisine: 'Bar', tags: ['Live music', 'Late night'], dishes: ['Tapas platter', 'Truffle pasta', 'Whisky sour'], price: 3, rating: 4.4, count: 520, hours: 'late', about: 'Live jazz every night in a dimly lit, low-ceilinged room.' },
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

export const restaurants: MockRestaurant[] = [...detailed, ...briefs.map(expand)];

// The earlier Lisbon mock restaurants. The seed removes them (with their slots
// and reviews) unless someone has booked them, so no booking is left without details.
export const legacyRestaurantNames = ['Cantina 197', 'Taberna da Rua', 'Casa do Mar', 'Forno Velho', 'Pastéis & Co'];
