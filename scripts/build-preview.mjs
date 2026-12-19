/**
 * Builds a fully relative, static copy of the site (no Functions/KV) that can be
 * hosted under any path — used for shareable previews.
 *   PREVIEW=1 astro build && node scripts/build-preview.mjs <outDir>
 * Results/couples use the stateless (scores-in-URL) fallback in this mode.
 */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { cpSync, readdirSync, readFileSync, writeFileSync, statSync, rmSync, mkdirSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';

const out = process.argv[2] || 'preview';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync('dist', out, { recursive: true });
// drop host-only files and unreferenced sources
for (const f of ['_headers', '_redirects', '_routes.json', 'robots.txt', 'sitemap-index.xml', 'sitemap-0.xml', '404.html', 'images/hero-poster.png'])
  rmSync(join(out, f), { force: true });
for (const f of readdirSync(join(out, 'images'))) if (/\.(jpe?g|png)$/.test(f) && f !== 'og-default.jpg') rmSync(join(out, 'images', f));

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
for (const file of walk(out).filter((f) => f.endsWith('.html'))) {
  const depth = relative(out, dirname(file)).split('/').filter(Boolean).length;
  const base = depth ? '../'.repeat(depth) : './';
  const fix = (p) => {
    const i = p.search(/[?#]/);
    const path = (i < 0 ? p : p.slice(0, i)).slice(1);
    const rest = i < 0 ? '' : p.slice(i);
    const isDir = path === '' || path.endsWith('/');
    return base + path + (isDir ? 'index.html' : '') + rest;
  };
  let s = readFileSync(file, 'utf8');
  s = s.replace(/(\s(?:href|src|action|component-url|renderer-url|before-hydration-url)=")(\/(?!\/)[^"]*)"/g, (_, a, p) => `${a}${fix(p)}"`);
  s = s.replace(/(\s(?:srcset|imagesrcset)=")([^"]*)"/g, (_, a, v) => a + v.split(',').map((part) => part.trim().replace(/^\/(?!\/)\S*/, (p) => fix(p))).join(', ') + '"');
  s = s.replace(/url\((['"]?)\/(?!\/)/g, (_, q) => `url(${q}${base}`);
  s = s.replace('<html lang="en"', `<html lang="en" data-base="${base}"`);
  writeFileSync(file, s);
}
// Artifact hosts don't serve .glb, and their content policy blocks WebAssembly,
// which the meshopt decoder needs. So each model is decoded here and re-packed
// as plain glTF JSON with its binary chunk embedded as a data URI (same
// geometry and textures; only the meshopt compression is removed).
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
await MeshoptDecoder.ready;
for (const f of readdirSync(join(out, 'models')).filter((f) => f.endsWith('.glb'))) {
  const doc = await io.read(join(out, 'models', f));
  for (const ext of doc.getRoot().listExtensionsUsed()) if (ext.extensionName === 'EXT_meshopt_compression') ext.dispose();
  const b = Buffer.from(await io.writeBinary(doc));
  const jsonLen = b.readUInt32LE(12);
  const json = JSON.parse(b.subarray(20, 20 + jsonLen).toString('utf8'));
  const binStart = 20 + jsonLen;
  const binLen = b.readUInt32LE(binStart);
  const bin = b.subarray(binStart + 8, binStart + 8 + binLen);
  json.buffers[0].uri = 'data:application/octet-stream;base64,' + bin.toString('base64');
  writeFileSync(join(out, 'models', f.replace(/\.glb$/, '.gltf.json')), JSON.stringify(json));
  rmSync(join(out, 'models', f));
}
console.log('preview written to', out, walk(out).length, 'files');
