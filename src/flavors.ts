export const SNOWCONE_PRICE = 2;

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
    tagline: 'Wild berry & coconut!',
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
    id: 'mystery',
    name: '????',
    tagline: 'Secret flavor coming soon!',
    primaryColor: '#ec4899',
    secondaryColor: '#06b6d4',
    accentColor: '#fef08a',
    textColor: '#ffffff',
    isMystery: true,
  },
] as const;

export function getFlavorById(id: string): Flavor {
  return FLAVORS.find((f) => f.id === id) ?? FLAVORS[0];
}
