import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CLOSED_MESSAGE,
  DEFAULT_SHOP_STATUS,
  MAX_CLOSED_MESSAGE_LENGTH,
  SHOP_STATUS_STORAGE_KEY,
  SLEEPY_DREAMS,
  getNextSleepyDream,
  loadShopStatus,
  normalizeShopStatus,
  sanitizeClosedMessage,
  saveShopStatus,
} from '../src/shopStatus';

describe('shop closed/open status', () => {
  it('defaults to closed with a cozy default message', () => {
    expect(DEFAULT_SHOP_STATUS).toEqual({
      isOpen: false,
      closedMessage: DEFAULT_CLOSED_MESSAGE,
    });
    expect(normalizeShopStatus(null)).toEqual(DEFAULT_SHOP_STATUS);
    expect(normalizeShopStatus({})).toEqual(DEFAULT_SHOP_STATUS);
  });

  it('sanitizes whitespace, blanks, and overly long closed messages', () => {
    expect(sanitizeClosedMessage('   ')).toBe(DEFAULT_CLOSED_MESSAGE);
    expect(sanitizeClosedMessage('  Back   next   Saturday!  ')).toBe('Back next Saturday!');
    const longText = 'A'.repeat(MAX_CLOSED_MESSAGE_LENGTH + 40);
    expect(sanitizeClosedMessage(longText)).toHaveLength(MAX_CLOSED_MESSAGE_LENGTH);
  });

  it('persists and reloads open/closed status cleanly', () => {
    const map = new Map<string, string>();
    const storage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
    };

    expect(loadShopStatus(storage)).toEqual(DEFAULT_SHOP_STATUS);

    saveShopStatus({ isOpen: true, closedMessage: 'See you soon!' }, storage);
    expect(map.has(SHOP_STATUS_STORAGE_KEY)).toBe(true);
    expect(loadShopStatus(storage)).toEqual({
      isOpen: true,
      closedMessage: 'See you soon!',
    });

    // Corrupted JSON falls back safely to default closed state
    map.set(SHOP_STATUS_STORAGE_KEY, '{bad-json');
    expect(loadShopStatus(storage)).toEqual(DEFAULT_SHOP_STATUS);
  });

  it('cycles through sleepy snowcone dreams on taps', () => {
    expect(getNextSleepyDream(0)).toBe(SLEEPY_DREAMS[0]);
    expect(getNextSleepyDream(1)).toBe(SLEEPY_DREAMS[1]);
    expect(getNextSleepyDream(SLEEPY_DREAMS.length)).toBe(SLEEPY_DREAMS[0]);
  });
});
