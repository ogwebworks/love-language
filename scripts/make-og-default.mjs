/**
 * Renders /public/images/og-default.jpg (1200×630): the handwritten title on
 * lilac, as on the home page. With --from <url> it photographs the live home
 * page hero instead.
 * Skips if you've supplied your own og-default image.
 *   NODE_PATH=$(npm root -g) node scripts/make-og-default.mjs [--force] [--from http://localhost:8788/]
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
const fromIdx = process.argv.indexOf('--from');
const from = fromIdx > -1 ? process.argv[fromIdx + 1] : null;
const f = (p) => 'file://' + resolve(p);

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });

if (from) {
  await page.goto(from, { waitUntil: 'networkidle' });
  await page.waitForTimeout(5000);
  // Keep the key art and the title; drop the chrome and the form.
  await page.addStyleTag({ content: '.site-header,.skip-link{visibility:hidden!important}' });
  await page.waitForTimeout(600);
} else {
  const html = `<!doctype html><html><head><style>
@font-face{font-family:Script;src:url(${f('public/fonts/dancing-script-latin-wght-normal.woff2')});font-weight:400 700}
@font-face{font-family:Figtree;src:url(${f('public/fonts/figtree-latin-wght-normal.woff2')});font-weight:300 900}
body{margin:0;width:1200px;height:630px;font-family:Figtree;background:#ece4ff;color:#2a1a3d;overflow:hidden;display:grid;place-items:center;text-align:center}
h1{margin:0;font-family:Script;font-weight:700;font-size:150px;line-height:.95;color:#5a2a82}
p{margin:28px 0 0;font-weight:500;font-size:30px;color:#5b4a72}
</style></head><body><div><h1>Free love<br>language test</h1><p>30 questions, about 3 minutes, no email.</p></div></body></html>`;
  const file = join(mkdtempSync(join(tmpdir(), 'og-')), 'og.html');
  writeFileSync(file, html);
  await page.goto('file://' + file, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
}

const png = await page.screenshot();
await browser.close();
await sharp(png).jpeg({ quality: 88, mozjpeg: true }).toFile(out);
console.log('wrote', out);
