/**
 * GSAP + ScrollTrigger choreography. Loaded lazily by site.ts and never under
 * prefers-reduced-motion. Pinning uses CSS `position: sticky` inside tall
 * wrappers whose height is reserved from first paint, so GSAP only scrubs
 * transforms/opacity (zero CLS). Every effect is decorative: content is fully
 * readable before (and without) this file.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

const EXPO = 'expo.out';

export function init(lenis: Lenis) {
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  const mm = gsap.matchMedia();
  const q = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => gsap.utils.toArray<T>(sel, root as Element);

  /* ---- Split headings: words rise out of a mask ---- */
  q('[data-split]').forEach((el) => {
    if (el.dataset.splitDone) return;
    el.dataset.splitDone = '1';
    const words = (el.textContent ?? '').trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent?.trim() ?? '');
    el.innerHTML = words.map((w) => `<span class="split-w" aria-hidden="true"><span>${w}</span></span>`).join(' ');
    gsap.from(el.querySelectorAll('.split-w > span'), {
      yPercent: 115, rotate: 4, duration: 1.1, ease: EXPO, stagger: 0.06,
      scrollTrigger: { trigger: el, start: 'top 85%', once: true },
    });
  });

  /* ---- Hero: copy drifts up and fades, knot scales as you leave ---- */
  const hero = document.querySelector('[data-hero]');
  if (hero) {
    const tl = gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.4 } });
    tl.to('[data-hero-copy]', { y: -120, opacity: 0.15, ease: 'none' }, 0)
      .to('[data-hero-visual]', { y: 80, scale: 1.12, ease: 'none' }, 0);
  }

  /* ---- Marquee reacts to scroll velocity (speed + skew) ---- */
  const marquee = document.querySelector<HTMLElement>('[data-marquee]');
  if (marquee) {
    const tracks = q('.mq-track', marquee);
    const anims = tracks.flatMap((t) => t.getAnimations());
    const skew = gsap.quickTo(q('.mq-row', marquee), 'skewX', { duration: 0.6, ease: 'power3' });
    let boost = 1;
    ScrollTrigger.create({
      trigger: marquee, start: 'top bottom', end: 'bottom top',
      onUpdate: (self) => {
        const v = self.getVelocity();
        skew(gsap.utils.clamp(-12, 12, v / -180));
        boost = 1 + Math.min(6, Math.abs(v) / 250);
        anims.forEach((a) => (a.playbackRate = boost * (self.direction === -1 ? -1 : 1)));
      },
    });
    gsap.ticker.add(() => {
      if (boost > 1.01) {
        boost += (1 - boost) * 0.06;
        anims.forEach((a) => (a.playbackRate = Math.sign(a.playbackRate || 1) * boost));
      }
    });
  }

  /* ---- Manifesto: words light up as you read ---- */
  q('[data-manifesto]').forEach((root) => {
    const words = q('.mw', root);
    // muted → ink (both AA on the page background), so the text is always legible
    gsap.fromTo(words, { '--lit': 0 }, {
      '--lit': 1, ease: 'none', stagger: 0.12,
      scrollTrigger: { trigger: root, start: 'top 78%', end: 'bottom 55%', scrub: 0.5 },
    });
    q('.mw-hl', root).forEach((hl) => {
      gsap.fromTo(hl, { '--u': 0 }, { '--u': 1, ease: 'none', scrollTrigger: { trigger: hl, start: 'top 75%', end: 'top 50%', scrub: true } });
    });
  });

  /* ---- Stats pop in ---- */
  q('[data-count]').forEach((el, i) => {
    gsap.from(el, { y: 40, opacity: 0, scale: 0.8, duration: 1, delay: (i % 4) * 0.08, ease: EXPO, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });

  /* ---- "How it works": pinned story with phone ---- */
  q('[data-scroll-story]').forEach((root) => {
    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
      const steps = q('[data-step]', root);
      const dots = q('[data-dot]', root);
      const line = root.querySelector<HTMLElement>('[data-progress]');
      const phone = root.querySelector<HTMLElement>('[data-phone]');
      let active = -1;
      const setActive = (i: number) => {
        if (i === active) return;
        active = i;
        steps.forEach((s, k) => gsap.to(s, { opacity: k === i ? 1 : 0.28, x: k === i ? 0 : -8, duration: 0.5, ease: EXPO }));
        dots.forEach((d, k) => gsap.to(d, { scale: k === i ? 1.25 : 0.85, duration: 0.5, ease: 'back.out(3)' }));
        if (phone) phone.dataset.active = String(i);
      };
      setActive(0);
      if (line) gsap.set(line, { scaleY: 0 });
      const st = ScrollTrigger.create({
        trigger: root, start: 'top 64px', end: 'bottom bottom', scrub: 0.5,
        onUpdate: (self) => {
          setActive(Math.min(2, Math.floor(self.progress * 3)));
          if (line) gsap.set(line, { scaleY: self.progress });
        },
      });
      const tilt = phone
        ? gsap.fromTo(phone, { rotateY: -18, rotateX: 8, y: 40 }, {
            rotateY: 14, rotateX: -4, y: -20, ease: 'none',
            scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
          })
        : null;
      return () => { st.kill(); tilt?.scrollTrigger?.kill(); };
    });
  });

  /* ---- The 5 languages: horizontal track + colour morph + image depth ---- */
  q('[data-hscroll]').forEach((root) => {
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const track = root.querySelector<HTMLElement>('[data-track]');
      if (!track) return;
      const cards = q('[data-lang-card]', root);
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
      let current = '';
      const tween = gsap.to(track, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: root, start: 'top 64px', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true,
          onUpdate: () => {
            const mid = innerWidth / 2;
            let best = cards[0], bestD = Infinity;
            for (const c of cards) {
              const r = c.getBoundingClientRect();
              const d = Math.abs(r.left + r.width / 2 - mid);
              if (d < bestD) { bestD = d; best = c; }
            }
            const id = best?.dataset.langCard ?? '';
            if (id !== current) {
              current = id;
              (root as HTMLElement).style.backgroundColor = `var(--color-${id}-soft)`;
              cards.forEach((c) => c.classList.toggle('is-active', c === best));
            }
          },
        },
      });
      // inner image parallax relative to the moving track
      cards.forEach((c) => {
        const img = c.querySelector('img');
        if (img) gsap.fromTo(img, { xPercent: -8, scale: 1.18 }, {
          xPercent: 8, scale: 1.18, ease: 'none',
          scrollTrigger: { trigger: c, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
        });
      });
      return () => { (root as HTMLElement).style.backgroundColor = ''; };
    });
  });

  /* ---- Clip-path image reveal + floating radar that draws itself ---- */
  q('[data-clip-reveal]').forEach((el) => {
    gsap.fromTo(el, { clipPath: 'inset(16% 12% 16% 12% round 24px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 24px)', ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 90%', end: 'top 35%', scrub: 0.6 },
    });
    const img = el.querySelector('img');
    if (img) gsap.fromTo(img, { scale: 1.35 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
  });
  q('[data-float-card]').forEach((card) => {
    gsap.from(card, { y: 80, opacity: 0, rotate: 6, duration: 1.2, ease: EXPO, scrollTrigger: { trigger: card, start: 'top 95%', once: true } });
    gsap.fromTo(card.querySelectorAll('.draw'), { strokeDashoffset: 1, fillOpacity: 0 }, {
      strokeDashoffset: 0, fillOpacity: 0.22, duration: 1.6, stagger: 0.3, ease: 'power2.inOut',
      scrollTrigger: { trigger: card, start: 'top 90%', once: true },
    });
  });

  /* ---- Generic reveals for cards marked .reveal-gsap ---- */
  q('.faq details').forEach((d, i) => {
    gsap.from(d, { y: 30, opacity: 0, duration: 0.9, delay: i * 0.05, ease: EXPO, scrollTrigger: { trigger: d, start: 'top 95%', once: true } });
  });

  /* ---- Footer wordmark rises letter by letter ---- */
  q('[data-wordmark]').forEach((el) => {
    const text = el.textContent ?? '';
    const cols = ['#FF6B5B', '#E9B872', '#E58FA6', '#8FB39A', '#B6A4E0'];
    el.classList.add('is-split');
    el.innerHTML = [...text].map((ch, i) => `<span class="wm-ch" style="color:${cols[Math.floor((i / text.length) * 5)]}">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
    gsap.from(el.querySelectorAll('.wm-ch'), {
      yPercent: 100, opacity: 0, ease: 'none', stagger: 0.04,
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom 95%', scrub: 0.6 },
    });
  });

  /* ---- Parallax fallback where CSS scroll-driven animations aren't supported ---- */
  if (!CSS.supports('animation-timeline: view()')) {
    q('.parallax img').forEach((img) => {
      gsap.fromTo(img, { y: -40, scale: 1.08 }, {
        y: 40, scale: 1.08, ease: 'none',
        scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });
  }

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}
