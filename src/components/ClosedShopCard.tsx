import { useState } from 'react';
import { formatPrice } from '../cart';
import {
  ALL_PREP_ITEMS,
  HALF_AND_HALF_PRICE,
  PUP_CUP_PRICE,
  SNOWCONE_PRICE,
} from '../flavors';
import { getNextSleepyDream, type ShopStatus } from '../shopStatus';
import { SleepyStandArt } from './SleepyStandArt';
import { SnowconeArt } from './SnowconeArt';

interface ClosedShopCardProps {
  status: ShopStatus;
}

export function ClosedShopCard({ status }: ClosedShopCardProps) {
  const [waveCount, setWaveCount] = useState<number>(0);

  const currentDream = waveCount > 0 ? getNextSleepyDream(waveCount - 1) : null;

  function handleWaveGoodnight() {
    setWaveCount((count) => count + 1);
  }

  return (
    <>
      <section className="card closed-card" aria-label="Noah's Snowcones is closed">
        {/* Cute hanging shop door sign */}
        <div className="hanging-sign-wrap" aria-hidden="true">
          <div className="hanging-sign-pin" />
          <div className="hanging-sign-sway">
            <svg className="hanging-sign-string" viewBox="0 0 120 26" fill="none">
              <path
                d="M60 3L22 25M60 3L98 25"
                stroke="#cbd5e1"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </svg>
            <div className="hanging-sign-board">
              <span className="hanging-sign-eyebrow">Sorry, we&apos;re</span>
              <span className="hanging-sign-word">CLOSED</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="closed-stage-btn"
          onClick={handleWaveGoodnight}
          aria-label="Wave goodnight to the sleepy snowcone"
        >
          <SleepyStandArt />
        </button>

        {currentDream && (
          <div key={waveCount} className="sleepy-dream-bubble" role="status" aria-live="polite">
            {currentDream}
          </div>
        )}

        <div className="closed-copy">
          <h2 className="closed-heading">{status.closedMessage}</h2>
          <p className="closed-subtext">
            The ice shaver is tucked in and the flavors are resting. Thanks for stopping by — see
            you next time!
          </p>
        </div>

        <button
          type="button"
          className="secondary-btn wave-goodnight-btn"
          onClick={handleWaveGoodnight}
        >
          <span>{waveCount === 0 ? 'Wave Goodnight' : 'Wave Again'}</span>
          {waveCount > 0 && <span className="wave-count-pill">{waveCount}</span>}
        </button>
      </section>

      <section className="card closed-menu-card" aria-label="Menu preview when we reopen">
        <div className="closed-menu-header">
          <div>
            <span className="eyebrow-label">Back Soon</span>
            <h3>Our Menu When We Reopen</h3>
          </div>
          <span className="closed-menu-prices">
            {formatPrice(SNOWCONE_PRICE)} Cone · {formatPrice(HALF_AND_HALF_PRICE)} 1/2 &amp; 1/2 ·{' '}
            {formatPrice(PUP_CUP_PRICE)} Pup Cup
          </span>
        </div>

        <ul className="closed-flavor-list">
          {ALL_PREP_ITEMS.map((item) => (
            <li key={item.id} className="closed-flavor-chip">
              <SnowconeArt flavor={item} size={38} />
              <span>{item.name}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
