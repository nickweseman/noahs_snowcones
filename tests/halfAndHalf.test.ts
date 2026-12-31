import { describe, expect, it } from 'vitest';
import { addToCart, formatItemLabel, getCartTotal, getItemCount } from '../src/cart';
import { HALF_AND_HALF_PRICE } from '../src/flavors';
import { buildOrder, getPrepSummary } from '../src/orders';

const NO_CARD = { cardName: '', cardNumber: '', expiry: '', cvv: '' };

describe('half-and-half snowcones', () => {
  it('costs $2.50 and merges the same pair regardless of order', () => {
    expect(HALF_AND_HALF_PRICE).toBe(2.5);

    let cart = addToCart([], 'grape', 1, 'cotton-candy');
    cart = addToCart(cart, 'cotton-candy', 1, 'grape');
    cart = addToCart(cart, 'lemon-lime', 1);

    expect(cart).toHaveLength(2);
    expect(cart[0].quantity).toBe(2);
    expect(getItemCount(cart)).toBe(3);
    expect(getCartTotal(cart)).toBe(7); // 2 x $2.50 + 1 x $2
  });

  it('treats picking the same flavor twice as a regular single-flavor cone', () => {
    const cart = addToCart([], 'grape', 1, 'grape');
    expect(cart).toEqual([{ key: 'grape', flavorId: 'grape', quantity: 1 }]);
    expect(getCartTotal(cart)).toBe(2);
  });

  it('labels half-and-half items', () => {
    expect(formatItemLabel('Grape', 'Cotton Candy')).toBe('1/2 Grape + 1/2 Cotton Candy');
    expect(formatItemLabel('Grape')).toBe('Grape Snowcone');
  });

  it('coupon price overrides half-and-half price too', () => {
    const cart = addToCart([], 'grape', 2, 'tigers-blood');
    expect(getCartTotal(cart, 0)).toBe(0);
    expect(getCartTotal(cart, 1)).toBe(2);
  });

  it('stores both flavors on orders and counts each half as 0.5 in prep summary', () => {
    const cart = addToCart(addToCart([], 'grape', 2, 'cotton-candy'), 'grape', 1);
    const order = buildOrder(cart, 'Sam', NO_CARD, {
      randomNumber: 4242,
      now: new Date('2026-12-30T21:00:00.000Z'),
    });

    expect(order.totalItems).toBe(3);
    expect(order.totalDollars).toBe(7);
    expect(order.items[0]).toMatchObject({
      flavorName: 'Grape',
      secondFlavorName: 'Cotton Candy',
      quantity: 2,
      subtotal: 5,
    });

    const summary = getPrepSummary([order]);
    expect(summary.pendingCones).toBe(3);
    expect(summary.pendingByFlavor.grape).toBe(2); // 1 half + 1 half + 1 full
    expect(summary.pendingByFlavor['cotton-candy']).toBe(1); // 2 halves
  });
});
