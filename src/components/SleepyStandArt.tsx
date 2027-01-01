import { useId } from 'react';

interface SleepyStandArtProps {
  className?: string;
}

export function SleepyStandArt({ className = '' }: SleepyStandArtProps) {
  const uid = useId().replace(/:/g, '');
  const skyGradId = `sleepy-sky-${uid}`;
  const domeGradId = `sleepy-dome-${uid}`;
  const hatGradId = `sleepy-hat-${uid}`;
  const pupCupGradId = `sleepy-pup-${uid}`;

  return (
    <svg
      viewBox="0 0 280 205"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`sleepy-stand-svg ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={skyGradId} x1="140" y1="16" x2="140" y2="178" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="60%" stopColor="#312e81" />
          <stop offset="100%" stopColor="#4c1d95" />
        </linearGradient>
        <linearGradient id={domeGradId} x1="92" y1="76" x2="162" y2="128" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f472b6" />
          <stop offset="52%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
        <linearGradient id={hatGradId} x1="112" y1="42" x2="174" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#2563eb" />
        </linearGradient>
        <linearGradient id={pupCupGradId} x1="194" y1="138" x2="232" y2="176" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>

      {/* Cozy night-sky stand window */}
      <rect
        x="22"
        y="24"
        width="236"
        height="156"
        rx="26"
        fill={`url(#${skyGradId})`}
        stroke="#e2e8f0"
        strokeWidth="4"
      />

      {/* Twinkling stars */}
      <g className="sleepy-stars">
        <path
          d="M58 66L60.2 71.8L66 74L60.2 76.2L58 82L55.8 76.2L50 74L55.8 71.8L58 66Z"
          fill="#fde68a"
        />
        <path
          d="M224 64L225.5 68L229.5 69.5L225.5 71L224 75L222.5 71L218.5 69.5L222.5 68L224 64Z"
          fill="#bae6fd"
        />
        <circle cx="88" cy="60" r="2.6" fill="#fbcfe8" />
        <circle cx="198" cy="56" r="2.4" fill="#fde68a" />
        <circle cx="48" cy="108" r="2.2" fill="#e0f2fe" opacity="0.8" />
        <circle cx="236" cy="96" r="2.2" fill="#fbcfe8" opacity="0.8" />
      </g>

      {/* Smiling crescent moon */}
      <g transform="translate(50, 90)">
        <path
          d="M15 2C8.5 3.6 4 9.5 4.8 16.4C5.6 23.6 12.1 28.8 19.3 28C22.4 27.6 25.1 26.2 27 24C21.8 24.4 17 20.8 16.2 15.4C15.5 10.6 17.8 6 21.8 3.6C19.6 2.1 17.2 1.5 15 2Z"
          fill="#fde047"
        />
      </g>

      {/* Candy-striped scalloped awning */}
      <g>
        <path
          d="M16 32C16 20 25 12 37 12H243C255 12 264 20 264 32V43H16V32Z"
          fill="#ffffff"
          stroke="#e2e8f0"
          strokeWidth="2.5"
        />
        {/* Red awning stripes */}
        <path d="M18 32C18 21 26 13.5 37 13.5H50V43H18V32Z" fill="#f43f5e" />
        <rect x="82" y="13.5" width="32" height="29.5" fill="#f43f5e" />
        <rect x="146" y="13.5" width="32" height="29.5" fill="#f43f5e" />
        <rect x="210" y="13.5" width="32" height="29.5" fill="#f43f5e" />
        {/* Scalloped fringe */}
        <circle cx="34" cy="43" r="16" fill="#f43f5e" />
        <circle cx="66" cy="43" r="16" fill="#ffffff" />
        <circle cx="98" cy="43" r="16" fill="#f43f5e" />
        <circle cx="130" cy="43" r="16" fill="#ffffff" />
        <circle cx="162" cy="43" r="16" fill="#f43f5e" />
        <circle cx="194" cy="43" r="16" fill="#ffffff" />
        <circle cx="226" cy="43" r="16" fill="#f43f5e" />
        <circle cx="248" cy="43" r="15" fill="#ffffff" />
      </g>

      {/* Floating Zzz letters — positioned inside the dark night-sky window clear of awning & pom-pom */}
      <g fontFamily="ui-rounded, 'SF Pro Rounded', sans-serif" fontWeight="900">
        <text x="187" y="103" fontSize="13" fill="#fde68a" className="sleepy-z sleepy-z-1">
          z
        </text>
        <text x="198" y="92" fontSize="16" fill="#fbcfe8" className="sleepy-z sleepy-z-2">
          z
        </text>
        <text x="210" y="80" fontSize="20" fill="#bae6fd" className="sleepy-z sleepy-z-3">
          Z
        </text>
      </g>

      {/* Main Sleepy Snowcone Character */}
      <g className="sleepy-cone-buddy">
        {/* Fluffy ice dome */}
        <circle cx="128" cy="108" r="31" fill={`url(#${domeGradId})`} />
        <circle cx="105" cy="112" r="15" fill="#f472b6" />
        <circle cx="151" cy="112" r="15" fill="#38bdf8" />
        <circle cx="128" cy="91" r="18" fill={`url(#${domeGradId})`} />

        {/* Cozy tilted nightcap */}
        <path
          d="M104 86C108 62 135 50 162 63C167 66 172 72 174 79C163 74 155 76 151 82C140 77 120 79 104 86Z"
          fill={`url(#${hatGradId})`}
          stroke="#1d4ed8"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Tiny golden dots on nightcap */}
        <circle cx="128" cy="69" r="2.6" fill="#fde047" />
        <circle cx="145" cy="67" r="2.2" fill="#fde047" />
        <circle cx="158" cy="72" r="2" fill="#fde047" />
        {/* Fluffy white nightcap brim & pom-pom */}
        <rect
          x="100"
          y="78"
          width="54"
          height="11"
          rx="5.5"
          transform="rotate(-8 100 78)"
          fill="#ffffff"
          stroke="#cbd5e1"
          strokeWidth="2"
        />
        <circle cx="176" cy="82" r="7.5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />

        {/* Cute sleepy closed eyes & rosy cheeks */}
        <path
          d="M112 108C114.5 112 119.5 112 122 108"
          stroke="#1e1b4b"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M134 108C136.5 112 141.5 112 144 108"
          stroke="#1e1b4b"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <ellipse cx="108" cy="114" rx="5.5" ry="3.2" fill="#fda4af" opacity="0.85" />
        <ellipse cx="148" cy="114" rx="5.5" ry="3.2" fill="#fda4af" opacity="0.85" />
        {/* Little peaceful snooze mouth */}
        <ellipse cx="128" cy="116" rx="3.4" ry="2.6" fill="#1e1b4b" />

        {/* White striped paper cone */}
        <polygon
          points="99,122 157,122 128,176"
          fill="#ffffff"
          stroke="#cbd5e1"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <line x1="108" y1="136" x2="148" y2="136" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
        <line x1="115" y1="149" x2="141" y2="149" stroke="#fb7185" strokeWidth="4" strokeLinecap="round" />
        <line x1="122" y1="162" x2="134" y2="162" stroke="#facc15" strokeWidth="4" strokeLinecap="round" />
      </g>

      {/* Little snoozing Pup Cup sidekick (outer translate stays separate from CSS animation) */}
      <g transform="translate(178, 114)">
        <g className="sleepy-pup-buddy">
        {/* Tiny dog biscuit */}
        <g transform="rotate(18 40 16)">
          <rect x="33" y="13" width="14" height="6" rx="2.5" fill="#d97706" stroke="#92400e" strokeWidth="1.5" />
          <circle cx="33" cy="13" r="2.7" fill="#d97706" stroke="#92400e" strokeWidth="1.5" />
          <circle cx="33" cy="19" r="2.7" fill="#d97706" stroke="#92400e" strokeWidth="1.5" />
          <circle cx="47" cy="13" r="2.7" fill="#d97706" stroke="#92400e" strokeWidth="1.5" />
          <circle cx="47" cy="19" r="2.7" fill="#d97706" stroke="#92400e" strokeWidth="1.5" />
          <rect x="33" y="14" width="14" height="4" rx="2" fill="#f59e0b" />
        </g>

        {/* Cream swirl */}
        <circle cx="20" cy="30" r="9" fill="#fffbeb" stroke="#e2e8f0" strokeWidth="1.8" />
        <circle cx="40" cy="30" r="9" fill="#fffbeb" stroke="#e2e8f0" strokeWidth="1.8" />
        <circle cx="30" cy="26" r="13" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.8" />
        <ellipse cx="30" cy="30" rx="15" ry="7.5" fill="#ffffff" />

        {/* Cute sleeping eyes on the swirl */}
        <path d="M22 28C23.5 30.2 26 30.2 27.5 28" stroke="#451a03" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M32.5 28C34 30.2 36.5 30.2 38 28" stroke="#451a03" strokeWidth="2.1" strokeLinecap="round" />
        <ellipse cx="20.5" cy="31.5" rx="2.8" ry="1.6" fill="#fda4af" opacity="0.85" />
        <ellipse cx="39.5" cy="31.5" rx="2.8" ry="1.6" fill="#fda4af" opacity="0.85" />

        {/* Cup rim & body */}
        <rect x="10" y="33" width="40" height="7" rx="3.5" fill="#fffbeb" stroke="#b45309" strokeWidth="2" />
        <path
          d="M14 40H46L41.5 60C41 62 39.2 63 37.2 63H22.8C20.8 63 19 62 18.5 60L14 40Z"
          fill={`url(#${pupCupGradId})`}
          stroke="#b45309"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Tiny paw print */}
        <g fill="#fffbeb">
          <ellipse cx="30" cy="54" rx="4.5" ry="3.5" />
          <circle cx="24" cy="48.5" r="1.9" />
          <circle cx="28" cy="46.2" r="2" />
          <circle cx="32" cy="46.2" r="2" />
          <circle cx="36" cy="48.5" r="1.9" />
        </g>
        </g>
      </g>

      {/* Cozy stand counter ledge */}
      <rect
        x="12"
        y="174"
        width="256"
        height="18"
        rx="9"
        fill="#f59e0b"
        stroke="#b45309"
        strokeWidth="3"
      />
      <rect x="20" y="177" width="240" height="4.5" rx="2.25" fill="#fde68a" opacity="0.6" />
    </svg>
  );
}
