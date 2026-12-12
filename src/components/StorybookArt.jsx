import React from "react";

/**
 * Bespoke Storybook Cartoon Illustrations (SVG + Painted Asset Composites)
 *
 * Provides crisp, expressive, animated custom art for:
 * 1. Drawing Pad extra sticker stamps (rocket, flower, heart, crown)
 * 2. Drawing Pad collaborative coloring templates (castle, ocean, space, meadow)
 * 3. Silly Story Builder all 18 comedy characters/vehicles/crises
 * 4. Story Time rich interactive picture-book stages compositing painted backdrops & characters
 */

export function StampSvg({ type, className = "w-12 h-12" }) {
  switch (type) {
    case "rocket":
      return (
        <svg viewBox="0 0 100 100" className={className}>
          <path d="M50 10 C68 25 70 55 64 72 L36 72 C30 55 32 25 50 10Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="4" />
          <path d="M50 10 C59 18 63 30 64 38 L36 38 C37 30 41 18 50 10Z" fill="#facc15" stroke="#7f1d1d" strokeWidth="3.5" />
          <circle cx="50" cy="52" r="10" fill="#bae6fd" stroke="#1e3a8a" strokeWidth="4" />
          <circle cx="47" cy="49" r="3" fill="#ffffff" />
          <path d="M35 58 L20 75 L37 72Z" fill="#3b82f6" stroke="#1e3a8a" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M65 58 L80 75 L63 72Z" fill="#3b82f6" stroke="#1e3a8a" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M40 74 Q50 95 60 74 Z" fill="#fb923c" stroke="#c2410c" strokeWidth="3" />
        </svg>
      );
    case "flower":
      return (
        <svg viewBox="0 0 100 100" className={className}>
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse
              key={deg}
              cx="50"
              cy="24"
              rx="13"
              ry="18"
              fill="#f472b6"
              stroke="#9d174d"
              strokeWidth="3.5"
              transform={`rotate(${deg} 50 50)`}
            />
          ))}
          <circle cx="50" cy="50" r="18" fill="#fde047" stroke="#a16207" strokeWidth="4" />
          <circle cx="44" cy="47" r="2.6" fill="#451a03" />
          <circle cx="56" cy="47" r="2.6" fill="#451a03" />
          <path d="M44 54 Q50 60 56 54" fill="none" stroke="#451a03" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "heart":
      return (
        <svg viewBox="0 0 100 100" className={className}>
          <path
            d="M50 86 C22 66 10 48 14 31 C18 16 36 14 50 28 C64 14 82 16 86 31 C90 48 78 66 50 86Z"
            fill="#fb7185"
            stroke="#9f1239"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          <ellipse cx="34" cy="34" rx="7" ry="11" fill="#fecdd3" transform="rotate(-28 34 34)" opacity="0.8" />
          <text x="66" y="34" fontSize="18" fill="#fef08a">✦</text>
        </svg>
      );
    case "crown":
      return (
        <svg viewBox="0 0 100 100" className={className}>
          <path
            d="M14 74 L10 34 L34 50 L50 22 L66 50 L90 34 L86 74 Z"
            fill="#facc15"
            stroke="#92400e"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          <rect x="14" y="68" width="72" height="12" rx="5" fill="#f59e0b" stroke="#92400e" strokeWidth="4" />
          <circle cx="50" cy="54" r="6" fill="#ef4444" stroke="#92400e" strokeWidth="2.5" />
          <circle cx="30" cy="58" r="5" fill="#3b82f6" stroke="#92400e" strokeWidth="2.5" />
          <circle cx="70" cy="58" r="5" fill="#10b981" stroke="#92400e" strokeWidth="2.5" />
        </svg>
      );
    default:
      return null;
  }
}

export function ColoringTemplateOverlay({ templateId }) {
  if (!templateId || templateId === "blank") return null;

  return (
    <svg
      viewBox="0 0 800 500"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full opacity-35"
    >
      {templateId === "castle" && (
        <g fill="none" stroke="#475569" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M40 440 Q200 390 400 420 Q600 450 760 410" />
          <rect x="230" y="210" width="340" height="220" rx="8" />
          <rect x="165" y="150" width="85" height="280" rx="6" />
          <rect x="550" y="150" width="85" height="280" rx="6" />
          <polygon points="155,150 207,75 260,150" />
          <polygon points="540,150 592,75 645,150" />
          <polygon points="340,210 400,105 460,210" />
          <path d="M350 430 L350 320 A50 50 0 0 1 450 320 L450 430" />
          <path d="M207 75 L207 40 L240 52 L207 64" />
          <path d="M400 105 L400 65 L438 78 L400 92" />
          <path d="M592 75 L592 40 L625 52 L592 64" />
          <circle cx="110" cy="95" r="38" />
          <path d="M620 90 Q660 65 700 90 Q735 80 740 110 L610 110 Z" />
        </g>
      )}

      {templateId === "ocean" && (
        <g fill="none" stroke="#475569" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 75 Q110 45 200 75 T380 75 T560 75 T780 75" />
          <path d="M180 230 C240 170 350 170 400 230 C350 290 240 290 180 230 Z" />
          <polygon points="400,230 460,185 450,230 460,275" />
          <circle cx="240" cy="215" r="10" />
          <path d="M225 250 Q245 265 265 250" />
          <circle cx="150" cy="180" r="14" />
          <circle cx="130" cy="145" r="9" />
          <path d="M520 320 C560 270 640 270 680 320 C640 370 560 370 520 320 Z" />
          <polygon points="520,320 475,290 482,320 475,350" />
          <circle cx="635" cy="310" r="8" />
          <path d="M90 460 Q110 370 85 320 Q135 370 125 460" />
          <path d="M680 460 Q700 380 675 330 Q725 380 715 460" />
          <path d="M290 460 Q320 400 350 460 Q380 405 410 460" />
        </g>
      )}

      {templateId === "space" && (
        <g fill="none" stroke="#475569" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="200" cy="180" r="68" />
          <ellipse cx="200" cy="180" rx="122" ry="30" transform="rotate(-18 200 180)" />
          <path d="M560 95 C615 145 620 240 595 305 L525 305 C500 240 505 145 560 95Z" />
          <circle cx="560" cy="200" r="24" />
          <path d="M520 265 L475 320 L525 305Z" />
          <path d="M600 265 L645 320 L595 305Z" />
          <path d="M535 308 Q560 375 585 308" />
          <circle cx="660" cy="120" r="34" />
          <polygon points="110,360 122,390 154,392 130,412 138,444 110,426 82,444 90,412 66,392 98,390" />
          <polygon points="390,100 400,122 424,124 406,140 412,164 390,150 368,164 374,140 356,124 380,122" />
        </g>
      )}

      {templateId === "meadow" && (
        <g fill="none" stroke="#475569" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 390 Q210 310 410 370 Q600 430 780 350" />
          <circle cx="130" cy="105" r="45" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="130"
              y1="42"
              x2="130"
              y2="24"
              transform={`rotate(${deg} 130 105)`}
            />
          ))}
          <path d="M260 355 A160 160 0 0 1 580 355" />
          <path d="M295 355 A125 125 0 0 1 545 355" />
          <path d="M330 355 A90 90 0 0 1 510 355" />
          <circle cx="220" cy="400" r="22" />
          <line x1="220" y1="422" x2="220" y2="480" />
          <circle cx="610" cy="395" r="24" />
          <line x1="610" y1="419" x2="610" y2="480" />
        </g>
      )}
    </svg>
  );
}

/**
 * Custom Cartoon Illustrations for all 18 Silly Story Builder Options!
 * Handcrafted multi-part illustrated storybook comedy characters with expressive faces & animated details.
 */
export function SillyArt({ id, className = "w-20 h-20" }) {
  switch (id) {
    // --- HEROES ---
    case "poop":
      return (
        <svg viewBox="0 0 120 120" className={className}>
          <path d="M46 18 L52 8 L60 16 L68 8 L74 18 Z" fill="#facc15" stroke="#92400e" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M60 22 C44 26 42 40 46 46 C30 48 24 62 30 72 C18 76 16 98 34 102 L86 102 C104 98 102 76 90 72 C96 62 90 48 74 46 C78 38 72 24 60 22 Z" fill="#8b5a2b" stroke="#451a03" strokeWidth="4.5" strokeLinejoin="round" />
          <circle cx="48" cy="64" r="9" fill="#fff" stroke="#451a03" strokeWidth="3" />
          <circle cx="72" cy="64" r="10.5" fill="#fff" stroke="#451a03" strokeWidth="3" />
          <circle cx="50" cy="65" r="4.2" fill="#1e293b" />
          <circle cx="70" cy="63" r="4.5" fill="#1e293b" />
          <path d="M46 80 Q60 92 74 80" fill="none" stroke="#451a03" strokeWidth="4" strokeLinecap="round" />
          <path d="M56 85 Q60 96 66 85" fill="#fb7185" stroke="#9f1239" strokeWidth="2.5" />
        </svg>
      );
    case "monkey":
      return (
        <svg viewBox="0 0 120 120" className={className}>
          <circle cx="26" cy="54" r="16" fill="#92400e" stroke="#451a03" strokeWidth="4" />
          <circle cx="26" cy="54" r="8" fill="#fed7aa" />
          <circle cx="94" cy="54" r="16" fill="#92400e" stroke="#451a03" strokeWidth="4" />
          <circle cx="94" cy="54" r="8" fill="#fed7aa" />
          <circle cx="60" cy="58" r="34" fill="#92400e" stroke="#451a03" strokeWidth="4.5" />
          <ellipse cx="60" cy="70" rx="25" ry="19" fill="#fed7aa" />
          {/* Cool star shades */}
          <rect x="33" y="45" width="23" height="15" rx="6" fill="#3b82f6" stroke="#1e293b" strokeWidth="3.5" />
          <rect x="64" y="45" width="23" height="15" rx="6" fill="#ec4899" stroke="#1e293b" strokeWidth="3.5" />
          <line x1="56" y1="52" x2="64" y2="52" stroke="#1e293b" strokeWidth="3.5" />
          <path d="M45 74 Q60 88 75 74" fill="none" stroke="#451a03" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case "trex":
      return (
        <svg viewBox="0 0 120 120" className={className}>
          <path d="M24 84 C16 66 28 32 54 26 C80 20 98 34 98 54 C98 70 84 74 70 74 L68 100 L34 100 Z" fill="#4ade80" stroke="#14532d" strokeWidth="4.5" strokeLinejoin="round" />
          <polygon points="32,36 22,28 38,24" fill="#fb923c" stroke="#14532d" strokeWidth="3" />
          <polygon points="48,24 44,12 58,20" fill="#fb923c" stroke="#14532d" strokeWidth="3" />
          <circle cx="68" cy="44" r="8" fill="#fff" stroke="#14532d" strokeWidth="3" />
          <circle cx="70" cy="44" r="4" fill="#14532d" />
          <path d="M74 62 Q86 66 94 58" fill="none" stroke="#14532d" strokeWidth="3.5" strokeLinecap="round" />
          {/* Polka-dot bowtie */}
          <polygon points="42,84 56,92 42,100" fill="#ef4444" stroke="#7f1d1d" strokeWidth="3" />
          <polygon points="74,84 60,92 74,100" fill="#ef4444" stroke="#7f1d1d" strokeWidth="3" />
          <circle cx="58" cy="92" r="5" fill="#facc15" stroke="#7f1d1d" strokeWidth="2.5" />
        </svg>
      );
    case "sock":
      return (
        <svg viewBox="0 0 120 120" className={className}>
          <path d="M40 16 L76 16 L76 62 L94 78 C102 86 96 102 82 102 L48 102 C36 102 32 90 36 78 L40 62 Z" fill="#fef08a" stroke="#713f12" strokeWidth="4.5" strokeLinejoin="round" />
          <rect x="40" y="28" width="36" height="9" fill="#ef4444" />
          <rect x="40" y="44" width="36" height="9" fill="#3b82f6" />
          <circle cx="50" cy="64" r="8" fill="#fff" stroke="#1e293b" strokeWidth="3" />
          <circle cx="68" cy="66" r="7" fill="#fff" stroke="#1e293b" strokeWidth="3" />
          <circle cx="51" cy="64" r="3.5" fill="#1e293b" />
          <circle cx="67" cy="67" r="3.5" fill="#1e293b" />
          <path d="M48 82 Q62 90 76 80" fill="none" stroke="#713f12" strokeWidth="3.5" strokeLinecap="round" />
          {/* Goofy stink swirls */}
          <path d="M22 44 Q16 34 24 24" fill="none" stroke="#84cc16" strokeWidth="4" strokeLinecap="round" />
          <path d="M96 42 Q104 30 94 18" fill="none" stroke="#84cc16" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case "frog":
      return (
        <svg viewBox="0 0 120 120" className={className}>
          <circle cx="40" cy="36" r="14" fill="#22c55e" stroke="#14532d" strokeWidth="4" />
          <circle cx="80" cy="36" r="14" fill="#22c55e" stroke="#14532d" strokeWidth="4" />
          <ellipse cx="60" cy="66" rx="38" ry="30" fill="#4ade80" stroke="#14532d" strokeWidth="4.5" />
          <ellipse cx="60" cy="76" rx="24" ry="15" fill="#dcfce7" />
          <polygon points="40,26 44,34 52,35 46,41 48,49 40,45 32,49 34,41 28,35 36,34" fill="#facc15" stroke="#92400e" strokeWidth="2.5" />
          <polygon points="80,26 84,34 92,35 86,41 88,49 80,45 72,49 74,41 68,35 76,34" fill="#ec4899" stroke="#831843" strokeWidth="2.5" />
          <path d="M40 66 Q60 84 80 66" fill="none" stroke="#14532d" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case "pickle":
      return (
        <svg viewBox="0 0 120 120" className={className}>
          <rect x="38" y="16" width="44" height="86" rx="22" fill="#16a34a" stroke="#14532d" strokeWidth="4.5" />
          <circle cx="48" cy="34" r="4" fill="#15803d" />
          <circle cx="72" cy="40" r="3.5" fill="#15803d" />
          <circle cx="49" cy="84" r="3.5" fill="#15803d" />
          <circle cx="52" cy="48" r="6" fill="#fff" stroke="#14532d" strokeWidth="2.5" />
          <circle cx="68" cy="48" r="6" fill="#fff" stroke="#14532d" strokeWidth="2.5" />
          <circle cx="53" cy="48" r="2.8" fill="#14532d" />
          <circle cx="67" cy="48" r="2.8" fill="#14532d" />
          <path d="M50 60 Q60 70 70 60" fill="none" stroke="#14532d" strokeWidth="3.5" strokeLinecap="round" />
          {/* Pink tutu! */}
          <path d="M26 74 Q60 88 94 74 L86 64 Q60 72 34 64 Z" fill="#f472b6" stroke="#9d174d" strokeWidth="3.5" strokeLinejoin="round" />
        </svg>
      );

    // --- SETTINGS / VEHICLES ---
    case "bathtub":
      return (
        <svg viewBox="0 0 120 120" className={className}>
          {/* Wings */}
          <path d="M24 58 C6 42 12 24 34 38 Z" fill="#bae6fd" stroke="#0369a1" strokeWidth="3.5" />
          <path d="M96 58 C114 42 108 24 86 38 Z" fill="#bae6fd" stroke="#0369a1" strokeWidth="3.5" />
          {/* Soap bubbles */}
          <circle cx="44" cy="42" r="12" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="3" />
          <circle cx="64" cy="36" r="15" fill="#f0f9ff" stroke="#38bdf8" strokeWidth="3" />
          <circle cx="80" cy="44" r="10" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="3" />
          {/* Tub */}
          <path d="M20 56 L100 56 L92 86 C88 94 32 94 28 86 Z" fill="#ffffff" stroke="#0f172a" strokeWidth="4.5" strokeLinejoin="round" />
          <line x1="36" y1="92" x2="32" y2="104" stroke="#f59e0b" strokeWidth="5" strokeLinecap="round" />
          <line x1="84" y1="92" x2="88" y2="104" stroke="#f59e0b" strokeWidth="5" strokeLinecap="round" />
        </svg>
      );
    case "ufo":
      return (
        <svg viewBox="0 0 120 120" className={className}>
          <path d="M36 52 A24 24 0 0 1 84 52 Z" fill="#bae6fd" stroke="#1e3a8a" strokeWidth="4" />
          <ellipse cx="60" cy="58" rx="46" ry="18" fill="#a855f7" stroke="#3b0764" strokeWidth="4.5" />
          <circle cx="32" cy="58" r="5" fill="#fde047" />
          <circle cx="60" cy="64" r="5" fill="#4ade80" />
          <circle cx="88" cy="58" r="5" fill="#f472b6" />
          <polygon points="44,76 76,76 92,106 28,106" fill="#fef08a" opacity="0.55" />
        </svg>
      );
    case "toilet":
      return (
        <svg viewBox="0 0 120 120" className={className}>
          {/* Magical rainbow toilet */}
          <rect x="28" y="20" width="26" height="44" rx="6" fill="#f472b6" stroke="#4c1d95" strokeWidth="4" />
          <rect x="24" y="16" width="34" height="10" rx="4" fill="#facc15" stroke="#4c1d95" strokeWidth="3.5" />
          <path d="M44 58 L96 58 C96 80 82 88 68 88 L46 88 Z" fill="#ffffff" stroke="#4c1d95" strokeWidth="4.5" strokeLinejoin="round" />
          <path d="M52 88 L80 88 L86 104 L46 104 Z" fill="#38bdf8" stroke="#4c1d95" strokeWidth="4" />
          <rect x="52" y="64" width="36" height="7" rx="3" fill="#4ade80" />
          <text x="72" y="42" fontSize="22" fill="#facc15">✦</text>
        </svg>
      );
    case "pizza":
      return (
        <svg viewBox="0 0 120 120" className={className}>
          <path d="M16 32 Q60 12 104 32 L60 104 Z" fill="#fde047" stroke="#92400e" strokeWidth="4.5" strokeLinejoin="round" />
          <path d="M14 34 Q60 12 106 34" fill="none" stroke="#d97706" strokeWidth="11" strokeLinecap="round" />
          <circle cx="48" cy="50" r="8" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2.5" />
          <circle cx="72" cy="52" r="8" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2.5" />
          <circle cx="60" cy="74" r="7.5" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2.5" />
          <circle cx="58" cy="40" r="3" fill="#22c55e" />
          <circle cx="70" cy="66" r="3" fill="#22c55e" />
        </svg>
      );
    case "cloud":
      return (
        <svg viewBox="0 0 120 120" className={className}>
          <path d="M26 82 C14 82 10 66 20 58 C18 42 36 32 48 40 C56 26 82 28 86 46 C104 46 108 66 96 76 C94 82 86 82 82 82 Z" fill="#fce7f3" stroke="#db2777" strokeWidth="4.5" strokeLinejoin="round" />
          <circle cx="48" cy="60" r="3.5" fill="#831843" />
          <circle cx="70" cy="60" r="3.5" fill="#831843" />
          <path d="M52 68 Q60 75 68 68" fill="none" stroke="#831843" strokeWidth="3.5" strokeLinecap="round" />
          <text x="18" y="34" fontSize="16" fill="#facc15">★</text>
          <text x="90" y="34" fontSize="16" fill="#38bdf8">★</text>
        </svg>
      );
    case "submarine":
      return (
        <svg viewBox="0 0 120 120" className={className}>
          <path d="M60 38 L60 20 L74 20" fill="none" stroke="#92400e" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M18 68 C22 44 96 42 104 66 C96 92 24 94 18 68 Z" fill="#facc15" stroke="#92400e" strokeWidth="4.5" />
          <circle cx="48" cy="66" r="10" fill="#bae6fd" stroke="#0369a1" strokeWidth="3.5" />
          <circle cx="74" cy="66" r="10" fill="#bae6fd" stroke="#0369a1" strokeWidth="3.5" />
          <rect x="8" y="60" width="10" height="16" rx="4" fill="#fb923c" stroke="#92400e" strokeWidth="3" />
        </svg>
      );

    // --- CRISES ---
    case "volcano":
      return (
        <svg viewBox="0 0 120 120" className={className}>
          <polygon points="16,104 44,44 76,44 104,104" fill="#92400e" stroke="#451a03" strokeWidth="4.5" strokeLinejoin="round" />
          <circle cx="52" cy="36" r="11" fill="#fef08a" stroke="#ca8a04" strokeWidth="3" />
          <circle cx="68" cy="34" r="12" fill="#fde047" stroke="#ca8a04" strokeWidth="3" />
          <circle cx="60" cy="22" r="10" fill="#fef9c3" stroke="#ca8a04" strokeWidth="3" />
          <circle cx="34" cy="28" r="7" fill="#fef08a" stroke="#ca8a04" strokeWidth="2.5" />
          <circle cx="88" cy="26" r="7" fill="#fde047" stroke="#ca8a04" strokeWidth="2.5" />
        </svg>
      );
    case "slime":
      return (
        <svg viewBox="0 0 120 120" className={className}>
          <path d="M22 76 C14 54 32 30 56 28 C84 26 104 46 98 72 C94 90 80 96 72 86 C64 98 48 98 44 86 C34 96 24 90 22 76 Z" fill="#c084fc" stroke="#581c87" strokeWidth="4.5" strokeLinejoin="round" />
          <circle cx="46" cy="56" r="6" fill="#fff" stroke="#581c87" strokeWidth="2.5" />
          <circle cx="72" cy="56" r="6" fill="#fff" stroke="#581c87" strokeWidth="2.5" />
          <circle cx="47" cy="56" r="2.8" fill="#3b0764" />
          <circle cx="71" cy="56" r="2.8" fill="#3b0764" />
          <circle cx="92" cy="28" r="9" fill="#f0abfc" stroke="#86198f" strokeWidth="3" />
          <circle cx="24" cy="34" r="6" fill="#f0abfc" stroke="#86198f" strokeWidth="2.5" />
        </svg>
      );
    case "fart":
      return (
        <svg viewBox="0 0 120 120" className={className}>
          <path d="M26 76 C14 70 16 48 32 46 C36 28 64 24 74 40 C94 36 106 56 96 72 C102 86 84 96 70 88 C58 98 34 94 26 76 Z" fill="#a3e635" stroke="#365314" strokeWidth="4.5" strokeLinejoin="round" />
          <path d="M38 62 Q48 54 58 62 T78 62" fill="none" stroke="#365314" strokeWidth="4" strokeLinecap="round" />
          <text x="16" y="34" fontSize="18" fill="#facc15">★</text>
          <text x="86" y="32" fontSize="18" fill="#ec4899">✦</text>
          <text x="82" y="102" fontSize="18" fill="#38bdf8">♪</text>
        </svg>
      );
    case "tickle":
      return (
        <svg viewBox="0 0 120 120" className={className}>
          <path d="M26 52 L10 38 M24 72 L10 82 M94 52 L110 38 M96 72 L110 82" stroke="#0f766e" strokeWidth="6" strokeLinecap="round" />
          <circle cx="60" cy="62" r="34" fill="#2dd4bf" stroke="#115e59" strokeWidth="4.5" />
          <circle cx="48" cy="54" r="8" fill="#fff" stroke="#115e59" strokeWidth="3" />
          <circle cx="72" cy="54" r="8" fill="#fff" stroke="#115e59" strokeWidth="3" />
          <circle cx="49" cy="54" r="3.5" fill="#115e59" />
          <circle cx="71" cy="54" r="3.5" fill="#115e59" />
          <path d="M44 72 Q60 86 76 72" fill="none" stroke="#115e59" strokeWidth="4" strokeLinecap="round" />
          <circle cx="10" cy="36" r="5" fill="#f472b6" />
          <circle cx="110" cy="36" r="5" fill="#facc15" />
        </svg>
      );
    case "spaghetti":
      return (
        <svg viewBox="0 0 120 120" className={className}>
          <path d="M24 44 C18 28 38 18 52 26 C64 16 92 22 94 42 C104 46 102 60 88 60 L30 60 C18 60 16 48 24 44 Z" fill="#fef08a" stroke="#a16207" strokeWidth="4" />
          <path d="M36 62 Q42 82 34 102 M60 62 Q66 84 58 104 M84 62 Q90 80 82 100" fill="none" stroke="#facc15" strokeWidth="5" strokeLinecap="round" />
          <circle cx="44" cy="82" r="9" fill="#b45309" stroke="#451a03" strokeWidth="3" />
          <circle cx="74" cy="88" r="9" fill="#b45309" stroke="#451a03" strokeWidth="3" />
          <circle cx="60" cy="70" r="8" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2.5" />
        </svg>
      );
    case "dancebot":
      return (
        <svg viewBox="0 0 120 120" className={className}>
          <line x1="60" y1="16" x2="60" y2="32" stroke="#475569" strokeWidth="4" />
          <circle cx="60" cy="14" r="6" fill="#ec4899" />
          <rect x="28" y="32" width="64" height="58" rx="14" fill="#60a5fa" stroke="#1e3a8a" strokeWidth="4.5" />
          <rect x="38" y="44" width="44" height="18" rx="8" fill="#1e293b" />
          <circle cx="50" cy="53" r="5" fill="#4ade80" />
          <circle cx="70" cy="53" r="5" fill="#facc15" />
          <path d="M46 74 Q60 82 74 74" fill="none" stroke="#1e3a8a" strokeWidth="4" strokeLinecap="round" />
          <line x1="28" y1="58" x2="12" y2="42" stroke="#1e3a8a" strokeWidth="5" strokeLinecap="round" />
          <line x1="92" y1="58" x2="108" y2="42" stroke="#1e3a8a" strokeWidth="5" strokeLinecap="round" />
        </svg>
      );
    default:
      return null;
  }
}

/**
 * Interactive Storybook Picture-Book Stage for Story Time
 * Composites our custom gouache backdrops and painted character sprites with playful animated props.
 */
export function StorySceneStage({ storyId, page, reactPulse, onTapScene }) {
  const backdropMap = {
    dragon: "/assets/backgrounds/meadow_world.webp",
    astronaut: "/assets/backgrounds/track_starlight.webp",
    bunny: "/assets/backgrounds/track_meadow.webp",
    turtle: "/assets/backgrounds/garden_board.webp",
    lion: "/assets/backgrounds/garden_board.webp",
    mermaid: "/assets/backgrounds/track_candy.webp",
    dino: "/assets/backgrounds/track_meadow.webp",
    owl: "/assets/backgrounds/track_starlight.webp"
  };

  const characterImgMap = {
    dragon: "/assets/racers/dino.png",
    astronaut: "/assets/ttt/rocket_x.png",
    bunny: "/assets/racers/bunny.png",
    turtle: "/assets/racers/turtle.png",
    lion: "/assets/mascots/pip.png",
    mermaid: "/assets/stamps/star.png",
    dino: "/assets/racers/dino.png",
    owl: "/assets/ttt/owl_o.png"
  };

  const backdropSrc = backdropMap[storyId] || "/assets/backgrounds/meadow_world.webp";
  const heroSrc = characterImgMap[storyId] || "/assets/mascots/pip.png";

  return (
    <button
      type="button"
      onClick={onTapScene}
      aria-label="Tap story illustration for a magic reaction"
      className="group relative w-full max-w-2xl aspect-[16/10] sm:aspect-[16/9] rounded-[2.25rem] overflow-hidden shadow-2xl border-4 border-white/90 focus:outline-none focus:ring-4 focus:ring-amber-300"
    >
      <img
        src={backdropSrc}
        alt=""
        className="absolute inset-0 w-full h-full object-cover scale-105 transition-transform duration-700 group-hover:scale-110"
      />
      <div
        className={`absolute inset-0 ${
          page.dark
            ? "bg-gradient-to-t from-slate-950/65 via-indigo-950/20 to-transparent"
            : "bg-gradient-to-t from-white/35 via-transparent to-white/10"
        }`}
      />

      {/* Animated hero character + page focus badge */}
      <div
        className={`relative z-10 h-full flex items-center justify-center gap-4 sm:gap-8 px-6 transition-transform duration-300 ${
          reactPulse ? "scale-110 -rotate-2" : "scale-100"
        }`}
      >
        <img
          src={heroSrc}
          alt=""
          className="w-28 h-28 sm:w-40 sm:h-40 object-contain drop-shadow-2xl sp-animate-float"
        />
        <div className="bg-white/90 backdrop-blur-sm rounded-[2rem] px-5 py-4 sm:px-7 sm:py-5 shadow-xl border-4 border-white sp-animate-pop-in">
          <span className="text-6xl sm:text-7xl block leading-none">{page.emoji}</span>
        </div>
      </div>

      {/* Subtle interactive hint badge */}
      <span className="absolute bottom-3 right-3 z-20 px-3 py-1 rounded-full bg-white/85 text-indigo-700 text-xs font-black shadow-md">
        ✨ Tap the scene!
      </span>
    </button>
  );
}
