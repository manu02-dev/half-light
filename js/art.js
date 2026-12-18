/* ───────────────── HALF-LIGHT · icons & foe artwork ───────────────── */
'use strict';

const ICON_PATHS = {
  flame: '<path d="M12 3c1.6 3.3 4.6 5 4.6 9a4.6 4.6 0 0 1-9.2 0c0-1.7.7-3 1.9-4.1.2 1.4.9 2.4 1.8 2.8C10.7 8 11 5.4 12 3z"/><path d="M12 13.2c.9 1.4 1.8 2 1.8 3.2a1.8 1.8 0 0 1-3.6 0c0-1.2 1.1-1.8 1.8-3.2z" fill="currentColor" stroke="none" opacity=".55"/>',
  thread: '<path d="M5 6c6-1 10 3 8 7s-7 3-7 0 5-4 9-2 4 5 3 8"/><circle cx="18" cy="19.2" r="1.5" fill="currentColor" stroke="none"/>',
  veil: '<path d="M3.5 8.5C6 4.8 18 4.8 20.5 8.5c0 6.7-3.6 10.5-8.5 10.5S3.5 15.2 3.5 8.5z"/><path d="M7 10.4c1.7 1.5 3.3 1.5 5 0M12 10.4c1.7 1.5 3.3 1.5 5 0M12 14.4v3.2"/>',
  spark: '<path d="M12 2.5c.8 5 1.9 6.2 7 7.5-5.1 1.3-6.2 2.5-7 7.5-.8-5-1.9-6.2-7-7.5 5.1-1.3 6.2-2.5 7-7.5zM19 15.2c.3 1.9.8 2.4 2.7 2.7-1.9.3-2.4.8-2.7 2.7-.3-1.9-.8-2.4-2.7-2.7 1.9-.3 2.4-.8 2.7-2.7z"/>',
  lance: '<path d="M4 20 16.5 7.5M12.5 4h7.5v7.5M6.8 14.2l3 3M9.8 11.2l3 3"/>',
  well: '<path d="M15.5 3.5a8 8 0 1 0 5.2 13.7 7 7 0 0 1-5.2-13.7z"/><path d="M5.5 18.6c1.5 1.2 3.2 1.2 4.7 0M14 18.6c1.2 1 2.6 1 3.8 0"/>',
  halo: '<ellipse cx="12" cy="9" rx="7" ry="2.8"/><path d="M12 14v6.2M8.5 17.6h7M4.5 4.5l1.7 1.7M19.5 4.5l-1.7 1.7M12 1.4v1.5"/>',
  cinder: '<path d="M12 3l2.8 6 5.7 2-4.1 4.4.7 5.6L12 18.3 6.9 21l.7-5.6L3.5 11l5.7-2z"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/>',
  eclipse: '<circle cx="10.2" cy="12" r="6.6"/><circle cx="14.8" cy="12" r="5.2" fill="currentColor" stroke="none" opacity=".3"/><path d="M15 6.8a6.5 6.5 0 0 0 0 10.4"/>',
  pendulum: '<path d="M5 6.5h14M12 2.5v9.5"/><path d="M4.5 20c2-4.5 5-6.5 7.5-6.5s5.5 2 7.5 6.5"/><circle cx="12" cy="15.6" r="2.7" fill="currentColor" stroke="none"/>',
  drop: '<path d="M12 3c3.7 4.6 5.8 7.5 5.8 10.4A5.8 5.8 0 0 1 6.2 13.4C6.2 10.5 8.3 7.6 12 3z"/><path d="M9.2 14.2c.3 1.5 1.3 2.4 2.8 2.6"/>',
  bloom: '<circle cx="12" cy="12" r="2.2"/><path d="M12 9.8c-1.6-3.7-.8-6.1 0-7.3.8 1.2 1.6 3.6 0 7.3zM14.2 12c3.7-1.6 6.1-.8 7.3 0-1.2.8-3.6 1.6-7.3 0zM12 14.2c1.6 3.7.8 6.1 0 7.3-.8-1.2-1.6-3.6 0-7.3zM9.8 12c-3.7 1.6-6.1.8-7.3 0 1.2-.8 3.6-1.6 7.3 0z"/>'
};
const MINI_PATHS = {
  sword: '<path d="M19.5 4.5 8 16M15 4.5h4.5V9M6 12l6 6M4 20l3-1-2-2z"/>',
  shield: '<path d="M12 3l7 3v5.2c0 4.4-2.9 7.9-7 9.8-4.1-1.9-7-5.4-7-9.8V6z"/>',
  hush: '<path d="M3 12h18M6.5 7.5l11 9M17.5 7.5l-11 9"/>',
  sun: '<circle cx="12" cy="12" r="3.7"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7"/>',
  moon: '<path d="M15.5 3.5a8.5 8.5 0 1 0 5 13.5 7.5 7.5 0 0 1-5-13.5z"/>',
  heart: '<path d="M12 20s-7.2-4.4-7.2-9.5A4.1 4.1 0 0 1 12 7.7a4.1 4.1 0 0 1 7.2 2.8c0 5.1-7.2 9.5-7.2 9.5z"/>'
};
function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON_PATHS[name] || ICON_PATHS.spark) + '</svg>';
}
function miniIcon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (MINI_PATHS[name] || MINI_PATHS.sun) + '</svg>';
}

const ART = {};

/* The Mire — a patient hunger in the bog. */
ART.mire = `
<svg viewBox="0 0 380 290" class="art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="mire-body" cx="42%" cy="28%" r="78%">
      <stop offset="0" stop-color="#56d8cf" stop-opacity=".9"/>
      <stop offset=".46" stop-color="#187f8f" stop-opacity=".94"/>
      <stop offset="1" stop-color="#091f36"/>
    </radialGradient>
    <radialGradient id="mire-eye" cx="42%" cy="36%" r="68%">
      <stop offset="0" stop-color="#f4fffc"/><stop offset=".42" stop-color="#92fcf1"/><stop offset="1" stop-color="#1fbcc2"/>
    </radialGradient>
    <filter id="mire-glow" x="-70%" y="-70%" width="240%" height="240%">
      <feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <ellipse cx="190" cy="258" rx="140" ry="20" fill="#03101c" opacity=".78"/>
  <ellipse cx="190" cy="256" rx="118" ry="12" fill="none" stroke="#5eead4" stroke-opacity=".18" stroke-width="2"/>
  <g class="art-float">
    <circle cx="86" cy="118" r="9" fill="none" stroke="#5eead4" stroke-opacity=".35" stroke-width="2"/>
    <circle cx="303" cy="92" r="6" fill="none" stroke="#5eead4" stroke-opacity=".3" stroke-width="1.6"/>
    <circle cx="318" cy="136" r="3.5" fill="#5eead4" opacity=".4"/>
    <path d="M190 46C246 46 278 90 270 150c-5 34 18 64 34 82-24 12-46 2-58-16-4 24 6 44 17 58-28-10-46-32-50-62-14 34-40 55-74 62 11-19 12-40 3-56-17 14-36 16-60 8 25-19 27-46 21-78-12-62 27-112 91-112Z" fill="url(#mire-body)" stroke="#8ef5ea" stroke-opacity=".38" stroke-width="2.2"/>
    <path d="M118 146c4-42 32-74 72-82" fill="none" stroke="#c8fffa" stroke-opacity=".28" stroke-width="5" stroke-linecap="round"/>
    <path d="M152 184c26 20 58 20 84-2-10 30-28 42-46 42s-34-14-38-40Z" fill="#051320" opacity=".74"/>
    <path d="M162 205c8 6 18 8 28 8s20-3 28-10" fill="none" stroke="#6ff1e6" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/>
    <g class="art-blink" filter="url(#mire-glow)">
      <ellipse cx="158" cy="148" rx="17" ry="20" fill="url(#mire-eye)"/>
      <ellipse cx="230" cy="140" rx="20" ry="23" fill="url(#mire-eye)"/>
    </g>
    <ellipse cx="162" cy="150" rx="5.5" ry="13" fill="#03161c"/>
    <ellipse cx="234" cy="142" rx="6.5" ry="15" fill="#03161c"/>
    <circle cx="153" cy="139" r="3.5" fill="#fff" opacity=".85"/>
    <circle cx="224" cy="129" r="4" fill="#fff" opacity=".85"/>
    <path d="M122 84c6 2 8 8 5 12-4 5-10 1-8-4" fill="#7fe7e0" opacity=".45"/>
    <path d="M279 196c8 12 9 25 2 35-10-7-14-20-10-32Z" fill="#2aa8b5" opacity=".55"/>
    <circle class="spark-slow" cx="72" cy="196" r="2.5" fill="#9ffaf0" filter="url(#mire-glow)"/>
    <circle class="spark-slow d2" cx="310" cy="66" r="2" fill="#9ffaf0" filter="url(#mire-glow)"/>
    <circle class="spark-slow d3" cx="64" cy="66" r="1.8" fill="#c8fffa" filter="url(#mire-glow)"/>
    <circle class="spark-slow d2" cx="326" cy="190" r="2.2" fill="#9ffaf0" filter="url(#mire-glow)"/>
  </g>
</svg>`;

/* The Choir — a thousand wings with one hunger. */
const CHOIR_WING = `
    <path d="M177 144C140 92 86 50 28 58c-2 36 18 68 54 90-24 6-46 22-62 46 36 20 78 18 112-6 20-14 36-28 45-44Z" fill="url(#ch-wing)" opacity=".92" stroke="#f5e8ff" stroke-opacity=".36" stroke-width="1.8"/>
    <path d="M156 130C120 100 78 76 42 70M150 146c-30-8-62-4-88 12M154 160c-26 6-48 20-64 40" fill="none" stroke="#2b1a5c" stroke-opacity=".48" stroke-width="2" stroke-linecap="round"/>
    <circle cx="92" cy="106" r="19" fill="#2a1a5e" opacity=".64"/><circle cx="92" cy="106" r="13" fill="none" stroke="#ffd9a0" stroke-opacity=".82" stroke-width="2.2"/><circle cx="92" cy="106" r="4" fill="#ffdca8"/>
    <circle cx="86" cy="174" r="10" fill="#2a1a5e" opacity=".52"/><circle cx="86" cy="174" r="5.5" fill="none" stroke="#ffd9a0" stroke-opacity=".7" stroke-width="1.8"/>`;
ART.choir = `
<svg viewBox="0 0 380 290" class="art-svg" aria-hidden="true">
  <defs>
    <linearGradient id="ch-wing" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#5a43b5"/><stop offset=".52" stop-color="#9b7df0"/><stop offset="1" stop-color="#eba6f8"/>
    </linearGradient>
    <radialGradient id="ch-head" cx="42%" cy="30%" r="82%">
      <stop offset="0" stop-color="#fcf5ff"/><stop offset=".62" stop-color="#d9c5f6"/><stop offset="1" stop-color="#8668ce"/>
    </radialGradient>
    <radialGradient id="ch-halo"><stop offset="0" stop-color="#d8b4fe" stop-opacity=".34"/><stop offset=".55" stop-color="#a78bfa" stop-opacity=".13"/><stop offset="1" stop-color="#a78bfa" stop-opacity="0"/></radialGradient>
    <filter id="ch-glow" x="-70%" y="-70%" width="240%" height="240%">
      <feGaussianBlur stdDeviation="3.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <circle cx="190" cy="138" r="136" fill="url(#ch-halo)"/>
  <g class="art-float">
    <g class="wing wing-l">${CHOIR_WING}</g>
    <g class="wing wing-r"><g transform="translate(380 0) scale(-1 1)">${CHOIR_WING}</g></g>
    <path d="M190 132c12 0 20 16 20 40 0 36 13 70 33 94-20 8-37 5-53-7-16 12-33 15-53 7 20-24 33-58 33-94 0-24 8-40 20-40Z" fill="#1b1338" stroke="#c4b5fd" stroke-opacity=".45" stroke-width="2"/>
    <path d="M190 160v82M176 190c10 8 18 8 28 0M171 216c13 9 25 9 38 0" fill="none" stroke="#ffd9a0" stroke-opacity=".42" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="190" cy="108" r="25" fill="url(#ch-head)" stroke="#f5e8ff" stroke-opacity=".5" stroke-width="1.6"/>
    <path d="M178 88c-12-20-30-30-46-34M202 88c12-20 30-30 46-34" fill="none" stroke="#e9d5ff" stroke-opacity=".75" stroke-width="2" stroke-linecap="round"/>
    <path d="M132 54c-8-6-18-6-24 0M132 54c-2-10 2-18 10-22M248 54c8-6 18-6 24 0M248 54c2-10-2-18-10-22" fill="none" stroke="#ffd9a0" stroke-opacity=".68" stroke-width="1.8" stroke-linecap="round"/>
    <g class="art-blink">
      <path d="M171 108c5-5 13-5 18 0-5 5-13 5-18 0Z" fill="#160f2c"/>
      <path d="M191 108c5-5 13-5 18 0-5 5-13 5-18 0Z" fill="#160f2c"/>
      <circle cx="180" cy="108" r="2" fill="#ffd27a"/><circle cx="200" cy="108" r="2" fill="#ffd27a"/>
    </g>
    <path d="M190 82l5 7-5 7-5-7Z" fill="#ffd27a" filter="url(#ch-glow)"/>
    <path d="M190 122c0 5-4 8-8 8M190 122c0 5 4 8 8 8" fill="none" stroke="#3a2560" stroke-opacity=".6" stroke-width="1.6" stroke-linecap="round"/>
    <circle class="spark-slow" cx="44" cy="196" r="2.2" fill="#f5d0fe" filter="url(#ch-glow)"/>
    <circle class="spark-slow d2" cx="336" cy="204" r="1.8" fill="#f5d0fe" filter="url(#ch-glow)"/>
    <circle class="spark-slow d3" cx="66" cy="34" r="1.6" fill="#fde68a" filter="url(#ch-glow)"/>
    <circle class="spark-slow d2" cx="320" cy="42" r="2" fill="#fde68a" filter="url(#ch-glow)"/>
    <circle class="spark-slow d3" cx="190" cy="270" r="2" fill="#f5d0fe" filter="url(#ch-glow)"/>
  </g>
</svg>`;

/* The Hollow King — the crown remembers every dawn it stole. */
const KING_ANTLER = `
    <path d="M168 94C154 73 134 60 112 44M152 74c-15-2-27-10-35-23M140 62c-4-14-2-27 4-38M164 88c-8-21-7-42 0-59M176 90c-1-17 3-31 11-42" fill="none" stroke="url(#king-gold)" stroke-width="3.4" stroke-linecap="round"/>`;
ART.king = `
<svg viewBox="0 0 380 300" class="art-svg" aria-hidden="true">
  <defs>
    <linearGradient id="king-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff0c9"/><stop offset=".45" stop-color="#ffd27a"/><stop offset="1" stop-color="#c7772f"/>
    </linearGradient>
    <linearGradient id="king-cloak" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2b1b49"/><stop offset=".5" stop-color="#160f2d"/><stop offset="1" stop-color="#0a0716"/>
    </linearGradient>
    <radialGradient id="king-halo"><stop offset="0" stop-color="#ffd27a" stop-opacity=".34"/><stop offset=".55" stop-color="#ff9a52" stop-opacity=".12"/><stop offset="1" stop-color="#ff9a52" stop-opacity="0"/></radialGradient>
    <filter id="king-glow" x="-80%" y="-80%" width="260%" height="260%">
      <feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <circle cx="190" cy="132" r="132" fill="url(#king-halo)"/>
  <circle cx="190" cy="118" r="94" fill="none" stroke="#ffd27a" stroke-opacity=".26" stroke-width="1.6"/>
  <circle cx="190" cy="118" r="103" fill="none" stroke="#ffd27a" stroke-opacity=".11" stroke-width="1.2" stroke-dasharray="2 9"/>
  <g class="art-float">
    <g class="art-pulse">
      <path d="M190 38l9 28-9 12-9-12z" fill="#ffd27a" opacity=".7" filter="url(#king-glow)"/>
    </g>
    <g class="wing wing-l">${KING_ANTLER}</g>
    <g class="wing wing-r"><g transform="translate(380 0) scale(-1 1)">${KING_ANTLER}</g></g>
    <path d="M166 122C138 138 100 176 74 282c36 8 76 4 116-4 40 8 80 12 116 4-26-106-64-144-92-160Z" fill="url(#king-cloak)" stroke="#ffd27a" stroke-opacity=".3" stroke-width="2"/>
    <path d="M190 152v124M150 196c24 16 56 16 80 0M124 248c40 16 92 18 132 0M108 220c16-18 34-28 52-34M272 220c-16-18-34-28-52-34" fill="none" stroke="#ffd27a" stroke-opacity=".22" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M190 178l20 26-20 32-20-32Z" fill="#090614" stroke="#ffd27a" stroke-opacity=".75" stroke-width="2"/>
    <path d="M190 188l8 16-8 20-8-20Z" fill="#ffd27a" opacity=".88" filter="url(#king-glow)"/>
    <path d="M166 104l4-22 10 12 6-30 6 30 10-12 4 22Z" fill="url(#king-gold)" stroke="#fff2cf" stroke-opacity=".5" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M164 114c-10 8-14 18-12 29M216 114c10 8 14 18 12 29" fill="none" stroke="#ffd27a" stroke-opacity=".38" stroke-width="2.4" stroke-linecap="round"/>
    <ellipse cx="190" cy="116" rx="25" ry="30" fill="#070512" stroke="#ffd27a" stroke-opacity=".42" stroke-width="1.8"/>
    <g class="art-blink" filter="url(#king-glow)">
      <path d="M172 112l12-3 2 6-12 2z" fill="#ffe3a3"/>
      <path d="M208 112l-12-3-2 6 12 2z" fill="#ffe3a3"/>
    </g>
    <path d="M184 131c4 3 8 3 12 0" fill="none" stroke="#ffd27a" stroke-opacity=".4" stroke-width="1.6" stroke-linecap="round"/>
    <circle class="spark-slow" cx="52" cy="94" r="2.2" fill="#ffd88d" filter="url(#king-glow)"/>
    <circle class="spark-slow d2" cx="330" cy="106" r="1.8" fill="#ffd88d" filter="url(#king-glow)"/>
    <circle class="spark-slow d3" cx="78" cy="176" r="1.7" fill="#ffb37a" filter="url(#king-glow)"/>
    <circle class="spark-slow d2" cx="304" cy="170" r="2.3" fill="#ffb37a" filter="url(#king-glow)"/>
    <circle class="spark-slow d3" cx="58" cy="250" r="1.8" fill="#ffd88d" filter="url(#king-glow)"/>
    <circle class="spark-slow" cx="328" cy="252" r="1.6" fill="#ffd88d" filter="url(#king-glow)"/>
    <path d="M42 140l2.4 7.6L52 150l-7.6 2.4L42 160l-2.4-7.6L32 150l7.6-2.4z" fill="#ffe8b6" opacity=".75" filter="url(#king-glow)"/>
    <path d="M338 70l1.8 5.8 5.8 1.8-5.8 1.8-1.8 5.8-1.8-5.8-5.8-1.8 5.8-1.8z" fill="#ffe8b6" opacity=".65" filter="url(#king-glow)"/>
  </g>
</svg>`;
