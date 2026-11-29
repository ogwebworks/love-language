/**
 * Minimal "ink" cursor: one dot with mix-blend-mode: difference (it inverts
 * whatever is underneath), squash-and-stretch along the direction of travel,
 * grows over links, tucks away over buttons (they react magnetically
 * instead), and shows a small label pill for [data-cursor="…"].
 * Fine pointers only. Reduced motion: no stretch, no lag.
 */
export function initCursor() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  const dot = document.createElement('div');
  dot.className = 'ink-cursor';
  dot.setAttribute('aria-hidden', 'true');
  const pill = document.createElement('div');
  pill.className = 'ink-label';
  pill.setAttribute('aria-hidden', 'true');
  document.body.append(dot, pill);
  root.classList.add('has-ink');

  let mx = -100, my = -100, x = -100, y = -100, vx = 0, vy = 0;
  let scale = 1, targetScale = 1;
  let raf = 0;

  const wake = () => { if (!raf) raf = requestAnimationFrame(loop); };

  addEventListener('pointermove', (e) => {
    mx = e.clientX; my = e.clientY;
    if (!root.classList.contains('ink-on')) { x = mx; y = my; root.classList.add('ink-on'); }
    wake();
  }, { passive: true });
  document.addEventListener('pointerleave', () => root.classList.remove('ink-on'));
  addEventListener('pointerdown', () => { targetScale *= 0.7; wake(); });
  addEventListener('pointerup', () => { update(document.elementFromPoint(mx, my) as HTMLElement | null); });

  function update(t: HTMLElement | null) {
    const labelled = t?.closest<HTMLElement>('[data-cursor]');
    const button = t?.closest('.btn, button, [role="button"], summary, label');
    const link = t?.closest('a, input[type="radio"], input[type="checkbox"]');
    const text = t?.closest('input[type="text"], input[type="email"], textarea, input:not([type])');
    targetScale = text ? 0 : button ? 0.35 : link ? 3.2 : 1;
    const label = labelled?.dataset.cursor ?? '';
    pill.textContent = label;
    root.classList.toggle('ink-labelled', !!label);
    wake();
  }
  document.addEventListener('pointerover', (e) => update(e.target as HTMLElement));

  function loop() {
    raf = 0;
    const k = reduce ? 1 : 0.22;
    const nx = x + (mx - x) * k, ny = y + (my - y) * k;
    vx = nx - x; vy = ny - y; x = nx; y = ny;
    scale += (targetScale - scale) * (reduce ? 1 : 0.18);
    const speed = Math.min(Math.hypot(vx, vy), 40);
    const stretch = reduce ? 0 : speed / 60; // 0 … 0.66
    const angle = Math.atan2(vy, vx);
    dot.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${angle}rad) scale(${scale * (1 + stretch)}, ${scale * (1 - stretch * 0.45)})`;
    pill.style.transform = `translate3d(${mx + 18}px, ${my + 18}px, 0)`;
    if (Math.abs(mx - x) + Math.abs(my - y) > 0.1 || Math.abs(targetScale - scale) > 0.01) wake();
  }
}
