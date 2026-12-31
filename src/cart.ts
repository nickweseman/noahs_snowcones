import { SNOWCONE_PRICE, getFlavorById, type Flavor } from './flavors';

export interface CartItem {
  flavorId: string;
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
    quantity: number;
    subtotal: number;
  }>;
  totalItems: number;
  totalDollars: number;
  customerName: string;
  cardDisplay: string;
}

export function addToCart(cart: CartItem[], flavorId: string, quantity = 1): CartItem[] {
  const safeQty = Math.max(1, Math.floor(quantity));
  const existing = cart.find((item) => item.flavorId === flavorId);
  if (existing) {
    return cart.map((item) =>
      item.flavorId === flavorId
        ? { ...item, quantity: item.quantity + safeQty }
        : item,
    );
  }
  return [...cart, { flavorId, quantity: safeQty }];
}

export function updateQuantity(cart: CartItem[], flavorId: string, delta: number): CartItem[] {
  return cart
    .map((item) =>
      item.flavorId === flavorId
        ? { ...item, quantity: item.quantity + delta }
        : item,
    )
    .filter((item) => item.quantity > 0);
}

export function removeFromCart(cart: CartItem[], flavorId: string): CartItem[] {
  return cart.filter((item) => item.flavorId !== flavorId);
}

export function getItemCount(cart: CartItem[]): number {
  return cart.reduce((sum, item) => sum + item.quantity, 0);
}

export function getCartTotal(cart: CartItem[], unitPrice = SNOWCONE_PRICE): number {
  return Math.round(getItemCount(cart) * unitPrice * 100) / 100;
}

export function formatPrice(dollars: number): string {
  const rounded = Math.round(dollars * 100) / 100;
  if (Number.isInteger(rounded)) {
    return `$${rounded}`;
  }
  return `$${rounded.toFixed(2)}`;
}

export function createFakeOrder(
  cart: CartItem[],
  card: FakeCardDetails,
  randomNumber = Math.floor(1000 + Math.random() * 9000),
): CompletedOrder {
  const items = cart.map((item) => {
    const flavor = getFlavorById(item.flavorId);
    return {
      flavor,
      quantity: item.quantity,
      subtotal: item.quantity * SNOWCONE_PRICE,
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
    cardDisplay: trimmedNumber || 'Play Card',
  };
}
