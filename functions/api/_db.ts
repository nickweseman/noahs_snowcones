import type { Coupon } from '../../src/coupons';
import {
  maskCardDisplay,
  type OrderLineItem,
  type OrderStatus,
  type StoredOrder,
} from '../../src/orders';

export interface D1ResultLike<T = Record<string, unknown>> {
  results?: T[];
  success: boolean;
  meta?: { changes?: number };
}

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  all<T = Record<string, unknown>>(): Promise<D1ResultLike<T>>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<D1ResultLike>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
}

export interface Env {
  DB: D1DatabaseLike;
}

export interface PagesContext<P extends Record<string, string> = Record<string, string>> {
  request: Request;
  env: Env;
  params: P;
}

export interface OrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  items_json: string;
  total_cones: number;
  total_dollars: number;
  coupon_code: string | null;
  card_display: string;
  status: string;
  created_at: string;
}

export interface CouponRow {
  code: string;
  price_per_snowcone: number;
  updated_at: string;
}

export interface SettingRow {
  key: string;
  value: string;
  updated_at: string;
}

const schemaReady = new WeakSet<D1DatabaseLike>();

export async function ensureSchema(db: D1DatabaseLike): Promise<void> {
  if (schemaReady.has(db)) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        order_number TEXT NOT NULL,
        customer_name TEXT NOT NULL,
        items_json TEXT NOT NULL,
        total_cones INTEGER NOT NULL,
        total_dollars REAL NOT NULL,
        coupon_code TEXT,
        card_display TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TEXT NOT NULL
      )`
    )
    .run();
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS coupons (
        code TEXT PRIMARY KEY,
        price_per_snowcone REAL NOT NULL,
        updated_at TEXT NOT NULL
      )`
    )
    .run();
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS shop_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    )
    .run();
  schemaReady.add(db);
}

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export function rowToOrder(row: OrderRow): StoredOrder {
  let items: OrderLineItem[] = [];
  try {
    const parsed = JSON.parse(row.items_json);
    if (Array.isArray(parsed)) items = parsed as OrderLineItem[];
  } catch {
    items = [];
  }
  const status: OrderStatus = row.status === 'done' ? 'done' : 'pending';
  return {
    id: row.id,
    orderNumber: row.order_number,
    customerName: row.customer_name,
    items,
    totalItems: Number(row.total_cones) || 0,
    totalDollars: Number(row.total_dollars) || 0,
    ...(row.coupon_code ? { couponCode: row.coupon_code } : {}),
    // Orders saved before masking existed still hold the full typed number.
    cardDisplay: maskCardDisplay(row.card_display),
    status,
    createdAt: row.created_at,
  };
}

export function rowToCoupon(row: CouponRow): Coupon {
  return {
    code: row.code,
    pricePerSnowcone: Number(row.price_per_snowcone) || 0,
  };
}
