import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ADMIN_CODE_LENGTH,
  isValidAdminCode,
  sanitizeAdminCodeInput,
} from './adminAuth';
import {
  clearRemoteOrders,
  createRemoteOrder,
  deleteRemoteCoupon,
  deleteRemoteOrder,
  fetchCoupons,
  fetchOrders,
  fetchShopStatus,
  patchRemoteOrderStatus,
  saveRemoteCoupon,
  saveRemoteShopStatus,
} from './api';
import {
  MAX_ITEM_QUANTITY,
  addToCart,
  formatItemLabel,
  formatPrice,
  getCartTotal,
  getItemCount,
  getItemUnitPrice,
  removeFromCart,
  updateQuantity,
  type CartItem,
  type FakeCardDetails,
} from './cart';
import { ClosedShopCard } from './components/ClosedShopCard';
import { FallingSnowcones } from './components/FallingSnowcones';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BackspaceIcon,
  BagIcon,
  BellIcon,
  CheckIcon,
  CloseIcon,
  CreditCardIcon,
  LockIcon,
  MoonIcon,
  PrinterIcon,
  RefreshIcon,
  SunIcon,
  TrashIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from './components/Icons';
import { SHOP_DISPLAY_URL, ShopQrCode } from './components/ShopQrCode';
import { SnowconeArt } from './components/SnowconeArt';
import {
  deleteCoupon,
  findCoupon,
  loadCoupons,
  saveCoupons,
  upsertCoupon,
  type Coupon,
} from './coupons';
import {
  ALL_PREP_ITEMS,
  FLAVORS,
  HALF_AND_HALF_PRICE,
  PUP_CUP,
  PUP_CUP_PRICE,
  SNOWCONE_PRICE,
  getFlavorById,
  isPupCup,
} from './flavors';
import {
  detectNewPendingOrders,
  formatOrderItemsShort,
  loadAdminSoundEnabled,
  mergeAlertOrders,
  playNewOrderChime,
  primeOrderChime,
  saveAdminSoundEnabled,
} from './orderAlerts';
import {
  buildOrder,
  deleteOrder,
  formatOrderTime,
  getPrepSummary,
  hasCustomerName,
  loadOrders,
  saveOrders,
  toggleOrderStatus,
  type StoredOrder,
} from './orders';
import {
  DEFAULT_CLOSED_MESSAGE,
  MAX_CLOSED_MESSAGE_LENGTH,
  loadShopStatus,
  sanitizeClosedMessage,
  saveShopStatus,
  type ShopStatus,
} from './shopStatus';
import { createSyncGuard } from './syncGuard';
import { loadTheme, saveTheme, type ThemeMode } from './theme';

type Screen = 'shop' | 'checkout' | 'done' | 'admin';
type ShopMode = 'single' | 'half' | 'pup-cup';
type OrderFilter = 'all' | 'pending' | 'done';

const EMPTY_CARD: FakeCardDetails = {
  cardName: '',
  cardNumber: '',
  expiry: '',
  cvv: '',
};

const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

function formatCouponPriceLabel(pricePerSnowcone: number): string {
  return pricePerSnowcone === 0
    ? 'FREE ($0 each)'
    : `${formatPrice(pricePerSnowcone)} each`;
}

function formatCartCountLabel(cart: CartItem[], count: number, lowercase = false): string {
  if (count === 0) return 'Empty';
  const hasPupCup = cart.some((item) => isPupCup(item.flavorId));
  const hasSnowcone = cart.some((item) => !isPupCup(item.flavorId));
  let noun: string;
  if (hasPupCup && !hasSnowcone) {
    noun = count === 1 ? 'Pup Cup' : 'Pup Cups';
  } else if (hasSnowcone && !hasPupCup) {
    noun = count === 1 ? 'Snowcone' : 'Snowcones';
  } else {
    noun = count === 1 ? 'Item' : 'Items';
  }
  return `${count} ${lowercase ? noun.toLowerCase() : noun}`;
}

export function App() {
  const [screen, setScreen] = useState<Screen>('shop');
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(false);
  const [adminCodeInput, setAdminCodeInput] = useState<string>('');
  const [adminCodeError, setAdminCodeError] = useState<string | null>(null);
  const [adminCodeShake, setAdminCodeShake] = useState<boolean>(false);
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('all');
  const [shopMode, setShopMode] = useState<ShopMode>('single');
  const [selectedFlavorId, setSelectedFlavorId] = useState<string>(FLAVORS[0].id);
  const [secondFlavorId, setSecondFlavorId] = useState<string>(FLAVORS[1].id);
  const [qty, setQty] = useState<number>(1);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState<string>('');
  const [card, setCard] = useState<FakeCardDetails>(EMPTY_CARD);
  const [orders, setOrders] = useState<StoredOrder[]>(() => loadOrders());
  const [coupons, setCoupons] = useState<Coupon[]>(() => loadCoupons());
  const [couponInput, setCouponInput] = useState<string>('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);
  const [newCouponCode, setNewCouponCode] = useState<string>('');
  const [newCouponPrice, setNewCouponPrice] = useState<string>('0');
  const [completedOrder, setCompletedOrder] = useState<StoredOrder | null>(null);
  const [justAdded, setJustAdded] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState<boolean>(false);
  const [syncState, setSyncState] = useState<'loading' | 'live' | 'offline'>('loading');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [submittingOrder, setSubmittingOrder] = useState<boolean>(false);
  const [customerNameError, setCustomerNameError] = useState<boolean>(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [adminSoundEnabled, setAdminSoundEnabled] = useState<boolean>(() =>
    loadAdminSoundEnabled(),
  );
  const [newOrderAlerts, setNewOrderAlerts] = useState<StoredOrder[]>([]);
  const [shopStatus, setShopStatus] = useState<ShopStatus>(() => loadShopStatus());
  const [closedMessageInput, setClosedMessageInput] = useState<string>(
    () => loadShopStatus().closedMessage,
  );
  const [savingShopStatus, setSavingShopStatus] = useState<boolean>(false);
  const [closedMessageSaved, setClosedMessageSaved] = useState<boolean>(false);

  const adminResetTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const statusSavedTimerRef = useRef<number | null>(null);
  const syncGuardRef = useRef(createSyncGuard());
  // Kept across failed Pay taps so a retry re-sends the same order instead of a duplicate.
  const orderAttemptRef = useRef<{ randomNumber: number; now: Date } | null>(null);
  const customerNameRef = useRef<HTMLInputElement | null>(null);
  const adminInputRef = useRef<HTMLInputElement | null>(null);
  const ordersSectionRef = useRef<HTMLElement | null>(null);
  const isAdminActiveRef = useRef<boolean>(false);
  const adminSoundEnabledRef = useRef<boolean>(adminSoundEnabled);
  const seenOrderIdsRef = useRef<Set<string> | null>(null);

  isAdminActiveRef.current = screen === 'admin' && isAdminUnlocked;
  adminSoundEnabledRef.current = adminSoundEnabled;

  const clearAdminResetTimer = useCallback(() => {
    if (adminResetTimerRef.current !== null) {
      window.clearTimeout(adminResetTimerRef.current);
      adminResetTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearAdminResetTimer();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (statusSavedTimerRef.current !== null) {
        window.clearTimeout(statusSavedTimerRef.current);
      }
    };
  }, [clearAdminResetTimer]);

  const syncFromServer = useCallback(async (showSpinner = false) => {
    if (showSpinner) setIsRefreshing(true);
    const canApply = syncGuardRef.current.beginSync();
    try {
      const [remoteOrders, remoteCoupons, remoteStatus] = await Promise.all([
        fetchOrders(),
        fetchCoupons(),
        fetchShopStatus(),
      ]);
      if (canApply()) {
        setOrders(remoteOrders);
        setCoupons(remoteCoupons);
        setShopStatus(remoteStatus);
        if (isAdminActiveRef.current) {
          if (seenOrderIdsRef.current === null) {
            seenOrderIdsRef.current = new Set(remoteOrders.map((o) => o.id));
          } else {
            const newlyArrived = detectNewPendingOrders(seenOrderIdsRef.current, remoteOrders);
            for (const order of remoteOrders) {
              seenOrderIdsRef.current.add(order.id);
            }
            if (newlyArrived.length > 0 && adminSoundEnabledRef.current) {
              playNewOrderChime();
            }
            setNewOrderAlerts((prev) => mergeAlertOrders(prev, newlyArrived, remoteOrders));
          }
        }
      }
      setSyncState('live');
    } catch {
      setSyncState('offline');
    } finally {
      if (showSpinner) setIsRefreshing(false);
    }
  }, []);

  /** Runs a server write, then re-syncs so the screen always ends up matching the server. */
  const runMutation = useCallback(
    async <T,>(request: () => Promise<T>): Promise<T> => {
      const endMutation = syncGuardRef.current.beginMutation();
      try {
        return await request();
      } finally {
        endMutation();
        void syncFromServer();
      }
    },
    [syncFromServer],
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0b1120' : '#eff6ff');
    }
  }, [theme]);

  useEffect(() => {
    saveOrders(orders);
  }, [orders]);

  useEffect(() => {
    saveCoupons(coupons);
  }, [coupons]);

  useEffect(() => {
    saveShopStatus(shopStatus);
  }, [shopStatus]);

  useEffect(() => {
    if (!shopStatus.isOpen && screen === 'checkout') {
      setScreen('shop');
    }
  }, [shopStatus.isOpen, screen]);

  useEffect(() => {
    void syncFromServer();
    const handleVisibility = () => {
      if (!document.hidden) {
        void syncFromServer();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [syncFromServer]);

  useEffect(() => {
    if (screen === 'checkout') {
      setCheckoutError(null);
      setCustomerNameError(false);
      void fetchCoupons()
        .then((remoteCoupons) => {
          setCoupons(remoteCoupons);
          setSyncState('live');
        })
        .catch(() => setSyncState('offline'));
    }
  }, [screen]);

  useEffect(() => {
    if (screen !== 'admin' || !isAdminUnlocked) {
      seenOrderIdsRef.current = null;
      setNewOrderAlerts([]);
      return;
    }
    seenOrderIdsRef.current = null;
    setNewOrderAlerts([]);
    setClosedMessageInput(shopStatus.closedMessage);
    void syncFromServer();
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        void syncFromServer();
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [screen, isAdminUnlocked, syncFromServer]);

  useEffect(() => {
    if (!confirmClearAll) return;
    const timer = window.setTimeout(() => setConfirmClearAll(false), 5000);
    return () => window.clearTimeout(timer);
  }, [confirmClearAll]);

  const isHalfAndHalf = shopMode === 'half';
  const isPupCupMode = shopMode === 'pup-cup';
  const selectedFlavor = isPupCupMode ? PUP_CUP : getFlavorById(selectedFlavorId);
  const selectedSecondFlavor = isHalfAndHalf ? getFlavorById(secondFlavorId) : undefined;
  const currentConePrice = isPupCupMode
    ? PUP_CUP_PRICE
    : isHalfAndHalf
      ? HALF_AND_HALF_PRICE
      : SNOWCONE_PRICE;
  const itemCount = getItemCount(cart);
  const regularTotal = getCartTotal(cart);
  const activeCoupon = appliedCouponCode ? findCoupon(coupons, appliedCouponCode) ?? null : null;
  const total = getCartTotal(cart, activeCoupon ? activeCoupon.pricePerSnowcone : null);
  const prepSummary = getPrepSummary(orders);

  function handleSelectFirstFlavor(id: string) {
    if (isHalfAndHalf && id === secondFlavorId) {
      setSecondFlavorId(selectedFlavorId);
    }
    setSelectedFlavorId(id);
  }

  function handleSelectSecondFlavor(id: string) {
    if (id === selectedFlavorId) {
      setSelectedFlavorId(secondFlavorId);
    }
    setSecondFlavorId(id);
  }

  function handleSelectShopMode(nextMode: ShopMode) {
    setShopMode(nextMode);
    if (nextMode === 'half' && secondFlavorId === selectedFlavorId) {
      const other = FLAVORS.find((f) => f.id !== selectedFlavorId) ?? FLAVORS[1];
      setSecondFlavorId(other.id);
    }
  }

  function handleAddToCart() {
    const secondId = isHalfAndHalf ? secondFlavorId : undefined;
    setCart((prev) => addToCart(prev, selectedFlavor.id, qty, secondId));
    const label = isPupCupMode
      ? `${qty} ${qty === 1 ? 'Pup Cup' : 'Pup Cups'}`
      : selectedSecondFlavor
        ? `${qty} × 1/2 ${selectedFlavor.name} + 1/2 ${selectedSecondFlavor.name}`
        : `${qty} ${selectedFlavor.name}`;
    setJustAdded(label);
    setQty(1);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setJustAdded(null), 1800);
  }

  function handleToggleAdminSound() {
    const next = !adminSoundEnabled;
    setAdminSoundEnabled(next);
    saveAdminSoundEnabled(next);
    if (next) {
      primeOrderChime();
      playNewOrderChime();
    }
  }

  function handleViewAlertOrders() {
    if (orderFilter === 'done') {
      setOrderFilter('pending');
    }
    setNewOrderAlerts([]);
    ordersSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleToggleTheme() {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    saveTheme(next);
  }

  async function handleToggleShopOpen() {
    if (savingShopStatus) return;
    const nextStatus: ShopStatus = {
      isOpen: !shopStatus.isOpen,
      closedMessage: sanitizeClosedMessage(closedMessageInput),
    };
    setShopStatus(nextStatus);
    setClosedMessageInput(nextStatus.closedMessage);
    setSavingShopStatus(true);
    try {
      const saved = await runMutation(() => saveRemoteShopStatus(nextStatus));
      setShopStatus(saved);
      setClosedMessageInput(saved.closedMessage);
      setSyncState('live');
    } catch {
      setSyncState('offline');
    } finally {
      setSavingShopStatus(false);
    }
  }

  async function handleSaveClosedMessage(event: React.FormEvent) {
    event.preventDefault();
    if (savingShopStatus) return;
    const nextStatus: ShopStatus = {
      isOpen: shopStatus.isOpen,
      closedMessage: sanitizeClosedMessage(closedMessageInput),
    };
    setShopStatus(nextStatus);
    setClosedMessageInput(nextStatus.closedMessage);
    setSavingShopStatus(true);
    try {
      const saved = await runMutation(() => saveRemoteShopStatus(nextStatus));
      setShopStatus(saved);
      setClosedMessageInput(saved.closedMessage);
      setSyncState('live');
      setClosedMessageSaved(true);
      if (statusSavedTimerRef.current !== null) {
        window.clearTimeout(statusSavedTimerRef.current);
      }
      statusSavedTimerRef.current = window.setTimeout(() => setClosedMessageSaved(false), 2000);
    } catch {
      setSyncState('offline');
    } finally {
      setSavingShopStatus(false);
    }
  }

  async function handleApplyCoupon() {
    const trimmed = couponInput.trim();
    if (!trimmed) {
      setAppliedCouponCode(null);
      setCouponMessage(null);
      return;
    }
    let match = findCoupon(coupons, trimmed);
    if (!match) {
      // The code may have been added in the Admin Portal after this screen loaded.
      try {
        const latest = await fetchCoupons();
        setCoupons(latest);
        match = findCoupon(latest, trimmed);
      } catch {
        setAppliedCouponCode(null);
        setCouponMessage("Couldn't check that code right now. Tap Apply to try again!");
        return;
      }
    }
    if (!match) {
      setAppliedCouponCode(null);
      setCouponMessage(`No coupon found for "${trimmed.toUpperCase()}".`);
      return;
    }
    setAppliedCouponCode(match.code);
    setCouponInput(match.code);
    setCouponMessage(null);
  }

  function handleRemoveCoupon() {
    setAppliedCouponCode(null);
    setCouponInput('');
    setCouponMessage(null);
  }

  async function handleSaveCoupon(event: React.FormEvent) {
    event.preventDefault();
    const parsedPrice = Number.parseFloat(newCouponPrice);
    if (!newCouponCode.trim() || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return;
    }
    const codeToSave = newCouponCode;
    setCoupons((prev) => upsertCoupon(prev, codeToSave, parsedPrice));
    setNewCouponCode('');
    setNewCouponPrice('0');
    try {
      await runMutation(() => saveRemoteCoupon(codeToSave, parsedPrice));
      setSyncState('live');
    } catch {
      setSyncState('offline');
    }
  }

  async function handleDeleteCoupon(code: string) {
    setCoupons((prev) => deleteCoupon(prev, code));
    try {
      await runMutation(() => deleteRemoteCoupon(code));
      setSyncState('live');
    } catch {
      setSyncState('offline');
    }
  }

  function handleFillSavedCard() {
    setCard({
      cardName: customerName.trim() || 'Noah',
      cardNumber: '1234 5678 9012 3456',
      expiry: '12/99',
      cvv: '123',
    });
  }

  function handleExitAdmin() {
    clearAdminResetTimer();
    seenOrderIdsRef.current = null;
    setNewOrderAlerts([]);
    setConfirmClearAll(false);
    setIsAdminUnlocked(false);
    setAdminCodeInput('');
    setAdminCodeError(null);
    setAdminCodeShake(false);
    setOrderFilter('all');
    setScreen('shop');
  }

  function updateAdminCode(rawValue: string) {
    clearAdminResetTimer();
    const cleaned = sanitizeAdminCodeInput(rawValue);
    setAdminCodeInput(cleaned);
    setAdminCodeShake(false);

    if (isValidAdminCode(cleaned)) {
      primeOrderChime();
      setIsAdminUnlocked(true);
      setAdminCodeInput('');
      setAdminCodeError(null);
      return;
    }

    if (cleaned.length >= ADMIN_CODE_LENGTH) {
      setAdminCodeError('Wrong code — try again!');
      setAdminCodeShake(true);
      adminResetTimerRef.current = window.setTimeout(() => {
        setAdminCodeInput('');
        setAdminCodeShake(false);
        adminResetTimerRef.current = null;
      }, 450);
    } else if (adminCodeError) {
      setAdminCodeError(null);
    }
  }

  function handleKeypadDigit(digit: string) {
    const base = adminCodeInput.length >= ADMIN_CODE_LENGTH ? '' : adminCodeInput;
    updateAdminCode(base + digit);
  }

  function handleKeypadBackspace() {
    clearAdminResetTimer();
    setAdminCodeShake(false);
    setAdminCodeError(null);
    setAdminCodeInput((prev) => prev.slice(0, -1));
  }

  function handleKeypadClear() {
    clearAdminResetTimer();
    setAdminCodeShake(false);
    setAdminCodeError(null);
    setAdminCodeInput('');
  }

  async function handleCheckoutSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (submittingOrder) return;
    if (!hasCustomerName(customerName)) {
      setCustomerNameError(true);
      customerNameRef.current?.focus();
      return;
    }
    setSubmittingOrder(true);
    setCheckoutError(null);
    orderAttemptRef.current ??= {
      randomNumber: Math.floor(1000 + Math.random() * 9000),
      now: new Date(),
    };
    const draftOrder = buildOrder(cart, customerName, card, {
      ...orderAttemptRef.current,
      coupon: activeCoupon,
    });
    try {
      const savedOrder = await runMutation(() => createRemoteOrder(draftOrder));
      orderAttemptRef.current = null;
      setOrders((prev) => [savedOrder, ...prev.filter((o) => o.id !== savedOrder.id)]);
      setSyncState('live');
      setCompletedOrder(savedOrder);
      setCart([]);
      setCustomerName('');
      setCard(EMPTY_CARD);
      setAppliedCouponCode(null);
      setCouponInput('');
      setCouponMessage(null);
      setScreen('done');
    } catch {
      setSyncState('offline');
      setCheckoutError(
        "Couldn't reach the snowcone shop right now. Check your connection and tap Pay again!"
      );
    } finally {
      setSubmittingOrder(false);
    }
  }

  function handleStartOver() {
    setCompletedOrder(null);
    setShopMode('single');
    setSelectedFlavorId(FLAVORS[0].id);
    setSecondFlavorId(FLAVORS[1].id);
    setQty(1);
    setScreen('shop');
  }

  async function handleToggleOrderStatus(order: StoredOrder) {
    const nextStatus = order.status === 'done' ? 'pending' : 'done';
    setOrders((prev) => toggleOrderStatus(prev, order.id));
    if (nextStatus === 'done') {
      setNewOrderAlerts((prev) => prev.filter((alert) => alert.id !== order.id));
    }
    try {
      await runMutation(() => patchRemoteOrderStatus(order.id, nextStatus));
      setSyncState('live');
    } catch {
      setSyncState('offline');
    }
  }

  async function handleDeleteOrder(orderId: string) {
    setOrders((prev) => deleteOrder(prev, orderId));
    setNewOrderAlerts((prev) => prev.filter((alert) => alert.id !== orderId));
    try {
      await runMutation(() => deleteRemoteOrder(orderId));
      setSyncState('live');
    } catch {
      setSyncState('offline');
    }
  }

  async function handleClearAllOrders() {
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      return;
    }
    setOrders([]);
    setNewOrderAlerts([]);
    setConfirmClearAll(false);
    try {
      await runMutation(() => clearRemoteOrders());
      setSyncState('live');
    } catch {
      setSyncState('offline');
    }
  }

  const sortedOrders = [...orders].sort((a, b) => {
    if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
    return b.createdAt.localeCompare(a.createdAt);
  });

  const filteredOrders = sortedOrders.filter((order) => {
    if (orderFilter === 'pending') return order.status === 'pending';
    if (orderFilter === 'done') return order.status === 'done';
    return true;
  });

  const stageBackground = selectedSecondFlavor
    ? `linear-gradient(120deg, ${selectedFlavor.accentColor} 0%, ${selectedFlavor.accentColor} 49%, ${selectedSecondFlavor.accentColor} 51%, ${selectedSecondFlavor.accentColor} 100%)`
    : `radial-gradient(circle at 30% 20%, #ffffff 0%, ${selectedFlavor.accentColor} 72%)`;

  const showPrintPoster = screen === 'admin' && isAdminUnlocked;

  return (
    <div className={`page ${showPrintPoster ? 'has-print-poster' : ''}`}>
      <FallingSnowcones />
      {screen === 'admin' && isAdminUnlocked && newOrderAlerts.length > 0 && (
        <div
          className="admin-order-alert"
          role="alert"
          aria-live="assertive"
        >
          <div className="admin-order-alert-icon" aria-hidden="true">
            <BellIcon size={20} />
          </div>
          <div className="admin-order-alert-body">
            <div className="admin-order-alert-title">
              {newOrderAlerts.length === 1
                ? `New Order from ${newOrderAlerts[0].customerName}!`
                : `${newOrderAlerts.length} New Orders!`}
            </div>
            <div className="admin-order-alert-detail">
              {newOrderAlerts.length === 1
                ? `${formatOrderItemsShort(newOrderAlerts[0])} · ${
                    newOrderAlerts[0].totalDollars === 0
                      ? 'FREE ($0)'
                      : formatPrice(newOrderAlerts[0].totalDollars)
                  }`
                : newOrderAlerts
                    .slice(0, 3)
                    .map((order) => `${order.customerName} (${order.totalItems})`)
                    .join(' · ')}
            </div>
          </div>
          <div className="admin-order-alert-actions">
            <button
              type="button"
              className="admin-alert-view-btn"
              onClick={handleViewAlertOrders}
            >
              View
            </button>
            <button
              type="button"
              className="admin-alert-dismiss-btn"
              onClick={() => setNewOrderAlerts([])}
              aria-label="Dismiss new order notification"
            >
              <CloseIcon size={16} />
            </button>
          </div>
        </div>
      )}
      <header className="header">
        <div className="header-accent-bar" aria-hidden="true" />
        <div className="header-inner">
          <button
            type="button"
            className="brand-button"
            onClick={handleExitAdmin}
            aria-label="Noah's Snowcones Home"
          >
            <span className="brand-icon-wrap">
              <SnowconeArt flavor={selectedFlavor} secondFlavor={selectedSecondFlavor} size={38} />
            </span>
            <div className="brand-text">
              <h1>Noah&apos;s Snowcones</h1>
              {shopStatus.isOpen ? (
                <span className="price-pill">
                  {formatPrice(SNOWCONE_PRICE)} Cone · {formatPrice(HALF_AND_HALF_PRICE)} 1/2 &amp;
                  1/2 · {formatPrice(PUP_CUP_PRICE)} Pup Cup
                </span>
              ) : (
                <span className="price-pill closed-header-pill">Closed for Now</span>
              )}
            </div>
          </button>

          <div className="header-actions">
            {screen === 'shop' && shopStatus.isOpen && itemCount > 0 && (
              <button
                type="button"
                className="cart-pill-btn"
                onClick={() => setScreen('checkout')}
              >
                <BagIcon size={16} />
                <span>
                  {itemCount} · {formatPrice(regularTotal)}
                </span>
              </button>
            )}

            <button
              type="button"
              className="theme-toggle-btn"
              onClick={handleToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? <SunIcon size={18} /> : <MoonIcon size={18} />}
            </button>

            <button
              type="button"
              className={`admin-nav-btn ${screen === 'admin' ? 'active' : ''}`}
              onClick={() => {
                if (screen === 'admin') {
                  handleExitAdmin();
                } else {
                  clearAdminResetTimer();
                  setConfirmClearAll(false);
                  setAdminCodeInput('');
                  setAdminCodeError(null);
                  setAdminCodeShake(false);
                  setScreen('admin');
                }
              }}
            >
              {screen === 'admin' ? (
                <>
                  <ArrowLeftIcon size={15} />
                  <span>Shop</span>
                </>
              ) : (
                <>
                  <LockIcon size={14} />
                  <span>Admin</span>
                </>
              )}
              {screen !== 'admin' && prepSummary.pendingOrders > 0 && (
                <span
                  className="admin-badge"
                  aria-label={`${prepSummary.pendingOrders} pending orders`}
                >
                  {prepSummary.pendingOrders}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="main">
        {screen === 'shop' && !shopStatus.isOpen && <ClosedShopCard status={shopStatus} />}

        {screen === 'shop' && shopStatus.isOpen && (
          <>
            <section className="card product-card" aria-label="Build your snowcone">
              <div className="cone-stage" style={{ background: stageBackground }}>
                <div className="cone-art-ring">
                  <SnowconeArt
                    flavor={selectedFlavor}
                    secondFlavor={selectedSecondFlavor}
                    size={152}
                    className="cone-float"
                  />
                </div>
                <div className="cone-label">
                  {selectedSecondFlavor && (
                    <span className="stage-mode-badge">Half &amp; Half Mix</span>
                  )}
                  <h2>
                    {isPupCupMode
                      ? PUP_CUP.name
                      : selectedSecondFlavor
                        ? formatItemLabel(selectedFlavor.name, selectedSecondFlavor.name)
                        : `${selectedFlavor.name} Snowcone`}
                  </h2>
                  <p className="big-price">{formatPrice(currentConePrice)} each</p>
                </div>
              </div>

              <div className="section-block">
                <div className="mode-toggle" role="radiogroup" aria-label="Product style">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={shopMode === 'single'}
                    className={`mode-btn ${shopMode === 'single' ? 'selected' : ''}`}
                    onClick={() => handleSelectShopMode('single')}
                  >
                    <span className="mode-btn-title">1 Flavor</span>
                    <strong className="mode-btn-price">{formatPrice(SNOWCONE_PRICE)}</strong>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={shopMode === 'half'}
                    className={`mode-btn ${shopMode === 'half' ? 'selected' : ''}`}
                    onClick={() => handleSelectShopMode('half')}
                  >
                    <span className="mode-btn-title">1/2 &amp; 1/2</span>
                    <strong className="mode-btn-price">{formatPrice(HALF_AND_HALF_PRICE)}</strong>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={shopMode === 'pup-cup'}
                    className={`mode-btn ${shopMode === 'pup-cup' ? 'selected' : ''}`}
                    onClick={() => handleSelectShopMode('pup-cup')}
                  >
                    <span className="mode-btn-title">Pup Cup</span>
                    <strong className="mode-btn-price">{formatPrice(PUP_CUP_PRICE)}</strong>
                  </button>
                </div>
              </div>

              {!isPupCupMode && (
                <div className="section-block">
                  <div className="step-header">
                    <span className="step-pill">Step 1</span>
                    <h3 className="step-heading">
                      {isHalfAndHalf ? 'Pick First Half' : 'Pick a Flavor'}
                    </h3>
                  </div>
                  <div
                    className="flavor-grid"
                    role="radiogroup"
                    aria-label={isHalfAndHalf ? 'First half flavor' : 'Snowcone flavors'}
                  >
                    {FLAVORS.map((flavor, idx) => {
                      const isSelected = flavor.id === selectedFlavor.id;
                      const isWide = idx === FLAVORS.length - 1 && FLAVORS.length % 2 === 1;
                      return (
                        <button
                          key={flavor.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          className={`flavor-btn ${isSelected ? 'selected' : ''} ${
                            isWide ? 'flavor-btn-wide' : ''
                          }`}
                          style={{
                            background: `linear-gradient(135deg, ${flavor.primaryColor}, ${flavor.secondaryColor})`,
                            color: flavor.textColor,
                          }}
                          onClick={() => handleSelectFirstFlavor(flavor.id)}
                        >
                          {isSelected && (
                            <span className="flavor-check" aria-hidden="true">
                              <CheckIcon size={14} />
                            </span>
                          )}
                          <SnowconeArt flavor={flavor} size={50} className="flavor-btn-art" />
                          <span className="flavor-btn-text">
                            <span className="flavor-name">{flavor.name}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {isHalfAndHalf && (
                <div className="section-block">
                  <div className="step-header">
                    <span className="step-pill">Step 2</span>
                    <h3 className="step-heading">Pick Second Half</h3>
                  </div>
                  <div className="flavor-grid" role="radiogroup" aria-label="Second half flavor">
                    {FLAVORS.map((flavor, idx) => {
                      const isSelected = flavor.id === secondFlavorId;
                      const isWide = idx === FLAVORS.length - 1 && FLAVORS.length % 2 === 1;
                      return (
                        <button
                          key={flavor.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          className={`flavor-btn ${isSelected ? 'selected' : ''} ${
                            isWide ? 'flavor-btn-wide' : ''
                          }`}
                          style={{
                            background: `linear-gradient(135deg, ${flavor.primaryColor}, ${flavor.secondaryColor})`,
                            color: flavor.textColor,
                          }}
                          onClick={() => handleSelectSecondFlavor(flavor.id)}
                        >
                          {isSelected && (
                            <span className="flavor-check" aria-hidden="true">
                              <CheckIcon size={14} />
                            </span>
                          )}
                          <SnowconeArt flavor={flavor} size={50} className="flavor-btn-art" />
                          <span className="flavor-btn-text">
                            <span className="flavor-name">{flavor.name}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="section-block buy-row">
                <div className="qty-picker" aria-label="How many snowcones">
                  <button
                    type="button"
                    className="qty-btn"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Less"
                  >
                    −
                  </button>
                  <span className="qty-value" aria-live="polite">
                    {qty}
                  </span>
                  <button
                    type="button"
                    className="qty-btn"
                    onClick={() => setQty((q) => Math.min(MAX_ITEM_QUANTITY, q + 1))}
                    aria-label="More"
                  >
                    +
                  </button>
                </div>

                <button type="button" className="primary-btn add-btn" onClick={handleAddToCart}>
                  <BagIcon size={19} />
                  <span>Add to Cart — {formatPrice(qty * currentConePrice)}</span>
                </button>
              </div>

              {justAdded && (
                <div className="added-toast" role="status">
                  <CheckIcon size={17} />
                  <span>Added {justAdded} to your cart!</span>
                </div>
              )}
            </section>

            <section className="card cart-card" aria-label="Your cart">
              <div className="cart-header">
                <h3>Your Cart</h3>
                <span className="cart-count-pill">
                  {formatCartCountLabel(cart, itemCount, true)}
                </span>
              </div>

              {cart.length === 0 ? (
                <p className="empty-cart">Pick a flavor or Pup Cup above and tap Add to Cart!</p>
              ) : (
                <>
                  <ul className="cart-list">
                    {cart.map((item) => {
                      const flavor = getFlavorById(item.flavorId);
                      const secondFlavor = item.secondFlavorId
                        ? getFlavorById(item.secondFlavorId)
                        : undefined;
                      const unitPrice = getItemUnitPrice(item);
                      const label = formatItemLabel(flavor.name, secondFlavor?.name, item.flavorId);
                      return (
                        <li key={item.key} className="cart-item">
                          <div className="cart-item-info">
                            <SnowconeArt flavor={flavor} secondFlavor={secondFlavor} size={42} />
                            <div>
                              <div className="cart-item-name">{label}</div>
                              <div className="cart-item-sub">
                                {formatPrice(unitPrice)} × {item.quantity} ={' '}
                                <strong>{formatPrice(item.quantity * unitPrice)}</strong>
                              </div>
                            </div>
                          </div>

                          <div className="cart-item-actions">
                            <button
                              type="button"
                              className="mini-btn"
                              onClick={() => setCart((c) => updateQuantity(c, item.key, -1))}
                              aria-label={`Remove one ${label}`}
                            >
                              −
                            </button>
                            <span className="mini-qty">{item.quantity}</span>
                            <button
                              type="button"
                              className="mini-btn"
                              onClick={() => setCart((c) => updateQuantity(c, item.key, 1))}
                              aria-label={`Add one ${label}`}
                            >
                              +
                            </button>
                            <button
                              type="button"
                              className="remove-btn"
                              onClick={() => setCart((c) => removeFromCart(c, item.key))}
                              aria-label={`Remove all ${label}`}
                            >
                              <CloseIcon size={15} />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="cart-footer">
                    <div className="cart-total">
                      <span className="cart-total-label">Total</span>
                      <strong>{formatPrice(regularTotal)}</strong>
                    </div>
                    <button
                      type="button"
                      className="primary-btn checkout-btn"
                      onClick={() => setScreen('checkout')}
                    >
                      <span>Check Out</span>
                      <ArrowRightIcon size={18} />
                    </button>
                  </div>
                </>
              )}
            </section>

            <section className="card qr-card" aria-label="Share this shop">
              <div className="qr-card-content">
                <ShopQrCode size={168} />
                <div className="qr-card-text">
                  <span className="eyebrow-label">Scan &amp; Order</span>
                  <h3>Share Noah&apos;s Snowcones</h3>
                  <p className="qr-subtitle">
                    Scan this code with any phone camera to open the shop!
                  </p>
                  <div className="qr-url-pill">{SHOP_DISPLAY_URL}</div>
                </div>
              </div>
            </section>
          </>
        )}

        {screen === 'checkout' && (
          <section className="card checkout-card" aria-label="Checkout">
            <div className="checkout-banner">Quick &amp; Easy Checkout</div>

            <div className="checkout-summary">
              <div className="checkout-summary-left">
                <BagIcon size={18} />
                <span>{formatCartCountLabel(cart, itemCount)}</span>
              </div>
              <span className="summary-price-wrap">
                {activeCoupon && total !== regularTotal && (
                  <span className="strike-price">{formatPrice(regularTotal)}</span>
                )}
                <strong>Total: {total === 0 ? 'FREE ($0)' : formatPrice(total)}</strong>
              </span>
            </div>

            <div className="coupon-box">
              <div className="coupon-row">
                <label className="sr-only" htmlFor="checkout-coupon">
                  Coupon Code
                </label>
                <input
                  id="checkout-coupon"
                  type="text"
                  className="coupon-input"
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value);
                    if (couponMessage) setCouponMessage(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleApplyCoupon();
                    }
                  }}
                  placeholder="Have a coupon code?"
                  autoComplete="off"
                />
                <button
                  type="button"
                  className="secondary-btn apply-coupon-btn"
                  onClick={() => void handleApplyCoupon()}
                >
                  Apply
                </button>
              </div>

              {activeCoupon && (
                <div className="coupon-applied" role="status">
                  <span>
                    Coupon <strong>{activeCoupon.code}</strong> applied —{' '}
                    {formatCouponPriceLabel(activeCoupon.pricePerSnowcone)}!
                  </span>
                  <button
                    type="button"
                    className="coupon-remove-btn"
                    onClick={handleRemoveCoupon}
                  >
                    Remove
                  </button>
                </div>
              )}

              {appliedCouponCode && !activeCoupon && !couponMessage && (
                <div className="coupon-error" role="status">
                  Coupon {appliedCouponCode} isn&apos;t available anymore.
                </div>
              )}

              {couponMessage && (
                <div className="coupon-error" role="status">
                  {couponMessage}
                </div>
              )}
            </div>

            <form className="checkout-form" onSubmit={handleCheckoutSubmit} noValidate>
              <label className="field customer-field">
                <span>Customer Name (required)</span>
                <input
                  ref={customerNameRef}
                  type="text"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    if (customerNameError) setCustomerNameError(false);
                  }}
                  required
                  aria-invalid={customerNameError}
                  aria-describedby={customerNameError ? 'customer-name-error' : undefined}
                  placeholder="Who is this order for?"
                  autoComplete="off"
                />
              </label>

              {customerNameError && (
                <div id="customer-name-error" className="checkout-error" role="alert">
                  Tell us your name so we know whose order it is!
                </div>
              )}

              <div className="form-divider" />

              <div className="form-header-row">
                <h2 className="form-section-title">
                  <CreditCardIcon size={20} />
                  <span>Credit Card</span>
                </h2>
                <button
                  type="button"
                  className="secondary-btn fill-btn"
                  onClick={handleFillSavedCard}
                >
                  Use Saved Card
                </button>
              </div>

              <label className="field">
                <span>Name on Card</span>
                <input
                  type="text"
                  value={card.cardName}
                  onChange={(e) => setCard((c) => ({ ...c, cardName: e.target.value }))}
                  placeholder="Noah"
                  autoComplete="off"
                />
              </label>

              <label className="field">
                <span>Card Number</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={card.cardNumber}
                  onChange={(e) => setCard((c) => ({ ...c, cardNumber: e.target.value }))}
                  placeholder="1234 5678 9012 3456"
                  autoComplete="off"
                />
              </label>

              <div className="field-row">
                <label className="field">
                  <span>Exp Date</span>
                  <input
                    type="text"
                    value={card.expiry}
                    onChange={(e) => setCard((c) => ({ ...c, expiry: e.target.value }))}
                    placeholder="12/99"
                    autoComplete="off"
                  />
                </label>

                <label className="field">
                  <span>Secret Code</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={card.cvv}
                    onChange={(e) => setCard((c) => ({ ...c, cvv: e.target.value }))}
                    placeholder="123"
                    autoComplete="off"
                  />
                </label>
              </div>

              {checkoutError && (
                <div className="checkout-error" role="alert">
                  {checkoutError}
                </div>
              )}

              <div className="checkout-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  disabled={submittingOrder}
                  onClick={() => setScreen('shop')}
                >
                  <ArrowLeftIcon size={16} />
                  <span>Back</span>
                </button>
                <button type="submit" className="primary-btn pay-btn" disabled={submittingOrder}>
                  {submittingOrder
                    ? 'Sending Order...'
                    : total === 0
                      ? 'Place Free Order!'
                      : `Pay ${formatPrice(total)}!`}
                </button>
              </div>
            </form>
          </section>
        )}

        {screen === 'done' && completedOrder && (
          <section className="card done-card" aria-label="Order complete">
            <div className="done-badge-icon" aria-hidden="true">
              <CheckIcon size={26} />
            </div>

            <div className="done-art">
              <SnowconeArt
                flavor={getFlavorById(completedOrder.items[0]?.flavorId ?? FLAVORS[0].id)}
                secondFlavor={
                  completedOrder.items[0]?.secondFlavorId
                    ? getFlavorById(completedOrder.items[0].secondFlavorId)
                    : undefined
                }
                size={136}
                className="cone-bounce"
              />
            </div>

            <h2 className="done-title">Yay! Order Placed!</h2>
            <p className="done-subtitle">
              Thank you, <strong>{completedOrder.customerName}</strong>!
            </p>
            <div className="order-badge">Order #{completedOrder.orderNumber}</div>

            {completedOrder.couponCode && (
              <div className="receipt-coupon-pill">
                Coupon Used: <strong>{completedOrder.couponCode}</strong>
              </div>
            )}

            <ul className="receipt-list">
              {completedOrder.items.map((item, idx) => (
                <li
                  key={`${item.flavorId}-${item.secondFlavorId ?? 'single'}-${idx}`}
                  className="receipt-item"
                >
                  <span>
                    {item.quantity} ×{' '}
                    {formatItemLabel(item.flavorName, item.secondFlavorName, item.flavorId)}
                  </span>
                  <strong>{formatPrice(item.subtotal)}</strong>
                </li>
              ))}
              <li className="receipt-total">
                <span>Total Paid</span>
                <strong>
                  {completedOrder.totalDollars === 0
                    ? 'FREE ($0)'
                    : formatPrice(completedOrder.totalDollars)}
                </strong>
              </li>
            </ul>

            <p className="card-used">Card: {completedOrder.cardDisplay}</p>

            <button type="button" className="primary-btn again-btn" onClick={handleStartOver}>
              Order More Snowcones!
            </button>
          </section>
        )}

        {screen === 'admin' && !isAdminUnlocked && (
          <section className="card admin-lock-card" aria-label="Admin Portal login">
            <div className="admin-lock-header">
              <div className="admin-lock-icon" aria-hidden="true">
                <LockIcon size={24} />
              </div>
              <h2 className="admin-title">Admin Portal</h2>
              <p className="admin-subtitle">Enter the {ADMIN_CODE_LENGTH}-digit code to unlock</p>
            </div>

            <div className="pin-entry-area">
              <label className="sr-only" htmlFor="admin-pin-input">
                Admin Code
              </label>
              <input
                ref={adminInputRef}
                id="admin-pin-input"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={ADMIN_CODE_LENGTH}
                className="pin-hidden-input"
                value={adminCodeInput}
                onChange={(e) => updateAdminCode(e.target.value)}
                autoComplete="off"
                autoFocus
                aria-label="Admin Code"
              />

              <div
                className={`pin-slots ${adminCodeShake ? 'pin-shake' : ''}`}
                onClick={() => adminInputRef.current?.focus()}
                role="presentation"
              >
                {Array.from({ length: ADMIN_CODE_LENGTH }).map((_, index) => {
                  const isFilled = index < adminCodeInput.length;
                  const isActive = index === adminCodeInput.length;
                  return (
                    <div
                      key={index}
                      className={`pin-slot ${isFilled ? 'filled' : ''} ${
                        isActive ? 'active' : ''
                      } ${adminCodeError ? 'error' : ''}`}
                    >
                      {isFilled && <span className="pin-dot" />}
                    </div>
                  );
                })}
              </div>

              {adminCodeError && (
                <div className="checkout-error pin-error-msg" role="alert">
                  {adminCodeError}
                </div>
              )}

              <div className="pin-keypad" role="group" aria-label="Admin code keypad">
                {KEYPAD_DIGITS.map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    className="keypad-btn"
                    onClick={() => handleKeypadDigit(digit)}
                  >
                    {digit}
                  </button>
                ))}
                <button
                  type="button"
                  className="keypad-btn keypad-action"
                  onClick={handleKeypadClear}
                  aria-label="Clear code"
                >
                  Clear
                </button>
                <button
                  type="button"
                  className="keypad-btn"
                  onClick={() => handleKeypadDigit('0')}
                >
                  0
                </button>
                <button
                  type="button"
                  className="keypad-btn keypad-action"
                  onClick={handleKeypadBackspace}
                  aria-label="Delete last digit"
                >
                  <BackspaceIcon size={20} />
                </button>
              </div>
            </div>

            <button
              type="button"
              className="secondary-btn admin-lock-back-btn"
              onClick={handleExitAdmin}
            >
              <ArrowLeftIcon size={16} />
              <span>Back to Shop</span>
            </button>
          </section>
        )}

        {screen === 'admin' && isAdminUnlocked && (
          <>
            <section className="card admin-summary-card" aria-label="Today's snowcone prep summary">
              <div className="admin-header-row">
                <div>
                  <span className="eyebrow-label">Stand Dashboard</span>
                  <h2 className="admin-title">Admin Portal</h2>
                </div>
                <div className="admin-header-btns">
                  <button
                    type="button"
                    className={`secondary-btn sound-toggle-btn ${adminSoundEnabled ? 'sound-on' : ''}`}
                    onClick={handleToggleAdminSound}
                    aria-pressed={adminSoundEnabled}
                    aria-label={adminSoundEnabled ? 'Mute new order chime' : 'Unmute new order chime'}
                    title={adminSoundEnabled ? 'Chime On (click to mute)' : 'Chime Muted (click to turn on)'}
                  >
                    {adminSoundEnabled ? <VolumeOnIcon size={15} /> : <VolumeOffIcon size={15} />}
                    <span>{adminSoundEnabled ? 'Sound On' : 'Muted'}</span>
                  </button>
                  <button
                    type="button"
                    className="secondary-btn refresh-btn"
                    onClick={() => void syncFromServer(true)}
                    disabled={isRefreshing}
                  >
                    <RefreshIcon size={15} className={isRefreshing ? 'spin-icon' : ''} />
                    <span>{isRefreshing ? 'Syncing' : 'Refresh'}</span>
                  </button>
                  <button type="button" className="secondary-btn" onClick={handleExitAdmin}>
                    <ArrowLeftIcon size={15} />
                    <span>Shop</span>
                  </button>
                </div>
              </div>

              <div className={`sync-banner sync-${syncState}`} role="status">
                <span className={`sync-dot sync-dot-${syncState}`} aria-hidden="true" />
                <span>
                  {syncState === 'live' &&
                    'Live · Orders & coupons sync across all phones automatically'}
                  {syncState === 'loading' && 'Connecting to shared order list...'}
                  {syncState === 'offline' &&
                    "Offline · Showing cached data from this device"}
                </span>
              </div>

              <div className={`admin-stand-status ${shopStatus.isOpen ? 'is-open' : 'is-closed'}`}>
                <div className="admin-stand-status-top">
                  <div className="admin-stand-status-info">
                    <span
                      className={`stand-status-dot ${shopStatus.isOpen ? 'open' : 'closed'}`}
                      aria-hidden="true"
                    />
                    <div>
                      <div className="admin-stand-status-title">
                        {shopStatus.isOpen ? 'Stand is Open' : 'Stand is Closed'}
                      </div>
                      <div className="admin-stand-status-sub">
                        {shopStatus.isOpen
                          ? 'Customers can pick flavors and place orders'
                          : 'Showing the sleepy closed sign on the storefront'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={
                      shopStatus.isOpen
                        ? 'secondary-btn stand-toggle-btn close-stand-btn'
                        : 'primary-btn stand-toggle-btn open-stand-btn'
                    }
                    onClick={() => void handleToggleShopOpen()}
                    disabled={savingShopStatus}
                  >
                    {shopStatus.isOpen ? 'Close the Stand' : 'Open the Stand'}
                  </button>
                </div>

                {!shopStatus.isOpen && (
                  <form className="closed-note-form" onSubmit={(e) => void handleSaveClosedMessage(e)}>
                    <label className="sr-only" htmlFor="closed-sign-message">
                      Closed Sign Message
                    </label>
                    <input
                      id="closed-sign-message"
                      type="text"
                      value={closedMessageInput}
                      maxLength={MAX_CLOSED_MESSAGE_LENGTH}
                      onChange={(e) => setClosedMessageInput(e.target.value)}
                      placeholder={DEFAULT_CLOSED_MESSAGE}
                      autoComplete="off"
                    />
                    <button
                      type="submit"
                      className="secondary-btn save-note-btn"
                      disabled={savingShopStatus}
                    >
                      {closedMessageSaved ? 'Saved!' : 'Save Sign'}
                    </button>
                  </form>
                )}
              </div>

              <div className="stats-grid">
                <div className="stat-box stat-todo">
                  <span className="stat-value">{prepSummary.pendingCones}</span>
                  <span className="stat-label">To Make</span>
                </div>
                <div className="stat-box stat-total">
                  <span className="stat-value">{prepSummary.totalCones}</span>
                  <span className="stat-label">Total Ordered</span>
                </div>
                <div className="stat-box stat-money">
                  <span className="stat-value">{formatPrice(prepSummary.totalDollars)}</span>
                  <span className="stat-label">Total Sales</span>
                </div>
              </div>

              <h3 className="section-subheading">Items Needed to Make</h3>
              <div className="prep-flavor-grid">
                {ALL_PREP_ITEMS.map((flavor) => {
                  const toMake = prepSummary.pendingByFlavor[flavor.id] ?? 0;
                  const totalFlavor = prepSummary.totalByFlavor[flavor.id] ?? 0;
                  return (
                    <div
                      key={flavor.id}
                      className={`prep-flavor-card ${toMake > 0 ? 'has-pending' : ''}`}
                      style={{
                        borderLeftColor: flavor.primaryColor,
                      }}
                    >
                      <SnowconeArt flavor={flavor} size={44} />
                      <div className="prep-flavor-info">
                        <div className="prep-flavor-name">{flavor.name}</div>
                        <div className="prep-flavor-count">
                          <strong>{toMake}</strong> to make
                        </div>
                        <div className="prep-flavor-day">{totalFlavor} total ordered</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section
              ref={ordersSectionRef}
              className="card admin-orders-card"
              aria-label="All orders"
            >
              <div className="cart-header">
                <div>
                  <h3>All Orders ({prepSummary.totalOrders})</h3>
                </div>
                {orders.length > 0 && (
                  <button
                    type="button"
                    className={`clear-all-btn ${confirmClearAll ? 'confirming' : ''}`}
                    onClick={handleClearAllOrders}
                  >
                    {confirmClearAll ? 'Tap Again to Clear All' : 'Clear All'}
                  </button>
                )}
              </div>

              {orders.length > 0 && (
                <div className="filter-tabs" role="tablist" aria-label="Filter orders">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={orderFilter === 'all'}
                    className={`filter-tab ${orderFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setOrderFilter('all')}
                  >
                    All ({orders.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={orderFilter === 'pending'}
                    className={`filter-tab ${orderFilter === 'pending' ? 'active' : ''}`}
                    onClick={() => setOrderFilter('pending')}
                  >
                    To Make ({prepSummary.pendingOrders})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={orderFilter === 'done'}
                    className={`filter-tab ${orderFilter === 'done' ? 'active' : ''}`}
                    onClick={() => setOrderFilter('done')}
                  >
                    Made ({orders.length - prepSummary.pendingOrders})
                  </button>
                </div>
              )}

              {filteredOrders.length === 0 ? (
                <p className="empty-cart">
                  {orders.length === 0
                    ? 'No orders yet! Orders placed in the shop will show up here.'
                    : 'No orders in this filter.'}
                </p>
              ) : (
                <ul className="order-list">
                  {filteredOrders.map((order) => {
                    const isDone = order.status === 'done';
                    return (
                      <li
                        key={order.id}
                        className={`order-card ${isDone ? 'order-done' : 'order-pending'}`}
                      >
                        <div className="order-card-top">
                          <div>
                            <div className="order-customer">{order.customerName}</div>
                            <div className="order-meta">
                              #{order.orderNumber}
                              {order.createdAt ? ` · ${formatOrderTime(order.createdAt)}` : ''}
                              {' · '}
                              <strong>
                                {order.totalDollars === 0
                                  ? 'FREE ($0)'
                                  : formatPrice(order.totalDollars)}
                              </strong>
                              {order.couponCode && (
                                <span className="order-coupon-tag">
                                  {' '}
                                  · Coupon: {order.couponCode}
                                </span>
                              )}
                            </div>
                          </div>
                          <span className={`status-pill ${isDone ? 'done' : 'pending'}`}>
                            {isDone ? 'Made' : 'To Make'}
                          </span>
                        </div>

                        <ul className="order-items-list">
                          {order.items.map((item, idx) => {
                            const flavor = getFlavorById(item.flavorId);
                            const secondFlavor = item.secondFlavorId
                              ? getFlavorById(item.secondFlavorId)
                              : undefined;
                            return (
                              <li
                                key={`${item.flavorId}-${item.secondFlavorId ?? 'single'}-${idx}`}
                                className="order-item-chip"
                              >
                                <SnowconeArt
                                  flavor={flavor}
                                  secondFlavor={secondFlavor}
                                  size={26}
                                />
                                <span>
                                  <strong>{item.quantity} ×</strong>{' '}
                                  {secondFlavor
                                    ? `1/2 ${item.flavorName} + 1/2 ${item.secondFlavorName}`
                                    : item.flavorName}
                                </span>
                              </li>
                            );
                          })}
                        </ul>

                        <div className="order-card-actions">
                          <button
                            type="button"
                            className={isDone ? 'secondary-btn toggle-btn' : 'primary-btn toggle-btn'}
                            onClick={() => void handleToggleOrderStatus(order)}
                          >
                            {isDone ? (
                              <span>Mark To Make</span>
                            ) : (
                              <>
                                <CheckIcon size={16} />
                                <span>Mark Made</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            className="remove-btn"
                            onClick={() => void handleDeleteOrder(order.id)}
                            aria-label={`Delete order ${order.orderNumber}`}
                          >
                            <TrashIcon size={16} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="card admin-coupons-card" aria-label="Coupon codes">
              <div className="cart-header">
                <h3>Coupon Codes</h3>
                <span className="cart-count-pill">Price Override</span>
              </div>

              <form className="coupon-admin-form" onSubmit={handleSaveCoupon}>
                <div className="coupon-admin-inputs">
                  <label className="field">
                    <span>Code</span>
                    <input
                      type="text"
                      value={newCouponCode}
                      onChange={(e) => setNewCouponCode(e.target.value)}
                      maxLength={40}
                      placeholder="FREE"
                      autoComplete="off"
                    />
                  </label>

                  <label className="field">
                    <span>Price Each ($)</span>
                    <input
                      type="number"
                      min="0"
                      step="0.25"
                      value={newCouponPrice}
                      onChange={(e) => setNewCouponPrice(e.target.value)}
                      placeholder="0"
                    />
                  </label>
                </div>

                <div className="coupon-presets-row">
                  <button
                    type="button"
                    className="preset-chip"
                    onClick={() => setNewCouponPrice('0')}
                  >
                    FREE ($0)
                  </button>
                  <button
                    type="button"
                    className="preset-chip"
                    onClick={() => setNewCouponPrice('1')}
                  >
                    Half Off ($1)
                  </button>
                  <button
                    type="button"
                    className="preset-chip"
                    onClick={() => setNewCouponPrice('0.5')}
                  >
                    $0.50
                  </button>
                  <button type="submit" className="primary-btn save-coupon-btn">
                    Save Coupon
                  </button>
                </div>
              </form>

              {coupons.length === 0 ? (
                <p className="empty-cart">
                  No coupons yet! Add a code above (like FREE for $0) to let customers override the
                  snowcone price.
                </p>
              ) : (
                <ul className="coupon-list">
                  {coupons.map((coupon) => (
                    <li key={coupon.code} className="coupon-list-item">
                      <div className="coupon-list-info">
                        <span className="coupon-code-pill">{coupon.code}</span>
                        <span className="coupon-price-text">
                          {formatCouponPriceLabel(coupon.pricePerSnowcone)}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="remove-btn"
                        onClick={() => void handleDeleteCoupon(coupon.code)}
                        aria-label={`Delete coupon ${coupon.code}`}
                      >
                        <TrashIcon size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card admin-qr-card" aria-label="Printable shop QR code">
              <div className="cart-header">
                <div>
                  <span className="eyebrow-label">Stand Signage</span>
                  <h3>Shop QR Code</h3>
                </div>
                <button
                  type="button"
                  className="primary-btn print-qr-btn"
                  onClick={() => window.print()}
                >
                  <PrinterIcon size={17} />
                  <span>Print QR Sign</span>
                </button>
              </div>
              <div className="qr-card-content">
                <ShopQrCode size={176} />
                <div className="qr-card-text">
                  <p className="qr-subtitle">
                    Show this code on your screen or print a sign for the stand so anyone can scan
                    and order!
                  </p>
                  <div className="qr-url-pill">{SHOP_DISPLAY_URL}</div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="build-footer">
        <nav className="footer-links" aria-label="More games">
          <a
            href="https://tvquest.nickweseman.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-link-pill"
          >
            📺 Play TV Quest
          </a>
          <a
            href="https://chungiegames.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-link-pill"
          >
            🕹️ Chungie Games: free games for kids
          </a>
        </nav>
        <div className="build-sha">Build {__BUILD_SHA__}</div>
      </footer>

      {showPrintPoster && (
        <section className="print-qr-poster" aria-hidden="true">
          <div className="print-poster-cones">
            <SnowconeArt flavor={FLAVORS[0]} size={72} />
            <SnowconeArt flavor={FLAVORS[1]} secondFlavor={FLAVORS[3]} size={88} />
            <SnowconeArt flavor={FLAVORS[2]} size={72} />
          </div>
          <h1 className="print-poster-title">Noah&apos;s Snowcones</h1>
          <p className="print-poster-prices">
            {formatPrice(SNOWCONE_PRICE)} Single · {formatPrice(HALF_AND_HALF_PRICE)} Half &amp;
            Half · {formatPrice(PUP_CUP_PRICE)} Pup Cup
          </p>
          <div className="print-poster-qr">
            <ShopQrCode size={320} />
          </div>
          <p className="print-poster-cta">Scan to Order!</p>
          <p className="print-poster-url">{SHOP_DISPLAY_URL}</p>
        </section>
      )}
    </div>
  );
}
