// Menu dishes and photos copied from the Fake Restaurant API (https://fakerestaurantapi.runasp.net),
// so the app does not depend on that API while running. Only the photos are loaded from its server.
// Prices were converted from rupees to rough Thai baht. The dishes are mostly Indian, so some
// cuisines (Japanese, Korean, Chinese, noodles) only get a few that come close.

// A type, not an interface, so Prisma accepts it as JSON.
export type MenuDish = {
  name: string;
  description: string;
  /** Thai baht. */
  price: number;
  imageUrl: string;
};

const IMAGES = 'https://fakerestaurantapi.runasp.net/images/';

const dish = (name: string, price: number, description: string, file: string): MenuDish => ({
  name,
  description,
  price,
  imageUrl: IMAGES + file,
});

const DISHES = {
  'Green Curry': dish('Green Curry', 160, 'Spicy Thai green curry made with coconut milk and vegetables.', 'green%20curry.jpg'),
  'Tom Yum Soup': dish('Tom Yum Soup', 100, 'Hot and sour Thai soup with shrimp and mushrooms.', 'tom%20yum%20soup.jpg'),
  'Mango Sticky Rice': dish('Mango Sticky Rice', 70, 'Sticky rice topped with fresh mango slices and coconut milk.', 'mago%20sticky%20rice.jpg'),
  'Seafood Platter': dish('Seafood Platter', 240, 'A selection of fresh seafood served with dipping sauce.', 'seafood-platter.jpg'),
  'Grilled Salmon': dish('Grilled Salmon', 280, 'Fresh salmon grilled to perfection, served with lemon butter sauce.', 'grilled%20salmon.jpg'),
  'Fish Curry': dish('Fish Curry', 140, 'Spicy fish curry cooked with traditional spices.', 'fish%20curry.jpg'),
  'Pizza Margherita': dish('Pizza Margherita', 160, 'Classic pizza topped with mozzarella, tomatoes, and fresh basil.', 'pizza%20margaritta.webp'),
  'Pasta Primavera': dish('Pasta Primavera', 140, 'Pasta with fresh vegetables in a light olive oil sauce.', 'Pasta-Primavera.jpg'),
  'Tiramisu': dish('Tiramisu', 140, 'Classic Italian dessert made with layers of coffee-soaked cake and mascarpone.', 'tiramisu.jpg'),
  'Coffee': dish('Coffee', 40, 'Freshly brewed coffee served hot.', 'coffee.jpg'),
  'Filter Coffee': dish('Filter Coffee', 40, 'Strong coffee brewed with a drip filter.', 'filter-coffee.jpg'),
  'Pineapple and Coconut Cake': dish('Pineapple and Coconut Cake', 70, 'Moist cake made with pineapple and coconut, topped with cream.', 'Pineapple-Coconut-cake.jpg'),
  'Baklava': dish('Baklava', 80, 'Sweet pastry made with layers of filo dough, honey, and nuts.', 'baklava.jpg'),
  'Raspberry Sorbet': dish('Raspberry Sorbet', 60, 'Tangy sorbet made with fresh raspberries.', 'raspberry-sorbet.webp'),
  'Mango Kulfi': dish('Mango Kulfi', 80, 'Frozen mango dessert flavored with saffron and cardamom.', 'Prawn-Masala.jpg'),
  'Butter Chicken': dish('Butter Chicken', 200, 'Creamy chicken cooked in a tomato-based sauce.', 'butter%20chicken.jpg'),
  'Chicken Biryani': dish('Chicken Biryani', 110, 'Aromatic basmati rice cooked with tender chicken and spices.', 'chickenn%20biryani.webp'),
  'Dal Makhani': dish('Dal Makhani', 120, 'Black lentils cooked with butter and cream.', 'Dal-Makhani.webp'),
  'Peshawari Naan': dish('Peshawari Naan', 60, 'Soft and fluffy naan stuffed with dry fruits and nuts.', 'Peshwari-naan.webp'),
  'Gulab Jamun': dish('Gulab Jamun', 60, 'Deep-fried dough balls soaked in sugary syrup.', 'Gulab-Jamun.jpg'),
  'Mutton Korma': dish('Mutton Korma', 170, 'Slow-cooked mutton in a rich, spiced curry.', 'mutton-korma.jpg'),
  'Samosa': dish('Samosa', 40, 'Fried pastry filled with spiced potatoes and peas.', 'samosa.webp'),
  'Chole Bhature': dish('Chole Bhature', 100, 'Deep-fried bread served with spicy chickpea curry.', 'chole%20batura.jpg'),
  'Vegetable Biryani': dish('Vegetable Biryani', 120, 'Aromatic rice cooked with fresh vegetables and spices.', 'vegetable%20biryani.jpg'),
  'Dosa': dish('Dosa', 70, 'Crispy rice crepes served with sambar and chutneys.', 'Dosa.jpg'),
  'Kebabs': dish('Kebabs', 110, 'Grilled chicken and mutton skewers marinated with spices.', 'kebabs.jpg'),
  'Truffle Mac & Cheese': dish('Truffle Mac & Cheese', 200, 'Macaroni in a creamy cheese sauce with truffle oil.', 'truffled-mac-cheese.webp'),
  'Toit Brew': dish('Toit Brew', 100, 'Signature beer brewed in-house, served fresh on tap.', 'toit.png'),
  'Mango Lassi': dish('Mango Lassi', 60, 'Sweet yogurt-based drink with fresh mango.', 'Mango-Lassi.jpg'),
};

type DishName = keyof typeof DISHES;

const THAI: DishName[] = ['Green Curry', 'Tom Yum Soup', 'Mango Sticky Rice', 'Fish Curry'];

const MENUS: Record<string, DishName[]> = {
  Thai: THAI,
  'Northern Thai': THAI,
  'Southern Thai': ['Fish Curry', 'Green Curry', 'Tom Yum Soup'],
  Isan: ['Kebabs', 'Tom Yum Soup', 'Mango Sticky Rice'],
  Noodles: ['Tom Yum Soup', 'Mango Sticky Rice'],
  Seafood: ['Seafood Platter', 'Grilled Salmon', 'Tom Yum Soup', 'Fish Curry'],
  Italian: ['Pizza Margherita', 'Pasta Primavera', 'Tiramisu'],
  Bakery: ['Pineapple and Coconut Cake', 'Baklava', 'Coffee'],
  'Café': ['Coffee', 'Pineapple and Coconut Cake', 'Tiramisu', 'Filter Coffee'],
  Dessert: ['Mango Sticky Rice', 'Mango Kulfi', 'Raspberry Sorbet'],
  Indian: ['Butter Chicken', 'Chicken Biryani', 'Dal Makhani', 'Peshawari Naan', 'Gulab Jamun'],
  Vegan: ['Green Curry', 'Vegetable Biryani', 'Dosa', 'Mango Sticky Rice'],
  Japanese: ['Grilled Salmon', 'Seafood Platter'],
  Korean: ['Kebabs'],
  Chinese: ['Seafood Platter', 'Tom Yum Soup'],
  Steakhouse: ['Kebabs', 'Grilled Salmon', 'Truffle Mac & Cheese'],
  Pub: ['Toit Brew', 'Truffle Mac & Cheese', 'Kebabs'],
  International: ['Truffle Mac & Cheese', 'Grilled Salmon', 'Raspberry Sorbet'],
};

const HALAL: DishName[] = ['Chicken Biryani', 'Mutton Korma', 'Samosa', 'Mango Lassi'];

/**
 * The menu for a restaurant. `turn` counts restaurants of the same cuisine and starts the menu at a
 * different dish each time, so their cover photos (the first dish) are not all the same.
 */
export function menuFor(cuisine: string, tags: string[], turn: number): MenuDish[] {
  const names = tags.includes('Halal') ? HALAL : (MENUS[cuisine] ?? THAI);
  const start = turn % names.length;
  return [...names.slice(start), ...names.slice(0, start)].map((name) => DISHES[name]);
}
