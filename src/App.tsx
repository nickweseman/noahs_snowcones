import { useState } from 'react';
import {
  addToCart,
  createFakeOrder,
  formatPrice,
  getCartTotal,
  getItemCount,
  removeFromCart,
  updateQuantity,
  type CartItem,
  type CompletedOrder,
  type FakeCardDetails,
} from './cart';
import { SnowconeArt } from './components/SnowconeArt';
import { FLAVORS, SNOWCONE_PRICE, getFlavorById } from './flavors';

type Screen = 'shop' | 'checkout' | 'done';

const EMPTY_CARD: FakeCardDetails = {
  cardName: '',
  cardNumber: '',
  expiry: '',
  cvv: '',
};

export function App() {
  const [screen, setScreen] = useState<Screen>('shop');
  const [selectedFlavorId, setSelectedFlavorId] = useState<string>(FLAVORS[0].id);
  const [qty, setQty] = useState<number>(1);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [card, setCard] = useState<FakeCardDetails>(EMPTY_CARD);
  const [completedOrder, setCompletedOrder] = useState<CompletedOrder | null>(null);
  const [justAdded, setJustAdded] = useState<string | null>(null);

  const selectedFlavor = getFlavorById(selectedFlavorId);
  const itemCount = getItemCount(cart);
  const total = getCartTotal(cart);

  function handleAddToCart() {
    setCart((prev) => addToCart(prev, selectedFlavor.id, qty));
    setJustAdded(`${qty} ${selectedFlavor.name}`);
    setQty(1);
    window.setTimeout(() => setJustAdded(null), 1600);
  }

  function handleFillPlayCard() {
    setCard({
      cardName: 'Noah',
      cardNumber: '1234 5678 9012 3456',
      expiry: '12/99',
      cvv: '123',
    });
  }

  function handleCheckoutSubmit(event: React.FormEvent) {
    event.preventDefault();
    const order = createFakeOrder(cart, card);
    setCompletedOrder(order);
    setCart([]);
    setCard(EMPTY_CARD);
    setScreen('done');
  }

  function handleStartOver() {
    setCompletedOrder(null);
    setSelectedFlavorId(FLAVORS[0].id);
    setQty(1);
    setScreen('shop');
  }

  return (
    <div className="page">
      <header className="header">
        <div className="header-inner">
          <button
            type="button"
            className="brand-button"
            onClick={() => setScreen('shop')}
            aria-label="Noah's Snowcones Home"
          >
            <SnowconeArt flavor={selectedFlavor} size={46} />
            <div className="brand-text">
              <h1>Noah&apos;s Snowcones</h1>
              <span className="price-pill">All Snowcones {formatPrice(SNOWCONE_PRICE)}!</span>
            </div>
          </button>

          {screen === 'shop' && itemCount > 0 && (
            <button
              type="button"
              className="cart-pill-btn"
              onClick={() => setScreen('checkout')}
            >
              Cart: {itemCount} ({formatPrice(total)})
            </button>
          )}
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
                      <strong>{formatPrice(total)}</strong>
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
              <strong>Total: {formatPrice(total)}</strong>
            </div>

            <form className="checkout-form" onSubmit={handleCheckoutSubmit} noValidate>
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
                <span>Your Name</span>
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
                  Pay {formatPrice(total)}!
                </button>
              </div>
            </form>
          </section>
        )}

        {screen === 'done' && completedOrder && (
          <section className="card done-card" aria-label="Order complete">
            <div className="done-art">
              <SnowconeArt
                flavor={completedOrder.items[0]?.flavor ?? FLAVORS[0]}
                size={140}
                className="cone-bounce"
              />
            </div>

            <h2 className="done-title">Yay! Order Placed!</h2>
            <p className="done-subtitle">
              Thank you, <strong>{completedOrder.customerName}</strong>!
            </p>
            <div className="order-badge">Order #{completedOrder.orderNumber}</div>

            <ul className="receipt-list">
              {completedOrder.items.map((item) => (
                <li key={item.flavor.id} className="receipt-item">
                  <span>
                    {item.quantity} × {item.flavor.name} Snowcone
                  </span>
                  <strong>{formatPrice(item.subtotal)}</strong>
                </li>
              ))}
              <li className="receipt-total">
                <span>Total Paid (Pretend!)</span>
                <strong>{formatPrice(completedOrder.totalDollars)}</strong>
              </li>
            </ul>

            <p className="card-used">Fake Card: {completedOrder.cardDisplay}</p>

            <button type="button" className="primary-btn again-btn" onClick={handleStartOver}>
              Order More Snowcones!
            </button>
          </section>
        )}
      </main>

      <footer className="build-footer">Build {__BUILD_SHA__}</footer>
    </div>
  );
}
