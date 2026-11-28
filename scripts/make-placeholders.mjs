/**
 * Creates soft abstract placeholder images for any expected file that is missing
 * from /public/images/. Replace them with your Gemini images (same file names) and
 * run `npm run images` again. Never overwrites an existing file.
 */
import sharp from 'sharp';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const DIR = 'public/images';
mkdirSync(DIR, { recursive: true });
const SPECS = {
  'hero-couple-kitchen': [1600, 1067, ['#FF6B5B', '#E9B872', '#F6D6D9']],
  'quality-time-walk': [1600, 2000, ['#E9B872', '#FFF8F2', '#F6D6D9']],
  'words-note-mirror': [1600, 2000, ['#FF6B5B', '#FFE3DF', '#FFF8F2']],
  'gifts-small-box': [1600, 2000, ['#E58FA6', '#FBE4EA', '#E9B872']],
  'acts-coffee-morning': [1600, 2000, ['#8FB39A', '#E5EFE8', '#E9B872']],
  'touch-hands-sofa': [1600, 2000, ['#B6A4E0', '#ECE6F8', '#F6D6D9']],
  'couples-phone-compare': [1600, 1067, ['#B6A4E0', '#FF6B5B', '#FFF8F2']],
  'science-desk': [1600, 1067, ['#2B1B3D', '#B3A6C2', '#E9B872']],
};

const svg = (w, h, [a, b, c]) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
<defs>
 <radialGradient id="g1" cx="30%" cy="30%" r="70%"><stop offset="0" stop-color="${a}" stop-opacity=".9"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient>
 <radialGradient id="g2" cx="75%" cy="70%" r="65%"><stop offset="0" stop-color="${c}" stop-opacity=".9"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>
 <filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .08 0"/></filter>
</defs>
<rect width="100%" height="100%" fill="${b}"/>
<rect width="100%" height="100%" fill="url(#g1)"/>
<rect width="100%" height="100%" fill="url(#g2)"/>
<rect width="100%" height="100%" filter="url(#n)"/>
</svg>`;

for (const [name, [w, h, colors]] of Object.entries(SPECS)) {
  const exists = ['.jpg', '.jpeg', '.png', '.webp', '.avif'].some((e) => existsSync(join(DIR, name + e)));
  if (exists) continue;
  await sharp(Buffer.from(svg(w, h, colors))).jpeg({ quality: 82 }).toFile(join(DIR, `${name}.jpg`));
  console.log('placeholder', name);
}
