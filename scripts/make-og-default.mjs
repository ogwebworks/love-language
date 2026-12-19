/**
 * Renders /public/images/og-default.jpg (1200×630) as a one-sheet: the
 * condensed poster title on cinema red. With --from <url> it photographs the
 * live home page hero instead, so the glass vase stands in front of the title.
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
  await page.addStyleTag({ content: '.site-header,.hero-bill,.skip-link{visibility:hidden!important}' });
  await page.waitForTimeout(600);
} else {
  const html = `<!doctype html><html><head><style>
@font-face{font-family:Mona;src:url(${f('public/fonts/mona-sans-latin-wdth-normal.woff2')});font-weight:200 900;font-stretch:75% 125%}
body{margin:0;width:1200px;height:630px;font-family:Mona;color:#FFF3EF;overflow:hidden;
  background:radial-gradient(120% 90% at 50% 45%,#c62a3a,#b3202f 45%,#7d1220)}
h1{position:absolute;left:64px;right:64px;top:56px;margin:0;font-stretch:75%;font-weight:900;font-size:212px;line-height:.84;letter-spacing:-2px;text-transform:uppercase}
p{position:absolute;left:64px;right:64px;bottom:48px;margin:0;padding-top:16px;border-top:1px solid rgb(255 243 239/.4);font-weight:500;font-size:28px;color:#FFD6CF}
</style></head><body><h1>Free love language test</h1><p>30 questions, about 3 minutes, no email.</p></body></html>`;
  const file = join(mkdtempSync(join(tmpdir(), 'og-')), 'og.html');
  writeFileSync(file, html);
  await page.goto('file://' + file, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
}

const png = await page.screenshot();
await browser.close();
await sharp(png).jpeg({ quality: 88, mozjpeg: true }).toFile(out);
console.log('wrote', out);
