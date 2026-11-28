/**
 * Quiz island — one question per screen, keyboard accessible, autosaves to
 * sessionStorage, animated with Motion (slide + fade, spring button feedback).
 */
import { AnimatePresence, LazyMotion, MotionConfig, domAnimation, m, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ITEMS, SCALE, isComplete, type Answer, type Answers, type QuizItem } from '../lib/scoring';
import { joinPair, resultUrl, saveResult } from '../lib/api';
import { track } from '../lib/analytics';
import { u } from '../lib/url';

const STORE = 'lll-quiz-v1';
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
        <div className="quiz mx-auto w-full max-w-2xl">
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
            <span aria-live="polite">Question {index + 1} of {ITEMS.length}</span>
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
              className="h-full rounded-full bg-[linear-gradient(90deg,#FF6B5B,#E9B872,#E58FA6,#8FB39A,#B6A4E0)]"
              style={{ originX: 0, width: '100%' }}
              initial={false}
              animate={{ scaleX: Math.max(0.02, progress) }}
              transition={SPRING}
            />
          </div>

          {/* Question */}
          <div className="relative mt-6 min-h-[26rem] sm:mt-10 sm:min-h-[24rem]">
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
    </LazyMotion>
  );
}

function QuestionView({ item, value, onChoose, headingRef, index }: {
  item: QuizItem; value: Answer | undefined; onChoose: (a: Answer) => void; headingRef: React.RefObject<HTMLHeadingElement | null>; index: number;
}) {
  const hid = `q-${item.id}`;
  if (item.type === 'pair') {
    return (
      <fieldset aria-labelledby={hid}>
        <p className="eyebrow">This or that</p>
        <h2 id={hid} ref={headingRef} tabIndex={-1} className="mt-3 font-display text-h3 outline-none">{item.prompt}</h2>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {(['a', 'b'] as const).map((k) => (
            <ChoiceButton key={k} selected={value === k} onClick={() => onChoose(k)} label={k.toUpperCase()} large>
              {item[k].text}
            </ChoiceButton>
          ))}
        </div>
      </fieldset>
    );
  }
  return (
    <fieldset aria-labelledby={hid}>
      <p className="eyebrow">How much does this sound like you?</p>
      <h2 id={hid} ref={headingRef} tabIndex={-1} className="mt-3 font-display text-h3 outline-none">“{item.text}”</h2>
      <div className="mt-8 grid gap-2.5 sm:grid-cols-5" role="radiogroup" aria-labelledby={hid}>
        {SCALE.labels.map((label, i) => {
          const v = (i + 1) as Answer;
          return (
            <ChoiceButton key={label} selected={value === v} onClick={() => onChoose(v)} label={String(v)} role="radio">
              {label}
            </ChoiceButton>
          );
        })}
      </div>
      <span className="sr-only">Question {index + 1}</span>
    </fieldset>
  );
}

function ChoiceButton({ selected, onClick, label, children, large, role }: {
  selected: boolean; onClick: () => void; label: string; children: React.ReactNode; large?: boolean; role?: 'radio';
}) {
  return (
    <m.button
      type="button"
      role={role}
      aria-checked={role ? selected : undefined}
      aria-pressed={role ? undefined : selected}
      onClick={onClick}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.95 }}
      animate={selected ? { scale: [1, 1.04, 1] } : { scale: 1 }}
      transition={SPRING}
      className={[
        'group flex w-full items-center gap-3 rounded-2xl border-2 bg-[var(--surface)] text-left transition-colors duration-150',
        large ? 'min-h-24 p-5 text-lg' : 'min-h-14 p-3.5 sm:min-h-28 sm:flex-col sm:items-start sm:justify-between',
        selected ? 'border-[var(--color-coral)] bg-[var(--bg-alt)]' : 'border-[var(--line)] hover:border-[var(--ink)]',
      ].join(' ')}
    >
      <span
        aria-hidden="true"
        className={[
          'grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold transition-colors',
          selected ? 'bg-[var(--color-coral)] text-[var(--color-plum)]' : 'bg-[var(--bg-alt)] text-[var(--muted)]',
        ].join(' ')}
      >
        {label}
      </span>
      <span className={large ? '' : 'text-[0.95rem] font-medium'}>{children}</span>
    </m.button>
  );
}
