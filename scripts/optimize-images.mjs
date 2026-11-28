/**
 * Converts every source image in /public/images/ to AVIF + WebP at 3 widths
 * (→ /public/images/opt/) and writes src/data/image-manifest.json with the
 * intrinsic sizes the <Picture> component needs for explicit width/height.
 *
 *   npm run images
 */
import sharp from 'sharp';
import { readdirSync, mkdirSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, parse } from 'node:path';

const SRC = 'public/images';
const OUT = 'public/images/opt';
const WIDTHS = [480, 960, 1600];
mkdirSync(OUT, { recursive: true });

const manifest = {};
const files = readdirSync(SRC).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f) && statSync(join(SRC, f)).isFile());

for (const file of files) {
  const { name } = parse(file);
  if (name === 'og-default' || name.startsWith('hero-poster')) continue; // OG is used as-is; poster handled by render-poster
  const input = join(SRC, file);
  const meta = await sharp(input).metadata();
  const ratio = meta.height / meta.width;
  const widths = WIDTHS.filter((w) => w <= meta.width);
  if (!widths.length) widths.push(meta.width);
  for (const w of widths) {
    const base = join(OUT, `${name}-${w}`);
    const pipeline = () => sharp(input).resize({ width: w, withoutEnlargement: true });
    if (!existsSync(`${base}.avif`) || statSync(`${base}.avif`).mtimeMs < statSync(input).mtimeMs)
      await pipeline().avif({ quality: 52, effort: 6 }).toFile(`${base}.avif`);
    if (!existsSync(`${base}.webp`) || statSync(`${base}.webp`).mtimeMs < statSync(input).mtimeMs)
      await pipeline().webp({ quality: 74 }).toFile(`${base}.webp`);
  }
  manifest[name] = { width: meta.width, height: meta.height, ratio: +ratio.toFixed(4), widths };
  console.log('✓', name, widths.join(','));
}

writeFileSync('src/data/image-manifest.json', JSON.stringify(manifest, null, 2) + '\n');
