/**
 * Home page: smooth scrolling (Lenis) and the scroll-driven 3D stage.
 * The stage loads after first paint so the headline and question 1 are
 * never held up by WebGL. Scroll position maps to a camera shot:
 * 0 = hero, 1–5 = each language's step, 6 = pulled back and fading out.
 */
import Lenis from 'lenis';


const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stageEl = document.querySelector<HTMLElement>('[data-stage]');
const canvas = document.querySelector<HTMLCanvasElement>('[data-stage-canvas]');
const hero = document.querySelector<HTMLElement>('[data-stage-hero]');
const steps = [...document.querySelectorAll<HTMLElement>('[data-stage-step]')];
const exit = document.querySelector<HTMLElement>('[data-stage-exit]');
const sky = document.querySelector<HTMLElement>('[data-sky]');
const rail = document.querySelector<HTMLElement>('[data-rail]');
const railLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-rail-link]')];

let lenis: Lenis | null = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  const loop = (t: number) => { lenis!.raf(t); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  // in-page links keep working with smooth scroll
  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a || a.getAttribute('href') === '#') return;
    const el = document.querySelector(a.getAttribute('href')!);
    if (el) { e.preventDefault(); lenis!.scrollTo(el as HTMLElement, { offset: -72 }); }
  });
}

/** centre line of each anchor, in document coordinates */
let centres: number[] = [];
const measure = () => {
  const vh = innerHeight;
  const top = (el: Element) => el.getBoundingClientRect().top + scrollY;
  centres = [vh / 2];
  for (const s of steps) centres.push(top(s) + s.offsetHeight / 2);
  if (exit) centres.push(top(exit) + exit.offsetHeight);
};

const progress = () => {
  const c = scrollY + innerHeight / 2;
  if (c <= centres[0]!) return 0;
  for (let k = 0; k < centres.length - 1; k++) {
    const a = centres[k]!, b = centres[k + 1]!;
    if (c <= b) {
      const t = (c - a) / Math.max(1, b - a);
      // hold on each object for a while, then travel
      const held = Math.min(1, Math.max(0, (t - 0.2) / 0.6));
      return k + held;
    }
  }
  return centres.length - 1;
};

type Stage = ReturnType<typeof import('../lib/stage').createStage>;
let stage: Stage | null = null;

const update = () => {
  if (!centres.length) return;
  const p = progress();
  const last = centres.length - 1;
  // fade the stage out over the last leg
  const fade = Math.min(1, Math.max(0, p - (last - 1)));
  if (stageEl) stageEl.style.opacity = String(1 - fade);
  stage?.setProgress(p);
  stage?.setActive(fade < 1);
  const now = Math.round(p);
  steps.forEach((s, i) => s.toggleAttribute('data-active', now === i + 1));
  // one day, top to bottom: the sun and the rail follow the same number
  const day = Math.min(1, Math.max(0, (p - 1) / 4));
  // the sky pans from the high cobalt to the low sun over the whole page
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  sky?.style.setProperty('--day', String(Math.min(1, Math.max(0, scrollY / max))));
  rail?.style.setProperty('--day', String(day));
  rail?.classList.toggle('is-off', p < 0.5 || fade > 0.5);
  railLinks.forEach((a, i) => { if (now === i + 1) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
};

measure();
update();
addEventListener('resize', () => { measure(); update(); });
new ResizeObserver(() => { measure(); update(); }).observe(document.body);
if (lenis) lenis.on('scroll', update); else addEventListener('scroll', update, { passive: true });

async function boot() {
  if (!canvas || !stageEl || !hero) return;
  const { createStage, webglOK } = await import('../lib/stage');
  if (!webglOK()) return;
  stage = createStage(canvas, {
    base: root.dataset.base ?? '/',
    reduced,
    onModel: (n) => { if (n === 1) stageEl.classList.add('is-live'); },
  });
  update();
  if (!reduced && matchMedia('(pointer: fine)').matches) {
    addEventListener('pointermove', (e) => stage?.setPointer(e.clientX / innerWidth - 0.5, 0.5 - e.clientY / innerHeight), { passive: true });
  }
}

const start = () => ('requestIdleCallback' in window ? requestIdleCallback(() => boot(), { timeout: 1500 }) : setTimeout(boot, 300));
if (root.classList.contains('is-loading')) addEventListener('lll:loader-done', start, { once: true });
else if (document.readyState === 'complete') start();
else addEventListener('load', start, { once: true });
