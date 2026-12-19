/**
 * Renders /public/images/og-default.jpg (1200×630): the riso heart knot and the
 * headline in Mona Sans. Skips if you've supplied your own og-default image.
 *   NODE_PATH=$(npm root -g) node scripts/make-og-default.mjs [--force]
 */
import { createRequire } from 'node:module';
import { existsSync, writeFileSync, mkdtempSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import sharp from 'sharp';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const out = 'public/images/og-default.jpg';
if (existsSync(out) && !process.argv.includes('--force')) { console.log('og-default exists — skipping (use --force)'); process.exit(0); }
const inks = ['#F2473B', '#F6B800', '#EC5AA0', '#16A86E', '#A98BE6'];
const L = [[-9, 1, -6, 2], [-3, 0.92, 7, -4], [4, 0.85, -4, 6], [10, 0.78, 8, 3], [16, 0.7, -2, -6]];
const heart = 'M60 104 C 26 80, 6 58, 14 34 C 22 12, 50 10, 60 30 C 70 10, 98 12, 106 34 C 114 58, 94 80, 60 104 Z';
const svg = `<svg viewBox="0 0 600 600" style="isolation:isolate;width:600px"><defs>
<filter id="i" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="5" xChannelSelector="R" yChannelSelector="G" result="r"/><feTurbulence type="fractalNoise" baseFrequency="1.9" seed="11" result="s"/><feColorMatrix in="s" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -1.5 1.45" result="m"/><feComposite in="r" in2="m" operator="in"/></filter>
<pattern id="d" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(18)"><circle cx="5" cy="5" r="2.4" fill="#F6B800"/></pattern></defs>
<circle cx="300" cy="318" r="205" fill="url(#d)" style="mix-blend-mode:multiply"/>
${inks.map((c, i) => { const [r, s, dx, dy] = L[i]; return `<g filter="url(#i)" style="mix-blend-mode:multiply"><path d="${heart}" transform="translate(${300 + dx} ${300 + dy}) rotate(${r}) scale(${s * 4.4}) translate(-60 -60)" fill="none" stroke="${c}" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/></g>`; }).join('')}
</svg>`;
const f = (p) => 'file://' + resolve(p);
const html = `<!doctype html><html><head><style>
@font-face{font-family:Mona;src:url(${f('public/fonts/mona-sans-latin-wdth-normal.woff2')});font-weight:200 900;font-stretch:75% 125%}
body{margin:0;width:1200px;height:630px;background:#FDFDFA;font-family:Mona;color:#1B2B4E;display:flex;align-items:center;overflow:hidden;position:relative}
.t{padding-left:72px;width:640px;position:relative;z-index:1}
h1{font-stretch:125%;font-weight:820;font-size:92px;line-height:.86;letter-spacing:-4px;margin:0;text-shadow:3px 3px 0 #EC5AA0}
p{font-stretch:112%;font-weight:650;font-size:30px;margin-top:28px}
.a{position:absolute;right:-20px;top:20px}
</style></head><body><div class="t"><h1>Free Love Language Test</h1><p>No email. Results in 3 minutes.</p></div><div class="a">${svg}</div></body></html>`;
const file = join(mkdtempSync(join(tmpdir(), 'og-')), 'og.html');
writeFileSync(file, html);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto('file://' + file, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
const png = await page.screenshot();
await browser.close();
await sharp(png).jpeg({ quality: 88, mozjpeg: true }).toFile(out);
console.log('wrote', out);
