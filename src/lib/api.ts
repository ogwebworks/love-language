/**
 * Client API for results + couples pairs (Cloudflare Pages Functions + KV).
 * Every call has a stateless fallback (scores encoded in the URL) so the site
 * still works on plain static hosting or in `astro dev`.
 */
import { absUrl, isPreview } from './url';
import { decodeResult, encodeResult, sanitizeScores, type Answers, type Result, score } from './scoring';

const json = { 'content-type': 'application/json' };

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  if (isPreview()) throw new Error('static preview: no API');
  const res = await fetch(url, { ...init, headers: { ...json, ...(init?.headers ?? {}) } });
  if (!res.ok) throw new Error(`${res.status}`);
  return (await res.json()) as T;
}

export interface SavedResult { id: string; result: Result; stateless: boolean }

export async function saveResult(answers: Answers): Promise<SavedResult> {
  const result = score(answers);
  try {
    const { id } = await req<{ id: string }>('/api/results', { method: 'POST', body: JSON.stringify({ answers }) });
    return { id, result, stateless: false };
  } catch {
    return { id: encodeResult(result), result, stateless: true };
  }
}

export async function loadResult(id: string): Promise<Result | null> {
  const local = decodeResult(id);
  if (local) return local;
  try {
    return sanitizeScores(await req<unknown>(`/api/results/${encodeURIComponent(id)}`));
  } catch {
    return null;
  }
}

export const resultUrl = (s: SavedResult | string, stateless?: boolean) => {
  const id = typeof s === 'string' ? s : s.id;
  const st = typeof s === 'string' ? (stateless ?? id.startsWith('s-')) : s.stateless;
  return st ? `/result/?id=${id}` : `/result/${id}/`;
};

/* ---------------- couples ---------------- */
export interface PairState { id: string; a: Result | null; b: Result | null; aId?: string; bId?: string }

export async function createPair(resultId: string): Promise<{ id: string; url: string }> {
  try {
    if (resultId.startsWith('s-')) throw new Error('stateless');
    const { id } = await req<{ id: string }>('/api/pairs', { method: 'POST', body: JSON.stringify({ resultId }) });
    rememberSide(id, 'a');
    return { id, url: absUrl(`/couples/${id}/`) };
  } catch {
    // Stateless invite: partner A's scores travel in the link itself.
    return { id: resultId, url: absUrl(`/test/?a=${resultId}`) };
  }
}

export async function joinPair(pairId: string, resultId: string): Promise<void> {
  await req(`/api/pairs/${encodeURIComponent(pairId)}/join`, { method: 'POST', body: JSON.stringify({ resultId }) });
  rememberSide(pairId, 'b');
}

export async function loadPair(id: string): Promise<PairState | null> {
  try {
    const data = await req<{ a: unknown; b: unknown }>(`/api/pairs/${encodeURIComponent(id)}`);
    return { id, a: sanitizeScores(data.a), b: sanitizeScores(data.b) };
  } catch {
    return null;
  }
}

const SIDES_KEY = 'lll-pair-sides';
export function rememberSide(pairId: string, side: 'a' | 'b') {
  try {
    const m = JSON.parse(localStorage.getItem(SIDES_KEY) || '{}');
    m[pairId] = side;
    localStorage.setItem(SIDES_KEY, JSON.stringify(m));
  } catch {}
}
export function mySide(pairId: string): 'a' | 'b' | null {
  try {
    return JSON.parse(localStorage.getItem(SIDES_KEY) || '{}')[pairId] ?? null;
  } catch {
    return null;
  }
}
