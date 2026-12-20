/**
 * Couples comparison view: overlapping radar chart + paired bars, shared
 * languages, biggest gaps and "3 things to try this week".
 * Data: KV pair (/couples/:pairId/) or stateless (?a=s-…&b=s-…).
 */
import { LazyMotion, MotionConfig, domAnimation, m, useReducedMotion } from 'motion/react';
import { u, absUrl } from '../lib/url';
import { useEffect, useState } from 'react';
import { LANGUAGES, LANGUAGE_IDS, type LanguageId } from '../data/languages';
import { compare, decodeResult, type Result } from '../lib/scoring';
import { loadPair, mySide } from '../lib/api';
import { LangIcon } from './ResultBars';

type State =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'waiting'; pairId: string; mine: boolean }
  | { kind: 'ready'; a: Result; b: Result; side: 'a' | 'b' | null };

const EXPO = [0.16, 1, 0.3, 1] as const;
const A_COLOR = '#F2473B';
const B_COLOR = '#6243AE';

export default function CouplesCompare() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const qa = q.get('a'), qb = q.get('b');
    if (qa && qb) {
      const a = decodeResult(qa), b = decodeResult(qb);
      setState(a && b ? { kind: 'ready', a, b, side: null } : { kind: 'missing' });
      return;
    }
    const match = location.pathname.match(/^\/couples\/([A-Za-z0-9]{8,16})\/?$/);
    if (!match) return setState({ kind: 'missing' });
    const pairId = match[1]!;
    loadPair(pairId).then((p) => {
      if (!p || !p.a) return setState({ kind: 'missing' });
      if (!p.b) return setState({ kind: 'waiting', pairId, mine: mySide(pairId) === 'a' });
      setState({ kind: 'ready', a: p.a, b: p.b, side: mySide(pairId) });
    });
  }, []);

  if (state.kind === 'loading') return <div className="h-96 animate-pulse rounded-[var(--radius-xl)] bg-[var(--line)]" aria-busy="true" aria-label="Loading comparison" />;
  if (state.kind === 'missing')
    return (
      <div className="card mx-auto max-w-xl p-8 text-center">
        <h2 className="font-display text-h3">This couples link isn’t available</h2>
        <p className="mt-3 text-[var(--muted)]">It may be mistyped or expired (links last 90 days). You can start a new one from your result page.</p>
        <a href={u("/test/")} className="btn btn-primary mt-6">Take the test</a>
      </div>
    );
  if (state.kind === 'waiting') return <Waiting pairId={state.pairId} mine={state.mine} />;

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <Ready a={state.a} b={state.b} side={state.side} />
      </MotionConfig>
    </LazyMotion>
  );
}

function Waiting({ pairId, mine }: { pairId: string; mine: boolean }) {
  const url = absUrl(`/couples/${pairId}/`);
  const [copied, setCopied] = useState(false);
  if (!mine)
    return (
      <div className="card mx-auto max-w-2xl p-8 text-center sm:p-12">
        <p className="eyebrow">You’ve been invited</p>
        <h2 className="mt-3 font-display text-h2">Your partner wants to compare love languages</h2>
        <p className="mx-auto mt-4 max-w-md text-[var(--muted)]">Take the free 3-minute test. When you finish, you’ll both see where you overlap and where you differ. No sign-up, no names.</p>
        <a href={u(`/test/?pair=${pairId}`)} className="btn btn-primary mt-8 !min-h-14 !px-8 text-lg">Start the test</a>
      </div>
    );
  return (
    <div className="card mx-auto max-w-2xl p-8 text-center sm:p-12">
      <p className="eyebrow">Waiting for your partner</p>
      <h2 className="mt-3 font-display text-h2">Your comparison will appear here</h2>
      <p className="mx-auto mt-4 max-w-md text-[var(--muted)]">Send this link to your partner. Once they finish the test, reload this page.</p>
      <div className="mx-auto mt-6 flex max-w-md gap-2">
        <label htmlFor="pair-url" className="sr-only">Couples link</label>
        <input id="pair-url" readOnly value={url} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 font-mono text-xs" />
        <button type="button" className="btn btn-primary" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); } catch {} }}>{copied ? 'Copied ✓' : 'Copy'}</button>
      </div>
    </div>
  );
}

function Ready({ a, b, side }: { a: Result; b: Result; side: 'a' | 'b' | null }) {
  const c = compare(a, b);
  const nameA = side === 'a' ? 'You' : side === 'b' ? 'Your partner' : 'Partner A';
  const nameB = side === 'b' ? 'You' : side === 'a' ? 'Your partner' : 'Partner B';
  const la = LANGUAGES[a.top], lb = LANGUAGES[b.top];
  const ideas = tryThisWeek(a, b, c.shared);
  const biggest = c.gaps.slice(0, 2).filter((g) => g.diff >= 10);

  return (
    <div>
      <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
        <section className="card p-6 sm:p-8" aria-labelledby="radar-h">
          <h2 id="radar-h" className="font-display text-h3">Your profiles, overlapped</h2>
          <Legend nameA={nameA} nameB={nameB} />
          <Radar a={a} b={b} nameA={nameA} nameB={nameB} />
        </section>
        <section className="card p-6 sm:p-8" aria-labelledby="bars-h">
          <h2 id="bars-h" className="font-display text-h3">Side by side</h2>
          <Legend nameA={nameA} nameB={nameB} />
          <PairBars a={a} b={b} />
        </section>
      </div>

      <div className="mt-8 grid gap-8 md:grid-cols-3">
        <section className="card p-6">
          <h2 className="font-sans font-bold text-xl">Top languages</h2>
          <p className="mt-3"><strong>{nameA}:</strong> <a className="link" href={u(`/${la.slug}/`)}>{la.name}</a></p>
          <p className="mt-1"><strong>{nameB}:</strong> <a className="link" href={u(`/${lb.slug}/`)}>{lb.name}</a></p>
        </section>
        <section className="card p-6">
          <h2 className="font-sans font-bold text-xl">Where you match</h2>
          {c.shared.length ? (
            <ul className="mt-3 space-y-2">{c.shared.map((l) => <li key={l} className="flex items-center gap-2"><Dot id={l} />{LANGUAGES[l].name}</li>)}</ul>
          ) : (
            <p className="mt-3 text-[var(--muted)]">No shared top-two language — which just means you’ll learn a lot from each other.</p>
          )}
        </section>
        <section className="card p-6">
          <h2 className="font-sans font-bold text-xl">Biggest gaps</h2>
          {biggest.length ? (
            <ul className="mt-3 space-y-2">
              {biggest.map((g) => (
                <li key={g.language} className="flex items-center gap-2"><Dot id={g.language} />{LANGUAGES[g.language].name} <span className="text-sm text-[var(--muted)]">({g.a} vs {g.b})</span></li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[var(--muted)]">Your profiles are remarkably similar — no gap bigger than 10 points.</p>
          )}
        </section>
      </div>

      <section className="mt-8 rounded-[var(--radius-xl)] bg-[var(--color-plum)] p-8 text-[var(--color-cream)] sm:p-10" aria-labelledby="try-h">
        <h2 id="try-h" className="font-display text-h2">3 things to try this week</h2>
        <ol className="mt-6 grid gap-6 md:grid-cols-3">
          {ideas.map((t, i) => (
            <li key={i} className="rounded-2xl bg-white/5 p-5">
              <span className="font-sans font-bold text-3xl text-[var(--color-gold)]">0{i + 1}</span>
              <p className="mt-2 leading-relaxed">{t}</p>
            </li>
          ))}
        </ol>
      </section>

      <p className="mt-8 text-sm text-[var(--muted)]">
        How each of you <em>gives</em> love lines up with how the other likes to <em>receive</em> it: {nameA} → {nameB}: {c.fit.aToB}/100, {nameB} → {nameA}: {c.fit.bToA}/100.
        This is a rough pattern match to talk about — not a compatibility score. <a className="link" href={u("/science/")}>Why we don’t grade couples</a>.
      </p>
    </div>
  );
}

function tryThisWeek(a: Result, b: Result, shared: LanguageId[]): string[] {
  const picks = [LANGUAGES[a.top].tryThisWeek[0]!, LANGUAGES[b.top].tryThisWeek[a.top === b.top ? 1 : 0]!];
  const third = shared.find((l) => l !== a.top && l !== b.top) ?? b.runnerUp;
  picks.push(LANGUAGES[third].tryThisWeek[2]!);
  return [...new Set(picks)].concat(LANGUAGES[a.runnerUp].tryThisWeek[1]!).slice(0, 3);
}

function Dot({ id }: { id: LanguageId }) {
  return <span className="grid size-6 place-items-center rounded-full" style={{ background: `var(--color-${id}-soft)`, color: `var(--color-${id}-ink)` }}><LangIcon id={id} size={14} /></span>;
}

function Legend({ nameA, nameB }: { nameA: string; nameB: string }) {
  return (
    <div className="mt-2 flex gap-5 text-sm text-[var(--muted)]">
      <span className="flex items-center gap-2"><span className="size-3 rounded-full" style={{ background: A_COLOR }} />{nameA}</span>
      <span className="flex items-center gap-2"><span className="size-3 rounded-full" style={{ background: B_COLOR }} />{nameB}</span>
    </div>
  );
}

function Radar({ a, b, nameA, nameB }: { a: Result; b: Result; nameA: string; nameB: string }) {
  const reduce = useReducedMotion();
  const size = 320, cx = size / 2, cy = size / 2, R = 120;
  const pt = (i: number, v: number) => {
    const ang = -Math.PI / 2 + (i / 5) * Math.PI * 2;
    return [cx + Math.cos(ang) * R * (v / 100), cy + Math.sin(ang) * R * (v / 100)] as const;
  };
  const poly = (r: Result) => LANGUAGE_IDS.map((l, i) => pt(i, r.overall[l]).join(',')).join(' ');
  return (
    <figure className="mt-4">
      <svg viewBox={`-40 -10 ${size + 80} ${size + 20}`} className="mx-auto w-full max-w-sm" role="img" aria-label={`Radar chart comparing ${nameA} and ${nameB} across five love languages`}>
        {[25, 50, 75, 100].map((r) => (
          <polygon key={r} points={LANGUAGE_IDS.map((_, i) => pt(i, r).join(',')).join(' ')} fill="none" stroke="var(--line)" />
        ))}
        {LANGUAGE_IDS.map((l, i) => {
          const [x, y] = pt(i, 100);
          const [lx, ly] = pt(i, 122);
          return (
            <g key={l}>
              <line x1={cx} y1={cy} x2={x} y2={y} stroke="var(--line)" />
              <text x={lx} y={ly} textAnchor={lx < cx - 5 ? 'end' : lx > cx + 5 ? 'start' : 'middle'} dominantBaseline="middle" fontSize="12" fill="currentColor">{LANGUAGES[l].short}</text>
            </g>
          );
        })}
        {([[a, A_COLOR], [b, B_COLOR]] as const).map(([r, col], k) => (
          <m.polygon
            key={k}
            points={poly(r)}
            fill={col}
            fillOpacity={0.22}
            stroke={col}
            strokeWidth={2.5}
            strokeLinejoin="round"
            style={{ transformOrigin: `${cx}px ${cy}px` }}
            initial={reduce ? { opacity: 0 } : { scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.2 + k * 0.25, ease: EXPO }}
          />
        ))}
      </svg>
      <figcaption className="sr-only">
        {LANGUAGE_IDS.map((l) => `${LANGUAGES[l].name}: ${nameA} ${a.overall[l]}, ${nameB} ${b.overall[l]}.`).join(' ')}
      </figcaption>
    </figure>
  );
}

function PairBars({ a, b }: { a: Result; b: Result }) {
  const reduce = useReducedMotion();
  return (
    <ul className="mt-6 space-y-5">
      {LANGUAGE_IDS.map((l, i) => (
        <li key={l}>
          <div className="flex items-center justify-between text-sm"><span className="flex items-center gap-2 font-medium"><Dot id={l} />{LANGUAGES[l].name}</span><span className="tabular-nums text-[var(--muted)]">{a.overall[l]} vs {b.overall[l]}</span></div>
          {([[a, A_COLOR], [b, B_COLOR]] as const).map(([r, col], k) => (
            <div key={k} className="mt-1.5 h-2 overflow-hidden bg-[var(--line)]" aria-hidden="true">
              <m.div className="h-full rounded-full" style={{ background: col, originX: 0 }} initial={reduce ? { opacity: 0, scaleX: r.overall[l] / 100 } : { scaleX: 0 }} animate={{ scaleX: Math.max(0.02, r.overall[l] / 100), opacity: 1 }} transition={{ duration: 0.8, delay: 0.2 + i * 0.1 + k * 0.05, ease: EXPO }} />
            </div>
          ))}
        </li>
      ))}
    </ul>
  );
}
