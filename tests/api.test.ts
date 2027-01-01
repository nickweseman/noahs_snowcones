import { describe, expect, it } from 'vitest';
import type {
  CouponRow,
  D1DatabaseLike,
  D1PreparedStatementLike,
  OrderRow,
  SettingRow,
} from '../functions/api/_db';
import { onRequestGet as healthGet } from '../functions/api/health';
import {
  onRequestDelete as ordersClear,
  onRequestGet as ordersGet,
  onRequestPost as ordersPost,
} from '../functions/api/orders';
import {
  onRequestDelete as orderDelete,
  onRequestPatch as orderPatch,
} from '../functions/api/orders/[id]';
import {
  onRequestGet as couponsGet,
  onRequestPost as couponsPost,
} from '../functions/api/coupons';
import { onRequestDelete as couponDelete } from '../functions/api/coupons/[code]';
import {
  onRequestGet as statusGet,
  onRequestPut as statusPut,
} from '../functions/api/status';
import { DEFAULT_CLOSED_MESSAGE } from '../src/shopStatus';

function createMockD1(): D1DatabaseLike {
  const orders = new Map<string, OrderRow>();
  const coupons = new Map<string, CouponRow>();
  const settings = new Map<string, SettingRow>();

  return {
    prepare(query: string): D1PreparedStatementLike {
      let args: unknown[] = [];
      const stmt: D1PreparedStatementLike = {
        bind(...values: unknown[]) {
          args = values;
          return stmt;
        },
        async all<T>() {
          if (query.includes('FROM orders')) {
            const list = [...orders.values()].sort((a, b) =>
              b.created_at.localeCompare(a.created_at)
            );
            return { results: list as unknown as T[], success: true };
          }
          if (query.includes('FROM coupons')) {
            const list = [...coupons.values()].sort((a, b) => a.code.localeCompare(b.code));
            return { results: list as unknown as T[], success: true };
          }
          if (query.includes('FROM shop_settings')) {
            const keys = new Set(args.map((a) => String(a)));
            const list = [...settings.values()].filter((row) => keys.size === 0 || keys.has(row.key));
            return { results: list as unknown as T[], success: true };
          }
          return { results: [], success: true };
        },
        async first<T>() {
          if (query.trim() === 'SELECT 1 AS ok') {
            return { ok: 1 } as unknown as T;
          }
          if (query.includes('FROM orders WHERE id = ?')) {
            const row = orders.get(String(args[0])) ?? null;
            return row as unknown as T | null;
          }
          return null;
        },
        async run() {
          if (query.startsWith('INSERT INTO orders')) {
            const row: OrderRow = {
              id: String(args[0]),
              order_number: String(args[1]),
              customer_name: String(args[2]),
              items_json: String(args[3]),
              total_cones: Number(args[4]),
              total_dollars: Number(args[5]),
              coupon_code: args[6] === null ? null : String(args[6]),
              card_display: String(args[7]),
              status: String(args[8]),
              created_at: String(args[9]),
            };
            orders.set(row.id, row);
          } else if (query.startsWith('UPDATE orders SET status')) {
            const status = String(args[0]);
            const id = String(args[1]);
            const existing = orders.get(id);
            if (existing) orders.set(id, { ...existing, status });
          } else if (query === 'DELETE FROM orders WHERE id = ?') {
            orders.delete(String(args[0]));
          } else if (query === 'DELETE FROM orders') {
            orders.clear();
          } else if (query.startsWith('INSERT INTO coupons')) {
            const row: CouponRow = {
              code: String(args[0]),
              price_per_snowcone: Number(args[1]),
              updated_at: String(args[2]),
            };
            coupons.set(row.code, row);
          } else if (query === 'DELETE FROM coupons WHERE code = ?') {
            coupons.delete(String(args[0]));
          } else if (query.startsWith('INSERT INTO shop_settings')) {
            const row: SettingRow = {
              key: String(args[0]),
              value: String(args[1]),
              updated_at: String(args[2]),
            };
            settings.set(row.key, row);
          }
          return { success: true };
        },
      };
      return stmt;
    },
  };
}

describe('shared Pages Functions API', () => {
  it('returns healthy status from /api/health', async () => {
    const db = createMockD1();
    const res = await healthGet({
      request: new Request('https://snowcones.nickweseman.com/api/health'),
      env: { DB: db },
      params: {},
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, db: 'ok' });
  });

  it('creates, lists, toggles, deletes, and clears shared orders including half & half', async () => {
    const db = createMockD1();
    const createRes = await ordersPost({
      request: new Request('https://snowcones.nickweseman.com/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: 'ord-1',
          orderNumber: 'SNOW-1234',
          customerName: 'Alex',
          items: [
            {
              flavorId: 'grape',
              flavorName: 'Grape',
              secondFlavorId: 'cotton-candy',
              secondFlavorName: 'Cotton Candy',
              quantity: 2,
              subtotal: 5,
            },
          ],
          totalItems: 2,
          totalDollars: 5,
          cardDisplay: 'Play Card',
          status: 'pending',
          createdAt: '2026-12-30T20:00:00.000Z',
        }),
      }),
      env: { DB: db },
      params: {},
    });
    expect(createRes.status).toBe(201);
    expect(createRes.headers.get('Cache-Control')).toBe('no-store');

    const listRes = await ordersGet({
      request: new Request('https://snowcones.nickweseman.com/api/orders'),
      env: { DB: db },
      params: {},
    });
    const listed = (await listRes.json()) as { orders: Array<{ id: string; status: string; items: Array<{ secondFlavorId?: string }> }> };
    expect(listed.orders).toHaveLength(1);
    expect(listed.orders[0].items[0].secondFlavorId).toBe('cotton-candy');

    const patchRes = await orderPatch({
      request: new Request('https://snowcones.nickweseman.com/api/orders/ord-1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'done' }),
      }),
      env: { DB: db },
      params: { id: 'ord-1' },
    });
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()) as { order: { status: string } };
    expect(patched.order.status).toBe('done');

    const delRes = await orderDelete({
      request: new Request('https://snowcones.nickweseman.com/api/orders/ord-1', {
        method: 'DELETE',
      }),
      env: { DB: db },
      params: { id: 'ord-1' },
    });
    expect(delRes.status).toBe(200);

    const afterDel = (await (
      await ordersGet({
        request: new Request('https://snowcones.nickweseman.com/api/orders'),
        env: { DB: db },
        params: {},
      })
    ).json()) as { orders: unknown[] };
    expect(afterDel.orders).toHaveLength(0);

    await ordersClear({
      request: new Request('https://snowcones.nickweseman.com/api/orders', { method: 'DELETE' }),
      env: { DB: db },
      params: {},
    });
  });

  it('rejects empty order items with 400', async () => {
    const db = createMockD1();
    const res = await ordersPost({
      request: new Request('https://snowcones.nickweseman.com/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerName: 'Alex', items: [] }),
      }),
      env: { DB: db },
      params: {},
    });
    expect(res.status).toBe(400);
  });

  it('creates, updates, lists, and deletes shared coupons', async () => {
    const db = createMockD1();
    const saveRes = await couponsPost({
      request: new Request('https://snowcones.nickweseman.com/api/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: '  free ', pricePerSnowcone: 0 }),
      }),
      env: { DB: db },
      params: {},
    });
    expect(saveRes.status).toBe(201);
    const saved = (await saveRes.json()) as { coupon: { code: string; pricePerSnowcone: number } };
    expect(saved.coupon).toEqual({ code: 'FREE', pricePerSnowcone: 0 });

    const listRes = await couponsGet({
      request: new Request('https://snowcones.nickweseman.com/api/coupons'),
      env: { DB: db },
      params: {},
    });
    const listed = (await listRes.json()) as { coupons: Array<{ code: string }> };
    expect(listed.coupons).toHaveLength(1);

    const delRes = await couponDelete({
      request: new Request('https://snowcones.nickweseman.com/api/coupons/FREE', {
        method: 'DELETE',
      }),
      env: { DB: db },
      params: { code: 'FREE' },
    });
    expect(delRes.status).toBe(200);

    const afterDel = (await (
      await couponsGet({
        request: new Request('https://snowcones.nickweseman.com/api/coupons'),
        env: { DB: db },
        params: {},
      })
    ).json()) as { coupons: unknown[] };
    expect(afterDel.coupons).toHaveLength(0);
  });

  it('defaults /api/status to closed and persists open/closed updates with custom message', async () => {
    const db = createMockD1();
    const initialRes = await statusGet({
      request: new Request('https://snowcones.nickweseman.com/api/status'),
      env: { DB: db },
      params: {},
    });
    expect(initialRes.status).toBe(200);
    expect(initialRes.headers.get('Cache-Control')).toBe('no-store');
    expect(await initialRes.json()).toEqual({
      status: { isOpen: false, closedMessage: DEFAULT_CLOSED_MESSAGE },
    });

    const updateRes = await statusPut({
      request: new Request('https://snowcones.nickweseman.com/api/status', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isOpen: true, closedMessage: 'Back next weekend!' }),
      }),
      env: { DB: db },
      params: {},
    });
    expect(updateRes.status).toBe(200);
    expect(await updateRes.json()).toEqual({
      status: { isOpen: true, closedMessage: 'Back next weekend!' },
    });

    const rereadRes = await statusGet({
      request: new Request('https://snowcones.nickweseman.com/api/status'),
      env: { DB: db },
      params: {},
    });
    expect(await rereadRes.json()).toEqual({
      status: { isOpen: true, closedMessage: 'Back next weekend!' },
    });
  });
});
