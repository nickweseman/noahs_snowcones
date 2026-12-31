import { useId } from 'react';

interface PupCupArtProps {
  size?: number;
  className?: string;
}

export function PupCupArt({ size = 140, className = '' }: PupCupArtProps) {
  const uid = useId().replace(/:/g, '');
  const creamGradId = `pup-cream-${uid}`;
  const cupGradId = `pup-cup-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={creamGradId} x1="36" y1="18" x2="88" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#fef3c7" />
        </linearGradient>
        <linearGradient id={cupGradId} x1="28" y1="58" x2="92" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>

      {/* Little dog biscuit tucked into the top */}
      <g transform="rotate(20 79 26)">
        <rect x="67" y="21" width="24" height="10" rx="4" fill="#d97706" stroke="#92400e" strokeWidth="2" />
        <circle cx="67" cy="21" r="4.5" fill="#d97706" stroke="#92400e" strokeWidth="2" />
        <circle cx="67" cy="31" r="4.5" fill="#d97706" stroke="#92400e" strokeWidth="2" />
        <circle cx="91" cy="21" r="4.5" fill="#d97706" stroke="#92400e" strokeWidth="2" />
        <circle cx="91" cy="31" r="4.5" fill="#d97706" stroke="#92400e" strokeWidth="2" />
        <rect x="67" y="22" width="24" height="8" rx="3" fill="#f59e0b" />
      </g>

      {/* Fluffy whipped-cream / shaved-ice swirl */}
      <circle cx="42" cy="52" r="15" fill={`url(#${creamGradId})`} stroke="#e2e8f0" strokeWidth="2.5" />
      <circle cx="78" cy="52" r="15" fill={`url(#${creamGradId})`} stroke="#e2e8f0" strokeWidth="2.5" />
      <circle cx="60" cy="46" r="22" fill={`url(#${creamGradId})`} stroke="#e2e8f0" strokeWidth="2.5" />
      <path
        d="M46 37C48 25 58 18 66 20C62 24 64 29 70 32C75 35 76 42 73 46H47C44 43 44 40 46 37Z"
        fill={`url(#${creamGradId})`}
        stroke="#e2e8f0"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Clean inner fill so circles merge smoothly */}
      <ellipse cx="60" cy="50" rx="26" ry="13" fill={`url(#${creamGradId})`} />
      <circle cx="52" cy="36" r="4.5" fill="#ffffff" opacity="0.85" />

      {/* Cup rim */}
      <rect
        x="24"
        y="55"
        width="72"
        height="11"
        rx="5.5"
        fill="#fffbeb"
        stroke="#b45309"
        strokeWidth="2.8"
      />

      {/* Cup body */}
      <path
        d="M31 66H89L81 107C80.3 110.2 77.5 112.5 74.2 112.5H45.8C42.5 112.5 39.7 110.2 39 107L31 66Z"
        fill={`url(#${cupGradId})`}
        stroke="#b45309"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />

      {/* Cute white paw print on cup */}
      <g fill="#fffbeb">
        <ellipse cx="60" cy="95" rx="8.5" ry="6.8" />
        <circle cx="48.5" cy="84" r="3.6" />
        <circle cx="56" cy="79.5" r="3.8" />
        <circle cx="64" cy="79.5" r="3.8" />
        <circle cx="71.5" cy="84" r="3.6" />
      </g>
    </svg>
  );
}
