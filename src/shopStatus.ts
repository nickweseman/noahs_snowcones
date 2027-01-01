import { getBrowserStorage } from './storage';

export const SHOP_STATUS_STORAGE_KEY = 'noahs_snowcones_shop_status_v1';
export const MAX_CLOSED_MESSAGE_LENGTH = 140;

export const DEFAULT_CLOSED_MESSAGE = "Noah's Snowcone Stand is taking a cozy nap!";

export interface ShopStatus {
  isOpen: boolean;
  closedMessage: string;
}

export const DEFAULT_SHOP_STATUS: ShopStatus = {
  isOpen: false,
  closedMessage: DEFAULT_CLOSED_MESSAGE,
};

export const SLEEPY_DREAMS: readonly string[] = [
  "Zzz... dreaming of Tiger's Blood...",
  'Zzz... floating on a Cotton Candy cloud...',
  'Zzz... Pup Cup says night-night!',
  'Zzz... chilling the shaved ice for next time...',
  'Zzz... sweet Grape snowcone dreams!',
];

export function sanitizeClosedMessage(value: unknown): string {
  if (typeof value !== 'string') return DEFAULT_CLOSED_MESSAGE;
  const trimmed = value.trim().replace(/\s+/g, ' ').slice(0, MAX_CLOSED_MESSAGE_LENGTH);
  return trimmed || DEFAULT_CLOSED_MESSAGE;
}

export function normalizeShopStatus(raw: unknown): ShopStatus {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SHOP_STATUS };
  }
  const obj = raw as Record<string, unknown>;
  const isOpen = typeof obj.isOpen === 'boolean' ? obj.isOpen : DEFAULT_SHOP_STATUS.isOpen;
  const closedMessage = sanitizeClosedMessage(obj.closedMessage);
  return { isOpen, closedMessage };
}

export function loadShopStatus(
  storage: Pick<Storage, 'getItem'> | undefined = getBrowserStorage(),
): ShopStatus {
  if (!storage) return { ...DEFAULT_SHOP_STATUS };
  try {
    const raw = storage.getItem(SHOP_STATUS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SHOP_STATUS };
    return normalizeShopStatus(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SHOP_STATUS };
  }
}

export function saveShopStatus(
  status: ShopStatus,
  storage: Pick<Storage, 'setItem'> | undefined = getBrowserStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(SHOP_STATUS_STORAGE_KEY, JSON.stringify(normalizeShopStatus(status)));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function getNextSleepyDream(tapCount: number): string {
  const index = Math.abs(Math.floor(tapCount)) % SLEEPY_DREAMS.length;
  return SLEEPY_DREAMS[index];
}
