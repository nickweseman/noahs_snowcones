import { normalizeCouponCode, roundMoney } from '../../src/coupons';
import { ensureSchema, jsonResponse, rowToCoupon, type CouponRow, type PagesContext } from './_db';

export async function onRequestGet(context: PagesContext): Promise<Response> {
  await ensureSchema(context.env.DB);
  const { results } = await context.env.DB.prepare(
    'SELECT code, price_per_snowcone, updated_at FROM coupons ORDER BY code ASC'
  ).all<CouponRow>();
  const coupons = (results ?? []).map(rowToCoupon);
  return jsonResponse({ coupons });
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  await ensureSchema(context.env.DB);
  let body: Record<string, unknown>;
  try {
    body = (await context.request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }

  const code = normalizeCouponCode(typeof body.code === 'string' ? body.code : '').slice(0, 40);
  const rawPrice = Number(body.pricePerSnowcone);
  if (!code || !Number.isFinite(rawPrice) || rawPrice < 0) {
    return jsonResponse({ error: 'Valid code and non-negative pricePerSnowcone are required' }, 400);
  }

  const pricePerSnowcone = roundMoney(rawPrice);
  const updatedAt = new Date().toISOString();

  await context.env.DB.prepare(
    `INSERT INTO coupons (code, price_per_snowcone, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(code) DO UPDATE SET price_per_snowcone = excluded.price_per_snowcone, updated_at = excluded.updated_at`
  )
    .bind(code, pricePerSnowcone, updatedAt)
    .run();

  return jsonResponse({ coupon: { code, pricePerSnowcone } }, 201);
}
