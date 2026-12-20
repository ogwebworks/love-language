/**
 * Home page motion (runs only when html.motion-ok is set, i.e. no reduced
 * motion). Without it, or without JS, every section shows its final state
 * in normal flow.
 *
 * - Hero: the two headline lines drift apart as you scroll away.
 * - Band: two lines of handwriting slide against each other with scroll.
 * - Story: a pinned board that scrolling builds: bars fill, rows re-sort
 *   into rank, then a partner's bars join.
 * - Languages: a pinned row of arches that travels sideways; each name
 *   writes itself in as its arch arrives.
 * - Headings marked .write write themselves in when they come into view.
 */
import { inView, scroll } from 'motion';

const root = document.documentElement;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

function hero() {
  const el = document.querySelector<HTMLElement>('[data-hero]');
  if (!el) return;
  const lines = [...el.querySelectorAll<HTMLElement>('[data-hero-line]')];
  scroll((p: number) => {
    for (const l of lines) {
      const dir = Number(l.dataset.heroLine);
      l.style.translate = `${dir * p * 9}vw 0`;
      l.style.opacity = String(1 - p * 0.7);
    }
  }, { target: el, offset: ['start start', 'end start'] });
}

function band() {
  const el = document.querySelector<HTMLElement>('[data-band]');
  if (!el) return;
  const rows = [...el.querySelectorAll<HTMLElement>('[data-band-row]')];
  scroll((p: number) => {
    for (const r of rows) r.style.transform = `translate3d(${Number(r.dataset.bandRow) * (p - 0.5) * 38}vw, 0, 0)`;
  }, { target: el, offset: ['start end', 'end start'] });
}

function story() {
  const el = document.querySelector<HTMLElement>('[data-story]');
  if (!el) return;
  const rows = [...el.querySelectorAll<HTMLElement>('[data-row]')];
  const steps = [...el.querySelectorAll<HTMLElement>('[data-step]')];
  const title = el.querySelector<HTMLElement>('[data-board-title]');
  const key = el.querySelector<HTMLElement>('[data-board-key]');
  const fills = rows.map((r) => r.querySelector<HTMLElement>('[data-fill]')!);
  const fillsB = rows.map((r) => r.querySelector<HTMLElement>('[data-fill-b]')!);
  const vals = fills.map((f) => Number(getComputedStyle(f).getPropertyValue('--v')));
  const valsB = fillsB.map((f) => Number(getComputedStyle(f).getPropertyValue('--v')));
  const rank = rows.map((r) => Number(r.dataset.rank));
  let step = 0;
  let last = -1;

  el.dataset.ready = '';
  const measure = () => { step = rows.length > 1 ? rows[1]!.offsetTop - rows[0]!.offsetTop : 0; };
  measure();
  addEventListener('resize', measure);

  const draw = (p: number) => {
    // 1. the five bars fill, one after another
    const a = clamp(p / 0.3);
    // 2. rows slide into rank order
    const b = ease(clamp((p - 0.36) / 0.22));
    // 3. the partner's bars join
    const c = clamp((p - 0.68) / 0.22);
    rows.forEach((r, i) => {
      const fa = ease(clamp(a * 1.5 - i * 0.12));
      fills[i]!.style.transform = `scaleX(${vals[i]! * fa})`;
      r.style.transform = `translate3d(0, ${(rank[i]! - i) * step * b}px, 0)`;
      const fc = ease(clamp(c * 1.5 - rank[i]! * 0.12));
      fillsB[i]!.style.transform = `scaleX(${valsB[i]! * fc})`;
    });
    if (key) key.style.opacity = String(ease(c));
    const s = p < 0.34 ? 0 : p < 0.66 ? 1 : 2;
    if (s !== last) {
      last = s;
      steps.forEach((st, i) => st.classList.toggle('is-on', i === s));
      if (title) title.textContent = s === 2 ? 'You and your partner' : s === 1 ? 'Your result, ranked' : 'Your result';
    }
  };
  draw(0);
  scroll(draw, { target: el, offset: ['start start', 'end end'] });
}

function langs() {
  const el = document.querySelector<HTMLElement>('[data-langs]');
  const track = el?.querySelector<HTMLElement>('[data-track]');
  if (!el || !track) return;
  el.dataset.ready = '';
  const arches = [...track.querySelectorAll<HTMLElement>('[data-arch]')];
  const names = arches.map((a) => a.querySelector<HTMLElement>('[data-arch-name]')!);
  let travel = 0;
  const size = () => {
    travel = Math.max(0, track.scrollWidth - innerWidth);
    el.style.height = `${travel + innerHeight}px`;
  };
  size();
  addEventListener('resize', size);

  const draw = (p: number) => {
    track.style.transform = `translate3d(${-travel * p}px, 0, 0)`;
    const vw = innerWidth;
    arches.forEach((a, i) => {
      const left = a.offsetLeft - travel * p;
      // written in as the arch moves from the right edge towards the middle
      const r = ease(clamp((vw * 0.98 - left) / (vw * 0.45)));
      names[i]!.style.clipPath = `inset(-0.35em ${((1 - r) * 100).toFixed(1)}% -0.45em -0.2em)`;
    });
  };
  draw(0);
  scroll(draw, { target: el, offset: ['start start', 'end end'] });
}

function headings() {
  // The clip goes on an inner span: a fully clipped element never counts as in view.
  document.querySelectorAll<HTMLElement>('.write').forEach((h) => {
    const ink = document.createElement('span');
    ink.className = 'ink';
    ink.append(...h.childNodes);
    h.append(ink);
    h.dataset.write = '';
    inView(h, () => { h.classList.add('is-in'); }, { amount: 0.6 });
  });
}

if (root.classList.contains('motion-ok')) {
  hero();
  band();
  story();
  langs();
  headings();
}
