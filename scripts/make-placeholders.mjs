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
  'hero-couple-kitchen': [1600, 1067, ['#F2473B', '#F6B800', '#FCE2EF']],
  'quality-time-walk': [1600, 2000, ['#F6B800', '#FDFDFA', '#FCE2EF']],
  'words-note-mirror': [1600, 2000, ['#F2473B', '#FDE3E1', '#FDFDFA']],
  'gifts-small-box': [1600, 2000, ['#EC5AA0', '#FCE2EF', '#F6B800']],
  'acts-coffee-morning': [1600, 2000, ['#16A86E', '#D9F2E6', '#F6B800']],
  'touch-hands-sofa': [1600, 2000, ['#A98BE6', '#ECE5FA', '#FCE2EF']],
  'couples-phone-compare': [1600, 1067, ['#A98BE6', '#F2473B', '#FDFDFA']],
  'science-desk': [1600, 1067, ['#1B2B4E', '#B9C4DA', '#F6B800']],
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
