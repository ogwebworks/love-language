/**
 * Site-wide progressive enhancement. Tiny on first load; heavy motion libs
 * (Lenis, GSAP + ScrollTrigger) are imported lazily on idle, and never when
 * the user prefers reduced motion.
 */
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const idle = (fn: () => void) =>
  'requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 200);

/* ---------- Theme toggle ---------- */
function initTheme() {
  const root = document.documentElement;
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((btn) => {
    const sync = () => btn.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
    sync();
    btn.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      const apply = () => {
        root.dataset.theme = next;
        try { localStorage.setItem('lll-theme', next); } catch {}
        sync();
      };
      // Same-document view transition for a soft cross-fade, where supported.
      if (!reduce.matches && 'startViewTransition' in document) (document as any).startViewTransition(apply);
      else apply();
    });
  });
}

/* ---------- Magnetic hover (CTA) ---------- */
function initMagnetic() {
  if (reduce.matches || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    const strength = Number(el.dataset.magnetic) || 0.35;
    let raf = 0;
    el.style.transition = 'transform 300ms cubic-bezier(0.16,1,0.3,1)';
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) * strength;
      const y = (e.clientY - (r.top + r.height / 2)) * strength;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => (el.style.transform = `translate(${x}px, ${y}px)`));
    });
    el.addEventListener('pointerleave', () => {
      cancelAnimationFrame(raf);
      el.style.transform = '';
    });
  });
}

/* ---------- Count-up numbers ---------- */
function initCountUp() {
  const els = document.querySelectorAll<HTMLElement>('[data-count]');
  if (!els.length) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        io.unobserve(el);
        const target = Number(el.dataset.count);
        if (reduce.matches || !Number.isFinite(target)) continue; // final value is already in the HTML
        const dur = 1200;
        const t0 = performance.now();
        const fmt = new Intl.NumberFormat('en-US');
        const step = (t: number) => {
          const p = Math.min(1, (t - t0) / dur);
          const eased = 1 - Math.pow(2, -10 * p); // ease-out-expo
          el.textContent = fmt.format(Math.round(target * (p === 1 ? 1 : eased)));
          if (p < 1) requestAnimationFrame(step);
        };
        el.textContent = '0';
        requestAnimationFrame(step);
      }
    },
    { threshold: 0.6 },
  );
  els.forEach((el) => io.observe(el));
}

/* ---------- Smooth scroll + scroll storytelling (lazy) ---------- */
async function initMotion() {
  if (reduce.matches) return;
  const needsGsap = document.querySelector('[data-scroll-story], [data-hscroll], .parallax, [data-split], [data-wordmark], [data-manifesto]');
  const [{ default: Lenis }, gsapMod] = await Promise.all([
    import('lenis'),
    needsGsap ? import('./scroll-motion') : Promise.resolve(null),
  ]);
  const lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1, anchors: { offset: -80 } });
  (window as any).__lenis = lenis;
  if (gsapMod) gsapMod.init(lenis);
  else {
    const raf = (t: number) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
}

/* ---------- Scroll progress fallback (no CSS scroll timelines) ---------- */
function initProgress() {
  if (CSS.supports('animation-timeline: scroll()')) return;
  const bar = document.querySelector<HTMLElement>('.scroll-progress');
  if (!bar) return;
  let raf = 0;
  const update = () => {
    raf = 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty('--progress', String(max > 0 ? scrollY / max : 0));
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  update();
}

/* ---------- Hero / global pointer parallax variables ---------- */
function initPointerVars() {
  if (reduce.matches || !matchMedia('(hover: hover)').matches) return;
  const root = document.documentElement;
  let raf = 0, x = 0, y = 0;
  addEventListener('pointermove', (e) => {
    x = e.clientX / innerWidth - 0.5;
    y = e.clientY / innerHeight - 0.5;
    if (!raf) raf = requestAnimationFrame(() => {
      raf = 0;
      root.style.setProperty('--mx', x.toFixed(3));
      root.style.setProperty('--my', y.toFixed(3));
    });
  }, { passive: true });
}

/* ---------- "Decode" section labels: glyphs resolve into words (a nod to language) ---------- */
function initDecode() {
  if (reduce.matches) return;
  const GLYPHS = 'αβγδλμπσωΣΩ∆◊※∞≈§¶#%&*+=<>/\\|';
  const els = document.querySelectorAll<HTMLElement>('main .eyebrow, footer .eyebrow');
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target as HTMLElement;
      io.unobserve(el);
      if (el.children.length || el.closest('astro-island')) continue; // plain-text labels outside React islands only
      const final = el.textContent ?? '';
      el.setAttribute('aria-label', final);
      const t0 = performance.now();
      const dur = 700 + final.length * 18;
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / dur);
        const fixed = Math.floor(p * final.length);
        let out = '';
        for (let i = 0; i < final.length; i++) {
          const ch = final[i]!;
          out += i < fixed || ch === ' ' ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
        el.textContent = out;
        if (p < 1) requestAnimationFrame(step);
        else { el.textContent = final; el.removeAttribute('aria-label'); }
      };
      requestAnimationFrame(step);
    }
  }, { threshold: 1 });
  els.forEach((el) => io.observe(el));
}

/* ---------- Proximity type: headline letters gain weight as the cursor nears ---------- */
function initProximity() {
  if (reduce.matches || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.querySelectorAll<HTMLElement>('[data-proximity]').forEach((el) => {
    el.setAttribute('aria-label', (el.textContent ?? '').replace(/\s+/g, ' ').trim());
    const chars: HTMLElement[] = [];
    el.querySelectorAll<HTMLElement>('.w').forEach((w) => {
      if (w.closest('.hero-sub')) return; // keep the sub-line calm
      const text = w.textContent ?? '';
      w.textContent = '';
      for (const ch of text) {
        const s = document.createElement('span');
        s.className = 'px-ch';
        s.setAttribute('aria-hidden', 'true');
        s.textContent = ch;
        w.append(s);
        chars.push(s);
      }
    });
    let raf = 0, px = -9999, py = -9999;
    const paint = () => {
      raf = 0;
      for (const c of chars) {
        const r = c.getBoundingClientRect();
        const d = Math.hypot(r.left + r.width / 2 - px, r.top + r.height / 2 - py);
        const f = Math.max(0, 1 - d / 260);
        c.style.fontVariationSettings = `'wght' ${Math.round(420 + 480 * f * f)}`;
      }
    };
    addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
    document.addEventListener('pointerleave', () => { px = py = -9999; if (!raf) raf = requestAnimationFrame(paint); });
    paint();
  });
}

initTheme();
initProgress();
initDecode();
initProximity();
initPointerVars();
initMagnetic();
initCountUp();
const boot = () => {
  idle(initMotion);
  idle(() => import('./cursor').then((m) => m.initCursor()));
};
if (document.readyState === 'complete') boot();
else addEventListener('load', boot, { once: true });
