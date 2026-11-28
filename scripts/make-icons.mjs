/** Generates favicon.svg/.ico, PWA icons and apple-touch-icon from the logo mark. */
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';

const colors = ['#FF6B5B', '#E9B872', '#E58FA6', '#8FB39A', '#B6A4E0'];
const petals = colors.map((c, i) => `<ellipse cx="16" cy="10" rx="4.6" ry="8" fill="${c}" fill-opacity="0.85" transform="rotate(${i * 72} 16 16)"/>`).join('');
const mark = (bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${bg ? `<rect width="32" height="32" rx="7" fill="${bg}"/>` : ''}<g ${bg ? 'transform="translate(4 4) scale(.75)"' : ''}>${petals}</g></svg>`;

writeFileSync('public/favicon.svg', mark(null));
const plate = Buffer.from(mark('#FFF8F2'));
await sharp(plate, { density: 1200 }).resize(192, 192).png().toFile('public/icons/icon-192.png');
await sharp(plate, { density: 1200 }).resize(512, 512).png().toFile('public/icons/icon-512.png');
await sharp(plate, { density: 1200 }).resize(180, 180).png().toFile('public/icons/apple-touch-icon.png');
// maskable: extra safe-zone padding
const maskable = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#FFF8F2"/><g transform="translate(6.4 6.4) scale(.6)">${petals}</g></svg>`);
await sharp(maskable, { density: 1200 }).resize(512, 512).png().toFile('public/icons/maskable-512.png');
// favicon.ico (single 32×32 PNG-in-ICO)
const png32 = await sharp(plate, { density: 600 }).resize(32, 32).png().toBuffer();
const header = Buffer.alloc(22);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(1, 4);
header.writeUInt8(32, 6); header.writeUInt8(32, 7); header.writeUInt8(0, 8); header.writeUInt8(0, 9);
header.writeUInt16LE(1, 10); header.writeUInt16LE(32, 12); header.writeUInt32LE(png32.length, 14); header.writeUInt32LE(22, 18);
writeFileSync('public/favicon.ico', Buffer.concat([header, png32]));
console.log('icons written');
