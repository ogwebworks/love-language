/**
 * Home page: smooth scrolling (Lenis), the cabinet and the chapter niches.
 * The 3D loads after first paint, so the headline and question 1 are never
 * held up by WebGL. On load the five lamps warm up one after another, left
 * to right. Picking a niche lights it and opens its card; hovering lights it
 * for a moment. Each chapter's niche lights as the chapter comes into view.
 */
import Lenis from 'lenis';

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.querySelector<HTMLCanvasElement>('[data-cabinet-canvas]');
const picks = [...document.querySelectorAll<HTMLButtonElement>('[data-pick]')];
const cards = [...document.querySelectorAll<HTMLElement>('[data-card]')];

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

type Handle = { setLit(v: number): void; setPointer(x: number, y: number): void };
const DIM = 0.32;
let picked = picks[0]?.dataset.pick ?? 'words';
let warm = false; // true once the opening sequence has finished
const cab = new Map<string, Handle>();

/** lamp level on the niche itself (CSS glow) and on the 3D lights */
const light = (btn: HTMLElement, v: number) => {
  btn.querySelector<HTMLElement>('.niche')?.style.setProperty('--lit', String(v));
  cab.get(btn.dataset.pick!)?.setLit(v);
};
const restAll = () => picks.forEach((b) => light(b, b.dataset.pick === picked ? 1 : DIM));

const pick = (id: string) => {
  picked = id;
  picks.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === id)));
  cards.forEach((c) => c.toggleAttribute('data-on', c.dataset.card === id));
  if (warm) restAll();
};
picks.forEach((b, i) => {
  b.addEventListener('click', () => pick(b.dataset.pick!));
  b.addEventListener('pointerenter', () => { if (warm) light(b, 1); });
  b.addEventListener('pointerleave', () => { if (warm) light(b, b.dataset.pick === picked ? 1 : DIM); });
  b.addEventListener('pointermove', (e) => {
    const r = b.getBoundingClientRect();
    cab.get(b.dataset.pick!)?.setPointer((e.clientX - r.left) / r.width - 0.5, 0.5 - (e.clientY - r.top) / r.height);
  });
  b.addEventListener('pointerleave', () => cab.get(b.dataset.pick!)?.setPointer(0, 0));
  // arrow keys move along the shelf
  b.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = picks[(i + d + picks.length) % picks.length]!;
    n.focus();
    pick(n.dataset.pick!);
  });
});

/** the lamps come on one by one, then settle on the picked niche */
const warmUp = () => {
  if (reduced) { warm = true; restAll(); return; }
  picks.forEach((b, i) => setTimeout(() => light(b, 1), 250 + i * 260));
  setTimeout(() => { warm = true; restAll(); }, 250 + picks.length * 260 + 700);
};

async function boot() {
  if (!canvas) return;
  const { createCabinet, webglOK } = await import('../lib/stage');
  if (!webglOK()) { warmUp(); return; }
  const stage = createCabinet(canvas, { base: root.dataset.base ?? '/', reduced });
  let shown = false;
  const ready = () => { if (!shown) { shown = true; canvas.classList.add('is-live'); } };
  for (const b of picks) {
    const el = b.querySelector<HTMLElement>('.niche')!;
    cab.set(b.dataset.pick!, stage.register(el, b.dataset.pick as never, { lit: 0, onReady: ready }));
  }
  warmUp();
  // chapter niches: lit while their chapter is on screen, turning as it passes
  for (const el of document.querySelectorAll<HTMLElement>('.chap-niche')) {
    const h = stage.register(el, el.dataset.slot as never, { lit: 0.15, scrollTurn: true, onReady: ready });
    new IntersectionObserver(([e]) => {
      const on = Boolean(e?.isIntersecting);
      h.setLit(on ? 1 : 0.15);
      el.style.setProperty('--lit', on ? '1' : '0.15');
    }, { threshold: 0.45 }).observe(el);
  }
  // nothing to draw once the visitor is well past the last chapter
  const last = document.querySelector('.chap:last-of-type');
  if (last) new IntersectionObserver(([e]) => stage.setActive(Boolean(e?.isIntersecting) || scrollY < (last as HTMLElement).offsetTop), { rootMargin: '50% 0px' }).observe(last);
}

const start = () => ('requestIdleCallback' in window ? requestIdleCallback(() => boot(), { timeout: 1200 }) : setTimeout(boot, 200));
if (root.classList.contains('is-loading')) addEventListener('lll:loader-done', start, { once: true });
else if (document.readyState === 'complete') start();
else addEventListener('load', start, { once: true });
