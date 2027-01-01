import type { Coupon } from './coupons';
import type { OrderStatus, StoredOrder } from './orders';
import { normalizeShopStatus, type ShopStatus } from './shopStatus';

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchOrders(): Promise<StoredOrder[]> {
  const res = await fetch('/api/orders', { cache: 'no-store' });
  const data = await parseJson<{ orders: StoredOrder[] }>(res);
  return Array.isArray(data.orders) ? data.orders : [];
}

export async function createRemoteOrder(order: StoredOrder): Promise<StoredOrder> {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(order),
  });
  const data = await parseJson<{ order: StoredOrder }>(res);
  return data.order;
}

export async function patchRemoteOrderStatus(
  id: string,
  status: OrderStatus
): Promise<StoredOrder> {
  const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  const data = await parseJson<{ order: StoredOrder }>(res);
  return data.order;
}

export async function deleteRemoteOrder(id: string): Promise<void> {
  const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  await parseJson<{ ok: boolean }>(res);
}

export async function clearRemoteOrders(): Promise<void> {
  const res = await fetch('/api/orders', { method: 'DELETE' });
  await parseJson<{ ok: boolean }>(res);
}

export async function fetchCoupons(): Promise<Coupon[]> {
  const res = await fetch('/api/coupons', { cache: 'no-store' });
  const data = await parseJson<{ coupons: Coupon[] }>(res);
  return Array.isArray(data.coupons) ? data.coupons : [];
}

export async function saveRemoteCoupon(
  code: string,
  pricePerSnowcone: number
): Promise<Coupon> {
  const res = await fetch('/api/coupons', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, pricePerSnowcone }),
  });
  const data = await parseJson<{ coupon: Coupon }>(res);
  return data.coupon;
}

export async function deleteRemoteCoupon(code: string): Promise<void> {
  const res = await fetch(`/api/coupons/${encodeURIComponent(code)}`, {
    method: 'DELETE',
  });
  await parseJson<{ ok: boolean }>(res);
}

export async function fetchShopStatus(): Promise<ShopStatus> {
  const res = await fetch('/api/status', { cache: 'no-store' });
  const data = await parseJson<{ status: ShopStatus }>(res);
  return normalizeShopStatus(data.status);
}

export async function saveRemoteShopStatus(status: ShopStatus): Promise<ShopStatus> {
  const res = await fetch('/api/status', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(status),
  });
  const data = await parseJson<{ status: ShopStatus }>(res);
  return normalizeShopStatus(data.status);
}
