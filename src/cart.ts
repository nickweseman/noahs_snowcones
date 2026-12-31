import {
  HALF_AND_HALF_PRICE,
  PUP_CUP,
  PUP_CUP_ID,
  PUP_CUP_PRICE,
  SNOWCONE_PRICE,
  getFlavorById,
  isPupCup,
  type Flavor,
} from './flavors';

/** Most cones allowed on one cart line; the orders API enforces the same limit. */
export const MAX_ITEM_QUANTITY = 99;

export interface CartItem {
  key: string;
  flavorId: string;
  secondFlavorId?: string;
  quantity: number;
}

export interface FakeCardDetails {
  cardName: string;
  cardNumber: string;
  expiry: string;
  cvv: string;
}

export interface CompletedOrder {
  orderNumber: string;
  items: Array<{
    flavor: Flavor;
    secondFlavor?: Flavor;
    quantity: number;
    subtotal: number;
  }>;
  totalItems: number;
  totalDollars: number;
  customerName: string;
  cardDisplay: string;
}

export function getCartItemKey(flavorId: string, secondFlavorId?: string): string {
  if (!secondFlavorId || secondFlavorId === flavorId) {
    return flavorId;
  }
  return [flavorId, secondFlavorId].sort().join('+');
}

export function getItemUnitPrice(
  item: Pick<CartItem, 'secondFlavorId'> & { flavorId?: string },
  overrideUnitPrice?: number | null,
): number {
  const pupCup = Boolean(item.flavorId && isPupCup(item.flavorId));
  if (overrideUnitPrice !== undefined && overrideUnitPrice !== null) {
    const rounded = Math.round(overrideUnitPrice * 100) / 100;
    return pupCup ? Math.min(PUP_CUP_PRICE, rounded) : rounded;
  }
  if (pupCup) {
    return PUP_CUP_PRICE;
  }
  return item.secondFlavorId ? HALF_AND_HALF_PRICE : SNOWCONE_PRICE;
}

export function addToCart(
  cart: CartItem[],
  flavorId: string,
  quantity = 1,
  secondFlavorId?: string,
): CartItem[] {
  const safeQty = Math.min(MAX_ITEM_QUANTITY, Math.max(1, Math.floor(quantity)));
  const cleanSecond =
    !isPupCup(flavorId) && secondFlavorId && secondFlavorId !== flavorId && !isPupCup(secondFlavorId)
      ? secondFlavorId
      : undefined;
  const key = getCartItemKey(flavorId, cleanSecond);
  const existing = cart.find((item) => item.key === key);
  if (existing) {
    return cart.map((item) =>
      item.key === key
        ? { ...item, quantity: Math.min(MAX_ITEM_QUANTITY, item.quantity + safeQty) }
        : item,
    );
  }
  return [
    ...cart,
    {
      key,
      flavorId,
      ...(cleanSecond ? { secondFlavorId: cleanSecond } : {}),
      quantity: safeQty,
    },
  ];
}

export function updateQuantity(cart: CartItem[], itemKey: string, delta: number): CartItem[] {
  return cart
    .map((item) =>
      item.key === itemKey
        ? { ...item, quantity: Math.min(MAX_ITEM_QUANTITY, item.quantity + delta) }
        : item,
    )
    .filter((item) => item.quantity > 0);
}

export function removeFromCart(cart: CartItem[], itemKey: string): CartItem[] {
  return cart.filter((item) => item.key !== itemKey);
}

export function getItemCount(cart: CartItem[]): number {
  return cart.reduce((sum, item) => sum + item.quantity, 0);
}

export function getCartTotal(cart: CartItem[], overrideUnitPrice?: number | null): number {
  const total = cart.reduce(
    (sum, item) => sum + item.quantity * getItemUnitPrice(item, overrideUnitPrice),
    0,
  );
  return Math.round(total * 100) / 100;
}

export function formatPrice(dollars: number): string {
  const rounded = Math.round(dollars * 100) / 100;
  if (Number.isInteger(rounded)) {
    return `$${rounded}`;
  }
  return `$${rounded.toFixed(2)}`;
}

export function formatItemLabel(
  flavorName: string,
  secondFlavorName?: string,
  flavorId?: string,
): string {
  if (flavorId === PUP_CUP_ID || flavorName === PUP_CUP.name) {
    return PUP_CUP.name;
  }
  return secondFlavorName
    ? `1/2 ${flavorName} + 1/2 ${secondFlavorName}`
    : `${flavorName} Snowcone`;
}

export function createFakeOrder(
  cart: CartItem[],
  card: FakeCardDetails,
  randomNumber = Math.floor(1000 + Math.random() * 9000),
): CompletedOrder {
  const items = cart.map((item) => {
    const flavor = getFlavorById(item.flavorId);
    const secondFlavor = item.secondFlavorId ? getFlavorById(item.secondFlavorId) : undefined;
    const unitPrice = getItemUnitPrice(item);
    return {
      flavor,
      ...(secondFlavor ? { secondFlavor } : {}),
      quantity: item.quantity,
      subtotal: Math.round(item.quantity * unitPrice * 100) / 100,
    };
  });

  const totalItems = getItemCount(cart);
  const totalDollars = getCartTotal(cart);
  const trimmedName = card.cardName.trim();
  const trimmedNumber = card.cardNumber.trim();

  return {
    orderNumber: `SNOW-${randomNumber}`,
    items,
    totalItems,
    totalDollars,
    customerName: trimmedName || 'Snowcone Fan',
    cardDisplay: trimmedNumber || 'Saved Card',
  };
}
