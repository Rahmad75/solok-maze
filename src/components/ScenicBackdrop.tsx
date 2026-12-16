import React from 'react';

interface ScenicBackdropProps {
  themeId: string;
}

export const ScenicBackdrop: React.FC<ScenicBackdropProps> = ({ themeId }) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Perimeter starlight (never covers center maze) */}
      <span className="absolute top-[11%] left-[2.5%] w-1 h-1 rounded-full bg-sky-200/45" />
      <span className="absolute top-[22%] left-[4%] w-1.5 h-1.5 rounded-full bg-amber-200/40" />
      <span className="absolute top-[48%] left-[1.8%] w-1 h-1 rounded-full bg-white/35" />
      <span className="absolute top-[74%] left-[3.5%] w-1.5 h-1.5 rounded-full bg-sky-300/35" />
      <span className="absolute bottom-[8%] left-[7%] w-1 h-1 rounded-full bg-white/40" />
      <span className="absolute top-[13%] right-[3%] w-1.5 h-1.5 rounded-full bg-amber-200/40" />
      <span className="absolute top-[34%] right-[2%] w-1 h-1 rounded-full bg-white/40" />
      <span className="absolute top-[62%] right-[3.5%] w-1 h-1 rounded-full bg-sky-200/45" />
      <span className="absolute bottom-[9%] right-[5%] w-1.5 h-1.5 rounded-full bg-amber-100/35" />

      {/* Paris Eiffel Silhouette */}
      {themeId === 'paris-eiffel' && (
        <svg
          viewBox="0 0 1200 600"
          preserveAspectRatio="xMidYMax slice"
          className="absolute inset-x-0 bottom-0 w-full h-[65vh] opacity-25"
        >
          {/* Eiffel Tower on right horizon */}
          <g fill="none" stroke="#93c5fd" strokeWidth="2">
            <path d="M980 560 L1022 390 L1035 280 L1044 140 L1047 95 L1050 140 L1059 280 L1072 390 L1114 560" />
            <path d="M1006 560 Q1047 475 1088 560" strokeWidth="2.5" />
            <line x1="1012" y1="450" x2="1082" y2="450" strokeWidth="3" />
            <line x1="1028" y1="340" x2="1066" y2="340" strokeWidth="2.5" />
            <line x1="1040" y1="210" x2="1054" y2="210" strokeWidth="2" />
            <line x1="1047" y1="75" x2="1047" y2="95" stroke="#fbbf24" strokeWidth="2.5" />
          </g>
          <circle cx="1047" cy="74" r="5" fill="#fbbf24" opacity="0.8" />
          {/* Warm Paris skyline & Seine horizon */}
          <path
            d="M0 560 L1200 560 L1200 600 L0 600 Z"
            fill="#070d1a"
          />
          <path
            d="M0 560 L0 515 L65 515 L65 495 L125 495 L125 530 L210 530 L210 505 L285 505 L285 560 M840 560 L840 520 L920 520 L920 560"
            fill="#13223e"
          />
          <circle cx="170" cy="140" r="22" fill="#fbbf24" opacity="0.22" />
        </svg>
      )}

      {/* Sakura Blossom Silhouette */}
      {themeId === 'sakura-garden' && (
        <svg
          viewBox="0 0 1200 600"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full opacity-30"
        >
          {/* Moon glow */}
          <circle cx="150" cy="120" r="34" fill="#fbcfe8" opacity="0.22" />
          {/* Top-left & bottom-right cherry blossom branches */}
          <path
            d="M0 160 Q110 120 210 155 Q270 175 330 140"
            fill="none"
            stroke="#c084fc"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M1200 470 Q1070 430 970 465 Q900 490 845 455"
            fill="none"
            stroke="#c084fc"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Blossoms */}
          <g fill="#f472b6">
            <circle cx="75" cy="135" r="10" />
            <circle cx="128" cy="122" r="13" />
            <circle cx="195" cy="148" r="11" />
            <circle cx="265" cy="162" r="9" />
            <circle cx="322" cy="138" r="11" />
            <circle cx="1115" cy="445" r="13" />
            <circle cx="1040" cy="442" r="11" />
            <circle cx="965" cy="462" r="10" />
            <circle cx="895" cy="472" r="9" />
            <circle cx="848" cy="452" r="11" />
          </g>
          {/* Floating petals at edges */}
          <g fill="#fbcfe8">
            <ellipse cx="90" cy="280" rx="5" ry="2.5" transform="rotate(28 90 280)" />
            <ellipse cx="145" cy="390" rx="4.5" ry="2" transform="rotate(-20 145 390)" />
            <ellipse cx="1095" cy="210" rx="5" ry="2.5" transform="rotate(-35 1095 210)" />
            <ellipse cx="1030" cy="310" rx="4.5" ry="2" transform="rotate(22 1030 310)" />
          </g>
        </svg>
      )}

      {/* Sandstone Ruins Pyramids */}
      {themeId === 'sandstone-ruins' && (
        <svg
          viewBox="0 0 1200 600"
          preserveAspectRatio="xMidYMax slice"
          className="absolute inset-x-0 bottom-0 w-full h-[55vh] opacity-25"
        >
          <polygon points="820,560 970,350 1120,560" fill="#9a3412" />
          <polygon points="990,560 1105,400 1220,560" fill="#7c2d12" />
          <polygon points="40,560 140,420 240,560" fill="#7c2d12" />
          <circle cx="180" cy="150" r="24" fill="#fdba74" opacity="0.25" />
        </svg>
      )}

      {/* Emerald Sanctuary Pagoda */}
      {themeId === 'emerald-sanctuary' && (
        <svg
          viewBox="0 0 1200 600"
          preserveAspectRatio="xMidYMax slice"
          className="absolute inset-x-0 bottom-0 w-full h-[55vh] opacity-25"
        >
          <g fill="#065f46">
            <path d="M970 560 L995 450 L1085 450 L1110 560 Z" />
            <path d="M955 455 Q1040 420 1125 455 Z" />
            <path d="M975 405 Q1040 375 1105 405 Z" />
            <rect x="1037" y="348" width="6" height="32" />
          </g>
          <circle cx="1040" cy="345" r="5" fill="#fbbf24" opacity="0.7" />
        </svg>
      )}

      {/* Alpine Dusk Mountain Peaks */}
      {themeId === 'alpine-dusk' && (
        <svg
          viewBox="0 0 1200 600"
          preserveAspectRatio="xMidYMax slice"
          className="absolute inset-x-0 bottom-0 w-full h-[50vh] opacity-25"
        >
          <polygon points="0,560 140,380 300,560" fill="#334155" />
          <polygon points="850,560 1020,330 1200,560" fill="#334155" />
          <polygon points="975,390 1020,330 1065,390 1040,378 1020,392 1000,378" fill="#cbd5e1" opacity="0.5" />
        </svg>
      )}

      {/* Midnight Tide Lighthouse */}
      {themeId === 'midnight-tide' && (
        <svg
          viewBox="0 0 1200 600"
          preserveAspectRatio="xMidYMax slice"
          className="absolute inset-x-0 bottom-0 w-full h-[55vh] opacity-25"
        >
          <path d="M940 560 L1160 560 L1160 525 Q1050 495 940 525 Z" fill="#1e3a5f" />
          <polygon points="1035,515 1045,395 1065,395 1075,515" fill="#38bdf8" opacity="0.45" />
          <polygon points="1045,400 840,330 840,425" fill="#fbbf24" opacity="0.14" />
          <circle cx="1055" cy="390" r="6" fill="#fbbf24" opacity="0.8" />
        </svg>
      )}
    </div>
  );
};
