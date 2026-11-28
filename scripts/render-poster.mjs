/**
 * Captures the real 3D hero object as a static poster (the LCP image and the
 * fallback for low-end devices / reduced motion / Save-Data).
 *   1) npm run dev   (in another terminal)
 *   2) npm run poster
 */
import { createRequire } from 'node:module';
// Uses a project-local playwright if installed, else a global one (NODE_PATH=$(npm root -g)).
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
import sharp from 'sharp';

const url = process.env.POSTER_URL || 'http://localhost:4321/__poster/';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 1200 }, deviceScaleFactor: 1 });
page.on('console', (m) => m.type() === 'error' && console.error('[page]', m.text()));
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
const png = await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: 1200, height: 1200 }, timeout: 180000, animations: 'allow' });
await browser.close();

for (const w of [480, 640, 800, 1200]) {
  const img = sharp(png).resize({ width: w });
  await img.clone().avif({ quality: 55, effort: 6 }).toFile(`public/images/hero-poster-${w}.avif`);
  await img.clone().webp({ quality: 80, alphaQuality: 90 }).toFile(`public/images/hero-poster-${w}.webp`);
}
await sharp(png).png().toFile('public/images/hero-poster.png');
console.log('poster written');
