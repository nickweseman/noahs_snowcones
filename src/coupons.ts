import { getBrowserStorage } from './storage';

export interface Coupon {
  code: string;
  pricePerSnowcone: number;
}

export const COUPONS_STORAGE_KEY = 'noahs_snowcones_coupons_v1';

export function normalizeCouponCode(code: string): string {
  return code.trim().toUpperCase();
}

export function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export function loadCoupons(
  storage: Pick<Storage, 'getItem'> | undefined = getBrowserStorage(),
): Coupon[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(COUPONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is Coupon =>
          Boolean(entry) &&
          typeof entry === 'object' &&
          typeof entry.code === 'string' &&
          typeof entry.pricePerSnowcone === 'number' &&
          Number.isFinite(entry.pricePerSnowcone) &&
          entry.pricePerSnowcone >= 0,
      )
      .map((entry) => ({
        code: normalizeCouponCode(entry.code),
        pricePerSnowcone: roundMoney(entry.pricePerSnowcone),
      }))
      .filter((entry) => entry.code.length > 0);
  } catch {
    return [];
  }
}

export function saveCoupons(
  coupons: Coupon[],
  storage: Pick<Storage, 'setItem'> | undefined = getBrowserStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(COUPONS_STORAGE_KEY, JSON.stringify(coupons));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function upsertCoupon(
  coupons: Coupon[],
  rawCode: string,
  rawPrice: number,
): Coupon[] {
  const code = normalizeCouponCode(rawCode);
  if (!code || !Number.isFinite(rawPrice) || rawPrice < 0) {
    return coupons;
  }
  const pricePerSnowcone = roundMoney(rawPrice);
  const exists = coupons.some((c) => c.code === code);
  if (exists) {
    return coupons.map((c) => (c.code === code ? { code, pricePerSnowcone } : c));
  }
  return [{ code, pricePerSnowcone }, ...coupons];
}

export function deleteCoupon(coupons: Coupon[], code: string): Coupon[] {
  const normalized = normalizeCouponCode(code);
  return coupons.filter((c) => c.code !== normalized);
}

export function findCoupon(coupons: Coupon[], rawCode: string): Coupon | undefined {
  const normalized = normalizeCouponCode(rawCode);
  if (!normalized) return undefined;
  return coupons.find((c) => c.code === normalized);
}
