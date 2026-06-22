const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const ASSETS = path.join(__dirname, '..', 'assets');
const ICONS_DIR = path.join(ASSETS, 'icons');
if (!fs.existsSync(ICONS_DIR)) fs.mkdirSync(ICONS_DIR, { recursive: true });

const DENSITIES = [48, 72, 96, 144, 192];

// ── Shared logo marks (200×200 viewBox) ─────────────────────────────────────

function arc(color, opacity = 0.92, strokeWidth = 10) {
  return `<g transform="rotate(120, 100, 100)">
    <circle cx="100" cy="100" r="60" fill="none" stroke="${color}" stroke-width="${strokeWidth}"
      stroke-dasharray="314.16 62.83" stroke-linecap="round" stroke-opacity="${opacity}"/>
  </g>`;
}

function dots(color, opacity = 0.92) {
  return `<circle cx="70"  cy="152" r="5" fill="${color}" fill-opacity="${opacity}"/>
  <circle cx="130" cy="152" r="5" fill="${color}" fill-opacity="${opacity}"/>`;
}

function vMark(color, strokeWidth = 13) {
  return `<path d="M 73,67 L 100,127 L 127,67" fill="none" stroke="${color}"
    stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

// Darken a hex color by mixing with black
function darkenColor(hex, amount = 0.45) {
  const col = hex === 'white' ? '#ffffff' : hex;
  const r = parseInt(col.slice(1,3),16), g = parseInt(col.slice(3,5),16), b = parseInt(col.slice(5,7),16);
  const dr = Math.round(r*(1-amount)), dg = Math.round(g*(1-amount)), db = Math.round(b*(1-amount));
  return `#${dr.toString(16).padStart(2,'0')}${dg.toString(16).padStart(2,'0')}${db.toString(16).padStart(2,'0')}`;
}

// 3D logo — first version: extrusion + feDropShadow + specular
function logo3d(color) {
  return `
  <defs>
    <filter id="lshadow" x="-50%" y="-50%" width="200%" height="200%">
      <feDropShadow dx="0" dy="3.5" stdDeviation="3" flood-color="black" flood-opacity="0.55"/>
    </filter>
  </defs>
  <!-- Extrusion depth layer -->
  <g transform="translate(3,4.5)" opacity="0.42">
    <g transform="rotate(120,100,100)">
      <circle cx="100" cy="100" r="60" fill="none" stroke="black" stroke-width="14"
        stroke-dasharray="314.16 62.83" stroke-linecap="round"/>
    </g>
    <path d="M73,67 L100,127 L127,67" fill="none" stroke="black"
      stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="70" cy="152" r="6.5" fill="black"/>
    <circle cx="130" cy="152" r="6.5" fill="black"/>
  </g>
  <!-- Front face with drop shadow -->
  <g filter="url(#lshadow)">
    <g transform="rotate(120,100,100)">
      <circle cx="100" cy="100" r="60" fill="none" stroke="${color}" stroke-width="10"
        stroke-dasharray="314.16 62.83" stroke-linecap="round"/>
    </g>
    <path d="M73,67 L100,127 L127,67" fill="none" stroke="${color}"
      stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="70" cy="152" r="5" fill="${color}"/>
    <circle cx="130" cy="152" r="5" fill="${color}"/>
  </g>
  <!-- Top-edge specular highlight -->
  <g transform="translate(-1.5,-2.5)" opacity="0.38">
    <g transform="rotate(120,100,100)">
      <circle cx="100" cy="100" r="60" fill="none" stroke="white" stroke-width="3.5"
        stroke-dasharray="314.16 62.83" stroke-linecap="round"/>
    </g>
    <path d="M73,67 L100,127 L127,67" fill="none" stroke="white"
      stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="70" cy="152" r="2.8" fill="white"/>
    <circle cx="130" cy="152" r="2.8" fill="white"/>
  </g>`;
}

// 3D logo for light backgrounds — same bevel approach with light-bg colors
// Same first-3D approach as logo3d() but for light backgrounds — shadow uses dark color, specular uses white
function logo3dDark(color = '#1A2A4A') {
  return `
  <defs>
    <filter id="lshadowD" x="-50%" y="-50%" width="200%" height="200%">
      <feDropShadow dx="0" dy="3.5" stdDeviation="3" flood-color="${darkenColor(color, 0.6)}" flood-opacity="0.5"/>
    </filter>
  </defs>
  <!-- Extrusion depth layer -->
  <g transform="translate(3,4.5)" opacity="0.35">
    <g transform="rotate(120,100,100)">
      <circle cx="100" cy="100" r="60" fill="none" stroke="${darkenColor(color, 0.5)}" stroke-width="14"
        stroke-dasharray="314.16 62.83" stroke-linecap="round"/>
    </g>
    <path d="M73,67 L100,127 L127,67" fill="none" stroke="${darkenColor(color, 0.5)}"
      stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="70" cy="152" r="6.5" fill="${darkenColor(color, 0.5)}"/>
    <circle cx="130" cy="152" r="6.5" fill="${darkenColor(color, 0.5)}"/>
  </g>
  <!-- Front face with drop shadow -->
  <g filter="url(#lshadowD)">
    <g transform="rotate(120,100,100)">
      <circle cx="100" cy="100" r="60" fill="none" stroke="${color}" stroke-width="10"
        stroke-dasharray="314.16 62.83" stroke-linecap="round"/>
    </g>
    <path d="M73,67 L100,127 L127,67" fill="none" stroke="${color}"
      stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="70" cy="152" r="5" fill="${color}"/>
    <circle cx="130" cy="152" r="5" fill="${color}"/>
  </g>
  <!-- Top-edge specular highlight -->
  <g transform="translate(-1.5,-2.5)" opacity="0.3">
    <g transform="rotate(120,100,100)">
      <circle cx="100" cy="100" r="60" fill="none" stroke="white" stroke-width="3.5"
        stroke-dasharray="314.16 62.83" stroke-linecap="round"/>
    </g>
    <path d="M73,67 L100,127 L127,67" fill="none" stroke="white"
      stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="70" cy="152" r="2.8" fill="white"/>
    <circle cx="130" cy="152" r="2.8" fill="white"/>
  </g>`;
}

// Icon gloss overlay — uses unique gradient IDs per call to avoid conflicts
let _glossId = 0;
function iconGloss() {
  const id = ++_glossId;
  return `
  <defs>
    <linearGradient id="tg${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%"   stop-color="white" stop-opacity="0.11"/>
      <stop offset="40%"  stop-color="white" stop-opacity="0.03"/>
      <stop offset="100%" stop-color="white" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="bd${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="60%"  stop-color="black" stop-opacity="0"/>
      <stop offset="100%" stop-color="black" stop-opacity="0.22"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#tg${id})"/>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#bd${id})"/>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46"
    fill="none" stroke="black" stroke-width="5" stroke-opacity="0.20"/>`;
}

// Keep old names as aliases (unused but safe)
function glowArc(c) { return logo3d(c); }
function glowV()    { return ''; }
function glowDots() { return ''; }

// ── Default icon (clean black) ───────────────────────────────────────────────

function defaultIconSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1A1A1A"/>
      <stop offset="1" stop-color="#000000"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#bg)"/>
  <rect x="0" y="0" width="200" height="88" rx="46" ry="46" fill="white" fill-opacity="0.04"/>
  ${logo3d('white')}
  ${iconGloss()}
</svg>`;
}

// ── NEON — Cyberpunk cyan glow ───────────────────────────────────────────────

function neonIconSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="neonBg" cx="50%" cy="38%" r="60%">
      <stop offset="0%"   stop-color="#00F5FF" stop-opacity="0.13"/>
      <stop offset="100%" stop-color="#050508" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="neonBg2" cx="50%" cy="85%" r="40%">
      <stop offset="0%"   stop-color="#7B00FF" stop-opacity="0.10"/>
      <stop offset="100%" stop-color="#050508" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="#050508"/>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#neonBg)"/>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#neonBg2)"/>
  <!-- Scanline suggestion -->
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46"
    fill="none" stroke="#00F5FF" stroke-width="1.5" stroke-opacity="0.08"/>
  <!-- Inner ring -->
  <circle cx="100" cy="100" r="82" fill="none" stroke="#00F5FF" stroke-width="0.8" stroke-opacity="0.06"/>
  <circle cx="100" cy="100" r="45" fill="none" stroke="#00F5FF" stroke-width="0.8" stroke-opacity="0.06"/>
  ${logo3d('#00F5FF')}
  ${iconGloss()}
</svg>`;
}

// ── CIRCUIT — Hacker green circuit board ────────────────────────────────────

function circuitIconSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="circBg" cx="50%" cy="50%" r="55%">
      <stop offset="0%"   stop-color="#003010" stop-opacity="1"/>
      <stop offset="100%" stop-color="#010A03" stop-opacity="1"/>
    </radialGradient>
  </defs>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#circBg)"/>
  <!-- Circuit traces -->
  <g stroke="#00FF41" stroke-opacity="0.20" stroke-linecap="round" fill="none">
    <!-- top-left branch -->
    <polyline points="20,55 48,55 48,30 75,30"/>
    <circle cx="48" cy="55" r="2.5" fill="#00FF41" fill-opacity="0.20"/>
    <circle cx="75" cy="30" r="3.5" fill="#00FF41" fill-opacity="0.22" stroke="none"/>
    <!-- top-right branch -->
    <polyline points="180,45 152,45 152,25 128,25"/>
    <circle cx="152" cy="45" r="2.5" fill="#00FF41" fill-opacity="0.20"/>
    <circle cx="128" cy="25" r="3.5" fill="#00FF41" fill-opacity="0.22" stroke="none"/>
    <!-- left side -->
    <polyline points="18,90 35,90 35,115 18,115"/>
    <circle cx="35" cy="90"  r="2.5" fill="#00FF41" fill-opacity="0.20"/>
    <circle cx="35" cy="115" r="2.5" fill="#00FF41" fill-opacity="0.20"/>
    <!-- right side -->
    <polyline points="182,80 165,80 165,140 182,140"/>
    <circle cx="165" cy="80"  r="2.5" fill="#00FF41" fill-opacity="0.20"/>
    <circle cx="165" cy="140" r="2.5" fill="#00FF41" fill-opacity="0.20"/>
    <!-- bottom branches -->
    <polyline points="30,170 58,170 58,185"/>
    <circle cx="58" cy="170" r="2.5" fill="#00FF41" fill-opacity="0.20"/>
    <polyline points="170,165 142,165 142,182"/>
    <circle cx="142" cy="165" r="2.5" fill="#00FF41" fill-opacity="0.20"/>
    <!-- small pads -->
    <circle cx="30"  cy="170" r="3.5" fill="#00FF41" fill-opacity="0.18" stroke="none"/>
    <circle cx="170" cy="165" r="3.5" fill="#00FF41" fill-opacity="0.18" stroke="none"/>
  </g>
  <!-- Component pads (larger nodes) -->
  <rect x="14" y="86" width="8" height="34" rx="2" fill="#00FF41" fill-opacity="0.12"/>
  ${logo3d('#00FF41')}
  ${iconGloss()}
</svg>`;
}

// ── AURORA — Northern lights ─────────────────────────────────────────────────

function auroraIconSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="#00000F"/>
  <!-- Stars -->
  <g fill="white">
    <circle cx="25"  cy="28"  r="1.0" opacity="0.7"/>
    <circle cx="55"  cy="18"  r="0.8" opacity="0.5"/>
    <circle cx="82"  cy="32"  r="1.2" opacity="0.8"/>
    <circle cx="108" cy="15"  r="0.8" opacity="0.6"/>
    <circle cx="140" cy="24"  r="1.0" opacity="0.7"/>
    <circle cx="168" cy="14"  r="0.8" opacity="0.5"/>
    <circle cx="185" cy="38"  r="1.0" opacity="0.7"/>
    <circle cx="30"  cy="55"  r="0.7" opacity="0.4"/>
    <circle cx="175" cy="60"  r="0.9" opacity="0.5"/>
    <circle cx="15"  cy="150" r="0.8" opacity="0.4"/>
    <circle cx="185" cy="158" r="0.9" opacity="0.5"/>
    <circle cx="22"  cy="175" r="1.0" opacity="0.6"/>
    <circle cx="178" cy="180" r="0.8" opacity="0.5"/>
  </g>
  <!-- Aurora bands -->
  <clipPath id="roundClip">
    <rect x="0" y="0" width="200" height="200" rx="46" ry="46"/>
  </clipPath>
  <g clip-path="url(#roundClip)">
    <path d="M -10,145 Q 30,125 70,138 Q 110,152 150,138 Q 175,130 210,140 L 210,165 Q 175,155 150,163 Q 110,175 70,161 Q 30,148 -10,168 Z"
      fill="#00C896" fill-opacity="0.18"/>
    <path d="M -10,120 Q 40,100 80,115 Q 120,130 160,115 Q 182,107 210,118 L 210,142 Q 182,132 160,140 Q 120,153 80,138 Q 40,123 -10,145 Z"
      fill="#0098B0" fill-opacity="0.16"/>
    <path d="M -10,98 Q 50,76 90,93 Q 130,110 165,94 Q 186,85 210,96 L 210,120 Q 186,110 165,118 Q 130,133 90,116 Q 50,100 -10,122 Z"
      fill="#8B2FC9" fill-opacity="0.14"/>
    <path d="M -10,78 Q 55,56 95,73 Q 135,90 168,74 Q 188,65 210,75 L 210,98 Q 188,88 168,96 Q 135,113 95,96 Q 55,79 -10,100 Z"
      fill="#00B4D8" fill-opacity="0.10"/>
  </g>
  ${logo3d('#00E5CC')}
  ${iconGloss()}
</svg>`;
}

// ── EMBER — Fire and heat ────────────────────────────────────────────────────

function emberIconSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="emberGlow" cx="50%" cy="88%" r="55%">
      <stop offset="0%"   stop-color="#FF4500" stop-opacity="0.30"/>
      <stop offset="60%"  stop-color="#FF2200" stop-opacity="0.10"/>
      <stop offset="100%" stop-color="#050100" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="emberTop" cx="50%" cy="30%" r="45%">
      <stop offset="0%"   stop-color="#FF6B00" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#050100" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="#060100"/>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#emberGlow)"/>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#emberTop)"/>
  <clipPath id="emberClip">
    <rect x="0" y="0" width="200" height="200" rx="46" ry="46"/>
  </clipPath>
  <!-- Flame shapes -->
  <g clip-path="url(#emberClip)" fill-opacity="0.22">
    <path d="M 55,200 Q 60,175 70,162 Q 76,154 72,144 Q 82,156 78,170 Q 86,155 90,148 Q 95,160 92,172 Q 100,157 103,150 Q 108,163 105,176 Q 114,160 120,168 Q 126,180 132,200 Z"
      fill="#FF4500"/>
    <path d="M 75,200 Q 82,183 88,172 Q 93,163 89,155 Q 98,165 95,178 Q 102,165 107,158 Q 111,168 108,180 Q 115,168 121,174 Q 127,185 130,200 Z"
      fill="#FF6B00"/>
  </g>
  <!-- Ember particles -->
  <g fill="#FF8C00">
    <circle cx="62"  cy="135" r="1.8" fill-opacity="0.5"/>
    <circle cx="88"  cy="118" r="1.2" fill-opacity="0.45"/>
    <circle cx="110" cy="125" r="1.6" fill-opacity="0.4"/>
    <circle cx="135" cy="132" r="1.4" fill-opacity="0.5"/>
    <circle cx="75"  cy="105" r="1.0" fill-opacity="0.3"/>
    <circle cx="125" cy="108" r="1.2" fill-opacity="0.35"/>
    <circle cx="50"  cy="158" r="1.5" fill-opacity="0.4"/>
    <circle cx="148" cy="152" r="1.3" fill-opacity="0.4"/>
  </g>
  ${logo3d('#FF6B00')}
  ${iconGloss()}
</svg>`;
}

// ── COSMOS — Deep space nebula ───────────────────────────────────────────────

function cosmosIconSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="nebula1" cx="35%" cy="40%" r="50%">
      <stop offset="0%"   stop-color="#4A00A0" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="#000005" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="nebula2" cx="70%" cy="65%" r="45%">
      <stop offset="0%"   stop-color="#001880" stop-opacity="0.20"/>
      <stop offset="100%" stop-color="#000005" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="#000005"/>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#nebula1)"/>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#nebula2)"/>
  <!-- Stars: varied sizes and opacities for depth -->
  <g fill="white">
    <circle cx="22"  cy="30"  r="1.4" opacity="0.9"/>
    <circle cx="48"  cy="20"  r="0.8" opacity="0.6"/>
    <circle cx="75"  cy="35"  r="1.0" opacity="0.7"/>
    <circle cx="95"  cy="18"  r="0.7" opacity="0.5"/>
    <circle cx="130" cy="28"  r="1.2" opacity="0.8"/>
    <circle cx="158" cy="16"  r="0.8" opacity="0.6"/>
    <circle cx="180" cy="40"  r="1.4" opacity="0.9"/>
    <circle cx="170" cy="22"  r="0.6" opacity="0.4"/>
    <circle cx="35"  cy="52"  r="0.8" opacity="0.6"/>
    <circle cx="18"  cy="78"  r="1.0" opacity="0.7"/>
    <circle cx="185" cy="70"  r="0.8" opacity="0.5"/>
    <circle cx="175" cy="95"  r="1.2" opacity="0.8"/>
    <circle cx="20"  cy="140" r="0.9" opacity="0.6"/>
    <circle cx="15"  cy="165" r="1.2" opacity="0.8"/>
    <circle cx="185" cy="148" r="0.8" opacity="0.6"/>
    <circle cx="178" cy="170" r="1.0" opacity="0.7"/>
    <circle cx="40"  cy="178" r="0.8" opacity="0.5"/>
    <circle cx="162" cy="182" r="1.4" opacity="0.9"/>
    <circle cx="55"  cy="162" r="0.7" opacity="0.4"/>
    <circle cx="148" cy="158" r="0.8" opacity="0.5"/>
  </g>
  <!-- Bright star with rays -->
  <g transform="translate(155, 42)" opacity="0.7">
    <circle cx="0" cy="0" r="1.8" fill="white"/>
    <line x1="0" y1="-5" x2="0" y2="-9"  stroke="white" stroke-width="0.8" stroke-opacity="0.5"/>
    <line x1="0" y1="5"  x2="0" y2="9"   stroke="white" stroke-width="0.8" stroke-opacity="0.5"/>
    <line x1="-5" y1="0" x2="-9" y2="0"  stroke="white" stroke-width="0.8" stroke-opacity="0.5"/>
    <line x1="5"  y1="0" x2="9"  y2="0"  stroke="white" stroke-width="0.8" stroke-opacity="0.5"/>
  </g>
  ${logo3d('#CE93D8')}
  ${iconGloss()}
</svg>`;
}

// ── Adaptive icon foreground ─────────────────────────────────────────────────

function adaptiveSVG(size) {
  const d = size * 0.6, o = (size - d) / 2;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <svg x="${o}" y="${o}" width="${d}" height="${d}" viewBox="0 0 200 200">
    ${arc('white')}${dots('white')}${vMark('white')}
  </svg>
</svg>`;
}

// ── Splash screen ─────────────────────────────────────────────────────────────

function splashSVG(w, h) {
  const d = Math.min(w, h) * 0.65, x = (w - d) / 2, y = (h - d) / 2;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${w}" height="${h}" fill="#000000"/>
  <svg x="${x}" y="${y}" width="${d}" height="${d}" viewBox="0 0 200 200">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#1A1A1A"/>
        <stop offset="1" stop-color="#000000"/>
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#bg)"/>
    <rect x="0" y="0" width="200" height="88"  rx="46" ry="46" fill="white" fill-opacity="0.04"/>
    ${arc('white')}${dots('white')}${vMark('white')}
  </svg>
</svg>`;
}

// ── STORM — Electric lightning ───────────────────────────────────────────────

function stormIconSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="stormGlow" cx="52%" cy="42%" r="38%">
      <stop offset="0%"   stop-color="#F5E642" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#060810" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%"   stop-color="#0A0E1A"/>
      <stop offset="100%" stop-color="#060810"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#skyGrad)"/>
  <!-- Storm clouds (dark masses) -->
  <ellipse cx="55"  cy="22" rx="52" ry="20" fill="#111828" opacity="0.9"/>
  <ellipse cx="148" cy="18" rx="44" ry="17" fill="#0E1522" opacity="0.9"/>
  <ellipse cx="100" cy="28" rx="60" ry="16" fill="#131D2E" opacity="0.8"/>
  <!-- Distant lightning streaks (background) -->
  <polyline points="38,40 28,80 36,80 22,120"
    stroke="#F5E642" stroke-width="1.2" fill="none" stroke-opacity="0.18" stroke-linecap="round"/>
  <polyline points="168,35 162,68 170,68 158,105"
    stroke="#F5E642" stroke-width="1.0" fill="none" stroke-opacity="0.15" stroke-linecap="round"/>
  <!-- Main lightning bolt (right side, behind logo) -->
  <polyline points="155,32 142,78 152,78 136,130 144,130 125,185"
    stroke="#F5E642" stroke-width="2.2" fill="none" stroke-opacity="0.35" stroke-linecap="round" stroke-linejoin="round"/>
  <polyline points="155,32 142,78 152,78 136,130 144,130 125,185"
    stroke="white" stroke-width="0.9" fill="none" stroke-opacity="0.25" stroke-linecap="round"/>
  <!-- Glow from lightning -->
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#stormGlow)"/>
  <!-- Rain streaks -->
  <g stroke="#8899CC" stroke-width="0.8" stroke-opacity="0.12" stroke-linecap="round">
    <line x1="20"  y1="60"  x2="14"  y2="82"/>
    <line x1="35"  y1="50"  x2="29"  y2="72"/>
    <line x1="178" y1="55"  x2="172" y2="77"/>
    <line x1="165" y1="48"  x2="159" y2="70"/>
    <line x1="25"  y1="155" x2="19"  y2="177"/>
    <line x1="175" y1="160" x2="169" y2="182"/>
  </g>
  ${logo3d('#F5E642')}
  ${iconGloss()}
</svg>`;
}

// ── VAPORWAVE — Synthwave grid ───────────────────────────────────────────────

function vaporwaveIconSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="vaporBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%"   stop-color="#0D0020"/>
      <stop offset="55%"  stop-color="#1A0035"/>
      <stop offset="100%" stop-color="#0A0015"/>
    </linearGradient>
    <linearGradient id="sunGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%"   stop-color="#FF6EC7"/>
      <stop offset="100%" stop-color="#FF9500"/>
    </linearGradient>
    <linearGradient id="horizGlow" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%"   stop-color="#FF6EC7" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="#FF6EC7" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="vaporClip">
      <rect x="0" y="0" width="200" height="200" rx="46" ry="46"/>
    </clipPath>
  </defs>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#vaporBg)"/>
  <!-- Retro sun (half circle, striped) -->
  <clipPath id="sunClip">
    <rect x="60" y="30" width="80" height="40"/>
  </clipPath>
  <circle cx="100" cy="70" r="38" fill="url(#sunGrad)" clip-path="url(#sunClip)" opacity="0.85"/>
  <!-- Sun horizontal stripes (dark bands) -->
  <g clip-path="url(#sunClip)" fill="#0D0020" opacity="0.7">
    <rect x="62" y="50" width="76" height="5"/>
    <rect x="62" y="58" width="76" height="4"/>
    <rect x="62" y="65" width="76" height="4"/>
  </g>
  <!-- Horizon glow -->
  <rect x="0" y="70" width="200" height="30" fill="url(#horizGlow)" clip-path="url(#vaporClip)"/>
  <!-- Perspective grid -->
  <g clip-path="url(#vaporClip)" stroke="#FF6EC7" stroke-opacity="0.30" fill="none">
    <!-- Horizontal lines (perspective spacing) -->
    <line x1="0" y1="102" x2="200" y2="102" stroke-width="0.9"/>
    <line x1="0" y1="112" x2="200" y2="112" stroke-width="0.9"/>
    <line x1="0" y1="124" x2="200" y2="124" stroke-width="0.8"/>
    <line x1="0" y1="138" x2="200" y2="138" stroke-width="0.8"/>
    <line x1="0" y1="154" x2="200" y2="154" stroke-width="0.7"/>
    <line x1="0" y1="172" x2="200" y2="172" stroke-width="0.7"/>
    <line x1="0" y1="192" x2="200" y2="192" stroke-width="0.6"/>
    <!-- Vertical lines converging to vanishing point (100, 100) -->
    <line x1="100" y1="100" x2="0"   y2="200" stroke-width="0.8"/>
    <line x1="100" y1="100" x2="33"  y2="200" stroke-width="0.8"/>
    <line x1="100" y1="100" x2="67"  y2="200" stroke-width="0.8"/>
    <line x1="100" y1="100" x2="100" y2="200" stroke-width="0.8"/>
    <line x1="100" y1="100" x2="133" y2="200" stroke-width="0.8"/>
    <line x1="100" y1="100" x2="167" y2="200" stroke-width="0.8"/>
    <line x1="100" y1="100" x2="200" y2="200" stroke-width="0.8"/>
  </g>
  ${logo3d('#FF6EC7')}
  ${iconGloss()}
</svg>`;
}

// ── MIDNIGHT — Star constellation ────────────────────────────────────────────

function midnightIconSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="midBg" cx="38%" cy="35%" r="60%">
      <stop offset="0%"   stop-color="#0A1840"/>
      <stop offset="100%" stop-color="#000510"/>
    </radialGradient>
    <radialGradient id="nebCloud" cx="70%" cy="72%" r="35%">
      <stop offset="0%"   stop-color="#1A0850" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="#000510" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#midBg)"/>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#nebCloud)"/>
  <!-- Constellation lines -->
  <g stroke="#7BA8FF" stroke-opacity="0.22" stroke-width="0.9" fill="none">
    <line x1="22"  y1="38"  x2="45"  y2="22"/>
    <line x1="45"  y1="22"  x2="78"  y2="42"/>
    <line x1="78"  y1="42"  x2="62"  y2="68"/>
    <line x1="62"  y1="68"  x2="22"  y2="38"/>
    <line x1="155" y1="28"  x2="178" y2="48"/>
    <line x1="178" y1="48"  x2="168" y2="72"/>
    <line x1="168" y1="72"  x2="148" y2="55"/>
    <line x1="148" y1="55"  x2="155" y2="28"/>
    <line x1="18"  y1="155" x2="38"  y2="172"/>
    <line x1="38"  y1="172" x2="55"  y2="158"/>
    <line x1="160" y1="148" x2="178" y2="162"/>
    <line x1="178" y1="162" x2="172" y2="178"/>
  </g>
  <!-- Stars -->
  <g fill="white">
    <!-- constellation nodes -->
    <circle cx="22"  cy="38"  r="2.2" opacity="1.0"/>
    <circle cx="45"  cy="22"  r="1.8" opacity="0.95"/>
    <circle cx="78"  cy="42"  r="2.4" opacity="1.0"/>
    <circle cx="62"  cy="68"  r="1.6" opacity="0.85"/>
    <circle cx="155" cy="28"  r="2.0" opacity="0.95"/>
    <circle cx="178" cy="48"  r="1.8" opacity="0.9"/>
    <circle cx="168" cy="72"  r="1.6" opacity="0.85"/>
    <circle cx="148" cy="55"  r="2.2" opacity="1.0"/>
    <circle cx="18"  cy="155" r="1.8" opacity="0.9"/>
    <circle cx="38"  cy="172" r="2.0" opacity="0.95"/>
    <circle cx="55"  cy="158" r="1.4" opacity="0.8"/>
    <circle cx="160" cy="148" r="1.8" opacity="0.9"/>
    <circle cx="178" cy="162" r="2.2" opacity="1.0"/>
    <circle cx="172" cy="178" r="1.6" opacity="0.85"/>
    <!-- scattered background stars -->
    <circle cx="105" cy="18"  r="1.0" opacity="0.6"/>
    <circle cx="130" cy="35"  r="0.8" opacity="0.5"/>
    <circle cx="15"  cy="95"  r="0.9" opacity="0.55"/>
    <circle cx="185" cy="105" r="1.0" opacity="0.6"/>
    <circle cx="95"  cy="185" r="0.8" opacity="0.5"/>
    <circle cx="140" cy="188" r="1.0" opacity="0.6"/>
  </g>
  <!-- Bright sparkle star -->
  <g transform="translate(78,42)" fill="white" opacity="0.9">
    <line x1="0" y1="-6"  x2="0"  y2="-10" stroke="white" stroke-width="1" stroke-opacity="0.6"/>
    <line x1="0" y1="6"   x2="0"  y2="10"  stroke="white" stroke-width="1" stroke-opacity="0.6"/>
    <line x1="-6" y1="0"  x2="-10" y2="0"  stroke="white" stroke-width="1" stroke-opacity="0.6"/>
    <line x1="6"  y1="0"  x2="10"  y2="0"  stroke="white" stroke-width="1" stroke-opacity="0.6"/>
  </g>
  ${logo3d('#7BA8FF')}
  ${iconGloss()}
</svg>`;
}

// ── GLITCH — Digital corruption ──────────────────────────────────────────────

function glitchIconSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <clipPath id="glitchClip">
      <rect x="0" y="0" width="200" height="200" rx="46" ry="46"/>
    </clipPath>
  </defs>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="#040408"/>
  <!-- Glitch horizontal bars -->
  <g clip-path="url(#glitchClip)">
    <!-- Displaced color strips (chromatic aberration effect) -->
    <rect x="-8"  y="44"  width="216" height="9"  fill="#FF0044" fill-opacity="0.07"/>
    <rect x="6"   y="44"  width="216" height="9"  fill="#00FFEE" fill-opacity="0.05"/>
    <rect x="-12" y="82"  width="216" height="6"  fill="#00FFEE" fill-opacity="0.07"/>
    <rect x="10"  y="82"  width="216" height="6"  fill="#FF0044" fill-opacity="0.05"/>
    <rect x="8"   y="128" width="216" height="8"  fill="#FF0044" fill-opacity="0.06"/>
    <rect x="-6"  y="128" width="216" height="8"  fill="#00FFEE" fill-opacity="0.05"/>
    <rect x="-10" y="162" width="216" height="5"  fill="#00FFEE" fill-opacity="0.07"/>
    <rect x="14"  y="162" width="216" height="5"  fill="#FF0044" fill-opacity="0.05"/>
    <!-- Bright scan line flicker -->
    <rect x="0" y="68"  width="200" height="1.2" fill="white" fill-opacity="0.04"/>
    <rect x="0" y="112" width="200" height="1.2" fill="white" fill-opacity="0.04"/>
    <rect x="0" y="148" width="200" height="1.0" fill="white" fill-opacity="0.03"/>
    <!-- Block glitch top-right -->
    <rect x="148" y="15" width="28" height="12" fill="#00FFEE" fill-opacity="0.08"/>
    <rect x="142" y="15" width="28" height="12" fill="#FF0044" fill-opacity="0.06"/>
    <!-- Block glitch bottom-left -->
    <rect x="18"  y="174" width="22" height="8"  fill="#FF0044" fill-opacity="0.08"/>
    <rect x="24"  y="174" width="22" height="8"  fill="#00FFEE" fill-opacity="0.06"/>
  </g>
  <!-- RGB-split arc (red channel offset left, cyan right) -->
  <g transform="rotate(120, 100, 100)">
    <circle cx="97" cy="100" r="60" fill="none" stroke="#FF0044" stroke-width="9"
      stroke-dasharray="314.16 62.83" stroke-linecap="round" stroke-opacity="0.35"/>
    <circle cx="103" cy="100" r="60" fill="none" stroke="#00FFEE" stroke-width="9"
      stroke-dasharray="314.16 62.83" stroke-linecap="round" stroke-opacity="0.35"/>
    <circle cx="100" cy="100" r="60" fill="none" stroke="white" stroke-width="9"
      stroke-dasharray="314.16 62.83" stroke-linecap="round" stroke-opacity="0.80"/>
  </g>
  <!-- RGB-split dots -->
  <circle cx="67" cy="152" r="5" fill="#FF0044" fill-opacity="0.5"/>
  <circle cx="73" cy="152" r="5" fill="#00FFEE" fill-opacity="0.5"/>
  <circle cx="70" cy="152" r="5" fill="white"   fill-opacity="0.85"/>
  <circle cx="127" cy="152" r="5" fill="#FF0044" fill-opacity="0.5"/>
  <circle cx="133" cy="152" r="5" fill="#00FFEE" fill-opacity="0.5"/>
  <circle cx="130" cy="152" r="5" fill="white"   fill-opacity="0.85"/>
  <!-- RGB-split V -->
  <path d="M 70,67 L 97,127 L 124,67" fill="none" stroke="#FF0044"
    stroke-width="13" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.4"/>
  <path d="M 76,67 L 103,127 L 130,67" fill="none" stroke="#00FFEE"
    stroke-width="13" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.4"/>
  <path d="M 73,67 L 100,127 L 127,67" fill="none" stroke="white"
    stroke-width="13" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.85"/>
  ${iconGloss()}
</svg>`;
}

// ── SAKURA — Cherry blossom ───────────────────────────────────────────────────

function sakuraIconSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="sakuraBg" cx="50%" cy="50%" r="65%">
      <stop offset="0%"   stop-color="#1A0828"/>
      <stop offset="100%" stop-color="#08030F"/>
    </radialGradient>
    <radialGradient id="sakuraGlow" cx="50%" cy="40%" r="55%">
      <stop offset="0%"   stop-color="#FF9EC8" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#08030F"  stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#sakuraBg)"/>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#sakuraGlow)"/>
  <!-- Cherry blossom petals (teardrop shapes rotated around center) -->
  <!-- Petal: ellipse tilted -->
  <g fill="#FFB7C5" fill-opacity="0.22">
    <!-- Petal cluster top-left -->
    <ellipse cx="32" cy="35" rx="7"  ry="11" transform="rotate(-30, 32, 35)"/>
    <ellipse cx="22" cy="48" rx="6"  ry="10" transform="rotate(20, 22, 48)"/>
    <ellipse cx="42" cy="26" rx="5"  ry="9"  transform="rotate(-55, 42, 26)"/>
    <ellipse cx="15" cy="32" rx="5"  ry="8"  transform="rotate(10, 15, 32)"/>
    <!-- Petal cluster top-right -->
    <ellipse cx="172" cy="30" rx="7" ry="11" transform="rotate(40, 172, 30)"/>
    <ellipse cx="183" cy="45" rx="6" ry="10" transform="rotate(-15, 183, 45)"/>
    <ellipse cx="162" cy="22" rx="5" ry="9"  transform="rotate(60, 162, 22)"/>
    <!-- Floating petals (scattered) -->
    <ellipse cx="58"  cy="20"  rx="5" ry="8"  transform="rotate(-20, 58, 20)"/>
    <ellipse cx="145" cy="18"  rx="4" ry="7"  transform="rotate(35, 145, 18)"/>
    <ellipse cx="18"  cy="80"  rx="5" ry="8"  transform="rotate(15, 18, 80)"/>
    <ellipse cx="183" cy="88"  rx="5" ry="8"  transform="rotate(-25, 183, 88)"/>
    <ellipse cx="25"  cy="162" rx="5" ry="8"  transform="rotate(40, 25, 162)"/>
    <ellipse cx="178" cy="155" rx="4" ry="7"  transform="rotate(-10, 178, 155)"/>
    <ellipse cx="40"  cy="180" rx="6" ry="9"  transform="rotate(-35, 40, 180)"/>
    <ellipse cx="165" cy="175" rx="5" ry="8"  transform="rotate(20, 165, 175)"/>
    <ellipse cx="95"  cy="182" rx="4" ry="7"  transform="rotate(5, 95, 182)"/>
  </g>
  <!-- Small petal dot centers -->
  <g fill="#FFCDD9" fill-opacity="0.30">
    <circle cx="32"  cy="33"  r="2"/>
    <circle cx="22"  cy="46"  r="1.8"/>
    <circle cx="172" cy="28"  r="2"/>
    <circle cx="183" cy="43"  r="1.8"/>
    <circle cx="25"  cy="160" r="1.8"/>
    <circle cx="40"  cy="178" r="2"/>
  </g>
  ${logo3d('#FFB7C5')}
  ${iconGloss()}
</svg>`;
}

// ── SNOW — Light white theme with snowflakes ─────────────────────────────────

function snowIconSVG(size) {
  function flake(cx, cy, r, rot = 0, op = 0.55) {
    const lines = [0,60,120].map(a => {
      const rad = (a + rot) * Math.PI / 180;
      const x1 = cx + Math.cos(rad) * r, y1 = cy + Math.sin(rad) * r;
      const x2 = cx - Math.cos(rad) * r, y2 = cy - Math.sin(rad) * r;
      const bx1 = cx + Math.cos(rad) * r * 0.5 + Math.cos(rad + Math.PI/2) * r * 0.28;
      const by1 = cy + Math.sin(rad) * r * 0.5 + Math.sin(rad + Math.PI/2) * r * 0.28;
      const bx2 = cx + Math.cos(rad) * r * 0.5 - Math.cos(rad + Math.PI/2) * r * 0.28;
      const by2 = cy + Math.sin(rad) * r * 0.5 - Math.sin(rad + Math.PI/2) * r * 0.28;
      return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>
        <line x1="${cx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${bx1.toFixed(1)}" y2="${by1.toFixed(1)}"/>
        <line x1="${cx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${bx2.toFixed(1)}" y2="${by2.toFixed(1)}"/>`;
    }).join('');
    return `<g stroke="#8AB8D8" stroke-width="1.4" stroke-linecap="round" stroke-opacity="${op}">${lines}</g>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="snowBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%"   stop-color="#EEF4FA"/>
      <stop offset="100%" stop-color="#DDEAF5"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#snowBg)"/>
  ${flake(28, 30, 13, 0,   0.55)}
  ${flake(172, 26, 11, 15, 0.50)}
  ${flake(18, 160, 10, 30, 0.45)}
  ${flake(178, 165, 12, 5, 0.50)}
  ${flake(52, 18,   8, 20, 0.40)}
  ${flake(148, 178, 9, 10, 0.40)}
  ${flake(185, 95, 8, 45,  0.35)}
  ${flake(15, 95,  9, 25,  0.38)}
  ${logo3dDark('#1A2A4A')}
  ${iconGloss()}
</svg>`;
}

// ── SKY — Bright blue sky with clouds ────────────────────────────────────────

function skyIconSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="skyBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%"   stop-color="#2288DD"/>
      <stop offset="100%" stop-color="#55AAEE"/>
    </linearGradient>
    <radialGradient id="sunRay" cx="50%" cy="20%" r="50%">
      <stop offset="0%"   stop-color="#FFFFFF" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#2288DD" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#skyBg)"/>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#sunRay)"/>
  <!-- Clouds -->
  <g fill="white" fill-opacity="0.85">
    <ellipse cx="45"  cy="42"  rx="28" ry="14"/>
    <ellipse cx="62"  cy="36"  rx="22" ry="12"/>
    <ellipse cx="28"  cy="38"  rx="16" ry="10"/>
    <ellipse cx="155" cy="50"  rx="26" ry="13"/>
    <ellipse cx="172" cy="44"  rx="18" ry="11"/>
    <ellipse cx="140" cy="46"  rx="16" ry="10"/>
    <ellipse cx="95"  cy="170" rx="30" ry="14"/>
    <ellipse cx="118" cy="165" rx="22" ry="11"/>
    <ellipse cx="72"  cy="166" rx="18" ry="10"/>
  </g>
  <!-- Sun glow top -->
  <circle cx="100" cy="15" r="18" fill="white" fill-opacity="0.20"/>
  <circle cx="100" cy="15" r="10" fill="white" fill-opacity="0.35"/>
  ${logo3d('white')}
  ${iconGloss()}
</svg>`;
}

// ── MARBLE — White marble with grey veins ─────────────────────────────────────

function marbleIconSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="marbleBg" x1="0.1" y1="0" x2="0.9" y2="1">
      <stop offset="0%"   stop-color="#F8F8F8"/>
      <stop offset="50%"  stop-color="#EFEFEF"/>
      <stop offset="100%" stop-color="#F4F4F4"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#marbleBg)"/>
  <!-- Marble veins -->
  <g fill="none" stroke-linecap="round">
    <path d="M 15,20 Q 55,45 48,90 Q 42,130 80,155 Q 110,175 130,200"
      stroke="#C8C8C8" stroke-width="2.5" stroke-opacity="0.7"/>
    <path d="M 18,22 Q 58,47 51,92 Q 45,132 83,157"
      stroke="#D8D8D8" stroke-width="1.2" stroke-opacity="0.5"/>
    <path d="M 200,30 Q 160,60 170,100 Q 180,140 145,170 Q 118,188 95,200"
      stroke="#C0C0C0" stroke-width="2.0" stroke-opacity="0.6"/>
    <path d="M 60,0 Q 75,40 65,70 Q 55,100 80,130"
      stroke="#CCCCCC" stroke-width="1.5" stroke-opacity="0.5"/>
    <path d="M 100,0 Q 115,30 108,58 Q 100,85 120,115 Q 140,145 130,180"
      stroke="#C8C8C8" stroke-width="1.2" stroke-opacity="0.45"/>
    <path d="M 0,80 Q 35,88 60,110 Q 90,135 85,165"
      stroke="#BABABA" stroke-width="1.0" stroke-opacity="0.4"/>
    <path d="M 145,0 Q 155,35 148,65 Q 140,95 160,130"
      stroke="#D0D0D0" stroke-width="1.0" stroke-opacity="0.4"/>
  </g>
  ${logo3dDark('#2A2A3A')}
  ${iconGloss()}
</svg>`;
}

// ── VOID — Ultra minimal pitch black ─────────────────────────────────────────

function voidIconSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="voidGlow" cx="50%" cy="42%" r="45%">
      <stop offset="0%"   stop-color="#FFFFFF" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="#000000"/>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#voidGlow)"/>
  <!-- Barely visible outer border -->
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46"
    fill="none" stroke="white" stroke-width="1" stroke-opacity="0.06"/>
  ${logo3d('white')}
  ${iconGloss()}
</svg>`;
}

// ── BLOOD MOON — Dark sky, red moon ──────────────────────────────────────────

function bloodMoonIconSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="moonGrad" cx="50%" cy="50%" r="50%">
      <stop offset="0%"   stop-color="#CC2200"/>
      <stop offset="70%"  stop-color="#991100"/>
      <stop offset="100%" stop-color="#660800"/>
    </radialGradient>
    <radialGradient id="moonAtmo" cx="50%" cy="50%" r="55%">
      <stop offset="0%"   stop-color="#FF3300" stop-opacity="0.20"/>
      <stop offset="100%" stop-color="#050000" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="#050000"/>
  <!-- Moon atmosphere glow -->
  <circle cx="100" cy="72" r="68" fill="url(#moonAtmo)"/>
  <!-- Moon body -->
  <circle cx="100" cy="72" r="52" fill="url(#moonGrad)"/>
  <!-- Moon craters (subtle) -->
  <circle cx="82"  cy="60" r="7"  fill="#880800" fill-opacity="0.5"/>
  <circle cx="115" cy="55" r="5"  fill="#880800" fill-opacity="0.4"/>
  <circle cx="108" cy="82" r="9"  fill="#770600" fill-opacity="0.45"/>
  <circle cx="88"  cy="85" r="4"  fill="#880800" fill-opacity="0.35"/>
  <!-- Dark edge of moon (shadow) -->
  <circle cx="118" cy="62" r="50" fill="#030000" fill-opacity="0.30"/>
  <!-- Stars -->
  <g fill="white" fill-opacity="0.6">
    <circle cx="22"  cy="22"  r="1.2"/>
    <circle cx="178" cy="18"  r="1.0"/>
    <circle cx="15"  cy="155" r="1.2"/>
    <circle cx="185" cy="160" r="1.0"/>
    <circle cx="18"  cy="95"  r="0.9"/>
    <circle cx="183" cy="88"  r="0.9"/>
    <circle cx="45"  cy="175" r="1.0"/>
    <circle cx="158" cy="178" r="1.0"/>
  </g>
  ${logo3d('#FF4422')}
  ${iconGloss()}
</svg>`;
}

// ── DEEP SEA — Bioluminescent ocean ──────────────────────────────────────────

function deepSeaIconSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="seaBg" cx="50%" cy="60%" r="65%">
      <stop offset="0%"   stop-color="#001830"/>
      <stop offset="100%" stop-color="#000810"/>
    </radialGradient>
  </defs>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#seaBg)"/>
  <!-- Bioluminescent particles: varied cyan/teal/blue glows -->
  <g fill-opacity="1">
    <!-- Large glows -->
    <circle cx="28"  cy="48"  r="6.5" fill="#00CCBB" fill-opacity="0.18"/>
    <circle cx="28"  cy="48"  r="3.0" fill="#00FFEE" fill-opacity="0.55"/>
    <circle cx="172" cy="55"  r="5.5" fill="#0088FF" fill-opacity="0.20"/>
    <circle cx="172" cy="55"  r="2.5" fill="#44AAFF" fill-opacity="0.55"/>
    <circle cx="18"  cy="148" r="6.0" fill="#00DDCC" fill-opacity="0.18"/>
    <circle cx="18"  cy="148" r="2.8" fill="#00FFEE" fill-opacity="0.55"/>
    <circle cx="183" cy="145" r="5.0" fill="#0099FF" fill-opacity="0.18"/>
    <circle cx="183" cy="145" r="2.2" fill="#33BBFF" fill-opacity="0.55"/>
    <!-- Medium glows -->
    <circle cx="52"  cy="175" r="4.5" fill="#00BBAA" fill-opacity="0.18"/>
    <circle cx="52"  cy="175" r="2.0" fill="#00EEDD" fill-opacity="0.55"/>
    <circle cx="148" cy="172" r="4.0" fill="#0077EE" fill-opacity="0.18"/>
    <circle cx="148" cy="172" r="1.8" fill="#22AAFF" fill-opacity="0.55"/>
    <circle cx="15"  cy="75"  r="3.5" fill="#00CCBB" fill-opacity="0.18"/>
    <circle cx="15"  cy="75"  r="1.5" fill="#00FFEE" fill-opacity="0.55"/>
    <circle cx="185" cy="115" r="3.5" fill="#0088DD" fill-opacity="0.18"/>
    <circle cx="185" cy="115" r="1.5" fill="#33AAFF" fill-opacity="0.55"/>
    <!-- Small sparkles -->
    <circle cx="38"  cy="25"  r="1.8" fill="#00FFEE" fill-opacity="0.45"/>
    <circle cx="165" cy="28"  r="1.5" fill="#44AAFF" fill-opacity="0.45"/>
    <circle cx="95"  cy="185" r="2.0" fill="#00EEDD" fill-opacity="0.40"/>
    <circle cx="30"  cy="120" r="1.5" fill="#00CCBB" fill-opacity="0.38"/>
    <circle cx="175" cy="90"  r="1.8" fill="#0099FF" fill-opacity="0.40"/>
  </g>
  <!-- Bubbles -->
  <g fill="none" stroke-linecap="round">
    <circle cx="40"  cy="90"  r="5"  stroke="#00CCBB" stroke-width="1" stroke-opacity="0.22"/>
    <circle cx="162" cy="100" r="4"  stroke="#0099FF" stroke-width="1" stroke-opacity="0.22"/>
    <circle cx="22"  cy="185" r="5.5" stroke="#00BBAA" stroke-width="1" stroke-opacity="0.20"/>
    <circle cx="180" cy="178" r="4.5" stroke="#0088DD" stroke-width="1" stroke-opacity="0.20"/>
  </g>
  ${logo3d('#00EEDD')}
  ${iconGloss()}
</svg>`;
}

// ── JUNGLE — Dark tropical leaves ────────────────────────────────────────────

function jungleIconSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="jungleBg" cx="50%" cy="50%" r="65%">
      <stop offset="0%"   stop-color="#051A08"/>
      <stop offset="100%" stop-color="#020A03"/>
    </radialGradient>
    <clipPath id="jClip">
      <rect x="0" y="0" width="200" height="200" rx="46" ry="46"/>
    </clipPath>
  </defs>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#jungleBg)"/>
  <!-- Tropical leaves from corners -->
  <g clip-path="url(#jClip)" fill="#0A3010" fill-opacity="0.75">
    <!-- Top-left large leaf -->
    <path d="M -5,5 Q 45,15 38,55 Q 32,75 15,68 Q -5,55 -5,5 Z"/>
    <line x1="5" y1="10" x2="32" y2="58" stroke="#0D3D14" stroke-width="1" stroke-opacity="0.5"/>
    <!-- Top-right leaf -->
    <path d="M 205,-5 Q 160,10 165,52 Q 168,72 185,65 Q 205,50 205,-5 Z"/>
    <!-- Bottom-left leaf -->
    <path d="M -5,195 Q 40,185 35,148 Q 30,128 12,136 Q -5,148 -5,195 Z"/>
    <!-- Bottom-right leaf -->
    <path d="M 205,205 Q 158,190 162,150 Q 166,130 183,138 Q 205,150 205,205 Z"/>
    <!-- Small accent leaves -->
    <path d="M 55,0 Q 70,25 58,45 Q 50,55 40,45 Q 38,28 55,0 Z"/>
    <path d="M 145,205 Q 130,180 142,160 Q 150,150 160,162 Q 162,178 145,205 Z"/>
  </g>
  <!-- Leaf veins -->
  <g clip-path="url(#jClip)" stroke="#0F4018" stroke-width="0.9" fill="none" stroke-opacity="0.55">
    <line x1="5"   y1="10"  x2="32" y2="58"/>
    <line x1="195" y1="5"   x2="170" y2="50"/>
    <line x1="5"   y1="190" x2="30" y2="152"/>
    <line x1="195" y1="195" x2="168" y2="155"/>
  </g>
  <!-- Fireflies / light specks -->
  <g fill="#AAFFAA" fill-opacity="0.35">
    <circle cx="55"  cy="30"  r="1.5"/>
    <circle cx="148" cy="25"  r="1.2"/>
    <circle cx="22"  cy="115" r="1.5"/>
    <circle cx="178" cy="110" r="1.2"/>
    <circle cx="62"  cy="170" r="1.5"/>
    <circle cx="140" cy="168" r="1.2"/>
  </g>
  ${logo3d('#44DD66')}
  ${iconGloss()}
</svg>`;
}

// ── GOLD — Dark with golden shimmer rays ──────────────────────────────────────

function goldIconSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="goldBg" cx="50%" cy="35%" r="65%">
      <stop offset="0%"   stop-color="#1A1000"/>
      <stop offset="100%" stop-color="#070400"/>
    </radialGradient>
    <radialGradient id="goldGlow" cx="50%" cy="30%" r="50%">
      <stop offset="0%"   stop-color="#FFD700" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#070400" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="goldClip">
      <rect x="0" y="0" width="200" height="200" rx="46" ry="46"/>
    </clipPath>
  </defs>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#goldBg)"/>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#goldGlow)"/>
  <!-- Light rays from top center -->
  <g clip-path="url(#goldClip)" stroke="#FFD700" stroke-linecap="round" fill="none">
    <line x1="100" y1="0"  x2="22"  y2="200" stroke-width="12" stroke-opacity="0.03"/>
    <line x1="100" y1="0"  x2="45"  y2="200" stroke-width="10" stroke-opacity="0.04"/>
    <line x1="100" y1="0"  x2="70"  y2="200" stroke-width="9"  stroke-opacity="0.05"/>
    <line x1="100" y1="0"  x2="90"  y2="200" stroke-width="8"  stroke-opacity="0.05"/>
    <line x1="100" y1="0"  x2="100" y2="200" stroke-width="8"  stroke-opacity="0.04"/>
    <line x1="100" y1="0"  x2="110" y2="200" stroke-width="8"  stroke-opacity="0.05"/>
    <line x1="100" y1="0"  x2="130" y2="200" stroke-width="9"  stroke-opacity="0.05"/>
    <line x1="100" y1="0"  x2="155" y2="200" stroke-width="10" stroke-opacity="0.04"/>
    <line x1="100" y1="0"  x2="178" y2="200" stroke-width="12" stroke-opacity="0.03"/>
  </g>
  <!-- Gold dust particles -->
  <g fill="#FFD700">
    <circle cx="30"  cy="40"  r="1.5" fill-opacity="0.45"/>
    <circle cx="170" cy="35"  r="1.2" fill-opacity="0.40"/>
    <circle cx="20"  cy="95"  r="1.8" fill-opacity="0.35"/>
    <circle cx="182" cy="100" r="1.5" fill-opacity="0.38"/>
    <circle cx="42"  cy="168" r="1.5" fill-opacity="0.40"/>
    <circle cx="160" cy="172" r="1.2" fill-opacity="0.38"/>
    <circle cx="88"  cy="185" r="1.8" fill-opacity="0.35"/>
    <circle cx="115" cy="22"  r="1.5" fill-opacity="0.40"/>
    <circle cx="85"  cy="18"  r="1.2" fill-opacity="0.38"/>
  </g>
  ${logo3d('#FFD700')}
  ${iconGloss()}
</svg>`;
}

// ── SUNSET — Warm horizon gradient ───────────────────────────────────────────

function sunsetIconSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="sunsetBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%"   stop-color="#0A0010"/>
      <stop offset="45%"  stop-color="#220010"/>
      <stop offset="70%"  stop-color="#6B1800"/>
      <stop offset="88%"  stop-color="#CC5500"/>
      <stop offset="100%" stop-color="#FF8800"/>
    </linearGradient>
    <radialGradient id="sunGlow" cx="50%" cy="88%" r="50%">
      <stop offset="0%"   stop-color="#FFAA00" stop-opacity="0.40"/>
      <stop offset="100%" stop-color="#FF6600" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="sunsetClip">
      <rect x="0" y="0" width="200" height="200" rx="46" ry="46"/>
    </clipPath>
  </defs>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#sunsetBg)"/>
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#sunGlow)"/>
  <!-- Sun peeking at bottom -->
  <circle cx="100" cy="196" r="30" fill="#FFBB00" fill-opacity="0.60" clip-path="url(#sunsetClip)"/>
  <circle cx="100" cy="196" r="22" fill="#FFDD44" fill-opacity="0.65" clip-path="url(#sunsetClip)"/>
  <!-- Horizon reflection lines -->
  <g clip-path="url(#sunsetClip)" stroke="#FF7700" stroke-opacity="0.18" stroke-linecap="round">
    <line x1="50"  y1="182" x2="150" y2="182" stroke-width="1.2"/>
    <line x1="40"  y1="188" x2="160" y2="188" stroke-width="1.0"/>
    <line x1="60"  y1="176" x2="140" y2="176" stroke-width="0.9"/>
  </g>
  <!-- Stars in upper sky -->
  <g fill="white">
    <circle cx="25"  cy="22"  r="1.2" fill-opacity="0.8"/>
    <circle cx="52"  cy="15"  r="0.9" fill-opacity="0.6"/>
    <circle cx="88"  cy="25"  r="1.0" fill-opacity="0.7"/>
    <circle cx="118" cy="18"  r="0.8" fill-opacity="0.55"/>
    <circle cx="155" cy="28"  r="1.2" fill-opacity="0.75"/>
    <circle cx="180" cy="15"  r="0.9" fill-opacity="0.6"/>
    <circle cx="168" cy="42"  r="0.8" fill-opacity="0.5"/>
    <circle cx="32"  cy="48"  r="0.9" fill-opacity="0.55"/>
  </g>
  ${logo3d('#FF8822')}
  ${iconGloss()}
</svg>`;
}

// ── MATRIX — Green code rain ──────────────────────────────────────────────────

function matrixIconSVG(size) {
  // Vertical columns of dots at staggered heights
  const cols = [];
  const positions = [
    [18,  [20, 38, 56, 75]],
    [32,  [30, 48, 65]],
    [46,  [15, 33, 52, 72, 90]],
    [60,  [25, 44, 62]],
    [140, [22, 40, 58, 78]],
    [154, [12, 30, 50, 68]],
    [168, [35, 54, 72]],
    [182, [18, 38, 56, 74, 92]],
    // very faint background columns
    [25,  [135, 155, 172]],
    [75,  [140, 158, 175]],
    [125, [132, 150, 168]],
    [175, [138, 158, 175]],
  ];
  for (const [x, ys] of positions) {
    for (let i = 0; i < ys.length; i++) {
      const y = ys[i];
      // brightest at bottom of each column
      const op = (0.25 + (i / ys.length) * 0.45).toFixed(2);
      const r = i === ys.length - 1 ? 2.5 : 1.8;
      cols.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="#00FF41" fill-opacity="${op}"/>`);
      if (i === ys.length - 1) {
        // bright head dot
        cols.push(`<circle cx="${x}" cy="${y}" r="3.5" fill="#00FF41" fill-opacity="0.12"/>`);
      }
    }
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="#000000"/>
  ${cols.join('\n  ')}
  ${logo3d('#00FF41')}
  ${iconGloss()}
</svg>`;
}

// ── Theme map ─────────────────────────────────────────────────────────────────

const THEMES = [
  { name: 'neon',       makeSVG: neonIconSVG },
  { name: 'circuit',    makeSVG: circuitIconSVG },
  { name: 'aurora',     makeSVG: auroraIconSVG },
  { name: 'ember',      makeSVG: emberIconSVG },
  { name: 'cosmos',     makeSVG: cosmosIconSVG },
  { name: 'storm',      makeSVG: stormIconSVG },
  { name: 'vaporwave',  makeSVG: vaporwaveIconSVG },
  { name: 'midnight',   makeSVG: midnightIconSVG },
  { name: 'glitch',     makeSVG: glitchIconSVG },
  { name: 'sakura',     makeSVG: sakuraIconSVG },
  { name: 'snow',       makeSVG: snowIconSVG },
  { name: 'sky',        makeSVG: skyIconSVG },
  { name: 'marble',     makeSVG: marbleIconSVG },
  { name: 'void',       makeSVG: voidIconSVG },
  { name: 'bloodmoon',  makeSVG: bloodMoonIconSVG },
  { name: 'deepsea',    makeSVG: deepSeaIconSVG },
  { name: 'jungle',     makeSVG: jungleIconSVG },
  { name: 'gold',       makeSVG: goldIconSVG },
  { name: 'sunset',     makeSVG: sunsetIconSVG },
  { name: 'matrix',     makeSVG: matrixIconSVG },
];

// ── Render ────────────────────────────────────────────────────────────────────

async function render(svgString, outPath) {
  await sharp(Buffer.from(svgString)).png().toFile(outPath);
  console.log('wrote', path.relative(path.join(__dirname, '..'), outPath));
}

(async () => {
  await render(defaultIconSVG(1024),      path.join(ASSETS, 'icon.png'));
  await render(adaptiveSVG(1024),         path.join(ASSETS, 'adaptive-icon.png'));
  await render(defaultIconSVG(512),       path.join(ASSETS, 'play_store_512.png'));
  await render(splashSVG(1284, 2778),     path.join(ASSETS, 'splash.png'));

  for (const theme of THEMES) {
    for (const size of DENSITIES) {
      const out = path.join(ICONS_DIR, `ic_launcher_${theme.name}_${size}.png`);
      await render(theme.makeSVG(size), out);
    }
  }

  console.log('Done.');
})();
