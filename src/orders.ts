import { ALL_PREP_ITEMS, getFlavorById } from './flavors';
import { getItemUnitPrice, type CartItem, type FakeCardDetails } from './cart';
import { roundMoney, type Coupon } from './coupons';
import { getBrowserStorage } from './storage';

export type OrderStatus = 'pending' | 'done';

export interface OrderLineItem {
  flavorId: string;
  flavorName: string;
  secondFlavorId?: string;
  secondFlavorName?: string;
  quantity: number;
  subtotal: number;
}

export interface StoredOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  createdAt: string;
  status: OrderStatus;
  items: OrderLineItem[];
  totalItems: number;
  totalDollars: number;
  unitPrice?: number;
  couponCode?: string;
  cardDisplay: string;
}

export interface PrepSummary {
  totalOrders: number;
  pendingOrders: number;
  doneOrders: number;
  pendingCones: number;
  totalCones: number;
  totalDollars: number;
  pendingByFlavor: Record<string, number>;
  totalByFlavor: Record<string, number>;
}

export const ORDERS_STORAGE_KEY = 'noahs_snowcones_orders_v1';

export function hasCustomerName(customerName: string): boolean {
  return customerName.trim().length > 0;
}

/** Orders are readable by anyone, so never keep more than the last 4 digits of what was typed. */
export function maskCardDisplay(cardDisplay: string): string {
  const digits = cardDisplay.replace(/\D/g, '');
  return digits.length > 4 ? `•••• ${digits.slice(-4)}` : cardDisplay;
}

export function buildOrder(
  cart: CartItem[],
  customerName: string,
  card: FakeCardDetails,
  options?: { randomNumber?: number; now?: Date; coupon?: Coupon | null },
): StoredOrder {
  const num = options?.randomNumber ?? Math.floor(1000 + Math.random() * 9000);
  const now = options?.now ?? new Date();
  const couponPrice = options?.coupon ? roundMoney(options.coupon.pricePerSnowcone) : null;
  const items: OrderLineItem[] = cart.map((item) => {
    const flavor = getFlavorById(item.flavorId);
    const secondFlavor = item.secondFlavorId ? getFlavorById(item.secondFlavorId) : undefined;
    const itemUnitPrice = getItemUnitPrice(item, couponPrice);
    return {
      flavorId: flavor.id,
      flavorName: flavor.name,
      ...(secondFlavor
        ? { secondFlavorId: secondFlavor.id, secondFlavorName: secondFlavor.name }
        : {}),
      quantity: item.quantity,
      subtotal: roundMoney(item.quantity * itemUnitPrice),
    };
  });

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalDollars = roundMoney(items.reduce((sum, item) => sum + item.subtotal, 0));
  const trimmedCustomer = customerName.trim();
  const trimmedCardName = card.cardName.trim();
  const trimmedNumber = card.cardNumber.trim();

  return {
    id: `SNOW-${num}-${now.getTime()}`,
    orderNumber: `SNOW-${num}`,
    customerName: trimmedCustomer || trimmedCardName || 'Snowcone Fan',
    createdAt: now.toISOString(),
    status: 'pending',
    items,
    totalItems,
    totalDollars,
    ...(couponPrice !== null ? { unitPrice: couponPrice } : {}),
    ...(options?.coupon ? { couponCode: options.coupon.code } : {}),
    cardDisplay: maskCardDisplay(trimmedNumber) || 'Saved Card',
  };
}

export function loadOrders(storage: Pick<Storage, 'getItem'> | undefined = getBrowserStorage()): StoredOrder[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is StoredOrder =>
        Boolean(entry) &&
        typeof entry === 'object' &&
        typeof entry.id === 'string' &&
        typeof entry.orderNumber === 'string' &&
        Array.isArray(entry.items),
    );
  } catch {
    return [];
  }
}

export function saveOrders(
  orders: StoredOrder[],
  storage: Pick<Storage, 'setItem'> | undefined = getBrowserStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function toggleOrderStatus(orders: StoredOrder[], orderId: string): StoredOrder[] {
  return orders.map((order) =>
    order.id === orderId
      ? { ...order, status: order.status === 'pending' ? 'done' : 'pending' }
      : order,
  );
}

export function deleteOrder(orders: StoredOrder[], orderId: string): StoredOrder[] {
  return orders.filter((order) => order.id !== orderId);
}

export function getPrepSummary(orders: StoredOrder[]): PrepSummary {
  const pendingByFlavor: Record<string, number> = {};
  const totalByFlavor: Record<string, number> = {};

  for (const flavor of ALL_PREP_ITEMS) {
    pendingByFlavor[flavor.id] = 0;
    totalByFlavor[flavor.id] = 0;
  }

  let pendingOrders = 0;
  let doneOrders = 0;
  let pendingCones = 0;
  let totalCones = 0;
  let totalDollars = 0;

  for (const order of orders) {
    totalCones += order.totalItems;
    totalDollars = roundMoney(totalDollars + order.totalDollars);
    if (order.status === 'done') {
      doneOrders += 1;
    } else {
      pendingOrders += 1;
      pendingCones += order.totalItems;
    }

    for (const item of order.items) {
      if (item.secondFlavorId && item.secondFlavorId !== item.flavorId) {
        const halfQty = roundMoney(item.quantity * 0.5);
        totalByFlavor[item.flavorId] = roundMoney((totalByFlavor[item.flavorId] ?? 0) + halfQty);
        totalByFlavor[item.secondFlavorId] = roundMoney(
          (totalByFlavor[item.secondFlavorId] ?? 0) + halfQty,
        );
        if (order.status !== 'done') {
          pendingByFlavor[item.flavorId] = roundMoney(
            (pendingByFlavor[item.flavorId] ?? 0) + halfQty,
          );
          pendingByFlavor[item.secondFlavorId] = roundMoney(
            (pendingByFlavor[item.secondFlavorId] ?? 0) + halfQty,
          );
        }
      } else {
        totalByFlavor[item.flavorId] = roundMoney(
          (totalByFlavor[item.flavorId] ?? 0) + item.quantity,
        );
        if (order.status !== 'done') {
          pendingByFlavor[item.flavorId] = roundMoney(
            (pendingByFlavor[item.flavorId] ?? 0) + item.quantity,
          );
        }
      }
    }
  }

  return {
    totalOrders: orders.length,
    pendingOrders,
    doneOrders,
    pendingCones,
    totalCones,
    totalDollars,
    pendingByFlavor,
    totalByFlavor,
  };
}

/** Time only for today's orders; older orders also show the date. */
export function formatOrderTime(isoString: string, now: Date = new Date()): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const isToday = date.toDateString() === now.toDateString();
  return date.toLocaleString('en-US', {
    ...(isToday ? {} : { month: 'short', day: 'numeric' }),
    hour: 'numeric',
    minute: '2-digit',
  });
}
