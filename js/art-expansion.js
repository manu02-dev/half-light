/* ───────────────── HALF-LIGHT · Overkill artwork & icons ───────────────── */
'use strict';

(function () {
  if (typeof ART !== 'undefined' && !ART.glasswright) {
    ART.glasswright = `
<svg viewBox="0 0 380 290" class="art-svg art-glasswright" aria-hidden="true">
  <defs>
    <linearGradient id="glass-robe" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#e9fbff"/><stop offset=".3" stop-color="#8fe0f2"/><stop offset=".62" stop-color="#5c6bd8"/><stop offset="1" stop-color="#1a1640"/>
    </linearGradient>
    <linearGradient id="glass-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff6dc"/><stop offset=".5" stop-color="#ffd27a"/><stop offset="1" stop-color="#d9823f"/>
    </linearGradient>
    <linearGradient id="glass-violet" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f6e4ff"/><stop offset=".5" stop-color="#b99cff"/><stop offset="1" stop-color="#5b3fb0"/>
    </linearGradient>
    <linearGradient id="glass-rose" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffe6f0"/><stop offset=".5" stop-color="#ff9fc4"/><stop offset="1" stop-color="#a84a86"/>
    </linearGradient>
    <linearGradient id="glass-cyan" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f0ffff"/><stop offset=".5" stop-color="#8be9f5"/><stop offset="1" stop-color="#2b8fb0"/>
    </linearGradient>
    <linearGradient id="glass-face" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c9e9ff"/><stop offset="1" stop-color="#7a7fd8"/>
    </linearGradient>
    <linearGradient id="glass-beam" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff3cf" stop-opacity=".8"/><stop offset=".5" stop-color="#9fe9ff" stop-opacity=".35"/><stop offset="1" stop-color="#c9a8ff" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="glass-halo">
      <stop offset="0" stop-color="#d6f8ff" stop-opacity=".36"/><stop offset=".55" stop-color="#9d8bff" stop-opacity=".14"/><stop offset="1" stop-color="#9d8bff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glass-eye" cx="50%" cy="40%" r="70%">
      <stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#ffe6a8"/><stop offset="1" stop-color="#ffb45e"/>
    </radialGradient>
    <filter id="glass-glow" x="-80%" y="-80%" width="260%" height="260%">
      <feGaussianBlur stdDeviation="3.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <circle cx="190" cy="132" r="134" fill="url(#glass-halo)"/>
  <circle cx="190" cy="128" r="98" fill="none" stroke="#dff8ff" stroke-opacity=".2" stroke-width="1.6" stroke-dasharray="3 10"/>
  <circle cx="190" cy="128" r="110" fill="none" stroke="#dff8ff" stroke-opacity=".09" stroke-width="1.2"/>
  <path class="glass-prism-beam" d="M276 112 356 58 360 150Z" fill="url(#glass-beam)" opacity=".2"/>
  <ellipse cx="190" cy="262" rx="128" ry="18" fill="#05040f" opacity=".8"/>
  <ellipse cx="190" cy="260" rx="102" ry="10" fill="none" stroke="#bff4ff" stroke-opacity=".18" stroke-width="2"/>
  <g class="art-float">
    <g transform="translate(66 74) rotate(-24)"><polygon class="glass-shard" points="0,-14 9,3 -3,12 -10,-2" fill="url(#glass-cyan)" stroke="#e8fbff" stroke-opacity=".55" stroke-width="1.2"/></g>
    <g transform="translate(314 74) rotate(24)"><polygon class="glass-shard s2" points="0,-14 9,3 -3,12 -10,-2" fill="url(#glass-violet)" stroke="#f6e4ff" stroke-opacity=".55" stroke-width="1.2"/></g>
    <g transform="translate(48 146) rotate(-58)"><polygon class="glass-shard s3" points="0,-14 9,3 -3,12 -10,-2" fill="url(#glass-gold)" stroke="#fff6dc" stroke-opacity=".55" stroke-width="1.2"/></g>
    <g transform="translate(332 146) rotate(58)"><polygon class="glass-shard s4" points="0,-14 9,3 -3,12 -10,-2" fill="url(#glass-rose)" stroke="#ffe6f0" stroke-opacity=".55" stroke-width="1.2"/></g>
    <g transform="translate(86 214) rotate(-14)"><polygon class="glass-shard s2" points="0,-14 9,3 -3,12 -10,-2" fill="url(#glass-violet)" stroke="#f6e4ff" stroke-opacity=".5" stroke-width="1.2"/></g>
    <g transform="translate(294 214) rotate(14)"><polygon class="glass-shard s3" points="0,-14 9,3 -3,12 -10,-2" fill="url(#glass-cyan)" stroke="#e8fbff" stroke-opacity=".5" stroke-width="1.2"/></g>
    <g transform="translate(118 36) rotate(-32)"><polygon class="glass-shard s4" points="0,-14 9,3 -3,12 -10,-2" fill="url(#glass-rose)" stroke="#ffe6f0" stroke-opacity=".5" stroke-width="1.2"/></g>
    <g transform="translate(262 36) rotate(32)"><polygon class="glass-shard" points="0,-14 9,3 -3,12 -10,-2" fill="url(#glass-cyan)" stroke="#e8fbff" stroke-opacity=".5" stroke-width="1.2"/></g>

    <g class="art-pulse">
      <polygon points="190,28 199,58 190,72 181,58" fill="url(#glass-gold)" stroke="#fff6dc" stroke-opacity=".6" stroke-width="1.2"/>
      <polygon points="168,42 180,64 172,76 160,62" fill="url(#glass-cyan)" stroke="#e8fbff" stroke-opacity=".55" stroke-width="1.2"/>
      <polygon points="212,42 220,62 208,76 200,64" fill="url(#glass-violet)" stroke="#f6e4ff" stroke-opacity=".55" stroke-width="1.2"/>
      <polygon points="148,60 164,74 154,86 140,76" fill="url(#glass-rose)" stroke="#ffe6f0" stroke-opacity=".5" stroke-width="1.2"/>
      <polygon points="232,60 240,76 226,86 216,74" fill="url(#glass-cyan)" stroke="#e8fbff" stroke-opacity=".5" stroke-width="1.2"/>
    </g>

    <path d="M190 118c-22 0-37 16-43 40-8 32-20 68-36 104 24 10 52 12 79 12s55-2 79-12c-16-36-28-72-36-104-6-24-21-40-43-40Z" fill="url(#glass-robe)" stroke="#e8fbff" stroke-opacity=".45" stroke-width="2"/>
    <path d="M190 124 160 150l8 50 22-10Z" fill="#8be9f5" opacity=".28"/>
    <path d="M190 124 220 150l-8 50-22-10Z" fill="#b99cff" opacity=".3"/>
    <path d="M190 190 168 200l-18 58 40 4Z" fill="#ffd27a" opacity=".22"/>
    <path d="M190 190 212 200l18 58-40 4Z" fill="#ff9fc4" opacity=".22"/>
    <path d="M190 124 160 150l8 50 22-10 22 10 8-50-22-26Z" fill="none" stroke="#fff" stroke-opacity=".32" stroke-width="1.4"/>
    <path d="M168 200 150 258M212 200l18 58M190 190v72" fill="none" stroke="#fff" stroke-opacity=".26" stroke-width="1.4"/>

    <path d="M160 132c-16 8-30 24-44 44l10 8c12-16 24-28 38-36Z" fill="url(#glass-cyan)" stroke="#e8fbff" stroke-opacity=".4" stroke-width="1.6"/>
    <path d="M114 180 58 264l12 6 54-80Z" fill="url(#glass-gold)" stroke="#fff6dc" stroke-opacity=".6" stroke-width="1.4"/>
    <path d="M112 186 66 258" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round"/>
    <circle cx="114" cy="184" r="8" fill="url(#glass-face)" stroke="#e8fbff" stroke-opacity=".5" stroke-width="1.4"/>

    <path d="M220 132c16 4 30 14 46 22l-6 12c-14-8-28-14-42-18Z" fill="url(#glass-violet)" stroke="#f6e4ff" stroke-opacity=".4" stroke-width="1.6"/>
    <circle cx="268" cy="158" r="8" fill="url(#glass-face)" stroke="#f6e4ff" stroke-opacity=".5" stroke-width="1.4"/>
    <g filter="url(#glass-glow)">
      <polygon points="276,92 288,112 274,128 264,108" fill="url(#glass-gold)" stroke="#fff6dc" stroke-opacity=".7" stroke-width="1.2"/>
    </g>

    <path d="M182 118h16v12h-16z" fill="#8fa8e8" opacity=".7"/>
    <path d="M190 60c17 0 28 16 28 36 0 19-11 32-28 32s-28-13-28-32c0-20 11-36 28-36Z" fill="url(#glass-face)" stroke="url(#glass-gold)" stroke-width="2.2"/>
    <path d="M190 64l-7 15 9 9-5 13 7 11" fill="none" stroke="#3d4a86" stroke-opacity=".45" stroke-width="1.6" stroke-linejoin="round"/>
    <ellipse cx="190" cy="98" rx="4.6" ry="11" fill="url(#glass-eye)" filter="url(#glass-glow)"/>
    <path d="M190 88v20" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.2" stroke-linecap="round"/>
    <circle cx="176" cy="96" r="1.6" fill="#fff" opacity=".7"/>
    <circle cx="204" cy="96" r="1.6" fill="#fff" opacity=".7"/>
    <path d="M183 116h14M196 108l4 4-3 5" fill="none" stroke="#3d4a86" stroke-opacity=".5" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>

    <circle class="spark-slow" cx="58" cy="108" r="2.2" fill="#dff8ff" filter="url(#glass-glow)"/>
    <circle class="spark-slow d2" cx="326" cy="100" r="1.8" fill="#ffe6a8" filter="url(#glass-glow)"/>
    <circle class="spark-slow d3" cx="76" cy="190" r="1.7" fill="#f0d4ff" filter="url(#glass-glow)"/>
    <circle class="spark-slow d2" cx="306" cy="186" r="2.1" fill="#dff8ff" filter="url(#glass-glow)"/>
    <circle class="spark-slow d3" cx="140" cy="250" r="1.6" fill="#ffe6a8" filter="url(#glass-glow)"/>
    <circle class="spark-slow" cx="246" cy="248" r="1.8" fill="#f0d4ff" filter="url(#glass-glow)"/>
    <path d="M42 58l1.8 5.4 5.4 1.8-5.4 1.8L42 72.4l-1.8-5.4-5.4-1.8 5.4-1.8z" fill="#e8fbff" opacity=".7" filter="url(#glass-glow)"/>
    <path d="M340 196l1.4 4.2 4.2 1.4-4.2 1.4-1.4 4.2-1.4-4.2-4.2-1.4 4.2-1.4z" fill="#ffe6a8" opacity=".65" filter="url(#glass-glow)"/>
  </g>
</svg>`;
  }

  if (typeof ICON_PATHS !== 'undefined' && window.HL_EXPANSION && window.HL_EXPANSION.icons) {
    Object.keys(window.HL_EXPANSION.icons).forEach(function (name) {
      if (!Object.prototype.hasOwnProperty.call(ICON_PATHS, name)) {
        ICON_PATHS[name] = window.HL_EXPANSION.icons[name];
      }
    });
  }
})();
