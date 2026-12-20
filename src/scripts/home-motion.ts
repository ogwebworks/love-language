/**
 * Home page motion (runs only when html.motion-ok is set, i.e. no reduced
 * motion). Without it, or without JS, every section shows its final state
 * in normal flow.
 *
 * - Smooth scrolling (Lenis) for wheel and trackpad; touch stays native.
 * - Letter: the 3D sealed envelope (envelope-3d.ts, loaded lazily when
 *   WebGL works) rides in the hero, then opens as you scroll.
 * - Hero: the two headline lines drift apart as you scroll away.
 * - Story: a pinned board that scrolling builds: bars fill, rows re-sort
 *   into rank, then a partner's bars join.
 * - Headings marked .write write themselves in when they come into view.
 * - The closing fan of keepsake prints deals out when it comes into view.
 * - A paper plane (flight.ts, lazy, WebGL only) flies down the whole page
 *   with the scroll and lands beside the closing heading.
 */
import Lenis from 'lenis';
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

async function letter(lenis?: Lenis) {
  const q = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel);
  const scene = q('[data-scene]'), host = q('[data-gl]'), slot = q('[data-env-slot]');
  const pin = q('[data-pin]'), sheet = q('[data-sheet]'), section = q('[data-letter]');
  if (!scene || !host || !slot || !pin || !sheet || !section) return;
  const probe = document.createElement('canvas');
  const ctx = probe.getContext('webgl2') ?? probe.getContext('webgl');
  if (!ctx || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
  ctx.getExtension('WEBGL_lose_context')?.loseContext();
  root.classList.add('gl-try');
  try {
    // the envelope's handwriting is drawn into textures, so the fonts must be ready
    await Promise.all([document.fonts.load('700 100px "Dancing Script"'), document.fonts.load('600 20px Figtree')]);
    // the keepsake photos come from the static polaroids (already sized and path-correct)
    const photos = [...section.querySelectorAll<HTMLElement>('[data-snap]')].map((f) => ({
      src: f.querySelector('img')?.src ?? '',
      label: f.dataset.label ?? '',
      ink: f.dataset.ink ?? '#5a2a82',
    })).filter((p) => p.src);
    const { startEnvelope } = await import('./envelope-3d');
    startEnvelope({ scene, host, slot, pin, sheet, section, photos, go: lenis ? (y) => lenis.scrollTo(y, { duration: 1.6 }) : undefined });
  } catch (err) {
    console.warn('3D letter unavailable', err);
    root.classList.remove('gl-try');
  }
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

function fan() {
  const el = document.querySelector<HTMLElement>('[data-fan]');
  if (el) inView(el, () => { el.classList.add('is-open'); }, { amount: 0.5 });
}

async function flight() {
  const land = document.querySelector<HTMLElement>('[data-land]');
  if (!land || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') ?? probe.getContext('webgl'))) return;
  try {
    await document.fonts.load('600 30px "Dancing Script"');
    const { startFlight } = await import('./flight');
    startFlight({ land });
  } catch (err) {
    console.warn('paper plane unavailable', err);
  }
}

if (root.classList.contains('motion-ok')) {
  const lenis = new Lenis({ autoRaf: true, anchors: true });
  letter(lenis);
  hero();
  story();
  headings();
  fan();
  flight();
}
