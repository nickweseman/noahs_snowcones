import { roundMoney } from '../../src/coupons';
import { MAX_ITEM_QUANTITY } from '../../src/cart';
import { maskCardDisplay, type OrderLineItem, type StoredOrder } from '../../src/orders';
import { ensureSchema, jsonResponse, rowToOrder, type OrderRow, type PagesContext } from './_db';

function sanitizeString(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim().slice(0, maxLen);
  return trimmed || fallback;
}

function sanitizeItems(raw: unknown): OrderLineItem[] {
  if (!Array.isArray(raw)) return [];
  const result: OrderLineItem[] = [];
  for (const item of raw.slice(0, 50)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const flavorId = sanitizeString(obj.flavorId, '', 40);
    const flavorName = sanitizeString(obj.flavorName, '', 60);
    const quantity = Math.max(1, Math.min(MAX_ITEM_QUANTITY, Math.floor(Number(obj.quantity) || 0)));
    const subtotal = Math.max(0, roundMoney(Number(obj.subtotal) || 0));
    if (!flavorId || !flavorName) continue;
    const secondFlavorId =
      typeof obj.secondFlavorId === 'string' && obj.secondFlavorId.trim()
        ? obj.secondFlavorId.trim().slice(0, 40)
        : undefined;
    const secondFlavorName =
      typeof obj.secondFlavorName === 'string' && obj.secondFlavorName.trim()
        ? obj.secondFlavorName.trim().slice(0, 60)
        : undefined;
    result.push({
      flavorId,
      flavorName,
      ...(secondFlavorId && secondFlavorName ? { secondFlavorId, secondFlavorName } : {}),
      quantity,
      subtotal,
    });
  }
  return result;
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  await ensureSchema(context.env.DB);
  const { results } = await context.env.DB.prepare(
    'SELECT id, order_number, customer_name, items_json, total_cones, total_dollars, coupon_code, card_display, status, created_at FROM orders ORDER BY created_at DESC LIMIT 500'
  ).all<OrderRow>();
  const orders = (results ?? []).map(rowToOrder);
  return jsonResponse({ orders });
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  await ensureSchema(context.env.DB);
  let body: Record<string, unknown>;
  try {
    body = (await context.request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }

  const items = sanitizeItems(body.items);
  if (items.length === 0) {
    return jsonResponse({ error: 'Order must contain at least one item' }, 400);
  }

  const id = sanitizeString(body.id, `ord-${Date.now()}-${Math.floor(Math.random() * 10000)}`, 80);
  const orderNumber = sanitizeString(body.orderNumber, `SNOW-${Math.floor(1000 + Math.random() * 9000)}`, 32);
  const customerName = sanitizeString(body.customerName, 'Guest', 80);
  const totalCones = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalDollars = Math.max(
    0,
    roundMoney(
      typeof body.totalDollars === 'number' && Number.isFinite(body.totalDollars)
        ? body.totalDollars
        : items.reduce((sum, i) => sum + i.subtotal, 0)
    )
  );
  const couponCode =
    typeof body.couponCode === 'string' && body.couponCode.trim()
      ? body.couponCode.trim().toUpperCase().slice(0, 40)
      : null;
  const cardDisplay = maskCardDisplay(sanitizeString(body.cardDisplay, 'Saved Card', 80));
  const status = body.status === 'done' ? 'done' : 'pending';
  const createdAt = sanitizeString(body.createdAt, new Date().toISOString(), 40);

  // A phone that lost the first response sends the same id again, so a repeat updates that order
  // instead of adding a second one. Status is left alone in case it was already marked made.
  await context.env.DB.prepare(
    `INSERT INTO orders (id, order_number, customer_name, items_json, total_cones, total_dollars, coupon_code, card_display, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       customer_name = excluded.customer_name,
       items_json = excluded.items_json,
       total_cones = excluded.total_cones,
       total_dollars = excluded.total_dollars,
       coupon_code = excluded.coupon_code,
       card_display = excluded.card_display`
  )
    .bind(
      id,
      orderNumber,
      customerName,
      JSON.stringify(items),
      totalCones,
      totalDollars,
      couponCode,
      cardDisplay,
      status,
      createdAt
    )
    .run();

  const order: StoredOrder = {
    id,
    orderNumber,
    customerName,
    items,
    totalItems: totalCones,
    totalDollars,
    ...(couponCode ? { couponCode } : {}),
    cardDisplay,
    status,
    createdAt,
  };

  return jsonResponse({ order }, 201);
}

export async function onRequestDelete(context: PagesContext): Promise<Response> {
  await ensureSchema(context.env.DB);
  await context.env.DB.prepare('DELETE FROM orders').run();
  return jsonResponse({ ok: true });
}
