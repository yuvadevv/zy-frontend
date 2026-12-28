import { FoodCategory } from '../types';

export const FOOD_CATEGORIES: FoodCategory[] = [
  {
    id: 'all',
    label: 'All Items',
    image: '/images/food/chopsticks_cover.webp',
  },
  {
    id: 'combos',
    label: 'Combos',
    image: '/images/food/combo_chicken_fried_rice_coke.webp',
  },
  {
    id: 'biryani',
    label: 'Biryani',
    image: '/images/food/chicken_dum_biryani.webp',
  },
  {
    id: 'fried-rice',
    label: 'Fried Rice',
    image: '/images/food/chicken_fried_rice.webp',
  },
  {
    id: 'noodles',
    label: 'Noodles',
    image: '/images/food/chicken_noodles.webp',
  },
  {
    id: 'starters',
    label: 'Starters & Manchurian',
    image: '/images/food/chicken_65.webp',
  },
  {
    id: 'pizza',
    label: 'Pizza',
    image: '/images/food/pizza_margherita.webp',
  },
  {
    id: 'sides',
    label: 'Sides & Drinks',
    image: '/images/food/garlic_bread.webp',
  },
];

export const VENDORS_CONFIG = {
  CHOPSTICKS: {
    id: 'vendor_canteen_stall',
    name: 'CHOPSTICKS',
    shortName: 'CHOPSTICKS',
    counterLocation: 'Chopsticks Counter (Main Food Court)',
    badgeText: 'CHOPSTICKS',
    pickupInstructions: 'Pick up at the Chopsticks Counter in the Main Food Court. Present your pickup token.',
    coverImage: '/images/food/chopsticks_cover.webp',
    description: 'Fast food & authentic biryanis, fried rice, noodles and sizzling starters.'
  },
  // Backwards compatible aliases
  CANTEEN_STALL: {
    id: 'vendor_canteen_stall',
    name: 'CHOPSTICKS',
    shortName: 'CHOPSTICKS',
    counterLocation: 'Chopsticks Counter (Main Food Court)',
    badgeText: 'CHOPSTICKS',
    pickupInstructions: 'Pick up at the Chopsticks Counter in the Main Food Court. Present your pickup token.',
  },
} as const;
