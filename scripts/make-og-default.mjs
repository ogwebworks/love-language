/**
 * Renders /public/images/og-default.jpg (1200×630) from brand fonts + the hero
 * poster — only if you haven't supplied your own og-default image.
 *   NODE_PATH=$(npm root -g) node scripts/make-og-default.mjs
 */
import { createRequire } from 'node:module';
import { existsSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolve } from 'node:path';
import sharp from 'sharp';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const out = 'public/images/og-default.jpg';
if (['.jpg', '.jpeg', '.png', '.webp'].some((e) => existsSync(`public/images/og-default${e}`)) && !process.argv.includes('--force')) {
  console.log('og-default exists — skipping (use --force to overwrite)');
  process.exit(0);
}
const f = (p) => 'file://' + resolve(p);
const html = `<!doctype html><html><head><style>
@font-face{font-family:Fraunces;src:url(${f('public/fonts/fraunces-latin-wght-normal.woff2')})}
@font-face{font-family:Inter;src:url(${f('public/fonts/inter-latin-wght-normal.woff2')})}
body{margin:0;width:1200px;height:630px;background:#FFF8F2;font-family:Inter;display:flex;align-items:center;overflow:hidden;position:relative}
.t{padding:0 0 0 72px;width:640px;color:#2B1B3D;position:relative;z-index:1}
.e{letter-spacing:.14em;font-weight:600;font-size:22px;color:#6B5A7B}
h1{font-family:Fraunces;font-weight:560;font-size:72px;line-height:1.02;margin:22px 0 0;letter-spacing:-.02em}
p{font-size:26px;color:#6B5A7B;margin-top:24px}
img{position:absolute;right:-30px;top:30px;width:600px}
.b{position:absolute;left:-120px;top:-160px;width:520px;height:520px;border-radius:50%;background:#F6D6D9;filter:blur(60px);opacity:.7}
</style></head><body><div class="b"></div><div class="t"><div class="e">LOVE LANGUAGE LAB</div>
<h1>Free Love Language Test</h1><p>No email · Results in 3 minutes · Couples mode</p></div>
<img src="${f('public/images/hero-poster.png')}"></body></html>`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const file = join(mkdtempSync(join(tmpdir(), 'og-')), 'og.html');
writeFileSync(file, html);
await page.goto('file://' + file, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
const png = await page.screenshot();
await browser.close();
await sharp(png).jpeg({ quality: 86, mozjpeg: true }).toFile(out);
console.log('wrote', out);
