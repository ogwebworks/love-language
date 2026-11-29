/**
 * Result report island (client-only; the page itself is noindex).
 * Sequence: cinematic intro (first view only) → archetype hero with the
 * generative Love Signature → scores → giving/receiving mirror → insights →
 * deep dives → 7-day plan → tips → share.
 */
import { AnimatePresence, LazyMotion, MotionConfig, domMax, m, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';
import { LANGUAGES } from '../data/languages';
import { archetype } from '../data/report';
import type { Result } from '../lib/scoring';
import { loadResult } from '../lib/api';
import { u } from '../lib/url';
import { ScoreBars, TopCard, LangIcon } from './ResultBars';
import LoveSignature from './LoveSignature';
import ShareCard from './ShareCard';
import EmailBox from './EmailBox';
import { DeepDives, Insights, Mirror, ReportIntro, Section, SelfRadar, WeekPlan } from './ReportSections';

const EXPO = [0.16, 1, 0.3, 1] as const;

function readId(): string | null {
  const q = new URLSearchParams(location.search).get('id');
  if (q) return q;
  const match = location.pathname.match(/^\/result\/([^/]+)\/?$/);
  return match ? decodeURIComponent(match[1]!) : null;
}

const NAV = [
  ['scores', 'Scores'], ['mirror', 'Give vs receive'], ['insights', 'Insights'], ['deep', 'Deep dive'], ['plan', '7-day plan'], ['tips', 'Tips'], ['share', 'Share'],
] as const;

export default function ResultView() {
  const reduce = useReducedMotion();
  const [state, setState] = useState<{ id: string; result: Result } | 'loading' | 'missing'>('loading');
  const [intro, setIntro] = useState(false);

  useEffect(() => {
    const id = readId();
    if (!id) return setState('missing');
    loadResult(id).then((r) => {
      if (!r) return setState('missing');
      setState({ id, result: r });
      let fresh = false;
      try {
        fresh = sessionStorage.getItem('lll-last-result') === id && !sessionStorage.getItem(`lll-intro-${id}`);
        sessionStorage.setItem(`lll-intro-${id}`, '1');
      } catch {}
      if (fresh && !matchMedia('(prefers-reduced-motion: reduce)').matches) setIntro(true);
    });
  }, []);
  const endIntro = useCallback(() => setIntro(false), []);

  if (state === 'loading') return <Skeleton />;
  if (state === 'missing')
    return (
      <div className="card mx-auto max-w-xl p-8 text-center">
        <h2 className="font-display text-h3">We couldn’t find that result</h2>
        <p className="mt-3 text-[var(--muted)]">The link may be mistyped or the result may have expired.</p>
        <a href={u('/test/')} className="btn btn-primary mt-6">Take the test</a>
      </div>
    );

  const { id, result } = state;
  const top = LANGUAGES[result.top];
  const runner = LANGUAGES[result.runnerUp];
  const arch = archetype(result.top, result.runnerUp);
  const stateless = id.startsWith('s-');
  const isOwn = (() => { try { return sessionStorage.getItem('lll-last-result') === id; } catch { return false; } })();

  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <AnimatePresence>{intro && <ReportIntro top={result.top} onDone={endIntro} />}</AnimatePresence>

        {/* ---------- Report hero ---------- */}
        <section className="report-hero glass relative overflow-hidden p-6 sm:p-10 lg:p-14" aria-labelledby="arch-h"
          style={{ ['--c1' as string]: top.color, ['--c2' as string]: runner.color }}>
          <div className="report-aurora" aria-hidden="true"><span /><span /></div>
          <div className="relative grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <m.p className="eyebrow" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: intro ? 3 : 0.1 }}>Your love style · just for fun</m.p>
              <h2 id="arch-h" className="display-xl mt-3 text-[clamp(2.9rem,1.4rem+5.4vw,6.6rem)]">
                {arch.name.split(' ').map((w, i) => (
                  <m.span key={i} className="mr-[0.25em] inline-block" initial={reduce ? false : { opacity: 0, y: '0.6em', rotateX: -70, filter: 'blur(10px)' }}
                    animate={{ opacity: 1, y: 0, rotateX: 0, filter: 'blur(0px)' }} transition={{ duration: 1, ease: EXPO, delay: (intro ? 3 : 0.2) + i * 0.1 }}>{w}</m.span>
                ))}
              </h2>
              <m.p className="mt-3 font-display text-2xl italic" style={{ color: `var(--color-${top.id}-ink)` }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: intro ? 3.5 : 0.6 }}>{arch.line}</m.p>
              <m.p className="mt-5 max-w-xl text-lead text-[var(--muted)]" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: intro ? 3.6 : 0.7, duration: 0.8, ease: EXPO }}>{arch.description}</m.p>
              <m.div className="mt-7 flex flex-wrap gap-3" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: intro ? 3.8 : 0.9, duration: 0.8, ease: EXPO }}>
                {[top, runner].map((L, i) => (
                  <a key={L.id} href={u(`/${L.slug}/`)} className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--bg)] py-1.5 pl-1.5 pr-4 text-sm font-semibold no-underline transition-transform hover:-translate-y-0.5" data-cursor-color={L.color}>
                    <span className="grid size-8 place-items-center rounded-full text-[var(--color-plum)]" style={{ background: L.color }}><LangIcon id={L.id} size={16} /></span>
                    {i === 0 ? 'Top' : 'Runner-up'}: {L.name} · {result.overall[L.id]}
                  </a>
                ))}
              </m.div>
              {result.blended && <p className="mt-4 text-sm text-[var(--muted)]"><strong className="text-[var(--ink)]">A close blend:</strong> your top two are within a few points — treat them as joint favorites.</p>}
            </div>
            <div className="relative text-[var(--ink)]">
              <div className="absolute inset-[6%] -z-10 rounded-full bg-[color-mix(in_oklab,var(--surface)_70%,transparent)] shadow-[0_40px_90px_-40px_rgb(43_27_61/0.45)] backdrop-blur-xl" aria-hidden="true" />
              {!intro && <LoveSignature result={result} />}
              {intro && <div className="aspect-square w-full" />}
            </div>
          </div>
        </section>

        {/* ---------- Sticky section nav ---------- */}
        <SectionNav />

        <div className="mt-6 space-y-24">
          <Section id="scores" eyebrow="All five" title="Your scores, ranked" intro="0–100. Most people score fairly high on several — that’s normal, and it’s why we show the whole mix.">
            <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
              <TopCard result={result} />
              <div className="card p-6 sm:p-8"><ScoreBars result={result} /></div>
            </div>
          </Section>

          <Section id="mirror" eyebrow="Give vs receive" title="How you give vs how you like to receive" intro="These often differ — and that difference is where a lot of “but I do so much for you!” moments come from.">
            <div className="grid items-start gap-8 lg:grid-cols-[1.4fr_1fr]">
              <Mirror result={result} />
              <SelfRadar result={result} />
            </div>
            <GivingNote result={result} />
          </Section>

          <Section id="insights" eyebrow="What it means" title="Personal insights">
            <Insights result={result} />
          </Section>

          <Section id="deep" eyebrow="Deep dive" title="Each language, for you" intro="What fills your cup and what drains it — in the order that matters most to you.">
            <DeepDives result={result} />
          </Section>

          <Section id="plan" eyebrow="Try this" title="Your 7-day love plan">
            <WeekPlan result={result} />
          </Section>

          <Section id="tips" eyebrow="Tips" title="For you, and for your partner">
            <div className="grid gap-8 md:grid-cols-2">
              <Tips title="3 tips for you" items={top.tipsForYou} color={top.color} />
              <Tips title="3 tips for your partner" items={top.tipsForPartner} color={top.color} />
            </div>
          </Section>

          <Section id="share" eyebrow="Share" title="Share it, or compare with your partner">
            <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
              <ShareCard id={id} result={result} stateless={stateless} />
              <div className="space-y-8">
                <div className="card p-6">
                  <p className="font-display text-xl">Go deeper</p>
                  <ul className="mt-3 space-y-2">
                    <li><a className="link" href={u(`/${top.slug}/`)}>The complete guide to {top.name}</a></li>
                    <li><a className="link" href={u('/science/')}>What the science says about love languages</a></li>
                    <li><a className="link" href={u('/couples/')}>How couples mode works</a></li>
                  </ul>
                  {!isOwn && <a href={u('/test/')} className="btn btn-primary mt-5">Take the test yourself</a>}
                </div>
                {isOwn && <EmailBox resultId={id} />}
              </div>
            </div>
          </Section>
        </div>

        <p className="mt-16 text-sm text-[var(--muted)]">
          Results are a conversation starter, not a diagnosis. “Love style” names are playful labels, not scientific types. Research suggests most people value all five ways of showing love — <a className="link" href={u('/science/')}>read why</a>.
        </p>
      </MotionConfig>
    </LazyMotion>
  );
}

function SectionNav() {
  const [active, setActive] = useState<string>('scores');
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
    }, { rootMargin: '-45% 0px -50% 0px' });
    NAV.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, []);
  return (
    <nav aria-label="Report sections" className="sticky top-[4.25rem] z-30 mt-8">
      <ul className="mx-auto flex w-max max-w-full gap-1 overflow-x-auto rounded-full border border-[var(--line)] bg-[color-mix(in_oklab,var(--surface)_85%,transparent)] p-1 shadow-[var(--shadow-card)] backdrop-blur-md [scrollbar-width:none]">
        {NAV.map(([id, label]) => (
          <li key={id} className="relative">
            {active === id && <m.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-[var(--color-plum)]" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
            <a href={`#${id}`} className={`relative block whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium no-underline transition-colors ${active === id ? 'text-[var(--color-cream)]' : 'text-[var(--muted)] hover:text-[var(--ink)]'}`}>{label}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function GivingNote({ result }: { result: Result }) {
  const topGive = [...result.ranking].sort((a, b) => result.giving[b] - result.giving[a])[0]!;
  const topRecv = [...result.ranking].sort((a, b) => result.receiving[b] - result.receiving[a])[0]!;
  const g = LANGUAGES[topGive], r = LANGUAGES[topRecv];
  return (
    <p className="mt-6 leading-relaxed text-[var(--muted)]">
      {topGive === topRecv
        ? <>You give love the way you like to receive it: through <strong className="text-[var(--ink)]">{g.name.toLowerCase()}</strong>. Just remember your partner might speak a different dialect.</>
        : <>You most often <strong className="text-[var(--ink)]">give</strong> love through {g.name.toLowerCase()}, but you most like to <strong className="text-[var(--ink)]">receive</strong> it through {r.name.toLowerCase()}. Telling your partner that difference out loud can prevent a lot of “but I do so much!” moments.</>}
    </p>
  );
}

function Tips({ title, items, color }: { title: string; items: string[]; color: string }) {
  return (
    <section className="card p-6 sm:p-8">
      <h2 className="font-display text-h3">{title}</h2>
      <ol className="mt-5 space-y-4">
        {items.map((t, i) => (
          <li key={i} className="flex gap-4">
            <span className="grid size-8 shrink-0 place-items-center rounded-full font-semibold text-[var(--color-plum)]" style={{ background: color }}>{i + 1}</span>
            <span className="leading-relaxed">{t}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Skeleton() {
  return (
    <div className="grid animate-pulse gap-8 lg:grid-cols-[1.1fr_1fr]" aria-busy="true" aria-label="Loading your result">
      <div className="h-72 rounded-[var(--radius-xl)] bg-[var(--line)]" />
      <div className="h-72 rounded-[var(--radius-xl)] bg-[var(--line)]" />
    </div>
  );
}
