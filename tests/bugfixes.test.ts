import { describe, expect, it } from 'vitest';
import { rowToOrder } from '../functions/api/_db';
import { MAX_ITEM_QUANTITY, addToCart, updateQuantity } from '../src/cart';
import { buildOrder, formatOrderTime, hasCustomerName, loadOrders, maskCardDisplay } from '../src/orders';
import { createSyncGuard } from '../src/syncGuard';
import { loadTheme } from '../src/theme';

const BLANK_CARD = { cardName: '', cardNumber: '', expiry: '', cvv: '' };

describe('card display masking', () => {
  it('keeps only the last 4 digits and leaves short or silly input alone', () => {
    expect(maskCardDisplay('1234 5678 9012 3456')).toBe('•••• 3456');
    expect(maskCardDisplay('•••• 3456')).toBe('•••• 3456');
    expect(maskCardDisplay('banana')).toBe('banana');
    expect(maskCardDisplay('')).toBe('');
    const order = buildOrder(addToCart([], 'grape'), 'Alex', {
      ...BLANK_CARD,
      cardNumber: '1234-5678-9012-3456',
    });
    expect(order.cardDisplay).toBe('•••• 3456');
  });

  it('masks full numbers already saved in the database when reading them', () => {
    const order = rowToOrder({
      id: 'a',
      order_number: 'SNOW-1',
      customer_name: 'Alex',
      items_json: '[]',
      total_cones: 0,
      total_dollars: 0,
      coupon_code: null,
      card_display: '1234 5678 9012 3456',
      status: 'pending',
      created_at: '2026-12-30T20:00:00.000Z',
    });
    expect(order.cardDisplay).toBe('•••• 3456');
  });
});

describe('required customer name', () => {
  it('rejects blank or whitespace-only names', () => {
    expect(hasCustomerName('')).toBe(false);
    expect(hasCustomerName('   ')).toBe(false);
    expect(hasCustomerName(' Sam ')).toBe(true);
  });
});

describe('cart quantity limit', () => {
  it('never exceeds the per-line limit the orders API enforces', () => {
    let cart = addToCart([], 'grape', 150);
    expect(cart[0].quantity).toBe(MAX_ITEM_QUANTITY);
    cart = addToCart(cart, 'grape', 5);
    cart = updateQuantity(cart, 'grape', 1);
    expect(cart[0].quantity).toBe(MAX_ITEM_QUANTITY);
  });
});

describe('order time', () => {
  it('shows the date only for orders from another day', () => {
    const now = new Date(2026, 11, 30, 18, 0);
    expect(formatOrderTime(new Date(2026, 11, 30, 14, 5).toISOString(), now)).toMatch(/^2:05\sPM$/);
    expect(formatOrderTime(new Date(2026, 11, 29, 14, 5).toISOString(), now)).toMatch(
      /^Dec 29, 2:05\sPM$/,
    );
    expect(formatOrderTime('nope', now)).toBe('');
  });
});

describe('sync guard', () => {
  it('rejects snapshots that overlap a local change, then accepts the next one', () => {
    const guard = createSyncGuard();
    const before = guard.beginSync();
    const endMutation = guard.beginMutation();
    const during = guard.beginSync();
    expect(before()).toBe(false);
    endMutation();
    expect(before()).toBe(false);
    expect(during()).toBe(false);
    expect(guard.beginSync()()).toBe(true);
  });

  it('rejects a slow snapshot that arrives after a newer one', () => {
    const guard = createSyncGuard();
    const older = guard.beginSync();
    const newer = guard.beginSync();
    expect(newer()).toBe(true);
    expect(older()).toBe(false);
  });
});

describe('blocked browser storage', () => {
  it('still starts when reading localStorage throws', () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('SecurityError');
      },
    });
    try {
      expect(loadTheme(undefined, true)).toBe('dark');
      expect(loadOrders()).toEqual([]);
    } finally {
      if (original) Object.defineProperty(globalThis, 'localStorage', original);
      else Reflect.deleteProperty(globalThis, 'localStorage');
    }
  });
});
