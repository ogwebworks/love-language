import { describe, it, expect } from 'vitest';
import {
  ITEMS, score, isComplete, encodeResult, decodeResult, sanitizeScores, rank, compare, randomId, ID_PATTERN,
  type Answers, type PairItem, type LikertItem,
} from '../src/lib/scoring';
import { LANGUAGE_IDS, type LanguageId } from '../src/data/languages';

const likert = ITEMS.filter((i): i is LikertItem => i.type === 'likert');
const pairs = ITEMS.filter((i): i is PairItem => i.type === 'pair');

/** Answers that favour one language as strongly as possible. */
function favour(lang: LanguageId): Answers {
  const a: Answers = {};
  for (const i of likert) a[i.id] = i.language === lang ? 5 : 1;
  for (const p of pairs) a[p.id] = p.b.language === lang ? 'b' : 'a';
  return a;
}

describe('item bank', () => {
  it('has 30 unique items', () => {
    expect(ITEMS).toHaveLength(30);
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(30);
  });
  it('has 20 agreement items: 2 giving + 2 receiving per language', () => {
    expect(likert).toHaveLength(20);
    for (const l of LANGUAGE_IDS) {
      expect(likert.filter((i) => i.language === l && i.direction === 'giving')).toHaveLength(2);
      expect(likert.filter((i) => i.language === l && i.direction === 'receiving')).toHaveLength(2);
    }
  });
  it('has 10 pairs covering every combination of two languages exactly once', () => {
    expect(pairs).toHaveLength(10);
    const keys = pairs.map((p) => [p.a.language, p.b.language].sort().join('|'));
    expect(new Set(keys).size).toBe(10);
    for (const p of pairs) expect(p.a.language).not.toBe(p.b.language);
    for (const l of LANGUAGE_IDS) expect(pairs.filter((p) => p.a.language === l || p.b.language === l)).toHaveLength(4);
  });
});

describe('score()', () => {
  it('throws on incomplete answers', () => {
    expect(() => score({})).toThrow();
    expect(isComplete({})).toBe(false);
  });
  it('rejects invalid values', () => {
    const a = favour('words');
    a[likert[0]!.id] = 7 as never;
    expect(isComplete(a)).toBe(false);
    expect(() => score(a)).toThrow();
  });
  it.each(LANGUAGE_IDS)('identifies %s as top when answers favour it', (lang) => {
    const r = score(favour(lang));
    expect(r.top).toBe(lang);
    expect(r.overall[lang]).toBe(100);
    expect(r.receiving[lang]).toBe(100);
    expect(r.giving[lang]).toBe(100);
    expect(r.blended).toBe(false);
  });
  it('scores all-neutral likert answers at 50 for giving', () => {
    const a = favour('words');
    for (const i of likert) a[i.id] = 3;
    const r = score(a);
    for (const l of LANGUAGE_IDS) expect(r.giving[l]).toBe(50);
  });
  it('keeps every score in 0–100', () => {
    for (let n = 0; n < 200; n++) {
      const a: Answers = {};
      for (const i of ITEMS) a[i.id] = i.type === 'pair' ? (Math.random() < 0.5 ? 'a' : 'b') : ((1 + Math.floor(Math.random() * 5)) as 1);
      const r = score(a);
      for (const l of LANGUAGE_IDS) for (const k of ['overall', 'receiving', 'giving'] as const) {
        expect(r[k][l]).toBeGreaterThanOrEqual(0);
        expect(r[k][l]).toBeLessThanOrEqual(100);
      }
      expect(new Set(r.ranking).size).toBe(5);
    }
  });
  it('separates giving from receiving', () => {
    const a: Answers = {};
    for (const i of likert) a[i.id] = i.direction === 'giving' && i.language === 'acts' ? 5 : i.direction === 'receiving' && i.language === 'touch' ? 5 : 1;
    for (const p of pairs) a[p.id] = p.b.language === 'touch' ? 'b' : 'a';
    const r = score(a);
    expect(r.giving.acts).toBe(100);
    expect(r.receiving.touch).toBe(100);
    expect(r.top).toBe('touch');
  });
});

describe('rank() tie-breaks', () => {
  it('is deterministic for full ties', () => {
    const z = { words: 50, time: 50, gifts: 50, acts: 50, touch: 50 };
    expect(rank(z, z, z)).toEqual([...LANGUAGE_IDS]);
  });
  it('breaks overall ties by receiving', () => {
    const o = { words: 60, time: 60, gifts: 10, acts: 10, touch: 10 };
    const r = { words: 40, time: 70, gifts: 0, acts: 0, touch: 0 };
    expect(rank(o, r, o)[0]).toBe('time');
  });
});

describe('result codes', () => {
  it('round-trips', () => {
    const r = score(favour('gifts'));
    const code = encodeResult(r);
    expect(code).toMatch(/^s-[0-9a-z]{30}$/);
    const back = decodeResult(code)!;
    expect(back.overall).toEqual(r.overall);
    expect(back.top).toBe('gifts');
  });
  it('rejects garbage', () => {
    expect(decodeResult('nope')).toBeNull();
    expect(decodeResult('s-' + 'zz'.repeat(15))).toBeNull();
  });
  it('sanitizes untrusted objects', () => {
    expect(sanitizeScores(null)).toBeNull();
    expect(sanitizeScores({ overall: {} })).toBeNull();
    const r = score(favour('time'));
    const s = sanitizeScores({ overall: { ...r.overall, words: 999 }, receiving: r.receiving, giving: r.giving })!;
    expect(s.overall.words).toBe(100);
  });
});

describe('compare()', () => {
  it('finds shared top languages and largest gaps', () => {
    const a = score(favour('words'));
    const b = score(favour('words'));
    const c = compare(a, b);
    expect(c.shared).toContain('words');
    expect(c.fit.aToB).toBeGreaterThan(90);
    const d = compare(a, score(favour('touch')));
    expect(d.shared).not.toContain('words');
    expect(['words', 'touch']).toContain(d.gaps[0]!.language);
  });
});

describe('randomId()', () => {
  it('matches the ID pattern', () => {
    for (let i = 0; i < 50; i++) expect(randomId()).toMatch(ID_PATTERN);
  });
});

import { insights, weekPlan } from '../src/lib/report';
import { archetype } from '../src/data/report';

describe('report', () => {
  it('has an archetype for every pair of languages', () => {
    for (const x of LANGUAGE_IDS) for (const y of LANGUAGE_IDS) if (x !== y) expect(archetype(x, y).name).toBeTruthy();
  });
  it('builds a 7-day plan using every language', () => {
    const plan = weekPlan(score(favour('acts')));
    expect(plan).toHaveLength(7);
    expect(new Set(plan).size).toBe(5);
    expect(plan[0]).toBe('acts');
  });
  it('detects a giving/receiving blind spot', () => {
    const a: Answers = {};
    for (const i of likert) a[i.id] = i.direction === 'giving' && i.language === 'acts' ? 5 : i.direction === 'receiving' && i.language === 'touch' ? 5 : 1;
    for (const p of pairs) a[p.id] = p.b.language === 'touch' ? 'b' : 'a';
    const ins = insights(score(a));
    expect(ins.find((i) => i.kind === 'blindspot')?.language).toBe('acts');
    expect(ins.find((i) => i.kind === 'unspoken')?.language).toBe('touch');
  });
});
