import type { CSSProperties } from 'react';
import { FLAVORS } from '../flavors';
import { SnowconeArt } from './SnowconeArt';

interface FallingCone {
  id: number;
  leftPct: number;
  size: number;
  fallDurationSec: number;
  fallDelaySec: number;
  swayDurationSec: number;
  opacity: number;
  flavorIdx: number;
  secondFlavorIdx?: number;
}

const FALLING_CONES: FallingCone[] = [
  { id: 1, leftPct: 4, size: 26, fallDurationSec: 11, fallDelaySec: -2, swayDurationSec: 3.8, opacity: 0.58, flavorIdx: 0 },
  { id: 2, leftPct: 11, size: 20, fallDurationSec: 14, fallDelaySec: -9, swayDurationSec: 4.5, opacity: 0.45, flavorIdx: 1 },
  { id: 3, leftPct: 18, size: 30, fallDurationSec: 10, fallDelaySec: -5, swayDurationSec: 3.4, opacity: 0.62, flavorIdx: 3 },
  { id: 4, leftPct: 24, size: 22, fallDurationSec: 15, fallDelaySec: -12, swayDurationSec: 5.0, opacity: 0.48, flavorIdx: 2 },
  { id: 5, leftPct: 31, size: 28, fallDurationSec: 12, fallDelaySec: -1, swayDurationSec: 4.1, opacity: 0.55, flavorIdx: 0, secondFlavorIdx: 3 },
  { id: 6, leftPct: 38, size: 20, fallDurationSec: 16, fallDelaySec: -8, swayDurationSec: 4.8, opacity: 0.44, flavorIdx: 1 },
  { id: 7, leftPct: 45, size: 32, fallDurationSec: 10.5, fallDelaySec: -14, swayDurationSec: 3.6, opacity: 0.6, flavorIdx: 2 },
  { id: 8, leftPct: 52, size: 24, fallDurationSec: 13.5, fallDelaySec: -4, swayDurationSec: 4.3, opacity: 0.5, flavorIdx: 3 },
  { id: 9, leftPct: 59, size: 28, fallDurationSec: 11.5, fallDelaySec: -10, swayDurationSec: 3.9, opacity: 0.58, flavorIdx: 1, secondFlavorIdx: 2 },
  { id: 10, leftPct: 66, size: 21, fallDurationSec: 15.5, fallDelaySec: -6, swayDurationSec: 5.2, opacity: 0.45, flavorIdx: 0 },
  { id: 11, leftPct: 73, size: 30, fallDurationSec: 10, fallDelaySec: -13, swayDurationSec: 3.5, opacity: 0.62, flavorIdx: 3 },
  { id: 12, leftPct: 79, size: 23, fallDurationSec: 14.5, fallDelaySec: -3, swayDurationSec: 4.6, opacity: 0.48, flavorIdx: 2 },
  { id: 13, leftPct: 86, size: 27, fallDurationSec: 12, fallDelaySec: -7, swayDurationSec: 4.0, opacity: 0.56, flavorIdx: 1 },
  { id: 14, leftPct: 92, size: 22, fallDurationSec: 13, fallDelaySec: -11, swayDurationSec: 4.4, opacity: 0.5, flavorIdx: 0, secondFlavorIdx: 2 },
  { id: 15, leftPct: 96, size: 25, fallDurationSec: 11, fallDelaySec: -15, swayDurationSec: 3.7, opacity: 0.54, flavorIdx: 3 },
];

export function FallingSnowcones() {
  return (
    <div className="snowcone-sky" aria-hidden="true">
      {FALLING_CONES.map((cone) => {
        const flavor = FLAVORS[cone.flavorIdx % FLAVORS.length];
        const secondFlavor =
          cone.secondFlavorIdx !== undefined
            ? FLAVORS[cone.secondFlavorIdx % FLAVORS.length]
            : undefined;

        const fallStyle = {
          left: `${cone.leftPct}%`,
          opacity: cone.opacity,
          '--fall-duration': `${cone.fallDurationSec}s`,
          '--fall-delay': `${cone.fallDelaySec}s`,
          '--sway-duration': `${cone.swayDurationSec}s`,
        } as CSSProperties;

        return (
          <div key={cone.id} className="falling-cone" style={fallStyle}>
            <div className="falling-cone-sway">
              <SnowconeArt flavor={flavor} secondFlavor={secondFlavor} size={cone.size} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
