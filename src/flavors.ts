export const SNOWCONE_PRICE = 2;
export const HALF_AND_HALF_PRICE = 2.5;
export const PUP_CUP_PRICE = 1;
export const PUP_CUP_ID = 'pup-cup';

export interface Flavor {
  id: string;
  name: string;
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  textColor: string;
  isMystery?: boolean;
}

export const FLAVORS: readonly Flavor[] = [
  {
    id: 'grape',
    name: 'Grape',
    tagline: 'Sweet purple blast!',
    primaryColor: '#8b5cf6',
    secondaryColor: '#6d28d9',
    accentColor: '#ddd6fe',
    textColor: '#ffffff',
  },
  {
    id: 'tigers-blood',
    name: "Tiger's Blood",
    tagline: 'Watermelon & strawberry with a hint of coconut!',
    primaryColor: '#ef4444',
    secondaryColor: '#f43f5e',
    accentColor: '#fecdd3',
    textColor: '#ffffff',
  },
  {
    id: 'lemon-lime',
    name: 'Lemon Lime',
    tagline: 'Zesty green & yellow!',
    primaryColor: '#84cc16',
    secondaryColor: '#facc15',
    accentColor: '#ecfccb',
    textColor: '#1a2e05',
  },
  {
    id: 'cotton-candy',
    name: 'Cotton Candy',
    tagline: 'Sweet fluffy pink cloud!',
    primaryColor: '#f472b6',
    secondaryColor: '#ec4899',
    accentColor: '#fce7f3',
    textColor: '#ffffff',
  },
  {
    id: 'byo',
    name: 'Bring Your Own',
    tagline: 'Bring your own drink (Coke, Diet Coke, etc.)!',
    primaryColor: '#d97706',
    secondaryColor: '#92400e',
    accentColor: '#fef3c7',
    textColor: '#ffffff',
  },
] as const;

export const PUP_CUP: Flavor = {
  id: PUP_CUP_ID,
  name: 'Pup Cup',
  tagline: '',
  primaryColor: '#f59e0b',
  secondaryColor: '#d97706',
  accentColor: '#fef3c7',
  textColor: '#ffffff',
};

export const ALL_PREP_ITEMS: readonly Flavor[] = [...FLAVORS, PUP_CUP] as const;

export function isPupCup(flavorId: string): boolean {
  return flavorId === PUP_CUP_ID;
}

export function getFlavorById(id: string): Flavor {
  if (id === PUP_CUP_ID) return PUP_CUP;
  return FLAVORS.find((f) => f.id === id) ?? FLAVORS[0];
}
