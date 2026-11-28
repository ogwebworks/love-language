/**
 * GSAP + ScrollTrigger scroll storytelling. Loaded lazily by site.ts, never
 * under prefers-reduced-motion. Pinning uses CSS `position: sticky` inside a
 * tall wrapper whose height is reserved by CSS from first paint (see
 * ScrollStory/LanguageCards), so GSAP only scrubs transforms — zero CLS.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export function init(lenis: Lenis) {
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  const mm = gsap.matchMedia();

  /* ---- "How it works" pinned story ---- */
  document.querySelectorAll<HTMLElement>('[data-scroll-story]').forEach((root) => {
    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
      const steps = gsap.utils.toArray<HTMLElement>('[data-step]', root);
      const line = root.querySelector<HTMLElement>('[data-progress]');
      const dots = gsap.utils.toArray<HTMLElement>('[data-dot]', root);
      gsap.set(steps, { autoAlpha: 0.12, y: 48, filter: 'blur(6px)' });
      gsap.set(dots, { scale: 0.6, backgroundColor: 'var(--line)' });
      if (line) gsap.set(line, { scaleX: 0, transformOrigin: 'left center' });

      const tl = gsap.timeline({
        defaults: { ease: 'expo.out' },
        scrollTrigger: { trigger: root, start: 'top 64px', end: 'bottom bottom', scrub: 0.6 },
      });
      steps.forEach((step, i) => {
        const at = i * 1;
        tl.to(step, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.6 }, at);
        if (dots[i]) tl.to(dots[i], { scale: 1, backgroundColor: dots[i].dataset.color ?? '#FF6B5B', duration: 0.3 }, at);
        if (line && i < steps.length - 1) tl.to(line, { scaleX: (i + 1) / (steps.length - 1), ease: 'none', duration: 1 }, at + 0.2);
      });
      tl.to({}, { duration: 0.4 }); // hold the final state briefly before unpinning
    });
  });

  /* ---- "The 5 languages" horizontal scroll driven by vertical scroll ---- */
  document.querySelectorAll<HTMLElement>('[data-hscroll]').forEach((root) => {
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const track = root.querySelector<HTMLElement>('[data-track]');
      if (!track) return;
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
      gsap.to(track, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: { trigger: root, start: 'top 64px', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
      });
    });
  });

  /* ---- Parallax fallback where CSS scroll-driven animations aren't supported ---- */
  if (!CSS.supports('animation-timeline: view()')) {
    gsap.utils.toArray<HTMLElement>('.parallax img').forEach((img) => {
      gsap.fromTo(img, { y: -40, scale: 1.08 }, {
        y: 40, scale: 1.08, ease: 'none',
        scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });
  }

  // Fonts/images can change layout after init.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}
