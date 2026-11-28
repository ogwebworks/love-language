import { ID_PATTERN, decodeResult, randomId, sanitizeScores, type Result } from '../src/lib/scoring';

export interface Env {
  LLL_KV: KVNamespace;
  ASSETS: Fetcher;
}

export const RESULT_TTL = 60 * 60 * 24 * 365; // 1 year
export const PAIR_TTL = 60 * 60 * 24 * 90; // 90 days
const MAX_BODY = 4096;

export const json = (data: unknown, status = 200, extra: HeadersInit = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...extra },
  });

export const bad = (msg: string, status = 400) => json({ error: msg }, status);

export async function readBody<T>(request: Request): Promise<T | null> {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > MAX_BODY) return null;
  const text = await request.text();
  if (text.length > MAX_BODY) return null;
  try { return JSON.parse(text) as T; } catch { return null; }
}

/** Same-origin check for writes (blocks trivial cross-site abuse). */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true; // non-browser clients / same-origin navigations
  return new URL(origin).host === new URL(request.url).host;
}

export async function getResult(env: Env, id: string): Promise<Result | null> {
  const stateless = decodeResult(id);
  if (stateless) return stateless;
  if (!ID_PATTERN.test(id) || !env.LLL_KV) return null;
  const raw = await env.LLL_KV.get(`r:${id}`, 'json');
  return sanitizeScores(raw);
}

export async function uniqueId(env: Env, prefix: string): Promise<string> {
  for (let i = 0; i < 5; i++) {
    const id = randomId(10);
    if (!(await env.LLL_KV.get(`${prefix}:${id}`))) return id;
  }
  throw new Error('id collision');
}

export const isPagesDev = (request: Request) => new URL(request.url).hostname.endsWith('.pages.dev');
