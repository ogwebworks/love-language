/**
 * Custom cursor: a dot, a lagging ring that reacts to what's underneath
 * (links grow, [data-cursor="Label"] shows a label, text inputs hide it), and a
 * glowing five-color ribbon trail drawn on one canvas. Fine pointers only.
 * Under reduced motion the ring follows instantly and the trail is off.
 */
const COLORS = ['#FF6B5B', '#E9B872', '#E58FA6', '#8FB39A', '#B6A4E0'];

export function initCursor() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  root.classList.add('has-cursor');

  const ring = document.createElement('div');
  ring.className = 'cursor-ring';
  ring.setAttribute('aria-hidden', 'true');
  ring.innerHTML = '<span class="cursor-label"></span>';
  const dot = document.createElement('div');
  dot.className = 'cursor-dot';
  dot.setAttribute('aria-hidden', 'true');
  document.body.append(ring, dot);
  const label = ring.firstElementChild as HTMLElement;

  let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
  let visible = false;

  /* ---- trail ---- */
  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  const pts: { x: number; y: number; t: number }[] = [];
  if (!reduce) {
    canvas = document.createElement('canvas');
    canvas.className = 'cursor-trail';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.append(canvas);
    ctx = canvas.getContext('2d');
    const size = () => {
      const dpr = Math.min(devicePixelRatio, 2);
      canvas!.width = innerWidth * dpr;
      canvas!.height = innerHeight * dpr;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    addEventListener('resize', size);
  }

  addEventListener('pointermove', (e) => {
    mx = e.clientX; my = e.clientY;
    if (!visible) { visible = true; root.classList.add('cursor-visible'); rx = mx; ry = my; }
    pts.push({ x: mx, y: my, t: performance.now() });
    wake();
  }, { passive: true });
  document.addEventListener('pointerleave', () => { visible = false; root.classList.remove('cursor-visible'); });
  addEventListener('pointerdown', () => root.classList.add('cursor-down'));
  addEventListener('pointerup', () => root.classList.remove('cursor-down'));

  /* ---- hover states ---- */
  document.addEventListener('pointerover', (e) => {
    const t = e.target as HTMLElement;
    const labelled = t.closest<HTMLElement>('[data-cursor]');
    const interactive = t.closest('a, button, [role="button"], label, summary, input[type="radio"], input[type="checkbox"]');
    const text = t.closest('input[type="text"], input[type="email"], textarea, input:not([type])');
    root.classList.toggle('cursor-hover', !!interactive && !labelled);
    root.classList.toggle('cursor-label-on', !!labelled);
    root.classList.toggle('cursor-text', !!text);
    label.textContent = labelled?.dataset.cursor ?? '';
    const tint = t.closest<HTMLElement>('[data-cursor-color]')?.dataset.cursorColor;
    ring.style.setProperty('--cursor-c', tint ?? '');
  });

  /* ---- loop (sleeps when idle) ---- */
  let raf = 0;
  let hue = 0;
  function wake() { if (!raf) raf = requestAnimationFrame(loop); }
  function loop(now: number) {
    raf = 0;
    const k = reduce ? 1 : 0.18;
    rx += (mx - rx) * k; ry += (my - ry) * k;
    dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    let busy = Math.abs(mx - rx) + Math.abs(my - ry) > 0.3;

    if (ctx && canvas) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      while (pts.length && now - pts[0]!.t > 420) pts.shift();
      if (pts.length > 2) {
        busy = true;
        hue += 0.004;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalCompositeOperation = root.dataset.theme === 'dark' ? 'lighter' : 'multiply';
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1]!, b = pts[i]!;
          const life = 1 - (now - b.t) / 420;
          const color = COLORS[Math.floor((i / pts.length) * 5 + hue * 5) % 5]!;
          ctx.strokeStyle = color;
          ctx.globalAlpha = Math.max(0, life) * 0.55;
          ctx.lineWidth = 2 + life * 10;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
    if (busy) wake();
  }
}
