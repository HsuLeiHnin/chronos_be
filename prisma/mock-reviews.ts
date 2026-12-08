// Made-up sample reviews for the restaurants that don't have hand-written ones. They are built from
// each restaurant's dishes and price, and come out the same on every run.

import type { MockReview } from './mock-restaurants';

const AUTHORS = [
  'Ploy S.', 'James T.', 'Kanya W.', 'Aiko M.', 'Nattapong C.', 'Sara L.', 'Thiri A.', 'Marco V.',
  'Pim R.', 'David H.', 'Waraporn J.', 'Min Jun K.', 'Chanon P.', 'Emma D.', 'Su Myat N.', 'Ravi G.',
  'Fah B.', 'Lucas M.', 'Orn T.', 'Yuki S.', 'Bank K.', 'Nadia F.', 'Mint C.', 'Oliver P.',
];

type Line = (dish: string) => string;

// Five stars: praise for the food.
const GREAT: Line[] = [
  (d) => `We came for the ${d} and it did not disappoint. Friendly staff too.`,
  (d) => `Do not skip the ${d}. Easily the best thing we had all week.`,
  (d) => `Fresh, full of flavour and served quickly. Make sure you try the ${d}.`,
  (d) => `Our new favourite in the neighbourhood. We always order the ${d}.`,
  (d) => `Took my family here and everyone loved the ${d}. We will be back.`,
];

// Four stars: good, with one small complaint.
const GOOD: Line[] = [
  (d) => `Really good ${d}. It gets busy, so expect a short wait.`,
  (d) => `Tasty ${d} in a generous portion. Parking is a bit tight.`,
  (d) => `Nice place and kind service. The ${d} could use a little more punch.`,
  (d) => `Enjoyed the ${d}. The room is noisy at peak times, but worth a visit.`,
];

// Three stars.
const FAIR: Line[] = [
  (d) => `Nothing wrong with the ${d}, but service was slow when we visited.`,
  (d) => `Decent ${d}, though I expected a bit more from the ratings.`,
];

const CHEAP: Line[] = [
  (d) => `Great value. I keep coming back for the ${d}.`,
  (d) => `Cheap, quick and filling. I get the ${d} every time.`,
];

const PRICEY: Line[] = [
  (d) => `Not cheap, but the ${d} made it worth the price.`,
  (d) => `A good spot for a special occasion. We loved the ${d}.`,
];

// Dish names read as ordinary words mid-sentence, except the ones starting with a proper name.
const PROPER = ['BBQ', 'Korean', 'Thai', 'Basque', 'Sichuan', 'Margherita'];
const inSentence = (dish: string) =>
  PROPER.includes(dish.split(' ')[0]) ? dish : dish.charAt(0).toLowerCase() + dish.slice(1);

export function reviewsFor(index: number, dishes: string[], priceRange: number, rating: number): MockReview[] {
  // Star ratings that average close to the restaurant's own rating.
  const stars = rating >= 4.5 ? [5, 5, 4, 5] : rating >= 4.3 ? [5, 4, 5, 4] : [4, 5, 4, 3];
  const byPrice = priceRange >= 3 ? PRICEY : CHEAP;
  const used = new Set<Line>();

  return stars.map((star, i) => {
    // The third review talks about the price; the others go by their stars.
    const pool = i === 2 && star >= 4 ? byPrice : star === 5 ? GREAT : star === 4 ? GOOD : FAIR;
    let step = index + i;
    while (used.has(pool[step % pool.length])) step++;
    const line = pool[step % pool.length];
    used.add(line);

    return {
      author: AUTHORS[(index * 4 + i) % AUTHORS.length],
      rating: star,
      daysAgo: 4 + i * 17 + (index % 11),
      text: line(inSentence(dishes[i % dishes.length])),
    };
  });
}
