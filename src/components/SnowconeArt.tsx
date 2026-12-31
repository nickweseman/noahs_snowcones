import { useId } from 'react';
import { isPupCup, type Flavor } from '../flavors';
import { PupCupArt } from './PupCupArt';

interface SnowconeArtProps {
  flavor: Flavor;
  secondFlavor?: Flavor;
  size?: number;
  className?: string;
}

export function SnowconeArt({
  flavor,
  secondFlavor,
  size = 140,
  className = '',
}: SnowconeArtProps) {
  const uid = useId().replace(/:/g, '');
  if (isPupCup(flavor.id)) {
    return <PupCupArt size={size} className={className} />;
  }
  const leftGradId = `snow-grad-l-${uid}`;
  const rightGradId = `snow-grad-r-${uid}`;
  const leftClipId = `snow-clip-l-${uid}`;
  const rightClipId = `snow-clip-r-${uid}`;
  const isSplit = Boolean(secondFlavor && secondFlavor.id !== flavor.id);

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
        <linearGradient id={leftGradId} x1="24" y1="14" x2="88" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={flavor.primaryColor} />
          <stop offset="100%" stopColor={flavor.secondaryColor} />
        </linearGradient>

        {isSplit && secondFlavor && (
          <>
            <linearGradient
              id={rightGradId}
              x1="56"
              y1="14"
              x2="100"
              y2="64"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={secondFlavor.primaryColor} />
              <stop offset="100%" stopColor={secondFlavor.secondaryColor} />
            </linearGradient>
            <clipPath id={leftClipId}>
              <rect x="0" y="0" width="60" height="70" />
            </clipPath>
            <clipPath id={rightClipId}>
              <rect x="60" y="0" width="60" height="70" />
            </clipPath>
          </>
        )}
      </defs>

      {isSplit && secondFlavor ? (
        <>
          {/* Left half ice dome */}
          <g clipPath={`url(#${leftClipId})`}>
            <circle cx="60" cy="46" r="30" fill={`url(#${leftGradId})`} />
            <circle cx="38" cy="49" r="14" fill={flavor.primaryColor} />
            <circle cx="60" cy="28" r="16" fill={`url(#${leftGradId})`} />
          </g>

          {/* Right half ice dome */}
          <g clipPath={`url(#${rightClipId})`}>
            <circle cx="60" cy="46" r="30" fill={`url(#${rightGradId})`} />
            <circle cx="82" cy="49" r="14" fill={secondFlavor.secondaryColor} />
            <circle cx="60" cy="28" r="16" fill={`url(#${rightGradId})`} />
          </g>

          {/* Subtle center divider highlight */}
          <line
            x1="60"
            y1="13"
            x2="60"
            y2="56"
            stroke="#ffffff"
            strokeWidth="2"
            opacity="0.55"
          />
        </>
      ) : (
        <>
          {/* Fluffy single-flavor ice dome */}
          <circle cx="60" cy="46" r="30" fill={`url(#${leftGradId})`} />
          <circle cx="38" cy="49" r="14" fill={flavor.primaryColor} />
          <circle cx="82" cy="49" r="14" fill={flavor.secondaryColor} />
          <circle cx="60" cy="28" r="16" fill={`url(#${leftGradId})`} />
        </>
      )}

      {/* Sparkle / ice highlights */}
      <circle cx="47" cy="33" r="5" fill="#ffffff" opacity="0.38" />
      <circle cx="39" cy="42" r="2.5" fill="#ffffff" opacity="0.45" />
      <circle cx="72" cy="37" r="3" fill="#ffffff" opacity="0.3" />

      {/* White paper cone */}
      <polygon
        points="32,56 88,56 60,112"
        fill="#ffffff"
        stroke="#cbd5e1"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Fun cone stripes */}
      <line x1="40" y1="71" x2="80" y2="71" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
      <line x1="47" y1="85" x2="73" y2="85" stroke="#fb7185" strokeWidth="4" strokeLinecap="round" />
      <line x1="54" y1="98" x2="66" y2="98" stroke="#facc15" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
