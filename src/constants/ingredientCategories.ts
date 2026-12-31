import basicSpices from '@/assets/images/ingredients/basic-spices.webp';
import commonVegetables from '@/assets/images/ingredients/common-vegetables.webp';
import dalsPulses from '@/assets/images/ingredients/dals-pulses.webp';
import leafyVegetables from '@/assets/images/ingredients/leafy-vegetables.webp';
import liquidDairy from '@/assets/images/ingredients/liquid-dairy.webp';
import otherEssentials from '@/assets/images/ingredients/other-essentials.webp';
import riceGrains from '@/assets/images/ingredients/rice-grains.webp';

export interface IngredientCategory {
  id: string;
  name: string;
  image: string;
  items: string[];
}

/** Onion and garlic must never appear here, in the lists or in the photos. */
export const INGREDIENT_CATEGORIES: IngredientCategory[] = [
  { id: 'rice-grains', name: 'Rice & Grains', image: riceGrains, items: ['Rice', 'Atta', 'Maida', 'Rava', 'Besan'] },
  { id: 'dals-pulses', name: 'Dals & Pulses', image: dalsPulses, items: ['Toor Dal', 'Moong Dal', 'Chana Dal', 'Urad Dal'] },
  { id: 'liquid-dairy', name: 'Liquid & Dairy Items', image: liquidDairy, items: ['Oil', 'Ghee', 'Milk', 'Curd'] },
  {
    id: 'common-vegetables',
    name: 'Common Vegetables',
    image: commonVegetables,
    items: ['Potato', 'Tomato', 'Carrot', 'Beans', 'Green Peas', 'Ginger', 'Green Chilli'],
  },
  { id: 'leafy-vegetables', name: 'Leafy Vegetables', image: leafyVegetables, items: ['Coriander Leaves', 'Curry Leaves', 'Spinach', 'Mint'] },
  {
    id: 'basic-spices',
    name: 'Basic Spices',
    image: basicSpices,
    items: ['Salt', 'Turmeric', 'Jeera', 'Mustard Seeds', 'Hing', 'Chilli Powder'],
  },
  { id: 'other-essentials', name: 'Other Essentials', image: otherEssentials, items: ['Sugar', 'Jaggery', 'Coconut', 'Peanuts'] },
];
