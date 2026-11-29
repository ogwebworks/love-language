/**
 * Quiz island — one question per screen, keyboard accessible, autosaves to
 * sessionStorage, animated with Motion (slide + fade, spring button feedback).
 */
import { AnimatePresence, LazyMotion, MotionConfig, domAnimation, m, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ITEMS, SCALE, isComplete, type Answer, type Answers, type QuizItem, type PairItem } from '../lib/scoring';
import { joinPair, resultUrl, saveResult } from '../lib/api';
import { track } from '../lib/analytics';
import { u } from '../lib/url';

const STORE = 'lll-quiz-v1';
const MILESTONES: Record<number, string> = {
  10: 'A third done — nice rhythm.',
  20: 'Two thirds there. Keep going!',
  29: 'Last one. Make it count ✨',
};
const BURST_COLORS = ['#FF5A4E', '#F2A93B', '#EE5F94', '#4FB283', '#9172F2'];
const SPRING = { type: 'spring', stiffness: 260, damping: 24 } as const;
const EXPO = [0.16, 1, 0.3, 1] as const;

interface Saved { answers: Answers; index: number }

function load(): Saved {
  try {
    const s = JSON.parse(sessionStorage.getItem(STORE) || 'null');
    if (s && typeof s === 'object' && s.answers) return { answers: s.answers, index: Math.min(Number(s.index) || 0, ITEMS.length - 1) };
  } catch {}
  return { answers: {}, index: 0 };
}

export default function Quiz() {
  const reduce = useReducedMotion();
  const [answers, setAnswers] = useState<Answers>({});
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const [hydrated, setHydrated] = useState(false);
  const [burst, setBurst] = useState<{ id: number; x: number; y: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const started = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const advanceTimer = useRef<number>(0);

  const params = useMemo(() => (typeof window === 'undefined' ? null : new URLSearchParams(location.search)), []);
  const pairId = params?.get('pair') ?? null;
  const statelessPartner = params?.get('a') ?? null;

  // Restore after hydration (keeps SSR markup identical to first client render).
  useEffect(() => {
    const s = load();
    setAnswers(s.answers);
    setIndex(s.index);
    started.current = Object.keys(s.answers).length > 0;
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try { sessionStorage.setItem(STORE, JSON.stringify({ answers, index })); } catch {}
  }, [answers, index, hydrated]);

  // Move focus to the new question for screen-reader + keyboard users.
  const firstFocus = useRef(true);
  useEffect(() => {
    if (!hydrated) return;
    if (firstFocus.current) { firstFocus.current = false; return; }
    headingRef.current?.focus({ preventScroll: true });
  }, [index, hydrated]);

  const item = ITEMS[index]!;
  const answered = Object.keys(answers).filter((k) => ITEMS.some((i) => i.id === k)).length;
  const progress = answered / ITEMS.length;
  useEffect(() => { document.documentElement.style.setProperty('--quiz-p', String(progress)); }, [progress]);

  const finish = useCallback(async (final: Answers) => {
    if (!isComplete(final)) return;
    setStatus('saving');
    try {
      const saved = await saveResult(final);
      track('test_complete', { top: saved.result.top });
      try { sessionStorage.removeItem(STORE); sessionStorage.setItem('lll-last-result', saved.id); } catch {}
      if (pairId && !saved.stateless) {
        try {
          await joinPair(pairId, saved.id);
          location.assign(u(`/couples/${pairId}/`));
          return;
        } catch { /* fall through to the personal result */ }
      }
      if (statelessPartner) {
        location.assign(u(`/couples/pair/?a=${encodeURIComponent(statelessPartner)}&b=${encodeURIComponent(saved.id)}`));
        return;
      }
      location.assign(u(resultUrl(saved)));
    } catch {
      setStatus('error');
    }
  }, [pairId, statelessPartner]);

  const choose = useCallback((value: Answer) => {
    if (!started.current) { started.current = true; track('test_start'); }
    const next = { ...answers, [item.id]: value };
    setAnswers(next);
    // celebratory burst from the chosen button + milestone toasts
    const btn = document.activeElement as HTMLElement | null;
    const r = btn?.closest('button')?.getBoundingClientRect();
    if (!reduce) setBurst({ id: Date.now(), x: r ? r.left + r.width / 2 : innerWidth / 2, y: r ? r.top + r.height / 2 : innerHeight / 2 });
    const n = Object.keys(next).length;
    const msg = MILESTONES[n];
    if (msg && !answers[item.id]) { setToast(msg); window.setTimeout(() => setToast(null), 2200); }
    window.clearTimeout(advanceTimer.current);
    advanceTimer.current = window.setTimeout(() => {
      if (index < ITEMS.length - 1) { setDir(1); setIndex(index + 1); }
      else finish(next);
    }, reduce ? 60 : 280);
  }, [answers, item, index, finish, reduce]);

  const back = useCallback(() => {
    if (index === 0) return;
    window.clearTimeout(advanceTimer.current);
    setDir(-1);
    setIndex(index - 1);
  }, [index]);

  // Keyboard shortcuts: 1–5 for ratings, A/B (or 1/2) for pairs, ← to go back.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || status === 'saving') return;
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); back(); return; }
      if (item.type === 'likert' && /^[1-5]$/.test(e.key)) { choose(Number(e.key) as Answer); return; }
      if (item.type === 'pair') {
        const k = e.key.toLowerCase();
        if (k === 'a' || k === '1') choose('a');
        if (k === 'b' || k === '2') choose('b');
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [item, choose, back, status]);

  const variants = {
    enter: (d: number) => (reduce ? { opacity: 0 } : { opacity: 0, x: d * 48, filter: 'blur(4px)' }),
    center: { opacity: 1, x: 0, filter: 'blur(0px)' },
    exit: (d: number) => (reduce ? { opacity: 0 } : { opacity: 0, x: d * -48, filter: 'blur(4px)' }),
  };

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <div className="quiz mx-auto w-full max-w-4xl">
          {/* Progress */}
          <div className="flex items-center justify-between gap-4 text-sm text-[var(--muted)]">
            <button
              type="button"
              onClick={back}
              disabled={index === 0}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-medium text-[var(--ink)] disabled:opacity-30"
            >
              <span aria-hidden="true">←</span> Back
            </button>
            <span aria-live="polite">Question {index + 1} of {ITEMS.length} · <span className="tabular-nums font-semibold text-[var(--ink)]">{Math.round(progress * 100)}%</span></span>
          </div>
          <div
            className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--line)]"
            role="progressbar"
            aria-label="Test progress"
            aria-valuemin={0}
            aria-valuemax={ITEMS.length}
            aria-valuenow={answered}
          >
            <m.div
              className="h-full rounded-full bg-[linear-gradient(90deg,#FF5A4E,#F2A93B,#EE5F94,#4FB283,#9172F2)]"
              style={{ originX: 0, width: '100%' }}
              initial={false}
              animate={{ scaleX: Math.max(0.02, progress) }}
              transition={SPRING}
            />
          </div>

          {/* Question */}
          <div className="relative mt-6 min-h-[24rem] sm:mt-10 sm:min-h-[21rem]">
            <AnimatePresence initial={false}>
              <m.span
                key={index}
                aria-hidden="true"
                className="ghost-num pointer-events-none absolute -top-10 right-0 select-none font-display leading-none"
                initial={{ opacity: 0, y: 40, rotate: -6 }}
                animate={{ opacity: 1, y: 0, rotate: 0 }}
                exit={{ opacity: 0, y: -40 }}
                transition={{ duration: 0.7, ease: EXPO }}
              >
                {String(index + 1).padStart(2, '0')}
              </m.span>
            </AnimatePresence>
            <AnimatePresence mode="wait" custom={dir} initial={false}>
              <m.div
                key={item.id}
                custom={dir}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: reduce ? 0.15 : 0.45, ease: EXPO }}
              >
                <QuestionView item={item} value={answers[item.id]} onChoose={choose} headingRef={headingRef} index={index} />
              </m.div>
            </AnimatePresence>
          </div>

          <div className="mt-6 min-h-6 text-center text-sm text-[var(--muted)]" aria-live="assertive">
            {status === 'saving' && 'Calculating your results…'}
            {status === 'error' && (
              <span>
                Something went wrong saving your result.{' '}
                <button type="button" className="link" onClick={() => finish(answers)}>Try again</button>
              </span>
            )}
          </div>
          <p className="mt-2 hidden text-center text-xs text-[var(--muted)] sm:block">
            Tip: use keys {item.type === 'likert' ? '1–5' : 'A / B'} to answer and ← to go back.
          </p>
        </div>
      </MotionConfig>
      {burst && <Burst key={burst.id} x={burst.x} y={burst.y} />}
      <AnimatePresence>
        {toast && (
          <m.div
            role="status"
            className="fixed bottom-8 left-1/2 z-[90] -translate-x-1/2 rounded-full bg-[var(--color-plum)] px-6 py-3 font-medium text-[var(--color-cream)] shadow-[var(--shadow-lift)]"
            initial={{ opacity: 0, y: 30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={SPRING}
          >
            {toast}
          </m.div>
        )}
      </AnimatePresence>
    </LazyMotion>
  );
}

/** Question text that reveals word by word. */
function Words({ text }: { text: string }) {
  const reduce = useReducedMotion();
  const words = text.split(' ');
  return (
    <>
      {words.map((w, i) => (
        <m.span key={i} className="inline-block whitespace-nowrap" style={{ marginRight: '0.24em' }}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: '0.5em', filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.55, delay: 0.05 + i * 0.035, ease: EXPO }}>
          {w}
        </m.span>
      ))}
    </>
  );
}

function QuestionView({ item, value, onChoose, headingRef, index }: {
  item: QuizItem; value: Answer | undefined; onChoose: (a: Answer) => void; headingRef: React.RefObject<HTMLHeadingElement | null>; index: number;
}) {
  const hid = `q-${item.id}`;
  const h2 = 'mt-3 max-w-3xl font-display text-[clamp(1.6rem,1.2rem+1.8vw,2.8rem)] leading-[1.12] tracking-[-0.02em] outline-none [overflow-wrap:anywhere]';
  if (item.type === 'pair') return <PairView item={item} value={value} onChoose={onChoose} headingRef={headingRef} hid={hid} h2={h2} />;
  return (
    <fieldset aria-labelledby={hid}>
      <p className="eyebrow">How much does this sound like you?</p>
      <h2 id={hid} ref={headingRef} tabIndex={-1} className={h2} aria-label={`“${item.text}”`}>
        <span aria-hidden="true"><Words text={`“${item.text}”`} /></span>
      </h2>
      <AgreeScale value={typeof value === 'number' ? value : undefined} onChoose={onChoose} labelledBy={hid} />
      <span className="sr-only">Question {index + 1}</span>
    </fieldset>
  );
}

/** Interactive 1–5 agreement scale: growing dots on a track that fills toward your answer. */
function AgreeScale({ value, onChoose, labelledBy }: { value: number | undefined; onChoose: (a: Answer) => void; labelledBy: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value ?? null;
  return (
    <div className="agree mx-auto mt-10 max-w-xl" role="radiogroup" aria-labelledby={labelledBy}>
      <AnimatePresence mode="wait" initial={false}>
        <m.p key={shown ?? 0} className="agree-now" aria-hidden="true" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
          {shown ? SCALE.labels[shown - 1] : 'Choose 1–5'}
        </m.p>
      </AnimatePresence>
      <div className="agree-row" onPointerLeave={() => setHover(null)}>
        <span className="agree-track" aria-hidden="true">
          <m.span className="agree-fill" style={{ transition: 'none' }} animate={{ width: `${((hover ?? value ?? 1) - 1) * 25}%` }} transition={SPRING} />
        </span>
        {SCALE.labels.map((label, i) => {
          const v = i + 1;
          return (
            <m.button key={label} type="button" role="radio" aria-checked={value === v} aria-label={`${v} — ${label}`}
              className="agree-dot" onClick={() => onChoose(v as Answer)} onPointerEnter={() => setHover(v)} onFocus={() => setHover(v)} onBlur={() => setHover(null)}
              initial={{ scale: 0, opacity: 0 }} animate={{ scale: value === v ? 1.12 : 1, opacity: 1 }} whileTap={{ scale: 0.9 }}
              transition={{ ...SPRING, delay: value === undefined ? 0.25 + i * 0.05 : 0 }}>
              {v}
            </m.button>
          );
        })}
      </div>
      <div className="agree-ends" aria-hidden="true"><span>{SCALE.labels[0]}</span><span>{SCALE.labels[4]}</span></div>
    </div>
  );
}

/** "This or that": two cards with a VS medallion; the chosen one pops, the other steps back. */
function PairView({ item, value, onChoose, headingRef, hid, h2 }: {
  item: PairItem; value: Answer | undefined; onChoose: (a: Answer) => void; headingRef: React.RefObject<HTMLHeadingElement | null>; hid: string; h2: string;
}) {
  const reduce = useReducedMotion();
  const tint = { a: '#FF5A4E', b: '#9172F2' } as const;
  return (
    <fieldset aria-labelledby={hid}>
      <p className="eyebrow">This or that</p>
      <h2 id={hid} ref={headingRef} tabIndex={-1} className={h2} aria-label={item.prompt}>
        <span aria-hidden="true"><Words text={item.prompt} /></span>
      </h2>
      <div className="relative mt-8 grid items-stretch gap-3 sm:grid-cols-[1fr_auto_1fr] sm:gap-4">
        {(['a', 'b'] as const).map((k, i) => {
          const picked = value === k;
          const other = value !== undefined && !picked;
          return (
            <div key={k} className={i === 1 ? 'sm:col-start-3' : ''}>
              <m.button type="button" aria-pressed={picked} onClick={() => onChoose(k)}
                className="pair-card group relative flex h-full min-h-32 w-full flex-col justify-between gap-4 overflow-hidden rounded-[1.5rem] border-2 p-5 text-left sm:min-h-44 sm:p-6"
                style={{ ['--t' as string]: tint[k], borderColor: picked ? tint[k] : 'var(--line)' }}
                initial={reduce ? { opacity: 0 } : { opacity: 0, x: i ? 60 : -60, rotate: i ? 3 : -3 }}
                animate={{ opacity: other ? 0.35 : 1, x: other ? (i ? 24 : -24) : 0, rotate: 0, scale: picked ? 1.03 : 1 }}
                whileHover={reduce ? undefined : { y: -6, rotate: i ? 1.2 : -1.2 }}
                whileTap={{ scale: 0.97 }}
                transition={{ ...SPRING, delay: value === undefined ? 0.2 + i * 0.08 : 0 }}>
                <span className="pair-glow" aria-hidden="true" />
                <span className="relative grid size-10 place-items-center rounded-full text-sm font-bold text-[var(--color-plum)]" style={{ background: tint[k] }}>{k.toUpperCase()}</span>
                <span className="relative text-[1.08rem] font-medium leading-snug [overflow-wrap:anywhere] sm:text-[1.15rem]">{item[k].text}</span>
              </m.button>
            </div>
          );
        })}
        <m.span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 z-10 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[var(--color-plum)] font-display text-sm italic text-[var(--color-cream)] shadow-[var(--shadow-lift)] sm:static sm:col-start-2 sm:row-start-1 sm:size-14 sm:translate-x-0 sm:translate-y-0 sm:self-center"
          initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ ...SPRING, delay: 0.35 }}>
          vs
        </m.span>
      </div>
    </fieldset>
  );
}

/** A small confetti-free "spark" burst: 14 dots in the five language colours. */
function Burst({ x, y }: { x: number; y: number }) {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[95]">
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
        const d = 50 + Math.random() * 60;
        const size = 5 + Math.random() * 7;
        return (
          <m.span
            key={i}
            className="absolute rounded-full"
            style={{ left: x, top: y, width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, background: BURST_COLORS[i % 5] }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d, opacity: 0, scale: 0.3 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          />
        );
      })}
    </div>
  );
}
