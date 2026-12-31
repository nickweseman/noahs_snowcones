import { jsonResponse, type PagesContext } from './_db';

export async function onRequestGet(context: PagesContext): Promise<Response> {
  try {
    const row = await context.env.DB.prepare('SELECT 1 AS ok').first<{ ok: number }>();
    return jsonResponse({ ok: Boolean(row && row.ok === 1), db: 'ok' });
  } catch (err) {
    return jsonResponse(
      { ok: false, error: err instanceof Error ? err.message : 'Database check failed' },
      500
    );
  }
}
