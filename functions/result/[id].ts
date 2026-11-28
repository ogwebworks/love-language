/**
 * GET /result/:id/ — serves the static result shell and injects the
 * per-result OG/Twitter image + title so link previews show the share card.
 */
import { LANGUAGES } from '../../src/data/languages';
import { getResult, type Env } from '../_lib';

export const onRequestGet: PagesFunction<Env> = async ({ params, env, request }) => {
  const id = String(params.id);
  const url = new URL(request.url);
  if (!url.pathname.endsWith('/')) return Response.redirect(`${url.origin}${url.pathname}/`, 308);
  const shell = await env.ASSETS.fetch(new URL('/result/', url));
  const r = await getResult(env, id);
  const headers = new Headers(shell.headers);
  headers.set('x-robots-tag', 'noindex, follow');
  headers.set('cache-control', 'public, max-age=300');
  const base = new Response(shell.body, { status: shell.status, headers });
  if (!r) return base;

  const title = `My love language: ${LANGUAGES[r.top].name} | Love Language Lab`;
  const desc = `Top: ${LANGUAGES[r.top].name}. Runner-up: ${LANGUAGES[r.runnerUp].name}. Take the free 3-minute test and compare.`;
  const img = `${url.origin}/og/result/${id}.png`;
  const set = (v: string) => ({ element: (el: Element) => { el.setAttribute('content', v); } });

  return new HTMLRewriter()
    .on('meta[property="og:image"]', set(img))
    .on('meta[name="twitter:image"]', set(img))
    .on('meta[property="og:title"]', set(title))
    .on('meta[name="twitter:title"]', set(title))
    .on('meta[property="og:description"]', set(desc))
    .on('meta[name="twitter:description"]', set(desc))
    .on('meta[property="og:url"]', set(`${url.origin}${url.pathname}`))
    .transform(base);
};
