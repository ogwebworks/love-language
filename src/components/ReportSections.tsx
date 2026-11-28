/**
 * Building blocks of the result report (all Motion-animated, reduced-motion safe).
 */
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { LANGUAGES, LANGUAGE_IDS, type LanguageId } from '../data/languages';
import { FILLS, DAYS } from '../data/report';
import { insights, weekPlan, type Insight } from '../lib/report';
import type { Result } from '../lib/scoring';
import { LangIcon } from './ResultBars';
import { u } from '../lib/url';

const EXPO = [0.16, 1, 0.3, 1] as const;
const SPRING = { type: 'spring', stiffness: 260, damping: 24 } as const;
const COLORS = LANGUAGE_IDS.map((l) => LANGUAGES[l].color);

/* ------------------------------------------------------------------ */
/* Cinematic intro: five orbs orbit, then merge into your top colour  */
/* ------------------------------------------------------------------ */
export function ReportIntro({ top, onDone }: { top: LanguageId; onDone: () => void }) {
  const [phase, setPhase] = useState(0);
  const lines = ['Reading your 30 answers…', 'Weighing giving against receiving…', 'Drawing your Love Signature…'];
  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 900);
    const t2 = setTimeout(() => setPhase(2), 1800);
    const t3 = setTimeout(onDone, 2900);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [onDone]);
  return (
    <m.div
      className="fixed inset-0 z-[110] grid place-items-center bg-[var(--color-plum)] text-[var(--color-cream)]"
      initial={{ opacity: 1 }}
      exit={{ clipPath: 'circle(0% at 50% 45%)', transition: { duration: 0.9, ease: [0.83, 0, 0.17, 1] } }}
      style={{ clipPath: 'circle(150% at 50% 45%)' }}
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center">
        <div className="relative size-48">
          {COLORS.map((c, i) => (
            <m.span
              key={c}
              className="absolute left-1/2 top-1/2 size-14 rounded-full mix-blend-screen blur-[2px]"
              style={{ background: c, marginLeft: -28, marginTop: -28 }}
              animate={phase < 2
                ? { x: [Math.cos((i / 5) * 6.283) * 60, Math.cos((i / 5) * 6.283 + 3.14) * 60, Math.cos((i / 5) * 6.283) * 60], y: [Math.sin((i / 5) * 6.283) * 60, Math.sin((i / 5) * 6.283 + 3.14) * 60, Math.sin((i / 5) * 6.283) * 60], scale: [1, 1.2, 1] }
                : { x: 0, y: 0, scale: 2.4, background: LANGUAGES[top].color }}
              transition={phase < 2 ? { duration: 1.8, repeat: Infinity, ease: 'easeInOut', delay: i * 0.05 } : { duration: 0.8, ease: EXPO }}
            />
          ))}
        </div>
        <AnimatePresence mode="wait">
          <m.p key={phase} className="mt-12 font-display text-2xl" initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.45, ease: EXPO }}>
            {lines[phase]}
          </m.p>
        </AnimatePresence>
        <button type="button" onClick={onDone} className="mt-8 text-sm text-[var(--color-plum-300)] underline underline-offset-4">Skip</button>
      </div>
    </m.div>
  );
}

/* ------------------------------------------------------------------ */
/* Section wrapper with reveal + anchor                               */
/* ------------------------------------------------------------------ */
export function Section({ id, eyebrow, title, intro, children, className = '' }: { id: string; eyebrow: string; title: string; intro?: string; children: React.ReactNode; className?: string }) {
  return (
    <m.section
      id={id}
      aria-labelledby={`${id}-h`}
      className={`scroll-mt-24 ${className}`}
      initial={{ opacity: 0, y: 48 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.9, ease: EXPO }}
    >
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={`${id}-h`} className="mt-2 text-h2">{title}</h2>
      {intro && <p className="mt-3 max-w-2xl text-[var(--muted)]">{intro}</p>}
      <div className="mt-8">{children}</div>
    </m.section>
  );
}

/* ------------------------------------------------------------------ */
/* Giving ↔ receiving mirror (diverging bars)                         */
/* ------------------------------------------------------------------ */
export function Mirror({ result }: { result: Result }) {
  const reduce = useReducedMotion();
  return (
    <div className="card p-6 sm:p-8">
      <div className="mb-5 grid grid-cols-[1fr_auto_1fr] text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
        <span className="text-right">← You give</span><span className="w-28 sm:w-36" /><span>You receive →</span>
      </div>
      <m.ul className="space-y-4" initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.3 }}>
        {result.ranking.map((l, i) => (
          <li key={l} className="grid grid-cols-[1fr_auto_1fr] items-center gap-0">
            <div className="flex justify-end">
              <div className="h-7 w-full overflow-hidden rounded-l-full bg-[var(--line)]/40">
                <m.div className="ml-auto flex h-full items-center justify-start rounded-l-full pl-2 text-[11px] font-semibold text-[var(--color-plum)]"
                  style={{ background: `repeating-linear-gradient(-45deg, ${LANGUAGES[l].color}, ${LANGUAGES[l].color} 6px, ${LANGUAGES[l].soft} 6px, ${LANGUAGES[l].soft} 9px)`, width: `${Math.max(6, result.giving[l])}%`, originX: 1 }}
                  variants={{ hidden: reduce ? { opacity: 0 } : { scaleX: 0 }, show: { scaleX: 1, opacity: 1 } }}
                  transition={{ duration: 1, delay: i * 0.08, ease: EXPO }}>
                  {result.giving[l]}
                </m.div>
              </div>
            </div>
            <div className="flex w-28 items-center justify-center gap-1.5 px-2 text-center text-xs font-semibold sm:w-36 sm:text-sm">
              <span className="grid size-6 shrink-0 place-items-center rounded-full" style={{ background: `var(--color-${l}-soft)`, color: `var(--color-${l}-ink)` }}><LangIcon id={l} size={13} /></span>
              <span className="truncate">{LANGUAGES[l].short}</span>
            </div>
            <div className="h-7 overflow-hidden rounded-r-full bg-[var(--line)]/40">
              <m.div className="flex h-full items-center justify-end rounded-r-full pr-2 text-[11px] font-semibold text-[var(--color-plum)]"
                style={{ background: LANGUAGES[l].color, width: `${Math.max(6, result.receiving[l])}%`, originX: 0 }}
                variants={{ hidden: reduce ? { opacity: 0 } : { scaleX: 0 }, show: { scaleX: 1, opacity: 1 } }}
                transition={{ duration: 1, delay: i * 0.08 + 0.1, ease: EXPO }}>
                {result.receiving[l]}
              </m.div>
            </div>
          </li>
        ))}
      </m.ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Personal radar: receiving (filled) vs giving (outline)             */
/* ------------------------------------------------------------------ */
export function SelfRadar({ result }: { result: Result }) {
  const reduce = useReducedMotion();
  const S = 300, c = S / 2, R = 110;
  const pt = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
    return [c + Math.cos(a) * R * (v / 100), c + Math.sin(a) * R * (v / 100)] as const;
  };
  const poly = (k: 'receiving' | 'giving') => LANGUAGE_IDS.map((l, i) => pt(i, result[k][l]).join(',')).join(' ');
  return (
    <div className="card flex flex-col items-center p-6 sm:p-8">
      <m.svg viewBox={`-50 -20 ${S + 100} ${S + 40}`} className="w-full max-w-sm" role="img" aria-label="Radar chart of your receiving and giving scores" initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.3 }}>
        {[25, 50, 75, 100].map((r) => (
          <polygon key={r} points={LANGUAGE_IDS.map((_, i) => pt(i, r).join(',')).join(' ')} fill="none" stroke="var(--line)" />
        ))}
        {LANGUAGE_IDS.map((l, i) => {
          const [x, y] = pt(i, 100); const [lx, ly] = pt(i, 124);
          return (
            <g key={l}>
              <line x1={c} y1={c} x2={x} y2={y} stroke="var(--line)" />
              <text x={lx} y={ly} fontSize="12" fill="currentColor" textAnchor={lx < c - 5 ? 'end' : lx > c + 5 ? 'start' : 'middle'} dominantBaseline="middle">{LANGUAGES[l].short}</text>
            </g>
          );
        })}
        <m.polygon points={poly('receiving')} fill="#FF6B5B" fillOpacity={0.25} stroke="#FF6B5B" strokeWidth={2.5} strokeLinejoin="round"
          style={{ transformOrigin: `${c}px ${c}px` }} variants={{ hidden: reduce ? { opacity: 0 } : { scale: 0, opacity: 0 }, show: { scale: 1, opacity: 1 } }} transition={{ duration: 1, ease: EXPO }} />
        <m.polygon points={poly('giving')} fill="none" stroke="var(--ink)" strokeWidth={2} strokeDasharray="6 5" strokeLinejoin="round"
          variants={{ hidden: reduce ? { opacity: 0 } : { pathLength: 0, opacity: 0 }, show: { pathLength: 1, opacity: 1 } }} transition={{ duration: 1.4, delay: 0.4, ease: EXPO }} />
        {LANGUAGE_IDS.map((l, i) => {
          const [x, y] = pt(i, result.receiving[l]);
          return <m.circle key={l} cx={x} cy={y} r={5} fill={LANGUAGES[l].color} stroke="var(--surface)" strokeWidth={2} variants={{ hidden: { scale: 0 }, show: { scale: 1 } }} transition={{ ...SPRING, delay: 0.6 + i * 0.07 }} />;
        })}
      </m.svg>
      <div className="mt-2 flex gap-5 text-sm text-[var(--muted)]">
        <span className="flex items-center gap-2"><span className="h-2.5 w-6 rounded-full bg-[#FF6B5B]" /> Receive</span>
        <span className="flex items-center gap-2"><span className="h-0 w-6 border-t-2 border-dashed border-[var(--ink)]" /> Give</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Insight cards                                                      */
/* ------------------------------------------------------------------ */
function insightCopy(i: Insight): { title: string; body: string } {
  const L = LANGUAGES[i.language];
  const n = L.name.toLowerCase();
  switch (i.kind) {
    case 'fills': return { title: `Your love tank fills fastest with ${n}`, body: `This is the most efficient way for someone to make you feel cared for (receiving score ${i.value}). If you only ask for one thing, ask for this.` };
    case 'gift': return { title: `Your natural gift is ${n}`, body: `It’s how you instinctively show love (giving score ${i.value}). People around you probably already feel it — even if you don’t notice you’re doing it.` };
    case 'blindspot': return { title: `Possible blind spot: ${n}`, body: `You give a lot more ${n} than you need back (+${i.value}). Your partner may be getting plenty of it — while missing the thing they most want. Worth asking.` };
    case 'unspoken': return { title: `Unspoken need: ${n}`, body: `You want ${n} much more than you give it (+${i.value}). If people don’t see you doing it, they may not guess you need it — say it out loud.` };
    case 'balanced': return { title: 'You give what you want to get', body: 'Your giving and receiving patterns line up closely. Lovely — just remember your partner’s pattern may not match yours.' };
    case 'quiet': return { title: `Quietest for you: ${n}`, body: `This matters least to you (${i.value}/100) — but it may be someone else’s favorite. Don’t take it off the menu entirely.` };
  }
}

export function Insights({ result }: { result: Result }) {
  const list = insights(result);
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {list.map((ins, i) => {
        const L = LANGUAGES[ins.language];
        const { title, body } = insightCopy(ins);
        return (
          <m.article key={ins.kind} className="card group relative overflow-hidden p-6"
            initial={{ opacity: 0, y: 40, rotate: i % 2 ? 1.5 : -1.5 }} whileInView={{ opacity: 1, y: 0, rotate: 0 }} viewport={{ once: true, amount: 0.3 }}
            transition={{ ...SPRING, delay: i * 0.08 }} whileHover={{ y: -4 }} data-cursor-color={L.color}>
            <span className="absolute -right-10 -top-10 size-36 rounded-full opacity-40 blur-2xl transition-opacity group-hover:opacity-70" style={{ background: L.color }} aria-hidden="true" />
            <span className="relative grid size-11 place-items-center rounded-2xl" style={{ background: `var(--color-${L.id}-soft)`, color: `var(--color-${L.id}-ink)` }}><LangIcon id={L.id} size={22} /></span>
            <h3 className="relative mt-4 font-display text-xl leading-snug">{title}</h3>
            <p className="relative mt-2 leading-relaxed text-[var(--muted)]">{body}</p>
          </m.article>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Deep dives per language (ranked accordion)                         */
/* ------------------------------------------------------------------ */
export function DeepDives({ result }: { result: Result }) {
  const [open, setOpen] = useState<LanguageId | null>(result.top);
  return (
    <ul className="space-y-3">
      {result.ranking.map((l, i) => {
        const L = LANGUAGES[l];
        const isOpen = open === l;
        return (
          <li key={l} className="card overflow-hidden">
            <button type="button" aria-expanded={isOpen} aria-controls={`dd-${l}`} onClick={() => setOpen(isOpen ? null : l)}
              className="flex w-full items-center gap-4 p-5 text-left">
              <span className="w-6 font-display text-lg text-[var(--muted)]">{i + 1}</span>
              <span className="grid size-10 shrink-0 place-items-center rounded-full" style={{ background: `var(--color-${l}-soft)`, color: `var(--color-${l}-ink)` }}><LangIcon id={l} size={20} /></span>
              <span className="flex-1">
                <span className="block font-display text-lg">{L.name}</span>
                <span className="mt-1 block h-1.5 max-w-60 rounded-full bg-[var(--line)]"><span className="block h-full rounded-full" style={{ width: `${result.overall[l]}%`, background: L.color }} /></span>
              </span>
              <span className="tabular-nums font-semibold">{result.overall[l]}</span>
              <m.span animate={{ rotate: isOpen ? 45 : 0 }} transition={SPRING} className="grid size-8 place-items-center rounded-full border border-[var(--line)]" aria-hidden="true">+</m.span>
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <m.div id={`dd-${l}`} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.5, ease: EXPO }} className="overflow-hidden">
                  <div className="grid gap-6 border-t border-[var(--line)] p-5 sm:grid-cols-2">
                    <div>
                      <p className="eyebrow" style={{ color: `var(--color-${l}-ink)` }}>Fills your cup</p>
                      <ul className="mt-3 space-y-2">{FILLS[l].fills.map((f) => <li key={f} className="flex gap-2"><span style={{ color: L.color }}>●</span>{f}</li>)}</ul>
                    </div>
                    <div>
                      <p className="eyebrow">Drains it</p>
                      <ul className="mt-3 space-y-2">{FILLS[l].drains.map((f) => <li key={f} className="flex gap-2 text-[var(--muted)]"><span aria-hidden="true">○</span>{f}</li>)}</ul>
                    </div>
                    <p className="text-sm sm:col-span-2">
                      Receiving {result.receiving[l]} · Giving {result.giving[l]} · <a className="link" href={u(`/${L.slug}/`)}>Read the full guide to {L.name}</a>
                    </p>
                  </div>
                </m.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* 7-day "balanced diet" plan                                         */
/* ------------------------------------------------------------------ */
export function WeekPlan({ result }: { result: Result }) {
  const plan = weekPlan(result);
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-4 [scrollbar-width:thin]">
      <ol className="flex snap-x snap-mandatory gap-4" style={{ minWidth: 'max-content' }}>
        {plan.map((l, i) => {
          const L = LANGUAGES[l];
          return (
            <m.li key={i} className="relative flex w-56 shrink-0 snap-start flex-col overflow-hidden rounded-[var(--radius-card)] p-5 text-[var(--color-plum)]"
              style={{ background: `linear-gradient(160deg, ${L.color}, ${L.soft})` }}
              initial={{ opacity: 0, x: 60 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ ...SPRING, delay: i * 0.06 }}
              whileHover={{ y: -6, rotate: i % 2 ? 1 : -1 }}>
              <span className="font-display text-4xl opacity-80">{DAYS[i]}</span>
              <span className="mt-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.1em]"><LangIcon id={l} size={14} />{L.short}</span>
              <p className="mt-4 text-[0.95rem] leading-snug">{FILLS[l].dayIdea}</p>
            </m.li>
          );
        })}
      </ol>
      <p className="mt-3 text-sm text-[var(--muted)]">Like a balanced diet: more of what you love most, but every language at least once. Inspired by the research — <a className="link" href={u('/science/')}>see why</a>.</p>
    </div>
  );
}
