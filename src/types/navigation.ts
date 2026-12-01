import { GarmentCategory, HalcyColourId } from '../data/halcyCatalog';

export type PageView =
  | { name: 'home' }
  | {
      name: 'shop';
      gender?: 'All' | 'Men';
      category?: GarmentCategory | 'All';
      colour?: HalcyColourId | 'all';
      onlyBestsellers?: boolean;
      heading?: string;
      subheading?: string;
    }
  | { name: 'product'; productId: string; colourId?: HalcyColourId }
  | { name: 'about'; section?: string }
  | { name: 'help'; section?: string }
  | { name: 'privacy' }
  | { name: 'terms' }
  | { name: 'admin' };

export interface CartItem {
  productId: string;
  colourId: HalcyColourId;
  size: string;
  quantity: number;
}
