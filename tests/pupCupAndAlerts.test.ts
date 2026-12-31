import { describe, expect, it } from 'vitest';
import { addToCart, formatItemLabel, getCartTotal, getItemCount } from '../src/cart';
import { ALL_PREP_ITEMS, FLAVORS, PUP_CUP, PUP_CUP_ID, PUP_CUP_PRICE, getFlavorById } from '../src/flavors';
import {
  ADMIN_SOUND_STORAGE_KEY,
  detectNewPendingOrders,
  formatOrderItemsShort,
  loadAdminSoundEnabled,
  mergeAlertOrders,
  saveAdminSoundEnabled,
} from '../src/orderAlerts';
import { buildOrder, getPrepSummary, toggleOrderStatus } from '../src/orders';

const NO_CARD = { cardName: '', cardNumber: '', expiry: '', cvv: '' };

describe('Pup Cup product', () => {
  it('costs $1, stays separate from snowcone flavors, and resolves via getFlavorById', () => {
    expect(PUP_CUP_PRICE).toBe(1);
    expect(FLAVORS.some((f) => f.id === PUP_CUP_ID)).toBe(false);
    expect(ALL_PREP_ITEMS.map((f) => f.id)).toContain(PUP_CUP_ID);
    expect(getFlavorById(PUP_CUP_ID)).toEqual(PUP_CUP);
    expect(formatItemLabel(PUP_CUP.name, undefined, PUP_CUP_ID)).toBe('Pup Cup');
    expect(formatItemLabel('Pup Cup')).toBe('Pup Cup');
  });

  it('adds to cart at $1, ignores second flavor, and never exceeds $1 under a coupon', () => {
    let cart = addToCart([], PUP_CUP_ID, 2, 'grape');
    cart = addToCart(cart, 'grape', 1);
    cart = addToCart(cart, 'lemon-lime', 1, 'cotton-candy');

    expect(cart[0]).toEqual({ key: PUP_CUP_ID, flavorId: PUP_CUP_ID, quantity: 2 });
    expect(getItemCount(cart)).toBe(4);
    expect(getCartTotal(cart)).toBe(6.5); // 2 x $1 + 1 x $2 + 1 x $2.50

    expect(getCartTotal(cart, 0)).toBe(0); // FREE coupon
    expect(getCartTotal(cart, 0.5)).toBe(2); // 4 x $0.50
    expect(getCartTotal(cart, 1.5)).toBe(5); // 2 x $1 (capped) + 2 x $1.50
  });

  it('appears in order totals and Admin prep counts alongside flavors', () => {
    const cart = addToCart(addToCart([], PUP_CUP_ID, 2), 'tigers-blood', 1);
    const order = buildOrder(cart, 'Sam', NO_CARD, {
      randomNumber: 6161,
      now: new Date('2026-12-31T19:00:00.000Z'),
    });

    expect(order.totalItems).toBe(3);
    expect(order.totalDollars).toBe(4);
    expect(order.items[0]).toMatchObject({
      flavorId: PUP_CUP_ID,
      flavorName: 'Pup Cup',
      quantity: 2,
      subtotal: 2,
    });

    let summary = getPrepSummary([order]);
    expect(summary.pendingCones).toBe(3);
    expect(summary.pendingByFlavor[PUP_CUP_ID]).toBe(2);
    expect(summary.totalByFlavor[PUP_CUP_ID]).toBe(2);

    summary = getPrepSummary(toggleOrderStatus([order], order.id));
    expect(summary.pendingByFlavor[PUP_CUP_ID]).toBe(0);
    expect(summary.totalByFlavor[PUP_CUP_ID]).toBe(2);
  });
});

describe('Admin Portal new-order alerts', () => {
  it('detects only unseen pending orders and sorts newest-first', () => {
    const existing = buildOrder(addToCart([], 'grape', 1), 'Alex', NO_CARD, {
      randomNumber: 1001,
      now: new Date('2026-12-31T19:00:00.000Z'),
    });
    const newOlder = buildOrder(addToCart([], PUP_CUP_ID, 1), 'Jordan', NO_CARD, {
      randomNumber: 1002,
      now: new Date('2026-12-31T19:01:00.000Z'),
    });
    const newNewer = buildOrder(addToCart([], 'cotton-candy', 2), 'Riley', NO_CARD, {
      randomNumber: 1003,
      now: new Date('2026-12-31T19:02:00.000Z'),
    });
    const alreadyDone = {
      ...buildOrder(addToCart([], 'lemon-lime', 1), 'Taylor', NO_CARD, {
        randomNumber: 1004,
        now: new Date('2026-12-31T19:03:00.000Z'),
      }),
      status: 'done' as const,
    };

    const seen = new Set([existing.id]);
    const detected = detectNewPendingOrders(seen, [existing, newOlder, newNewer, alreadyDone]);
    expect(detected.map((o) => o.id)).toEqual([newNewer.id, newOlder.id]);
  });

  it('merges new alerts with existing ones and drops orders marked made or deleted', () => {
    const order1 = buildOrder(addToCart([], 'grape', 1), 'Alex', NO_CARD, {
      randomNumber: 2001,
      now: new Date('2026-12-31T19:05:00.000Z'),
    });
    const order2 = buildOrder(addToCart([], PUP_CUP_ID, 2), 'Sam', NO_CARD, {
      randomNumber: 2002,
      now: new Date('2026-12-31T19:06:00.000Z'),
    });

    // Both pending: order2 prepended ahead of order1 without duplicates
    let alerts = mergeAlertOrders([order1], [order2, order1], [order1, order2]);
    expect(alerts.map((o) => o.id)).toEqual([order2.id, order1.id]);

    // Marking order1 done drops it from alerts
    const afterDone = toggleOrderStatus([order1, order2], order1.id);
    alerts = mergeAlertOrders(alerts, [], afterDone);
    expect(alerts.map((o) => o.id)).toEqual([order2.id]);

    // Deleting order2 clears alerts
    alerts = mergeAlertOrders(alerts, [], []);
    expect(alerts).toEqual([]);
  });

  it('formats short item summaries for the popup banner', () => {
    const cart = addToCart(addToCart([], 'grape', 1, 'cotton-candy'), PUP_CUP_ID, 2);
    const order = buildOrder(cart, 'Casey', NO_CARD, {
      randomNumber: 3001,
      now: new Date('2026-12-31T19:10:00.000Z'),
    });
    expect(formatOrderItemsShort(order)).toBe('1 × 1/2 Grape + 1/2 Cotton Candy, 2 × Pup Cup');
  });

  it('persists Admin chime mute setting safely', () => {
    const map = new Map<string, string>();
    const storage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
    };

    expect(loadAdminSoundEnabled(storage)).toBe(true);
    saveAdminSoundEnabled(false, storage);
    expect(map.get(ADMIN_SOUND_STORAGE_KEY)).toBe('off');
    expect(loadAdminSoundEnabled(storage)).toBe(false);

    saveAdminSoundEnabled(true, storage);
    expect(map.get(ADMIN_SOUND_STORAGE_KEY)).toBe('on');
    expect(loadAdminSoundEnabled(storage)).toBe(true);
  });
});
