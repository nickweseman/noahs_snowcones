import {
  DEFAULT_CLOSED_MESSAGE,
  DEFAULT_SHOP_STATUS,
  sanitizeClosedMessage,
  type ShopStatus,
} from '../../src/shopStatus';
import { ensureSchema, jsonResponse, type PagesContext, type SettingRow } from './_db';

const IS_OPEN_KEY = 'is_open';
const CLOSED_MESSAGE_KEY = 'closed_message';

async function readShopStatus(context: PagesContext): Promise<ShopStatus> {
  await ensureSchema(context.env.DB);
  const { results } = await context.env.DB.prepare(
    'SELECT key, value, updated_at FROM shop_settings WHERE key IN (?, ?)'
  )
    .bind(IS_OPEN_KEY, CLOSED_MESSAGE_KEY)
    .all<SettingRow>();

  const map = new Map<string, string>();
  for (const row of results ?? []) {
    map.set(row.key, row.value);
  }

  const rawOpen = map.get(IS_OPEN_KEY);
  const isOpen = rawOpen === undefined ? DEFAULT_SHOP_STATUS.isOpen : rawOpen === 'true';
  const rawMessage = map.get(CLOSED_MESSAGE_KEY);
  const closedMessage =
    rawMessage === undefined ? DEFAULT_CLOSED_MESSAGE : sanitizeClosedMessage(rawMessage);

  return { isOpen, closedMessage };
}

async function writeShopStatus(context: PagesContext): Promise<Response> {
  await ensureSchema(context.env.DB);
  let body: Record<string, unknown>;
  try {
    body = (await context.request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }

  const current = await readShopStatus(context);
  const isOpen = typeof body.isOpen === 'boolean' ? body.isOpen : current.isOpen;
  const closedMessage =
    typeof body.closedMessage === 'string'
      ? sanitizeClosedMessage(body.closedMessage)
      : current.closedMessage;

  const updatedAt = new Date().toISOString();

  await context.env.DB.prepare(
    `INSERT INTO shop_settings (key, value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
  )
    .bind(IS_OPEN_KEY, isOpen ? 'true' : 'false', updatedAt)
    .run();

  await context.env.DB.prepare(
    `INSERT INTO shop_settings (key, value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
  )
    .bind(CLOSED_MESSAGE_KEY, closedMessage, updatedAt)
    .run();

  return jsonResponse({ status: { isOpen, closedMessage } });
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const status = await readShopStatus(context);
  return jsonResponse({ status });
}

export async function onRequestPut(context: PagesContext): Promise<Response> {
  return writeShopStatus(context);
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  return writeShopStatus(context);
}
