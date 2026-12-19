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
        <div style="display:flex;justify-content:space-between;font-size:24px;color:#1B2B4E"><span>${esc(L.name)}</span><span>${r.overall[l]}</span></div>
        <div style="display:flex;height:14px;border-radius:7px;background:rgba(43,27,61,0.1);margin-top:8px;width:100%">
          <div style="display:flex;height:14px;border-radius:7px;background:${L.color};width:${Math.max(3, r.overall[l])}%"></div>
        </div></div>`;
    })
    .join('');

  const html = `<div style="display:flex;width:1200px;height:630px;background:#FDFDFA;font-family:'Mona Sans';padding:64px;">
    <div style="display:flex;flex-direction:column;justify-content:space-between;width:560px;padding-right:48px">
      <div style="display:flex;font-size:26px;color:#4F5F80;letter-spacing:2px">Love Language Lab</div>
      <div style="display:flex;flex-direction:column">
        <div style="display:flex;font-size:30px;color:#4F5F80">My top love language is</div>
        <div style="display:flex;font-family:'Mona Sans';font-weight:800;letter-spacing:-2px;font-size:76px;line-height:1.05;color:#1B2B4E;margin-top:12px">${esc(top.name)}</div>
        <div style="display:flex;width:120px;height:120px;border-radius:60px;background:${top.color};margin-top:36px;opacity:0.9"></div>
      </div>
      <div style="display:flex;font-size:24px;color:#1B2B4E">What’s yours? lovelanguagelab.com</div>
    </div>
    <div style="display:flex;flex-direction:column;justify-content:center;width:512px;background:#FFFFFF;border-radius:28px;padding:40px">${bars}</div>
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
