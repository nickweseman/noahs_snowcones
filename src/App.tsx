import { useCallback, useEffect, useState } from 'react';
import { isValidAdminCode } from './adminAuth';
import {
  clearRemoteOrders,
  createRemoteOrder,
  deleteRemoteCoupon,
  deleteRemoteOrder,
  fetchCoupons,
  fetchOrders,
  patchRemoteOrderStatus,
  saveRemoteCoupon,
} from './api';
import {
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
import { FallingSnowcones } from './components/FallingSnowcones';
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
import { FLAVORS, HALF_AND_HALF_PRICE, SNOWCONE_PRICE, getFlavorById } from './flavors';
import {
  buildOrder,
  deleteOrder,
  formatOrderTime,
  getPrepSummary,
  loadOrders,
  saveOrders,
  toggleOrderStatus,
  type StoredOrder,
} from './orders';
import { loadTheme, saveTheme, type ThemeMode } from './theme';

type Screen = 'shop' | 'checkout' | 'done' | 'admin';

const EMPTY_CARD: FakeCardDetails = {
  cardName: '',
  cardNumber: '',
  expiry: '',
  cvv: '',
};

function formatCouponPriceLabel(pricePerSnowcone: number): string {
  return pricePerSnowcone === 0
    ? 'FREE ($0 each)'
    : `${formatPrice(pricePerSnowcone)} each`;
}

export function App() {
  const [screen, setScreen] = useState<Screen>('shop');
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(false);
  const [adminCodeInput, setAdminCodeInput] = useState<string>('');
  const [adminCodeError, setAdminCodeError] = useState<string | null>(null);
  const [isHalfAndHalf, setIsHalfAndHalf] = useState<boolean>(false);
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
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const syncFromServer = useCallback(async (showSpinner = false) => {
    if (showSpinner) setIsRefreshing(true);
    try {
      const [remoteOrders, remoteCoupons] = await Promise.all([
        fetchOrders(),
        fetchCoupons(),
      ]);
      setOrders(remoteOrders);
      setCoupons(remoteCoupons);
      setSyncState('live');
    } catch {
      setSyncState('offline');
    } finally {
      if (showSpinner) setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    saveTheme(theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0f172a' : '#dbeafe');
    }
  }, [theme]);

  useEffect(() => {
    saveOrders(orders);
  }, [orders]);

  useEffect(() => {
    saveCoupons(coupons);
  }, [coupons]);

  useEffect(() => {
    void syncFromServer();
  }, [syncFromServer]);

  useEffect(() => {
    if (screen === 'checkout') {
      void fetchCoupons()
        .then((remoteCoupons) => {
          setCoupons(remoteCoupons);
          setSyncState('live');
        })
        .catch(() => setSyncState('offline'));
    }
  }, [screen]);

  useEffect(() => {
    if (screen !== 'admin' || !isAdminUnlocked) return;
    void syncFromServer();
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        void syncFromServer();
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [screen, isAdminUnlocked, syncFromServer]);

  const selectedFlavor = getFlavorById(selectedFlavorId);
  const selectedSecondFlavor = isHalfAndHalf ? getFlavorById(secondFlavorId) : undefined;
  const currentConePrice = isHalfAndHalf ? HALF_AND_HALF_PRICE : SNOWCONE_PRICE;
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

  function handleToggleHalfAndHalf(nextHalf: boolean) {
    setIsHalfAndHalf(nextHalf);
    if (nextHalf && secondFlavorId === selectedFlavorId) {
      const other = FLAVORS.find((f) => f.id !== selectedFlavorId) ?? FLAVORS[1];
      setSecondFlavorId(other.id);
    }
  }

  function handleAddToCart() {
    const secondId = isHalfAndHalf ? secondFlavorId : undefined;
    setCart((prev) => addToCart(prev, selectedFlavor.id, qty, secondId));
    const label = selectedSecondFlavor
      ? `${qty} × 1/2 ${selectedFlavor.name} + 1/2 ${selectedSecondFlavor.name}`
      : `${qty} ${selectedFlavor.name}`;
    setJustAdded(label);
    setQty(1);
    window.setTimeout(() => setJustAdded(null), 1600);
  }

  function handleApplyCoupon() {
    const trimmed = couponInput.trim();
    if (!trimmed) {
      setAppliedCouponCode(null);
      setCouponMessage(null);
      return;
    }
    const match = findCoupon(coupons, trimmed);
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
      await saveRemoteCoupon(codeToSave, parsedPrice);
      setSyncState('live');
    } catch {
      setSyncState('offline');
    }
  }

  async function handleDeleteCoupon(code: string) {
    setCoupons((prev) => deleteCoupon(prev, code));
    try {
      await deleteRemoteCoupon(code);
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
    setConfirmClearAll(false);
    setIsAdminUnlocked(false);
    setAdminCodeInput('');
    setAdminCodeError(null);
    setScreen('shop');
  }

  function handleAdminUnlock(event: React.FormEvent) {
    event.preventDefault();
    if (isValidAdminCode(adminCodeInput)) {
      setIsAdminUnlocked(true);
      setAdminCodeInput('');
      setAdminCodeError(null);
    } else {
      setAdminCodeError('Wrong code — try again!');
    }
  }

  async function handleCheckoutSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (submittingOrder) return;
    setSubmittingOrder(true);
    setCheckoutError(null);
    const draftOrder = buildOrder(cart, customerName, card, { coupon: activeCoupon });
    try {
      const savedOrder = await createRemoteOrder(draftOrder);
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
    setIsHalfAndHalf(false);
    setSelectedFlavorId(FLAVORS[0].id);
    setSecondFlavorId(FLAVORS[1].id);
    setQty(1);
    setScreen('shop');
  }

  async function handleToggleOrderStatus(order: StoredOrder) {
    const nextStatus = order.status === 'done' ? 'pending' : 'done';
    setOrders((prev) => toggleOrderStatus(prev, order.id));
    try {
      await patchRemoteOrderStatus(order.id, nextStatus);
      setSyncState('live');
    } catch {
      setSyncState('offline');
    }
  }

  async function handleDeleteOrder(orderId: string) {
    setOrders((prev) => deleteOrder(prev, orderId));
    try {
      await deleteRemoteOrder(orderId);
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
    setConfirmClearAll(false);
    try {
      await clearRemoteOrders();
      setSyncState('live');
    } catch {
      setSyncState('offline');
    }
  }

  const sortedOrders = [...orders].sort((a, b) => {
    if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
    return b.createdAt.localeCompare(a.createdAt);
  });

  const stageBackground = selectedSecondFlavor
    ? `linear-gradient(90deg, ${selectedFlavor.accentColor} 0%, ${selectedFlavor.accentColor} 50%, ${selectedSecondFlavor.accentColor} 50%, ${selectedSecondFlavor.accentColor} 100%)`
    : selectedFlavor.accentColor;

  const showPrintPoster = screen === 'admin' && isAdminUnlocked;

  return (
    <div className={`page ${showPrintPoster ? 'has-print-poster' : ''}`}>
      <FallingSnowcones />
      <header className="header">
        <div className="header-inner">
          <button
            type="button"
            className="brand-button"
            onClick={handleExitAdmin}
            aria-label="Noah's Snowcones Home"
          >
            <SnowconeArt flavor={selectedFlavor} secondFlavor={selectedSecondFlavor} size={46} />
            <div className="brand-text">
              <h1>Noah&apos;s Snowcones</h1>
              <span className="price-pill">
                {formatPrice(SNOWCONE_PRICE)} Single · {formatPrice(HALF_AND_HALF_PRICE)} Half &amp;
                Half!
              </span>
            </div>
          </button>

          <div className="header-actions">
            {screen === 'shop' && itemCount > 0 && (
              <button
                type="button"
                className="cart-pill-btn"
                onClick={() => setScreen('checkout')}
              >
                Cart: {itemCount} ({formatPrice(regularTotal)})
              </button>
            )}

            <button
              type="button"
              className="theme-toggle-btn"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>

            <button
              type="button"
              className={`admin-nav-btn ${screen === 'admin' ? 'active' : ''}`}
              onClick={() => {
                if (screen === 'admin') {
                  handleExitAdmin();
                } else {
                  setConfirmClearAll(false);
                  setAdminCodeInput('');
                  setAdminCodeError(null);
                  setScreen('admin');
                }
              }}
            >
              {screen === 'admin' ? '← Shop' : 'Admin Portal'}
              {screen !== 'admin' && prepSummary.pendingOrders > 0 && (
                <span className="admin-badge" aria-label={`${prepSummary.pendingOrders} pending orders`}>
                  {prepSummary.pendingOrders}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="main">
        {screen === 'shop' && (
          <>
            <section className="card product-card" aria-label="Build your snowcone">
              <div className="cone-stage" style={{ background: stageBackground }}>
                <SnowconeArt
                  flavor={selectedFlavor}
                  secondFlavor={selectedSecondFlavor}
                  size={156}
                  className="cone-float"
                />
                <div className="cone-label">
                  <h2>
                    {selectedSecondFlavor
                      ? formatItemLabel(selectedFlavor.name, selectedSecondFlavor.name)
                      : `${selectedFlavor.name} Snowcone`}
                  </h2>
                  <p className="tagline">
                    {selectedSecondFlavor
                      ? 'Two flavors mixed in one cone!'
                      : selectedFlavor.tagline}
                  </p>
                  <p className="big-price">{formatPrice(currentConePrice)} each</p>
                </div>
              </div>

              <div className="section-block">
                <div className="mode-toggle" role="radiogroup" aria-label="Snowcone style">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={!isHalfAndHalf}
                    className={`mode-btn ${!isHalfAndHalf ? 'selected' : ''}`}
                    onClick={() => handleToggleHalfAndHalf(false)}
                  >
                    <span>1 Flavor</span>
                    <strong>{formatPrice(SNOWCONE_PRICE)}</strong>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={isHalfAndHalf}
                    className={`mode-btn ${isHalfAndHalf ? 'selected' : ''}`}
                    onClick={() => handleToggleHalfAndHalf(true)}
                  >
                    <span>1/2 &amp; 1/2 (2 Flavors)</span>
                    <strong>{formatPrice(HALF_AND_HALF_PRICE)}</strong>
                  </button>
                </div>
              </div>

              <div className="section-block">
                <h3 className="step-heading">
                  {isHalfAndHalf ? '1. Pick First Half' : '1. Pick a Flavor'}
                </h3>
                <div
                  className="flavor-grid"
                  role="radiogroup"
                  aria-label={isHalfAndHalf ? 'First half flavor' : 'Snowcone flavors'}
                >
                  {FLAVORS.map((flavor) => {
                    const isSelected = flavor.id === selectedFlavor.id;
                    return (
                      <button
                        key={flavor.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        className={`flavor-btn ${isSelected ? 'selected' : ''}`}
                        style={{
                          background: `linear-gradient(135deg, ${flavor.primaryColor}, ${flavor.secondaryColor})`,
                          color: flavor.textColor,
                        }}
                        onClick={() => handleSelectFirstFlavor(flavor.id)}
                      >
                        <SnowconeArt flavor={flavor} size={52} />
                        <span className="flavor-name">{flavor.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {isHalfAndHalf && (
                <div className="section-block">
                  <h3 className="step-heading">2. Pick Second Half</h3>
                  <div className="flavor-grid" role="radiogroup" aria-label="Second half flavor">
                    {FLAVORS.map((flavor) => {
                      const isSelected = flavor.id === secondFlavorId;
                      return (
                        <button
                          key={flavor.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          className={`flavor-btn ${isSelected ? 'selected' : ''}`}
                          style={{
                            background: `linear-gradient(135deg, ${flavor.primaryColor}, ${flavor.secondaryColor})`,
                            color: flavor.textColor,
                          }}
                          onClick={() => handleSelectSecondFlavor(flavor.id)}
                        >
                          <SnowconeArt flavor={flavor} size={52} />
                          <span className="flavor-name">{flavor.name}</span>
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
                    onClick={() => setQty((q) => q + 1)}
                    aria-label="More"
                  >
                    +
                  </button>
                </div>

                <button type="button" className="primary-btn add-btn" onClick={handleAddToCart}>
                  Add to Cart — {formatPrice(qty * currentConePrice)}
                </button>
              </div>

              {justAdded && (
                <div className="added-toast" role="status">
                  Added {justAdded} to your cart!
                </div>
              )}
            </section>

            <section className="card cart-card" aria-label="Your cart">
              <div className="cart-header">
                <h3>Your Cart</h3>
                <span className="cart-count">
                  {itemCount === 0
                    ? 'Empty'
                    : `${itemCount} ${itemCount === 1 ? 'snowcone' : 'snowcones'}`}
                </span>
              </div>

              {cart.length === 0 ? (
                <p className="empty-cart">Pick a flavor above and tap Add to Cart!</p>
              ) : (
                <>
                  <ul className="cart-list">
                    {cart.map((item) => {
                      const flavor = getFlavorById(item.flavorId);
                      const secondFlavor = item.secondFlavorId
                        ? getFlavorById(item.secondFlavorId)
                        : undefined;
                      const unitPrice = getItemUnitPrice(item);
                      const label = formatItemLabel(flavor.name, secondFlavor?.name);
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
                              ✕
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="cart-footer">
                    <div className="cart-total">
                      <span>Total:</span>
                      <strong>{formatPrice(regularTotal)}</strong>
                    </div>
                    <button
                      type="button"
                      className="primary-btn checkout-btn"
                      onClick={() => setScreen('checkout')}
                    >
                      Check Out →
                    </button>
                  </div>
                </>
              )}
            </section>

            <section className="card qr-card" aria-label="Share this shop">
              <div className="qr-card-content">
                <ShopQrCode size={172} />
                <div className="qr-card-text">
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
              <span>
                {itemCount} {itemCount === 1 ? 'Snowcone' : 'Snowcones'}
              </span>
              <span className="summary-price-wrap">
                {activeCoupon && total !== regularTotal && (
                  <span className="strike-price">{formatPrice(regularTotal)}</span>
                )}
                <strong>
                  Total: {total === 0 ? 'FREE ($0)' : formatPrice(total)}
                </strong>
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
                  placeholder="Have a coupon code?"
                  autoComplete="off"
                />
                <button
                  type="button"
                  className="secondary-btn apply-coupon-btn"
                  onClick={handleApplyCoupon}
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

              {couponMessage && (
                <div className="coupon-error" role="status">
                  {couponMessage}
                </div>
              )}
            </div>

            <form className="checkout-form" onSubmit={handleCheckoutSubmit} noValidate>
              <label className="field customer-field">
                <span>Customer Name</span>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Who is this order for?"
                  autoComplete="off"
                />
              </label>

              <div className="form-divider" />

              <div className="form-header-row">
                <h2>Credit Card</h2>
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
                  onClick={() => {
                    setCheckoutError(null);
                    setScreen('shop');
                  }}
                >
                  ← Back
                </button>
                <button
                  type="submit"
                  className="primary-btn pay-btn"
                  disabled={submittingOrder}
                >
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
            <div className="done-art">
              <SnowconeArt
                flavor={getFlavorById(completedOrder.items[0]?.flavorId ?? FLAVORS[0].id)}
                secondFlavor={
                  completedOrder.items[0]?.secondFlavorId
                    ? getFlavorById(completedOrder.items[0].secondFlavorId)
                    : undefined
                }
                size={140}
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
                    {item.quantity} × {formatItemLabel(item.flavorName, item.secondFlavorName)}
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
            <h2 className="admin-title">Admin Portal</h2>
            <p className="admin-subtitle">Enter the admin code to open the portal.</p>

            <form className="admin-lock-form" onSubmit={handleAdminUnlock} noValidate>
              <label className="field">
                <span>Admin Code</span>
                <input
                  type="password"
                  inputMode="numeric"
                  className="admin-code-input"
                  value={adminCodeInput}
                  onChange={(e) => {
                    setAdminCodeInput(e.target.value);
                    if (adminCodeError) setAdminCodeError(null);
                  }}
                  placeholder="Enter code"
                  autoComplete="off"
                  autoFocus
                />
              </label>

              {adminCodeError && (
                <div className="checkout-error" role="alert">
                  {adminCodeError}
                </div>
              )}

              <div className="checkout-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={handleExitAdmin}
                >
                  ← Back to Shop
                </button>
                <button type="submit" className="primary-btn pay-btn">
                  Unlock Admin Portal
                </button>
              </div>
            </form>
          </section>
        )}

        {screen === 'admin' && isAdminUnlocked && (
          <>
            <section className="card admin-summary-card" aria-label="Today's snowcone prep summary">
              <div className="admin-header-row">
                <div>
                  <h2 className="admin-title">Admin Portal</h2>
                  <p className="admin-subtitle">What to make for the day</p>
                </div>
                <div className="admin-header-btns">
                  <button
                    type="button"
                    className="secondary-btn refresh-btn"
                    onClick={() => void syncFromServer(true)}
                    disabled={isRefreshing}
                  >
                    {isRefreshing ? 'Refreshing...' : '↻ Refresh'}
                  </button>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={handleExitAdmin}
                  >
                    ← Shop
                  </button>
                </div>
              </div>

              <div className={`sync-banner sync-${syncState}`} role="status">
                {syncState === 'live' &&
                  'Live · Orders & coupons sync across all phones automatically'}
                {syncState === 'loading' && 'Connecting to shared order list...'}
                {syncState === 'offline' &&
                  "Offline · Couldn't reach server (showing cached data from this device)"}
              </div>

              <div className="stats-grid">
                <div className="stat-box stat-todo">
                  <span className="stat-value">{prepSummary.pendingCones}</span>
                  <span className="stat-label">Snowcones to Make</span>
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

              <h3 className="step-heading">Snowcones Needed by Flavor</h3>
              <div className="prep-flavor-grid">
                {FLAVORS.map((flavor) => {
                  const toMake = prepSummary.pendingByFlavor[flavor.id] ?? 0;
                  const totalFlavor = prepSummary.totalByFlavor[flavor.id] ?? 0;
                  return (
                    <div
                      key={flavor.id}
                      className={`prep-flavor-card ${toMake > 0 ? 'has-pending' : ''}`}
                      style={{ borderColor: flavor.primaryColor }}
                    >
                      <SnowconeArt flavor={flavor} size={46} />
                      <div className="prep-flavor-info">
                        <div className="prep-flavor-name">{flavor.name}</div>
                        <div className="prep-flavor-count">
                          <strong>{toMake}</strong> to make
                        </div>
                        <div className="prep-flavor-day">{totalFlavor} total today</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="card admin-qr-card" aria-label="Printable shop QR code">
              <div className="cart-header">
                <h3>Shop QR Code</h3>
                <button
                  type="button"
                  className="primary-btn print-qr-btn"
                  onClick={() => window.print()}
                >
                  🖨️ Print QR Sign
                </button>
              </div>
              <div className="qr-card-content">
                <ShopQrCode size={180} />
                <div className="qr-card-text">
                  <p className="qr-subtitle">
                    Show this code on your screen or print a sign for the stand so anyone can scan
                    and order!
                  </p>
                  <div className="qr-url-pill">{SHOP_DISPLAY_URL}</div>
                </div>
              </div>
            </section>

            <section className="card admin-coupons-card" aria-label="Coupon codes">
              <div className="cart-header">
                <h3>Coupon Codes</h3>
                <span className="cart-count">Override snowcone price</span>
              </div>

              <form className="coupon-admin-form" onSubmit={handleSaveCoupon}>
                <div className="coupon-admin-inputs">
                  <label className="field">
                    <span>Code</span>
                    <input
                      type="text"
                      value={newCouponCode}
                      onChange={(e) => setNewCouponCode(e.target.value)}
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
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card admin-orders-card" aria-label="All orders">
              <div className="cart-header">
                <h3>All Orders ({prepSummary.totalOrders})</h3>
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

              {sortedOrders.length === 0 ? (
                <p className="empty-cart">
                  No orders yet! Orders placed in the shop will show up here.
                </p>
              ) : (
                <ul className="order-list">
                  {sortedOrders.map((order) => {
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
                                <span className="order-coupon-tag"> · Coupon: {order.couponCode}</span>
                              )}
                            </div>
                          </div>
                          <span className={`status-pill ${isDone ? 'done' : 'pending'}`}>
                            {isDone ? 'Made ✓' : 'To Make'}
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
                                  size={28}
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
                            {isDone ? 'Mark To Make' : 'Mark Made ✓'}
                          </button>
                          <button
                            type="button"
                            className="remove-btn"
                            onClick={() => void handleDeleteOrder(order.id)}
                            aria-label={`Delete order ${order.orderNumber}`}
                          >
                            ✕
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="build-footer">Build {__BUILD_SHA__}</footer>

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
            Half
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
