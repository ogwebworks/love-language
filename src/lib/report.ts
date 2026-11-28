/** Derived, explainable insights for the result report (pure functions, unit-tested). */
import { LANGUAGE_IDS, type LanguageId } from '../data/languages';
import type { Result } from './scoring';

export interface Insight { kind: 'fills' | 'gift' | 'blindspot' | 'unspoken' | 'quiet' | 'balanced'; language: LanguageId; value?: number }

const argmax = (f: (l: LanguageId) => number) => LANGUAGE_IDS.reduce((best, l) => (f(l) > f(best) ? l : best), LANGUAGE_IDS[0]);

export function insights(r: Result): Insight[] {
  const out: Insight[] = [];
  out.push({ kind: 'fills', language: argmax((l) => r.receiving[l]), value: Math.max(...LANGUAGE_IDS.map((l) => r.receiving[l])) });
  out.push({ kind: 'gift', language: argmax((l) => r.giving[l]), value: Math.max(...LANGUAGE_IDS.map((l) => r.giving[l])) });
  const over = argmax((l) => r.giving[l] - r.receiving[l]);
  const under = argmax((l) => r.receiving[l] - r.giving[l]);
  const overGap = r.giving[over] - r.receiving[over];
  const underGap = r.receiving[under] - r.giving[under];
  if (overGap >= 15) out.push({ kind: 'blindspot', language: over, value: overGap });
  if (underGap >= 15) out.push({ kind: 'unspoken', language: under, value: underGap });
  if (overGap < 15 && underGap < 15) out.push({ kind: 'balanced', language: r.top });
  out.push({ kind: 'quiet', language: r.ranking[4]!, value: r.overall[r.ranking[4]!] });
  return out;
}

/** A "balanced diet" week: every language appears at least once, favorites more often. */
export function weekPlan(r: Result): LanguageId[] {
  const [a, b, c, d, e] = r.ranking as [LanguageId, LanguageId, LanguageId, LanguageId, LanguageId];
  return [a, b, c, a, d, b, e];
}
