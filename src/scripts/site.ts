/**
 * Site-wide progressive enhancement: theme toggle and count-up numbers.
 * Deliberately small — the design does not depend on scroll effects.
 */
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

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






initTheme();
initCountUp();
