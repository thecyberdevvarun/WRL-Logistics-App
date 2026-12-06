// Regenerates every app icon / splash PNG from the SVG definitions below.
//   npm i --no-save sharp && node design/generate-icons.mjs
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const assets = path.join(here, '..', 'assets');
mkdirSync(assets, { recursive: true });

/* ---------- geometry (1024 canvas, artwork lives inside the 66% adaptive safe-zone) ---------- */
const R = 215;                       // cube hex radius
const S = R / 190;                   // scale factor for details drawn at R=190
const cx = 512, cy = 500;            // cube centre
const k = Math.cos(Math.PI / 6) * R; // half width of the hexagon
const P = {
  top:   [cx,      cy - R],
  ur:    [cx + k,  cy - R / 2],
  lr:    [cx + k,  cy + R / 2],
  bot:   [cx,      cy + R],
  ll:    [cx - k,  cy + R / 2],
  ul:    [cx - k,  cy - R / 2],
  c:     [cx,      cy],
};
const pts = (...names) => names.map((n) => P[n].map((v) => v.toFixed(1)).join(',')).join(' ');

const INK = '#0E121A';
const BEAM_Y = 560;

// scanner reticle: four arcs on a circle, so it survives circle / squircle / teardrop launcher masks
const RING = 282, SPAN = 21;
const arc = (deg) => {
  const pt = (d) => [cx + RING * Math.cos((d * Math.PI) / 180), cy + RING * Math.sin((d * Math.PI) / 180)].map((v) => v.toFixed(1));
  const [x1, y1] = pt(deg - SPAN), [x2, y2] = pt(deg + SPAN);
  return `<path d="M${x1},${y1} A${RING},${RING} 0 0 1 ${x2},${y2}"/>`;
};
const bracket = (stroke) => `
  <g fill="none" stroke="${stroke}" stroke-width="36" stroke-linecap="round">
    ${[45, 135, 225, 315].map(arc).join('')}
  </g>`;

// barcode printed on the left face (skewed to match the isometric plane)
const bars = [[0, 9], [16, 5], [27, 13], [46, 5], [57, 9], [72, 16], [94, 5], [105, 9]];
const barcode = (fill) => `
  <g transform="translate(${P.ul[0] + 26 * S},${P.ul[1] + 52 * S}) skewY(30)" fill="${fill}">
    ${bars.map(([x, w]) => `<rect x="${x * S}" y="0" width="${w * S}" height="${92 * S}" rx="2"/>`).join('')}
  </g>`;

const defs = `
  <defs>
    <linearGradient id="fTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE29A"/><stop offset="1" stop-color="#FFC247"/></linearGradient>
    <linearGradient id="fLeft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB524"/><stop offset="1" stop-color="#F29A0A"/></linearGradient>
    <linearGradient id="fRight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E58A08"/><stop offset="1" stop-color="#B8620A"/></linearGradient>
    <linearGradient id="beam" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#FF4D4D" stop-opacity="0"/><stop offset=".18" stop-color="#FF4D4D"/>
      <stop offset=".82" stop-color="#FF4D4D"/><stop offset="1" stop-color="#FF4D4D" stop-opacity="0"/>
    </linearGradient>
    <filter id="glow" x="-20%" y="-300%" width="140%" height="700%"><feGaussianBlur stdDeviation="14"/></filter>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="26"/></filter>
    <radialGradient id="halo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFB020" stop-opacity=".30"/><stop offset="1" stop-color="#FFB020" stop-opacity="0"/></radialGradient>
  </defs>`;

const cube = `
  <g stroke="${INK}" stroke-width="9" stroke-linejoin="round">
    <polygon points="${pts('ul', 'top', 'ur', 'c')}" fill="url(#fTop)"/>
    <polygon points="${pts('ul', 'c', 'bot', 'll')}" fill="url(#fLeft)"/>
    <polygon points="${pts('ur', 'lr', 'bot', 'c')}" fill="url(#fRight)"/>
  </g>
  ${barcode('#7A3B06" fill-opacity="0.78')}`;

const laser = `
  <rect x="240" y="${BEAM_Y - 19}" width="544" height="38" rx="19" fill="#FF3B3B" opacity=".75" filter="url(#glow)"/>
  <rect x="240" y="${BEAM_Y - 7}" width="544" height="14" rx="7" fill="url(#beam)"/>
  <rect x="330" y="${BEAM_Y - 2.5}" width="364" height="5" rx="2.5" fill="#FFE3E3" opacity=".95"/>`;

const artwork = `${bracket('#F2F5FA')}${cube}${laser}`;

const foreground = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">${defs}${artwork}</svg>`;

const background = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1F2838"/><stop offset=".55" stop-color="#111621"/><stop offset="1" stop-color="#080B10"/></linearGradient>
    <radialGradient id="halo" cx=".5" cy=".48" r=".5"><stop offset="0" stop-color="#FFB020" stop-opacity=".26"/><stop offset="1" stop-color="#FFB020" stop-opacity="0"/></radialGradient>
    <pattern id="dots" width="64" height="64" patternUnits="userSpaceOnUse"><circle cx="32" cy="32" r="2.2" fill="#FFFFFF" opacity=".05"/></pattern>
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <rect width="1024" height="1024" fill="url(#dots)"/>
  <circle cx="512" cy="500" r="430" fill="url(#halo)"/>
</svg>`;

const full = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  ${background.replace(/<\/?svg[^>]*>/g, '')}
  ${defs.replace('<defs>', '<defs id="d2">')}
  <g transform="translate(512 512) scale(1.25) translate(-512 -512)">${artwork}</g>
</svg>`;

// Android 13 themed icon: alpha-only silhouette (the OS tints it).
const monochrome = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <defs>
    <mask id="cut"><rect width="1024" height="1024" fill="#fff"/>
      <g stroke="#000" stroke-width="13" stroke-linecap="round">
        <line x1="${P.ul[0]}" y1="${P.ul[1]}" x2="${P.c[0]}" y2="${P.c[1]}"/>
        <line x1="${P.ur[0]}" y1="${P.ur[1]}" x2="${P.c[0]}" y2="${P.c[1]}"/>
        <line x1="${P.c[0]}" y1="${P.c[1]}" x2="${P.bot[0]}" y2="${P.bot[1]}"/>
      </g>
      ${barcode('#000')}
      <rect x="200" y="${BEAM_Y - 22}" width="624" height="44" fill="#000"/>
    </mask>
  </defs>
  ${bracket('#fff')}
  <polygon mask="url(#cut)" fill="#fff" points="${pts('top', 'ur', 'lr', 'bot', 'll', 'ul')}"/>
  <rect x="236" y="${BEAM_Y - 8}" width="552" height="16" rx="8" fill="#fff"/>
</svg>`;

// keep the committed sources next to the script too
for (const [name, svg] of Object.entries({ foreground, background, full, monochrome })) {
  writeFileSync(path.join(here, `icon-${name}.svg`), svg);
}

const png = (svg, size, file, opaque = false) => {
  let img = sharp(Buffer.from(svg), { density: 300 }).resize(size, size);
  if (opaque) img = img.flatten({ background: INK }); // icon + adaptive background must have no transparency
  return img.png().toFile(path.join(assets, file));
};

await Promise.all([
  png(full, 1024, 'icon.png', true),
  png(foreground, 1024, 'android-icon-foreground.png'),
  png(background, 1024, 'android-icon-background.png', true),
  png(monochrome, 1024, 'android-icon-monochrome.png'),
  png(foreground, 1024, 'splash-icon.png'),
  png(full, 96, 'favicon.png', true),
]);
console.log('icons written to', assets);
