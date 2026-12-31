import { normalizeCouponCode } from '../../../src/coupons';
import { ensureSchema, jsonResponse, type PagesContext } from '../_db';

export async function onRequestDelete(context: PagesContext<{ code: string }>): Promise<Response> {
  await ensureSchema(context.env.DB);
  const code = normalizeCouponCode(decodeURIComponent(context.params.code ?? ''));
  if (!code) {
    return jsonResponse({ error: 'Missing coupon code' }, 400);
  }

  await context.env.DB.prepare('DELETE FROM coupons WHERE code = ?').bind(code).run();
  return jsonResponse({ ok: true });
}
