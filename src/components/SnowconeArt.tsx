import type { Flavor } from '../flavors';

interface SnowconeArtProps {
  flavor: Flavor;
  size?: number;
  className?: string;
}

export function SnowconeArt({ flavor, size = 140, className = '' }: SnowconeArtProps) {
  const gradId = `snow-grad-${flavor.id}-${size}`;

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
        {flavor.isMystery ? (
          <linearGradient id={gradId} x1="20" y1="14" x2="100" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ec4899" />
            <stop offset="35%" stopColor="#a855f7" />
            <stop offset="70%" stopColor="#06b6d4" />
            <stop offset="100%" stopColor="#facc15" />
          </linearGradient>
        ) : (
          <linearGradient id={gradId} x1="26" y1="14" x2="94" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={flavor.primaryColor} />
            <stop offset="100%" stopColor={flavor.secondaryColor} />
          </linearGradient>
        )}
      </defs>

      {/* Fluffy ice dome */}
      <circle cx="60" cy="46" r="30" fill={`url(#${gradId})`} />
      <circle cx="38" cy="49" r="14" fill={flavor.primaryColor} />
      <circle cx="82" cy="49" r="14" fill={flavor.secondaryColor} />
      <circle cx="60" cy="28" r="16" fill={`url(#${gradId})`} />

      {/* Sparkle / ice highlights */}
      <circle cx="47" cy="33" r="5" fill="#ffffff" opacity="0.38" />
      <circle cx="39" cy="42" r="2.5" fill="#ffffff" opacity="0.45" />
      <circle cx="72" cy="37" r="3" fill="#ffffff" opacity="0.3" />

      {/* Mystery question mark */}
      {flavor.isMystery && (
        <text
          x="60"
          y="53"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="30"
          fontWeight="900"
          fontFamily="ui-rounded, 'Segoe UI Rounded', system-ui, sans-serif"
        >
          ?
        </text>
      )}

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
