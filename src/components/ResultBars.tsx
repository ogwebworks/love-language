/**
 * ResultBars — the 5 score bars grow in staggered order, then the top-language
 * card flips to reveal its title. Respects reduced motion (simple fades).
 */
import { m, useReducedMotion } from 'motion/react';
import { u } from '../lib/url';
import { useEffect, useState } from 'react';
import { LANGUAGES, ICONS, type LanguageId } from '../data/languages';
import type { Result } from '../lib/scoring';

const EXPO = [0.16, 1, 0.3, 1] as const;
const SPRING = { type: 'spring', stiffness: 260, damping: 24 } as const;

export function LangIcon({ id, size = 24 }: { id: LanguageId; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[id]} />
    </svg>
  );
}

export function ScoreBars({ result }: { result: Result }) {
  const reduce = useReducedMotion();
  return (
    <ol className="space-y-4" aria-label="Your scores for all five love languages">
      {result.ranking.map((id, i) => {
        const l = LANGUAGES[id];
        const v = result.overall[id];
        return (
          <li key={id}>
            <div className="flex items-baseline justify-between gap-4">
              <span className="flex items-center gap-2 font-medium">
                <span className="grid size-7 place-items-center rounded-full" style={{ background: `var(--color-${id}-soft)`, color: `var(--color-${id}-ink)` }}><LangIcon id={id} size={16} /></span>
                {l.name}
              </span>
              <span className="tabular-nums font-semibold">{v}<span className="sr-only"> out of 100</span></span>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-[var(--line)]" aria-hidden="true">
              <m.div
                className="h-full rounded-full"
                style={{ background: l.color, originX: 0 }}
                initial={reduce ? { opacity: 0, scaleX: v / 100 } : { scaleX: 0 }}
                animate={{ scaleX: Math.max(0.02, v / 100), opacity: 1 }}
                transition={{ duration: reduce ? 0.3 : 0.9, delay: reduce ? 0 : 0.25 + i * 0.14, ease: EXPO }}
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function TopCard({ result }: { result: Result }) {
  const reduce = useReducedMotion();
  const [flipped, setFlipped] = useState(!!reduce);
  const [backGone, setBackGone] = useState(!!reduce);
  const l = LANGUAGES[result.top];
  const r = LANGUAGES[result.runnerUp];
  // Flip once the bars have finished growing.
  useEffect(() => {
    if (reduce) return setFlipped(true);
    const t = setTimeout(() => setFlipped(true), 250 + 5 * 140 + 500);
    return () => clearTimeout(t);
  }, [reduce]);

  return (
    <div className="relative [perspective:1200px]">
      <m.div
        className="relative grid [transform-style:preserve-3d]"
        initial={false}
        animate={reduce ? {} : { rotateY: flipped ? 180 : 0 }}
        transition={SPRING}
        onAnimationComplete={() => flipped && setBackGone(true)}
      >
        {/* back (pre-flip) — removed once the card has flipped */}
        {!backGone && <div
          className="col-start-1 row-start-1 grid min-h-72 place-items-center rounded-[var(--radius-xl)] bg-[var(--color-plum)] p-8 text-center text-[var(--color-cream)] [backface-visibility:hidden]"
          aria-hidden={flipped}
          style={reduce ? { display: 'none' } : undefined}
        >
          <div>
            <p className="eyebrow !text-[var(--color-plum-300)]">Your top love language is…</p>
            <div className="mx-auto mt-6 size-16 animate-pulse rounded-full" style={{ background: l.color }} />
          </div>
        </div>}
        {/* front (revealed) */}
        <div
          className="col-start-1 row-start-1 min-h-72 rounded-[var(--radius-xl)] p-8 [backface-visibility:hidden]"
          style={{ background: `var(--color-${l.id}-soft)`, transform: reduce ? undefined : 'rotateY(180deg)' }}
          aria-hidden={!flipped}
        >
          <p className="eyebrow" style={{ color: `var(--color-${l.id}-ink)` }}>{result.blended ? 'Your top two are a close blend' : 'Your top love language'}</p>
          <div className="mt-4 flex items-center gap-4">
            <span className="vt-blob grid size-16 shrink-0 place-items-center rounded-full text-[var(--color-plum)]" style={{ background: l.color }}>
              <LangIcon id={l.id} size={30} />
            </span>
            <h2 className="font-display text-h2 leading-tight">{l.name}</h2>
          </div>
          <p className="mt-4 font-display text-xl italic" style={{ color: `var(--color-${l.id}-ink)` }}>{l.tagline}</p>
          <p className="mt-3 leading-relaxed text-[var(--muted)]">{l.summary}</p>
          <p className="mt-5 text-sm">
            Runner-up: <a className="link font-semibold" href={u(`/${r.slug}/`)}>{r.name}</a> ({result.overall[r.id]})
          </p>
        </div>
      </m.div>
    </div>
  );
}

export function GivingReceiving({ result }: { result: Result }) {
  const reduce = useReducedMotion();
  return (
    <div>
      <div className="flex flex-wrap gap-4 text-sm text-[var(--muted)]">
        <span className="flex items-center gap-2"><span className="inline-block h-2.5 w-6 rounded-full bg-[var(--ink)]" /> How you like to receive</span>
        <span className="flex items-center gap-2"><span className="inline-block h-2.5 w-6 rounded-full border-2 border-[var(--ink)]" /> How you tend to give</span>
      </div>
      <ul className="mt-6 grid gap-5 sm:grid-cols-5">
        {result.ranking.map((id, i) => {
          const l = LANGUAGES[id];
          return (
            <li key={id} className="flex items-end gap-4 sm:flex-col sm:items-center">
              <div className="flex h-24 items-end gap-1.5 sm:h-40" aria-hidden="true">
                {(['receiving', 'giving'] as const).map((k) => (
                  <m.div
                    key={k}
                    className="w-5 rounded-t-lg sm:w-7"
                    style={{ height: `${Math.max(4, result[k][id])}%`, originY: 1, background: k === 'receiving' ? l.color : 'transparent', border: `2.5px solid ${l.color}` }}
                    initial={reduce ? { opacity: 0 } : { scaleY: 0 }}
                    animate={{ scaleY: 1, opacity: 1 }}
                    transition={{ duration: 0.8, delay: 1.2 + i * 0.08 + (k === 'giving' ? 0.1 : 0), ease: EXPO }}
                  />
                ))}
              </div>
              <div className="text-sm sm:text-center">
                <p className="font-medium">{l.short}</p>
                <p className="text-[var(--muted)] tabular-nums">
                  <span className="sr-only">{l.name}: receiving </span>{result.receiving[id]}<span aria-hidden="true"> / </span><span className="sr-only">, giving </span>{result.giving[id]}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
