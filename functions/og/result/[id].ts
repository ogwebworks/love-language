/**
 * GET /og/result/:id.png — per-result Open Graph share image rendered with
 * Satori (via workers-og). Cached at the edge; contains only the scores.
 */
import { ImageResponse } from 'workers-og';
import { LANGUAGES } from '../../../src/data/languages';
import { getResult, type Env } from '../../_lib';

let fontCache: Promise<[ArrayBuffer, ArrayBuffer]> | null = null;
const loadFonts = (env: Env, origin: string) =>
  (fontCache ??= Promise.all([
    env.ASSETS.fetch(new URL('/fonts/og/mona-sans-latin-800-normal.woff', origin)).then((r) => r.arrayBuffer()),
    env.ASSETS.fetch(new URL('/fonts/og/mona-sans-latin-500-normal.woff', origin)).then((r) => r.arrayBuffer()),
  ]));

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const onRequestGet: PagesFunction<Env> = async ({ params, env, request, waitUntil }) => {
  const id = String(params.id).replace(/\.png$/, '');
  const cache = caches.default;
  const cacheKey = new Request(new URL(`/og/result/${id}.png`, request.url).toString());
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  const r = await getResult(env, id);
  if (!r) return env.ASSETS.fetch(new URL('/images/og-default.jpg', request.url));
  const top = LANGUAGES[r.top];
  const [serif, sans] = await loadFonts(env, request.url);

  const bars = r.ranking
    .map((l) => {
      const L = LANGUAGES[l];
      return `<div style="display:flex;flex-direction:column;margin-bottom:18px;width:100%">
        <div style="display:flex;justify-content:space-between;font-size:24px;color:#FFF3EF"><span>${esc(L.name)}</span><span>${r.overall[l]}</span></div>
        <div style="display:flex;height:14px;border-radius:7px;background:rgba(255,243,239,0.22);margin-top:8px;width:100%">
          <div style="display:flex;height:14px;border-radius:7px;background:${L.color};width:${Math.max(3, r.overall[l])}%"></div>
        </div></div>`;
    })
    .join('');

  const html = `<div style="display:flex;width:1200px;height:630px;background:#B3202F;font-family:'Mona Sans';padding:64px;">
    <div style="display:flex;flex-direction:column;justify-content:space-between;width:560px;padding-right:48px">
      <div style="display:flex;font-size:26px;color:#FFD6CF">Love Language Lab</div>
      <div style="display:flex;flex-direction:column">
        <div style="display:flex;font-size:30px;color:#FFD6CF">My top love language is</div>
        <div style="display:flex;font-family:'Mona Sans';font-weight:800;letter-spacing:-3px;font-size:92px;line-height:0.95;color:#FFF3EF;margin-top:16px;text-transform:uppercase">${esc(top.name)}</div>
        <div style="display:flex;width:160px;height:6px;background:${top.color};margin-top:36px"></div>
      </div>
      <div style="display:flex;font-size:24px;color:#FFF3EF">What’s yours? lovelanguagelab.com</div>
    </div>
    <div style="display:flex;flex-direction:column;justify-content:center;width:512px;border-top:2px solid rgba(255,243,239,0.4);padding:40px 0 0 0">${bars}</div>
  </div>`;

  const res = new ImageResponse(html, {
    width: 1200,
    height: 630,
    fonts: [
      { name: 'Mona Sans', data: serif, weight: 800, style: 'normal' },
      { name: 'Mona Sans', data: sans, weight: 500, style: 'normal' },
    ],
  });
  const out = new Response(res.body, res);
  out.headers.set('cache-control', 'public, max-age=86400, s-maxage=604800, immutable');
  out.headers.set('x-robots-tag', 'noindex');
  waitUntil(cache.put(cacheKey, out.clone()));
  return out;
};
