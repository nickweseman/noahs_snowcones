import { describe, expect, it } from 'vitest';
import { addToCart } from '../src/cart';
import {
  ORDERS_STORAGE_KEY,
  buildOrder,
  deleteOrder,
  getPrepSummary,
  loadOrders,
  saveOrders,
  toggleOrderStatus,
} from '../src/orders';

describe('orders and admin prep summary', () => {
  it('stores customer name separately from fake card details and falls back cleanly', () => {
    const cart = addToCart([], 'tigers-blood', 2);
    const now = new Date('2026-12-30T20:15:00.000Z');

    const named = buildOrder(
      cart,
      'Sam',
      { cardName: 'Noah', cardNumber: '1234', expiry: '', cvv: '' },
      { randomNumber: 2222, now },
    );
    expect(named.customerName).toBe('Sam');
    expect(named.orderNumber).toBe('SNOW-2222');
    expect(named.status).toBe('pending');
    expect(named.totalDollars).toBe(4);

    const fallback = buildOrder(
      cart,
      '   ',
      { cardName: '', cardNumber: '', expiry: '', cvv: '' },
      { randomNumber: 3333, now },
    );
    expect(fallback.customerName).toBe('Snowcone Fan');
    expect(fallback.cardDisplay).toBe('Saved Card');
  });

  it('computes pending vs total flavor counts and updates when orders are marked made or deleted', () => {
    const now = new Date('2026-12-30T20:20:00.000Z');
    const order1 = buildOrder(
      addToCart(addToCart([], 'grape', 2), 'tigers-blood', 1),
      'Alex',
      { cardName: '', cardNumber: '', expiry: '', cvv: '' },
      { randomNumber: 1001, now },
    );
    const order2 = buildOrder(
      addToCart(addToCart([], 'grape', 1), 'cotton-candy', 3),
      'Jordan',
      { cardName: '', cardNumber: '', expiry: '', cvv: '' },
      { randomNumber: 1002, now },
    );

    let orders = [order1, order2];
    let summary = getPrepSummary(orders);
    expect(summary.totalOrders).toBe(2);
    expect(summary.pendingOrders).toBe(2);
    expect(summary.pendingCones).toBe(7);
    expect(summary.totalDollars).toBe(14);
    expect(summary.pendingByFlavor.grape).toBe(3);
    expect(summary.pendingByFlavor['tigers-blood']).toBe(1);
    expect(summary.pendingByFlavor['cotton-candy']).toBe(3);

    orders = toggleOrderStatus(orders, order1.id);
    summary = getPrepSummary(orders);
    expect(summary.pendingOrders).toBe(1);
    expect(summary.doneOrders).toBe(1);
    expect(summary.pendingCones).toBe(4);
    expect(summary.totalCones).toBe(7);
    expect(summary.pendingByFlavor.grape).toBe(1);
    expect(summary.totalByFlavor.grape).toBe(3);
    expect(summary.pendingByFlavor['tigers-blood']).toBe(0);

    orders = deleteOrder(orders, order2.id);
    summary = getPrepSummary(orders);
    expect(summary.totalOrders).toBe(1);
    expect(summary.pendingOrders).toBe(0);
    expect(summary.pendingCones).toBe(0);
  });

  it('saves and loads orders from storage safely', () => {
    const map = new Map<string, string>();
    const fakeStorage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
    };

    const order = buildOrder(
      addToCart([], 'lemon-lime', 2),
      'Riley',
      { cardName: '', cardNumber: '0000', expiry: '', cvv: '' },
      { randomNumber: 5555, now: new Date('2026-12-30T20:25:00.000Z') },
    );

    saveOrders([order], fakeStorage);
    expect(map.has(ORDERS_STORAGE_KEY)).toBe(true);
    expect(loadOrders(fakeStorage)).toEqual([order]);

    map.set(ORDERS_STORAGE_KEY, '{bad json');
    expect(loadOrders(fakeStorage)).toEqual([]);
  });
});
