import { ensureSchema, jsonResponse, rowToOrder, type OrderRow, type PagesContext } from '../_db';

export async function onRequestPatch(context: PagesContext<{ id: string }>): Promise<Response> {
  await ensureSchema(context.env.DB);
  const id = context.params.id;
  if (!id) {
    return jsonResponse({ error: 'Missing order id' }, 400);
  }

  const existing = await context.env.DB.prepare(
    'SELECT id, order_number, customer_name, items_json, total_cones, total_dollars, coupon_code, card_display, status, created_at FROM orders WHERE id = ?'
  )
    .bind(id)
    .first<OrderRow>();

  if (!existing) {
    return jsonResponse({ error: 'Order not found' }, 404);
  }

  let nextStatus: 'pending' | 'done' = existing.status === 'done' ? 'pending' : 'done';
  try {
    const body = (await context.request.json()) as Record<string, unknown>;
    if (body && (body.status === 'pending' || body.status === 'done')) {
      nextStatus = body.status;
    }
  } catch {
    // Empty body toggles status.
  }

  await context.env.DB.prepare('UPDATE orders SET status = ? WHERE id = ?')
    .bind(nextStatus, id)
    .run();

  return jsonResponse({ order: rowToOrder({ ...existing, status: nextStatus }) });
}

export async function onRequestDelete(context: PagesContext<{ id: string }>): Promise<Response> {
  await ensureSchema(context.env.DB);
  const id = context.params.id;
  if (!id) {
    return jsonResponse({ error: 'Missing order id' }, 400);
  }

  await context.env.DB.prepare('DELETE FROM orders WHERE id = ?').bind(id).run();
  return jsonResponse({ ok: true });
}
