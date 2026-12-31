import { describe, expect, it } from 'vitest';
import { addToCart, formatPrice, getCartTotal } from '../src/cart';
import {
  COUPONS_STORAGE_KEY,
  deleteCoupon,
  findCoupon,
  loadCoupons,
  saveCoupons,
  upsertCoupon,
} from '../src/coupons';
import { buildOrder, getPrepSummary } from '../src/orders';

describe('coupon codes and price overrides', () => {
  it('adds, updates, finds case-insensitively, and deletes coupons', () => {
    let coupons = upsertCoupon([], ' free ', 0);
    coupons = upsertCoupon(coupons, 'half', 1);
    coupons = upsertCoupon(coupons, 'HALF', 0.75);

    expect(coupons).toEqual([
      { code: 'HALF', pricePerSnowcone: 0.75 },
      { code: 'FREE', pricePerSnowcone: 0 },
    ]);

    expect(findCoupon(coupons, 'Free')).toEqual({ code: 'FREE', pricePerSnowcone: 0 });
    expect(findCoupon(coupons, 'missing')).toBeUndefined();

    coupons = deleteCoupon(coupons, 'free');
    expect(coupons).toEqual([{ code: 'HALF', pricePerSnowcone: 0.75 }]);
  });

  it('overrides snowcone unit price (including $0 free) in cart totals and orders', () => {
    const cart = addToCart(addToCart([], 'cotton-candy', 2), 'grape', 1);

    expect(getCartTotal(cart, 0)).toBe(0);
    expect(getCartTotal(cart, 0.5)).toBe(1.5);
    expect(formatPrice(0)).toBe('$0');
    expect(formatPrice(1.5)).toBe('$1.50');

    const freeOrder = buildOrder(
      cart,
      'Noah',
      { cardName: '', cardNumber: '', expiry: '', cvv: '' },
      {
        randomNumber: 7777,
        now: new Date('2026-12-30T20:30:00.000Z'),
        coupon: { code: 'FREE', pricePerSnowcone: 0 },
      },
    );

    expect(freeOrder.totalItems).toBe(3);
    expect(freeOrder.totalDollars).toBe(0);
    expect(freeOrder.couponCode).toBe('FREE');
    expect(freeOrder.items.every((i) => i.subtotal === 0)).toBe(true);

    const halfOrder = buildOrder(
      addToCart([], 'lemon-lime', 3),
      'Dad',
      { cardName: '', cardNumber: '', expiry: '', cvv: '' },
      {
        randomNumber: 8888,
        now: new Date('2026-12-30T20:31:00.000Z'),
        coupon: { code: 'HALF', pricePerSnowcone: 0.5 },
      },
    );
    expect(halfOrder.totalDollars).toBe(1.5);

    const summary = getPrepSummary([freeOrder, halfOrder]);
    expect(summary.totalCones).toBe(6);
    expect(summary.totalDollars).toBe(1.5);
  });

  it('saves and loads coupons from storage safely', () => {
    const map = new Map<string, string>();
    const fakeStorage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
    };

    const coupons = [{ code: 'FREE', pricePerSnowcone: 0 }];
    saveCoupons(coupons, fakeStorage);
    expect(map.has(COUPONS_STORAGE_KEY)).toBe(true);
    expect(loadCoupons(fakeStorage)).toEqual(coupons);

    map.set(COUPONS_STORAGE_KEY, 'not-json');
    expect(loadCoupons(fakeStorage)).toEqual([]);
  });
});
