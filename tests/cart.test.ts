import { describe, expect, it } from 'vitest';
import {
  addToCart,
  createFakeOrder,
  formatPrice,
  getCartTotal,
  getItemCount,
  removeFromCart,
  updateQuantity,
} from '../src/cart';
import { FLAVORS, SNOWCONE_PRICE } from '../src/flavors';

describe('flavors and pricing', () => {
  it('has one $2 product with the four expected flavors', () => {
    expect(SNOWCONE_PRICE).toBe(2);
    expect(FLAVORS.map((f) => f.name)).toEqual([
      'Grape',
      "Tiger's Blood",
      'Lemon Lime',
      'Cotton Candy',
    ]);
  });
});

describe('cart operations', () => {
  it('adds items, merges duplicate flavors, and computes $2 totals', () => {
    let cart = addToCart([], 'grape', 1);
    cart = addToCart(cart, 'tigers-blood', 2);
    cart = addToCart(cart, 'grape', 1);

    expect(cart).toEqual([
      { key: 'grape', flavorId: 'grape', quantity: 2 },
      { key: 'tigers-blood', flavorId: 'tigers-blood', quantity: 2 },
    ]);
    expect(getItemCount(cart)).toBe(4);
    expect(getCartTotal(cart)).toBe(8);
    expect(formatPrice(getCartTotal(cart))).toBe('$8');
  });

  it('updates quantities and removes items when quantity hits 0', () => {
    let cart = addToCart([], 'lemon-lime', 2);
    cart = updateQuantity(cart, 'lemon-lime', -1);
    expect(cart).toEqual([{ key: 'lemon-lime', flavorId: 'lemon-lime', quantity: 1 }]);

    cart = updateQuantity(cart, 'lemon-lime', -1);
    expect(cart).toEqual([]);
  });

  it('removes a flavor directly', () => {
    let cart = addToCart([], 'grape', 1);
    cart = addToCart(cart, 'cotton-candy', 3);
    cart = removeFromCart(cart, 'grape');

    expect(cart).toEqual([{ key: 'cotton-candy', flavorId: 'cotton-candy', quantity: 3 }]);
    expect(getCartTotal(cart)).toBe(6);
  });
});

describe('fake checkout', () => {
  it('accepts arbitrary or blank fake card details with no validation', () => {
    const cart = addToCart(addToCart([], 'grape', 1), 'cotton-candy', 2);

    const blankOrder = createFakeOrder(
      cart,
      { cardName: '', cardNumber: '', expiry: '', cvv: '' },
      4321,
    );
    expect(blankOrder.orderNumber).toBe('SNOW-4321');
    expect(blankOrder.totalItems).toBe(3);
    expect(blankOrder.totalDollars).toBe(6);
    expect(blankOrder.customerName).toBe('Snowcone Fan');
    expect(blankOrder.cardDisplay).toBe('Saved Card');

    const sillyOrder = createFakeOrder(
      cart,
      { cardName: 'Super Kid', cardNumber: 'not-a-real-card-999', expiry: 'forever', cvv: 'abc' },
      9876,
    );
    expect(sillyOrder.orderNumber).toBe('SNOW-9876');
    expect(sillyOrder.customerName).toBe('Super Kid');
    expect(sillyOrder.cardDisplay).toBe('not-a-real-card-999');
  });
});
