/**
 * The paper plane: a note folded from the letter paper that flies down the
 * whole home page as you scroll, from the hero to the closing "Find your mix",
 * and leaves a dotted trail on the page behind it.
 *
 * - Its route is a function of scroll position, so scrolling back flies it
 *   back up the same line. It hugs the side margins and crosses quickly.
 * - It eases after the scroll, bobs gently while you rest, banks into turns,
 *   and settles beside the closing heading at the end.
 * - One tiny canvas (not full screen) moves with a transform; the trail is a
 *   page-height SVG behind the content.
 *
 * Only runs with motion allowed and WebGL available (home-motion.ts decides).
 */
import * as THREE from 'three';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** letter paper: faint rules, a few lines of handwriting and a small heart */
function paperTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fdfaff';
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(155,120,210,0.32)';
  g.lineWidth = 2;
  for (let y = 40; y < 512; y += 38) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.fillStyle = 'rgba(90,42,130,0.55)';
  g.font = '600 30px "Dancing Script", cursive';
  ['you make the ordinary', 'days feel special', 'thank you for the', 'tea this morning', 'love, always'].forEach((t, i) => {
    g.fillText(t, 70 + (i % 2) * 24, 72 + i * 76);
  });
  // a small blush heart near the nose
  g.fillStyle = '#e48ab4';
  g.save();
  g.translate(440, 256);
  g.rotate(-Math.PI / 2);
  g.beginPath();
  g.moveTo(0, 10);
  g.bezierCurveTo(-22, -6, -12, -24, 0, -12);
  g.bezierCurveTo(12, -24, 22, -6, 0, 10);
  g.fill();
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** a classic dart: nose on +x, wings spread on z, keel below on -y */
function planeGeometry() {
  const L0 = -0.9, L1 = 1.2;
  const nose = [L1, 0, 0], top = [L0, 0, 0], keel = [L0, -0.3, 0];
  const tipL = [L0, 0.1, 0.78], tipR = [L0, 0.1, -0.78];
  const fold = [L0 + 0.05, -0.02, 0.06], foldR = [L0 + 0.05, -0.02, -0.06];
  const tris = [
    nose, tipL, fold, nose, fold, top,
    nose, top, foldR, nose, foldR, tipR,
    nose, keel, top, nose, top, keel,
  ];
  const pos: number[] = [], uv: number[] = [];
  tris.forEach((p, i) => {
    pos.push(...(p as [number, number, number]));
    const keelFace = i >= 12;
    const u = (p[0]! - L0) / (L1 - L0);
    uv.push(u, keelFace ? 0.5 + p[1]! * 0.9 : 0.5 + p[2]! * 0.6);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

export function startFlight(opts: { land: HTMLElement }) {
  const small = matchMedia('(max-width: 700px)').matches;
  const S = small ? 120 : 190; // canvas size, css px
  const canvas = document.createElement('canvas');
  canvas.className = 'flight';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = `position:fixed;left:0;top:0;width:${S}px;height:${S}px;pointer-events:none;z-index:40;will-change:transform;filter:drop-shadow(0 16px 12px rgb(59 28 88 / .2));opacity:0;transition:opacity .8s`;
  document.body.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(S, S, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 9);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9c8ff, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.9);
  sun.position.set(-2, 3, 5);
  scene.add(sun);
  const plane = new THREE.Mesh(
    planeGeometry(),
    new THREE.MeshStandardMaterial({ map: paperTexture(), side: THREE.DoubleSide, roughness: 0.92, flatShading: true }),
  );
  scene.add(plane);

  // the trail lives in page coordinates, behind the content
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'flight-trail');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<defs><mask id="trail-m" maskUnits="userSpaceOnUse"><path class="m" fill="none" stroke="#fff" stroke-width="8" pathLength="1" stroke-dasharray="1 1"/></mask></defs><path class="d" fill="none" stroke="#5a2a82" stroke-opacity=".38" stroke-width="2" stroke-linecap="round" stroke-dasharray="0.5 9" mask="url(#trail-m)"/>`;
  document.body.prepend(svg);
  const pathD = svg.querySelector<SVGPathElement>('.d')!;
  const pathM = svg.querySelector<SVGPathElement>('.m')!;

  let vw = 0, vh = 0, sEnd = 1, landX = 0, landY = 0;
  let samples: { s: number; x: number; y: number; len: number }[] = [];

  /** the route: page position of the plane for a scroll position s */
  const route = (s: number) => {
    s = clamp(s, 0, sEnd);
    const p = s / sEnd;
    const y = s + vh * (small ? 0.43 + 0.12 * p : 0.3 + 0.25 * p);
    const wave = Math.sin((y / (vh * 1.7)) * Math.PI * 2 + 0.9);
    const amp = small ? 0.38 : 0.43;
    const x = vw * (0.5 + amp * Math.sign(wave) * Math.pow(Math.abs(wave), 0.4));
    const w = smooth(clamp((s - (sEnd - vh * 0.9)) / (vh * 0.9)));
    return { x: mix(x, landX, w), y: mix(y, landY, w), w };
  };

  const layout = () => {
    vw = innerWidth;
    vh = innerHeight;
    const r = opts.land.getBoundingClientRect();
    const docH = document.documentElement.scrollHeight;
    // park beside the heading on wide screens, just above it on phones
    landX = small ? r.left + r.width * 0.78 : Math.min(vw - S * 0.45, r.right + S * 0.35);
    landY = r.top + scrollY + (small ? -S * 0.42 : r.height * 0.3);
    sEnd = Math.max(1, Math.min(docH - vh, landY - vh * 0.55));
    svg.setAttribute('width', String(vw));
    svg.setAttribute('height', String(docH));
    svg.setAttribute('viewBox', `0 0 ${vw} ${docH}`);
    samples = [];
    let len = 0;
    for (let s = 0; ; s = Math.min(sEnd, s + 24)) {
      const q = route(s);
      const prev = samples[samples.length - 1];
      if (prev) len += Math.hypot(q.x - prev.x, q.y - prev.y);
      samples.push({ s, x: q.x, y: q.y, len });
      if (s >= sEnd) break;
    }
    const d = samples.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('');
    pathD.setAttribute('d', d);
    pathM.setAttribute('d', d);
  };

  const lengthAt = (s: number) => {
    const total = samples[samples.length - 1]?.len || 1;
    const i = clamp(Math.floor((s / sEnd) * (samples.length - 1)), 0, samples.length - 2);
    const a = samples[i]!, b = samples[i + 1] ?? a;
    const f = b.s > a.s ? clamp((s - a.s) / (b.s - a.s)) : 0;
    return mix(a.len, b.len, f) / total;
  };

  layout();
  let raf = 0, sm = scrollY, heading = Math.PI / 2, bank = 0, lastDash = '';
  const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { layout(); loop(performance.now()); }); });
  ro.observe(document.body);

  const q = new THREE.Quaternion(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);

  const loop = (now: number) => {
    const t = now / 1000;
    sm += (scrollY - sm) * 0.1;
    const s = clamp(sm, 0, sEnd);
    const at = route(s);
    // heading follows the route's direction on the page (screen y points down)
    const a = route(s - 30), b = route(s + 30);
    let target = Math.atan2(b.y - a.y, b.x - a.x || 0.0001);
    target = mix(target, 0.12, at.w); // lands facing right
    let dh = target - heading;
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    heading += dh * 0.12;
    bank += (clamp(dh * 6, -0.8, 0.8) - bank) * 0.08;

    const rest = 1 - at.w * 0.8;
    const x = at.x + Math.cos(t * 1.1) * 4 * rest;
    const y = at.y - scrollY + Math.sin(t * 1.6) * 7 * rest;
    canvas.style.transform = `translate3d(${(x - S / 2).toFixed(1)}px, ${(y - S / 2).toFixed(1)}px, 0)`;

    // seen from above with a little of the keel showing, then yawed along the route
    qa.setFromAxisAngle(X, Math.PI / 2 - 0.55 + bank + Math.sin(t * 1.3) * 0.05 * rest);
    qb.setFromAxisAngle(Z, -heading);
    q.copy(qb).multiply(qa);
    plane.quaternion.copy(q);
    plane.scale.setScalar(small ? 1.05 : 1);
    renderer.render(scene, camera);

    const dash = (1 - lengthAt(s)).toFixed(4);
    if (dash !== lastDash) { lastDash = dash; pathM.style.strokeDashoffset = dash; }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  requestAnimationFrame(() => { canvas.style.opacity = '1'; });
}
