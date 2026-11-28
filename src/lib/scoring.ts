/**
 * Love Language Lab — scoring logic.
 *
 * Model
 * - 20 agreement items (1–5): 4 per language — 2 "receiving", 2 "giving".
 * - 10 forced-choice pairs: every combination of two languages exactly once,
 *   all framed as "what would make YOU feel loved" (receiving).
 *
 * Per language (all on 0–1 before scaling to 0–100):
 *   receivingLikert = mean of (v-1)/4 over the receiving items
 *   pairShare       = pairs won / pairs the language appeared in (4)
 *   receiving       = 0.5·receivingLikert + 0.5·pairShare
 *   giving          = mean of (v-1)/4 over the giving items
 *   overall         = 0.6·receiving + 0.4·giving
 *
 * Receiving is weighted higher because "my love language" is usually
 * understood as how a person prefers to *feel* loved; giving is reported
 * separately so the two can be compared.
 */
import quiz from '../data/quiz.json';
import { LANGUAGE_IDS, type LanguageId } from '../data/languages';

export type Direction = 'giving' | 'receiving';

export interface LikertItem {
  id: string;
  type: 'likert';
  language: LanguageId;
  direction: Direction;
  text: string;
}
export interface PairOption {
  text: string;
  language: LanguageId;
  direction: Direction;
}
export interface PairItem {
  id: string;
  type: 'pair';
  prompt: string;
  a: PairOption;
  b: PairOption;
}
export type QuizItem = LikertItem | PairItem;
export type Answer = 1 | 2 | 3 | 4 | 5 | 'a' | 'b';
export type Answers = Record<string, Answer>;

export type ScoreMap = Record<LanguageId, number>;
export interface Result {
  v: 1;
  overall: ScoreMap;
  receiving: ScoreMap;
  giving: ScoreMap;
  ranking: LanguageId[];
  top: LanguageId;
  runnerUp: LanguageId;
  /** true when top and runner-up are within BLEND_THRESHOLD points */
  blended: boolean;
}

export const BLEND_THRESHOLD = 5;
export const WEIGHTS = { receiving: 0.6, giving: 0.4, likertInReceiving: 0.5, pairsInReceiving: 0.5 } as const;

export const ITEMS = quiz.items as QuizItem[];
export const SCALE = quiz.scale;

const emptyMap = (): ScoreMap => ({ words: 0, time: 0, gifts: 0, acts: 0, touch: 0 });
const norm = (v: number) => (v - SCALE.min) / (SCALE.max - SCALE.min);
const round = (n: number) => Math.round(n * 100);

export function isComplete(answers: Answers, items: QuizItem[] = ITEMS): boolean {
  return items.every((i) => isValidAnswer(i, answers[i.id]));
}

export function isValidAnswer(item: QuizItem, a: unknown): a is Answer {
  if (item.type === 'pair') return a === 'a' || a === 'b';
  return typeof a === 'number' && Number.isInteger(a) && a >= SCALE.min && a <= SCALE.max;
}

/** Score a complete answer set. Throws if any answer is missing or invalid. */
export function score(answers: Answers, items: QuizItem[] = ITEMS): Result {
  const likertSum = { receiving: emptyMap(), giving: emptyMap() };
  const likertN = { receiving: emptyMap(), giving: emptyMap() };
  const pairWins = emptyMap();
  const pairN = emptyMap();

  for (const item of items) {
    const a = answers[item.id];
    if (!isValidAnswer(item, a)) throw new Error(`Missing or invalid answer for ${item.id}`);
    if (item.type === 'likert') {
      likertSum[item.direction][item.language] += norm(a as number);
      likertN[item.direction][item.language] += 1;
    } else {
      pairN[item.a.language] += 1;
      pairN[item.b.language] += 1;
      pairWins[(a === 'a' ? item.a : item.b).language] += 1;
    }
  }

  const receiving = emptyMap();
  const giving = emptyMap();
  const overall = emptyMap();
  for (const id of LANGUAGE_IDS) {
    const rl = likertN.receiving[id] ? likertSum.receiving[id] / likertN.receiving[id] : 0;
    const ps = pairN[id] ? pairWins[id] / pairN[id] : 0;
    const r = WEIGHTS.likertInReceiving * rl + WEIGHTS.pairsInReceiving * ps;
    const g = likertN.giving[id] ? likertSum.giving[id] / likertN.giving[id] : 0;
    receiving[id] = round(r);
    giving[id] = round(g);
    overall[id] = round(WEIGHTS.receiving * r + WEIGHTS.giving * g);
  }

  return buildResult(overall, receiving, giving);
}

/** Ranking with deterministic tie-breaks: overall → receiving → giving → canonical order. */
export function rank(overall: ScoreMap, receiving: ScoreMap, giving: ScoreMap): LanguageId[] {
  return [...LANGUAGE_IDS].sort(
    (x, y) =>
      overall[y] - overall[x] ||
      receiving[y] - receiving[x] ||
      giving[y] - giving[x] ||
      LANGUAGE_IDS.indexOf(x) - LANGUAGE_IDS.indexOf(y),
  );
}

export function buildResult(overall: ScoreMap, receiving: ScoreMap, giving: ScoreMap): Result {
  const ranking = rank(overall, receiving, giving);
  const [top, runnerUp] = ranking as [LanguageId, LanguageId];
  return {
    v: 1,
    overall,
    receiving,
    giving,
    ranking,
    top,
    runnerUp,
    blended: overall[top] - overall[runnerUp] <= BLEND_THRESHOLD,
  };
}

/* ------------------------------------------------------------------
   Compact, self-describing result codes.
   Used as a fallback result ID when KV is unavailable ("s-" prefix),
   and by the OG image function. 15 numbers (0–100) → 30 base-36 chars.
   ------------------------------------------------------------------ */
export function encodeResult(r: Pick<Result, 'overall' | 'receiving' | 'giving'>): string {
  const nums = [...LANGUAGE_IDS.map((l) => r.overall[l]), ...LANGUAGE_IDS.map((l) => r.receiving[l]), ...LANGUAGE_IDS.map((l) => r.giving[l])];
  return 's-' + nums.map((n) => clamp(n).toString(36).padStart(2, '0')).join('');
}

export function decodeResult(code: string): Result | null {
  if (!/^s-[0-9a-z]{30}$/.test(code)) return null;
  const body = code.slice(2);
  const nums: number[] = [];
  for (let i = 0; i < 30; i += 2) nums.push(parseInt(body.slice(i, i + 2), 36));
  if (nums.some((n) => !Number.isFinite(n) || n < 0 || n > 100)) return null;
  const m = (offset: number): ScoreMap =>
    Object.fromEntries(LANGUAGE_IDS.map((l, i) => [l, nums[offset + i]])) as ScoreMap;
  return buildResult(m(0), m(5), m(10));
}

/** Validates an untrusted object (e.g. from KV or a request body) as score maps. */
export function sanitizeScores(input: unknown): Result | null {
  if (!input || typeof input !== 'object') return null;
  const o = input as Record<string, unknown>;
  const read = (k: string): ScoreMap | null => {
    const src = o[k] as Record<string, unknown> | undefined;
    if (!src || typeof src !== 'object') return null;
    const out = emptyMap();
    for (const l of LANGUAGE_IDS) {
      const n = src[l];
      if (typeof n !== 'number' || !Number.isFinite(n)) return null;
      out[l] = clamp(Math.round(n));
    }
    return out;
  };
  const overall = read('overall');
  const receiving = read('receiving');
  const giving = read('giving');
  if (!overall || !receiving || !giving) return null;
  return buildResult(overall, receiving, giving);
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/** URL-safe random ID (no personal data). */
export function randomId(len = 10): string {
  const alphabet = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return out;
}

export const ID_PATTERN = /^[a-zA-Z0-9]{8,16}$/;

/* ------------------------------------------------------------------
   Couples comparison
   ------------------------------------------------------------------ */
export interface Comparison {
  shared: LanguageId[]; // languages both partners rank in their top 2
  gaps: { language: LanguageId; a: number; b: number; diff: number }[]; // biggest differences first
  /** A gives a lot of what B wants to receive (and vice versa) */
  fit: { aToB: number; bToA: number };
}

export function compare(a: Result, b: Result): Comparison {
  const topA = a.ranking.slice(0, 2);
  const topB = b.ranking.slice(0, 2);
  const shared = topA.filter((l) => topB.includes(l));
  const gaps = LANGUAGE_IDS.map((language) => ({
    language,
    a: a.overall[language],
    b: b.overall[language],
    diff: Math.abs(a.overall[language] - b.overall[language]),
  })).sort((x, y) => y.diff - x.diff);
  // How well one partner's natural *giving* pattern lines up with the other's *receiving* pattern.
  // Pearson correlation across the 5 languages, mapped from [-1, 1] to [0, 100]. Flat profiles → 50.
  const overlap = (give: ScoreMap, recv: ScoreMap) => {
    const g = LANGUAGE_IDS.map((l) => give[l]);
    const r = LANGUAGE_IDS.map((l) => recv[l]);
    const mg = g.reduce((s, x) => s + x, 0) / g.length;
    const mr = r.reduce((s, x) => s + x, 0) / r.length;
    let cov = 0, vg = 0, vr = 0;
    for (let i = 0; i < g.length; i++) {
      cov += (g[i]! - mg) * (r[i]! - mr);
      vg += (g[i]! - mg) ** 2;
      vr += (r[i]! - mr) ** 2;
    }
    if (!vg || !vr) return 50;
    return Math.round(((cov / Math.sqrt(vg * vr) + 1) / 2) * 100);
  };
  return { shared, gaps, fit: { aToB: overlap(a.giving, b.receiving), bToA: overlap(b.giving, a.receiving) } };
}
