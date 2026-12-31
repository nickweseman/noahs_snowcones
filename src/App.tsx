import { useEffect, useState } from 'react';
import {
  addToCart,
  formatPrice,
  getCartTotal,
  getItemCount,
  removeFromCart,
  updateQuantity,
  type CartItem,
  type FakeCardDetails,
} from './cart';
import { SnowconeArt } from './components/SnowconeArt';
import {
  deleteCoupon,
  findCoupon,
  loadCoupons,
  saveCoupons,
  upsertCoupon,
  type Coupon,
} from './coupons';
import { FLAVORS, SNOWCONE_PRICE, getFlavorById } from './flavors';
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
  const [selectedFlavorId, setSelectedFlavorId] = useState<string>(FLAVORS[0].id);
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

  useEffect(() => {
    saveOrders(orders);
  }, [orders]);

  useEffect(() => {
    saveCoupons(coupons);
  }, [coupons]);

  const selectedFlavor = getFlavorById(selectedFlavorId);
  const itemCount = getItemCount(cart);
  const regularTotal = getCartTotal(cart, SNOWCONE_PRICE);
  const activeCoupon = appliedCouponCode ? findCoupon(coupons, appliedCouponCode) ?? null : null;
  const effectiveUnitPrice = activeCoupon ? activeCoupon.pricePerSnowcone : SNOWCONE_PRICE;
  const total = getCartTotal(cart, effectiveUnitPrice);
  const prepSummary = getPrepSummary(orders);

  function handleAddToCart() {
    setCart((prev) => addToCart(prev, selectedFlavor.id, qty));
    setJustAdded(`${qty} ${selectedFlavor.name}`);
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

  function handleSaveCoupon(event: React.FormEvent) {
    event.preventDefault();
    const parsedPrice = Number.parseFloat(newCouponPrice);
    if (!newCouponCode.trim() || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return;
    }
    setCoupons((prev) => upsertCoupon(prev, newCouponCode, parsedPrice));
    setNewCouponCode('');
    setNewCouponPrice('0');
  }

  function handleFillPlayCard() {
    setCard({
      cardName: customerName.trim() || 'Noah',
      cardNumber: '1234 5678 9012 3456',
      expiry: '12/99',
      cvv: '123',
    });
  }

  function handleCheckoutSubmit(event: React.FormEvent) {
    event.preventDefault();
    const order = buildOrder(cart, customerName, card, { coupon: activeCoupon });
    setOrders((prev) => [order, ...prev]);
    setCompletedOrder(order);
    setCart([]);
    setCustomerName('');
    setCard(EMPTY_CARD);
    setAppliedCouponCode(null);
    setCouponInput('');
    setCouponMessage(null);
    setScreen('done');
  }

  function handleStartOver() {
    setCompletedOrder(null);
    setSelectedFlavorId(FLAVORS[0].id);
    setQty(1);
    setScreen('shop');
  }

  function handleClearAllOrders() {
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      return;
    }
    setOrders([]);
    setConfirmClearAll(false);
  }

  const sortedOrders = [...orders].sort((a, b) => {
    if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
    return b.createdAt.localeCompare(a.createdAt);
  });

  return (
    <div className="page">
      <header className="header">
        <div className="header-inner">
          <button
            type="button"
            className="brand-button"
            onClick={() => {
              setConfirmClearAll(false);
              setScreen('shop');
            }}
            aria-label="Noah's Snowcones Home"
          >
            <SnowconeArt flavor={selectedFlavor} size={46} />
            <div className="brand-text">
              <h1>Noah&apos;s Snowcones</h1>
              <span className="price-pill">All Snowcones {formatPrice(SNOWCONE_PRICE)}!</span>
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
              className={`admin-nav-btn ${screen === 'admin' ? 'active' : ''}`}
              onClick={() => {
                setConfirmClearAll(false);
                setScreen(screen === 'admin' ? 'shop' : 'admin');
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
              <div className="cone-stage" style={{ backgroundColor: selectedFlavor.accentColor }}>
                <SnowconeArt flavor={selectedFlavor} size={156} className="cone-float" />
                <div className="cone-label">
                  <h2>{selectedFlavor.name} Snowcone</h2>
                  <p className="tagline">{selectedFlavor.tagline}</p>
                  <p className="big-price">{formatPrice(SNOWCONE_PRICE)} each</p>
                </div>
              </div>

              <div className="section-block">
                <h3 className="step-heading">1. Pick a Flavor</h3>
                <div className="flavor-grid" role="radiogroup" aria-label="Snowcone flavors">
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
                          background: flavor.isMystery
                            ? 'linear-gradient(135deg, #ec4899, #a855f7, #06b6d4)'
                            : `linear-gradient(135deg, ${flavor.primaryColor}, ${flavor.secondaryColor})`,
                          color: flavor.textColor,
                        }}
                        onClick={() => setSelectedFlavorId(flavor.id)}
                      >
                        <SnowconeArt flavor={flavor} size={52} />
                        <span className="flavor-name">{flavor.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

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
                  Add to Cart — {formatPrice(qty * SNOWCONE_PRICE)}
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
                      return (
                        <li key={item.flavorId} className="cart-item">
                          <div className="cart-item-info">
                            <SnowconeArt flavor={flavor} size={42} />
                            <div>
                              <div className="cart-item-name">{flavor.name} Snowcone</div>
                              <div className="cart-item-sub">
                                {formatPrice(SNOWCONE_PRICE)} × {item.quantity} ={' '}
                                <strong>{formatPrice(item.quantity * SNOWCONE_PRICE)}</strong>
                              </div>
                            </div>
                          </div>

                          <div className="cart-item-actions">
                            <button
                              type="button"
                              className="mini-btn"
                              onClick={() => setCart((c) => updateQuantity(c, item.flavorId, -1))}
                              aria-label={`Remove one ${flavor.name}`}
                            >
                              −
                            </button>
                            <span className="mini-qty">{item.quantity}</span>
                            <button
                              type="button"
                              className="mini-btn"
                              onClick={() => setCart((c) => updateQuantity(c, item.flavorId, 1))}
                              aria-label={`Add one ${flavor.name}`}
                            >
                              +
                            </button>
                            <button
                              type="button"
                              className="remove-btn"
                              onClick={() => setCart((c) => removeFromCart(c, item.flavorId))}
                              aria-label={`Remove all ${flavor.name}`}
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
          </>
        )}

        {screen === 'checkout' && (
          <section className="card checkout-card" aria-label="Pretend checkout">
            <div className="play-banner">
              Play Store Checkout — Enter any fake card you want!
            </div>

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
                <h2>Fake Credit Card</h2>
                <button
                  type="button"
                  className="secondary-btn fill-btn"
                  onClick={handleFillPlayCard}
                >
                  Use Play Card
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
                <span>Fake Card Number</span>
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

              <div className="checkout-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setScreen('shop')}
                >
                  ← Back
                </button>
                <button type="submit" className="primary-btn pay-btn">
                  {total === 0 ? 'Place Free Order!' : `Pay ${formatPrice(total)}!`}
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
              {completedOrder.items.map((item) => (
                <li key={item.flavorId} className="receipt-item">
                  <span>
                    {item.quantity} × {item.flavorName} Snowcone
                  </span>
                  <strong>{formatPrice(item.subtotal)}</strong>
                </li>
              ))}
              <li className="receipt-total">
                <span>Total Paid (Pretend!)</span>
                <strong>
                  {completedOrder.totalDollars === 0
                    ? 'FREE ($0)'
                    : formatPrice(completedOrder.totalDollars)}
                </strong>
              </li>
            </ul>

            <p className="card-used">Fake Card: {completedOrder.cardDisplay}</p>

            <button type="button" className="primary-btn again-btn" onClick={handleStartOver}>
              Order More Snowcones!
            </button>
          </section>
        )}

        {screen === 'admin' && (
          <>
            <section className="card admin-summary-card" aria-label="Today's snowcone prep summary">
              <div className="admin-header-row">
                <div>
                  <h2 className="admin-title">Admin Portal</h2>
                  <p className="admin-subtitle">What to make for the day</p>
                </div>
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setScreen('shop')}
                >
                  ← Back to Shop
                </button>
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
                  <span className="stat-label">Play Money</span>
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
                        onClick={() => setCoupons((prev) => deleteCoupon(prev, coupon.code))}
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
                  No orders yet! Place a pretend order in the shop and it will show up here.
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
                          {order.items.map((item) => {
                            const flavor = getFlavorById(item.flavorId);
                            return (
                              <li key={item.flavorId} className="order-item-chip">
                                <SnowconeArt flavor={flavor} size={28} />
                                <span>
                                  <strong>{item.quantity} ×</strong> {item.flavorName}
                                </span>
                              </li>
                            );
                          })}
                        </ul>

                        <div className="order-card-actions">
                          <button
                            type="button"
                            className={isDone ? 'secondary-btn toggle-btn' : 'primary-btn toggle-btn'}
                            onClick={() => setOrders((prev) => toggleOrderStatus(prev, order.id))}
                          >
                            {isDone ? 'Mark To Make' : 'Mark Made ✓'}
                          </button>
                          <button
                            type="button"
                            className="remove-btn"
                            onClick={() => setOrders((prev) => deleteOrder(prev, order.id))}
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
    </div>
  );
}
