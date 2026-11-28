/**
 * Result page island (client-only; the page itself is noindex).
 */
import { LazyMotion, MotionConfig, domAnimation, m } from 'motion/react';
import { u } from '../lib/url';
import { useEffect, useState } from 'react';
import { LANGUAGES } from '../data/languages';
import type { Result } from '../lib/scoring';
import { loadResult } from '../lib/api';
import { ScoreBars, TopCard, GivingReceiving } from './ResultBars';
import ShareCard from './ShareCard';
import EmailBox from './EmailBox';

function readId(): string | null {
  const q = new URLSearchParams(location.search).get('id');
  if (q) return q;
  const m = location.pathname.match(/^\/result\/([^/]+)\/?$/);
  return m ? decodeURIComponent(m[1]!) : null;
}

export default function ResultView() {
  const [state, setState] = useState<{ id: string; result: Result } | 'loading' | 'missing'>('loading');

  useEffect(() => {
    const id = readId();
    if (!id) return setState('missing');
    loadResult(id).then((r) => setState(r ? { id, result: r } : 'missing'));
  }, []);

  if (state === 'loading') return <Skeleton />;
  if (state === 'missing')
    return (
      <div className="card mx-auto max-w-xl p-8 text-center">
        <h2 className="font-display text-h3">We couldn’t find that result</h2>
        <p className="mt-3 text-[var(--muted)]">The link may be mistyped or the result may have expired.</p>
        <a href={u("/test/")} className="btn btn-primary mt-6">Take the test</a>
      </div>
    );

  const { id, result } = state;
  const top = LANGUAGES[result.top];
  const stateless = id.startsWith('s-');
  const isOwn = (() => { try { return sessionStorage.getItem('lll-last-result') === id; } catch { return false; } })();

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
          <TopCard result={result} />
          <section className="card p-6 sm:p-8" aria-labelledby="scores-h">
            <h2 id="scores-h" className="font-display text-h3">All five scores</h2>
            <p className="mt-1 mb-6 text-sm text-[var(--muted)]">0–100. Most people score fairly high on several — that’s normal.</p>
            <ScoreBars result={result} />
          </section>
        </div>

        {result.blended && (
          <m.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }} className="mt-6 rounded-2xl bg-[var(--bg-alt)] p-4 text-[var(--muted)]">
            <strong className="text-[var(--ink)]">A close blend.</strong> Your top two languages are within a few points of each other, so treat them as joint favorites.
          </m.p>
        )}

        <section className="card mt-8 p-6 sm:p-8" aria-labelledby="gr-h">
          <h2 id="gr-h" className="font-display text-h3">Giving vs receiving</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">How you like to feel loved can differ from how you naturally show it.</p>
          <div className="mt-6"><GivingReceiving result={result} /></div>
          <GivingNote result={result} />
        </section>

        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <Tips title="3 tips for you" items={top.tipsForYou} color={top.color} />
          <Tips title="3 tips for your partner" items={top.tipsForPartner} color={top.color} />
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <ShareCard id={id} result={result} stateless={stateless} />
          <div className="space-y-8">
            <div className="card p-6">
              <p className="font-display text-xl">Go deeper</p>
              <ul className="mt-3 space-y-2">
                <li><a className="link" href={u(`/${top.slug}/`)}>The complete guide to {top.name}</a></li>
                <li><a className="link" href={u("/science/")}>What the science says about love languages</a></li>
                <li><a className="link" href={u("/couples/")}>How couples mode works</a></li>
              </ul>
              {!isOwn && <a href={u("/test/")} className="btn btn-primary mt-5">Take the test yourself</a>}
            </div>
            {isOwn && <EmailBox resultId={id} />}
          </div>
        </div>

        <p className="mt-10 text-sm text-[var(--muted)]">
          Results are a conversation starter, not a diagnosis. Research suggests most people value all five ways of showing love — <a className="link" href={u("/science/")}>read why</a>.
        </p>
      </MotionConfig>
    </LazyMotion>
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
