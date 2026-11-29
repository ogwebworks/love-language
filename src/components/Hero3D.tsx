/**
 * Hero3D — the "heart knot": five glossy, glass-like ribbons (one per love
 * language) braided around a heart-shaped path. Scroll untwists it into five
 * separate ribbons; the pointer tilts it slightly.
 *
 * Geometry is procedural (0 KB model download). Positions/normals are written
 * into pre-allocated buffers, so untwisting costs no allocations per frame.
 *
 * Perf: DPR capped at 1.5, render loop paused when off-screen or tab hidden,
 * MeshTransmissionMaterial uses three's shared transmission pass
 * The glass refracts a tiny theme-aware gradient texture (no extra render
 * passes); the visible canvas stays transparent. "Bloom" is a
 * static CSS glow behind the canvas (no post-processing pass).
 */
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, MeshTransmissionMaterial } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

const COLORS = ['#FF6B5B', '#E9B872', '#E58FA6', '#8FB39A', '#B6A4E0'];
// Pastel tints keep the glass luminous rather than dark.
const TINTS = COLORS.map((c) => '#' + new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.35).getHexString());
const SEG = 260; // samples along each ribbon
const RAD = 14; // cross-section samples
const WRAPS = 3; // how many times ribbons braid around the heart path
const BRAID_R = 0.17;
const WIDTH = 0.13;
const THICK = 0.05;

/* ---------- curves ---------- */
// A smooth, closed heart path (no cusps → no pinching where ribbons meet).
const HEART = new THREE.CatmullRomCurve3(
  [
    [0, 0.5, 0.18], [0.2, 0.64, 0.12], [0.42, 0.85, 0.02], [0.78, 0.86, -0.12], [1.06, 0.5, -0.05], [0.98, 0.02, 0.12],
    [0.62, -0.42, 0.08], [0.22, -0.82, -0.1], [0, -1.0, 0], [-0.22, -0.82, 0.1], [-0.62, -0.42, -0.08],
    [-0.98, 0.02, -0.12], [-1.06, 0.5, 0.05], [-0.78, 0.86, 0.12], [-0.42, 0.85, -0.02], [-0.2, 0.64, -0.1],
  ].map(([x, y, z]) => new THREE.Vector3(x, y! + 0.08, z)),
  true,
  'centripetal',
);
const Z = new THREE.Vector3(0, 0, 1);
const _p = new THREE.Vector3(), _t = new THREE.Vector3(), _n = new THREE.Vector3(), _b = new THREE.Vector3();

/** Point on ribbon i at parameter s∈[0,1] for untwist amount u∈[0,1] */
function ribbonPoint(i: number, s: number, u: number, out: THREE.Vector3, t = 0, energy = 0) {
  const sw = s % 1;
  HEART.getPointAt(sw, _p);
  HEART.getTangentAt(sw, _t);
  _n.crossVectors(Z, _t).normalize();
  _b.crossVectors(_t, _n).normalize();
  // the braid flows along itself over time; pointer energy adds a travelling ripple
  const phase = (i / 5) * Math.PI * 2 + WRAPS * s * Math.PI * 2 + t * 0.55;
  const breathe = BRAID_R * (1 + 0.14 * Math.sin(t * 1.3 + i) + energy * 0.35 * Math.sin(s * Math.PI * 12 - t * 6));
  const kx = _p.x + (_n.x * Math.cos(phase) + _b.x * Math.sin(phase)) * breathe;
  const ky = _p.y + (_n.y * Math.cos(phase) + _b.y * Math.sin(phase)) * breathe;
  const kz = _p.z + (_n.z * Math.cos(phase) + _b.z * Math.sin(phase)) * breathe;
  // five separate, gently waving ribbons stacked vertically
  const x = (s - 0.5) * 5.2;
  const y = (2 - i) * 0.46 + Math.sin(s * Math.PI * 3 + i * 0.9 + t * 1.2) * 0.16;
  const z = Math.cos(s * Math.PI * 2 + i + t * 0.8) * 0.35;
  const e = u * u * (3 - 2 * u); // smoothstep
  return out.set(kx + (x - kx) * e, ky + (y - ky) * e, kz + (z - kz) * e);
}

/* ---------- ribbon geometry with in-place updates ---------- */
function makeGeometry() {
  const g = new THREE.BufferGeometry();
  const count = (SEG + 1) * RAD;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const idx: number[] = [];
  for (let a = 0; a < SEG; a++)
    for (let b = 0; b < RAD; b++) {
      const p = a * RAD + b, q = a * RAD + ((b + 1) % RAD), r = (a + 1) * RAD + b, s = (a + 1) * RAD + ((b + 1) % RAD);
      idx.push(p, q, r, q, s, r);
    }
  g.setIndex(idx);
  return g;
}

const P = Array.from({ length: SEG + 1 }, () => new THREE.Vector3());
const Tn = new THREE.Vector3(), Nn = new THREE.Vector3(), Bn = new THREE.Vector3();
function writeRibbon(g: THREE.BufferGeometry, i: number, u: number, t = 0, energy = 0) {
  for (let a = 0; a <= SEG; a++) ribbonPoint(i, a / SEG, u, P[a]!, t, energy);
  const pos = g.attributes.position!.array as Float32Array;
  const nor = g.attributes.normal!.array as Float32Array;
  for (let a = 0; a <= SEG; a++) {
    const closed = u < 0.02; // the braid is a closed loop; untwisted ribbons are open
    const prev = P[a === 0 ? (closed ? SEG - 1 : 0) : a - 1]!;
    const next = P[a === SEG ? (closed ? 1 : SEG) : a + 1]!;
    Tn.subVectors(next, prev).normalize();
    Nn.crossVectors(Z, Tn);
    if (Nn.lengthSq() < 1e-6) Nn.set(0, 1, 0).cross(Tn);
    Nn.normalize();
    Bn.crossVectors(Tn, Nn).normalize();
    // gentle twist of the flat ribbon along its length
    const tw = (a / SEG) * Math.PI * 2 + i;
    const c = Math.cos(tw), s = Math.sin(tw);
    for (let b = 0; b < RAD; b++) {
      const ang = (b / RAD) * Math.PI * 2;
      const lx = Math.cos(ang) * WIDTH, ly = Math.sin(ang) * THICK;
      const rx = lx * c - ly * s, ry = lx * s + ly * c;
      // normal of an ellipse
      const nx0 = Math.cos(ang) / WIDTH, ny0 = Math.sin(ang) / THICK;
      const nrx = nx0 * c - ny0 * s, nry = nx0 * s + ny0 * c;
      const k = (a * RAD + b) * 3;
      const pt = P[a]!;
      pos[k] = pt.x + Nn.x * rx + Bn.x * ry;
      pos[k + 1] = pt.y + Nn.y * rx + Bn.y * ry;
      pos[k + 2] = pt.z + Nn.z * rx + Bn.z * ry;
      let nx = Nn.x * nrx + Bn.x * nry, ny = Nn.y * nrx + Bn.y * nry, nz = Nn.z * nrx + Bn.z * nry;
      const l = Math.hypot(nx, ny, nz) || 1;
      nor[k] = nx / l; nor[k + 1] = ny / l; nor[k + 2] = nz / l;
    }
  }
  if (u < 0.02) {
    // closed braid: weld the last ring onto the first so the seam is invisible
    const last = SEG * RAD * 3;
    pos.copyWithin(last, 0, RAD * 3);
    nor.copyWithin(last, 0, RAD * 3);
  }
  g.attributes.position!.needsUpdate = true;
  g.attributes.normal!.needsUpdate = true;
  g.computeBoundingSphere();
}

/* ---------- scene ---------- */
function Knot({ host, fixedU, camZ }: { host: HTMLElement; fixedU?: number; camZ: number }) {
  const group = useRef<THREE.Group>(null);
  const geoms = useMemo(() => COLORS.map(() => makeGeometry()), []);
  const lastU = useRef(-1);
  const pointer = useRef({ x: 0, y: 0 });
  // What the glass refracts: a tiny, theme-aware gradient texture instead of a live
  // render of the scene — clean pastel glass and zero extra render passes per frame.
  const buffer = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => {
    const paint = () => {
      const dark = document.documentElement.dataset.theme === 'dark';
      const ctx = (buffer.image as HTMLCanvasElement).getContext('2d')!;
      ctx.fillStyle = dark ? '#2B1F38' : '#FFF8F2';
      ctx.fillRect(0, 0, 128, 128);
      const blob = (x: number, y: number, r: number, col: string) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 128);
      };
      blob(30, 34, 70, dark ? 'rgba(255,133,119,0.55)' : 'rgba(246,214,217,0.95)');
      blob(100, 92, 64, dark ? 'rgba(233,184,114,0.45)' : 'rgba(233,184,114,0.55)');
      blob(96, 22, 52, dark ? 'rgba(182,164,224,0.5)' : 'rgba(182,164,224,0.45)');
      buffer.needsUpdate = true;
    };
    paint();
    const mo = new MutationObserver(paint);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => { mo.disconnect(); buffer.dispose(); };
  }, [buffer]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / innerHeight) * 2 - 1;
    };
    addEventListener('pointermove', onMove, { passive: true });
    return () => removeEventListener('pointermove', onMove);
  }, []);
  useEffect(() => () => geoms.forEach((g) => g.dispose()), [geoms]);

  // Intro: the knot ties itself once the page loader hands over (or right away).
  const intro = useRef(fixedU !== undefined ? 1 : 0);
  const introStart = useRef<number | null>(fixedU !== undefined ? 0 : null);
  useEffect(() => {
    if (fixedU !== undefined) return;
    const go = () => { if (introStart.current === null) introStart.current = performance.now(); };
    if (!document.documentElement.classList.contains('is-loading')) go();
    addEventListener('lll:loader-done', go, { once: true });
    const safety = setTimeout(go, 3500);
    return () => { removeEventListener('lll:loader-done', go); clearTimeout(safety); };
  }, [fixedU]);

  const energy = useRef(0);
  const lastPointer = useRef({ x: 0, y: 0 });
  const lights = useRef<THREE.Group>(null);

  useFrame((state, dt) => {
    const now = performance.now();
    if (introStart.current !== null && intro.current < 1) intro.current = Math.min(1, (now - introStart.current) / 2600);
    const ip = 1 - Math.pow(1 - intro.current, 3); // easeOutCubic
    // scroll-linked untwist: 0 at top → 1 once the hero has mostly scrolled away
    const rect = host.getBoundingClientRect();
    const scrollU = fixedU ?? Math.min(1, Math.max(0, -rect.top / (rect.height * 0.75)));
    const target = Math.max(scrollU, 1 - ip);
    const u = lastU.current < 0 ? target : THREE.MathUtils.damp(lastU.current, target, 5, dt);
    lastU.current = u;
    // pointer speed → ripple energy (decays smoothly)
    const p = pointer.current;
    const speed = Math.hypot(p.x - lastPointer.current.x, p.y - lastPointer.current.y) / Math.max(dt, 1e-3);
    lastPointer.current = { ...p };
    energy.current = THREE.MathUtils.damp(energy.current, Math.min(1, speed * 0.25), 3, dt);
    const t = fixedU !== undefined ? 0 : state.clock.elapsedTime;
    geoms.forEach((g, i) => writeRibbon(g, i, u, t, fixedU !== undefined ? 0 : energy.current));

    const g = group.current;
    if (!g) return;
    const sway = fixedU !== undefined ? 0 : Math.sin(t * 0.4) * 0.35 * (1 - u);
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, sway + p.x * 0.6 * (1 - u * 0.6), 2.5, dt);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, p.y * 0.35 * (1 - u * 0.6), 2.5, dt);
    g.rotation.z = (1 - ip) * -1.4;
    g.scale.setScalar((0.55 + 0.45 * ip) * (1 + u * 0.18));
    // camera dolly as the knot unravels
    state.camera.position.z = THREE.MathUtils.damp(state.camera.position.z, camZ - u * 1.5, 4, dt);
    // coloured lights orbit the knot
    if (lights.current) lights.current.rotation.z = t * 0.5;
  });

  return (
    <>
    <group ref={lights}>
      <pointLight position={[2.6, 0, 1.8]} intensity={9} distance={8} color="#FF6B5B" />
      <pointLight position={[-2.6, 0.6, 1.8]} intensity={9} distance={8} color="#B6A4E0" />
      <pointLight position={[0, -2.6, 1.6]} intensity={7} distance={8} color="#E9B872" />
    </group>
    <group ref={group}>
      {geoms.map((g, i) => (
        <mesh key={i} geometry={g}>
          <MeshTransmissionMaterial
            buffer={buffer}
            color={TINTS[i]}
            attenuationColor={COLORS[i]}
            attenuationDistance={1.4}
            thickness={0.5}
            roughness={0.04}
            ior={1.4}
            chromaticAberration={0.14}
            anisotropicBlur={0.1}
            distortion={0}
            clearcoat={1}
            clearcoatRoughness={0.1}
            samples={4}
            backside={false}
          />
        </mesh>
      ))}
    </group>
    </>
  );
}

export interface Hero3DProps {
  host: HTMLElement;
  onReady?: () => void;
  /** Render a single frame at a fixed untwist value (used to capture the poster). */
  fixedU?: number;
}

export default function Hero3D({ host, onReady, fixedU }: Hero3DProps) {
  // The live canvas is 1.6× the poster box (see Hero.astro); the poster capture renders at 1×.
  const camZ = fixedU !== undefined ? 4.2 : 4.2 * 1.6;
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting && !document.hidden), { rootMargin: '100px' });
    io.observe(host);
    const onVis = () => setVisible(!document.hidden && host.getBoundingClientRect().bottom > 0);
    document.addEventListener('visibilitychange', onVis);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', onVis); };
  }, [host]);

  return (
    <Canvas
      dpr={[1, 1.25]}
      frameloop={visible ? 'always' : 'never'}
      camera={{ position: [0, 0, camZ], fov: 36 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: fixedU !== undefined }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        requestAnimationFrame(() => requestAnimationFrame(() => onReady?.()));
      }}
      style={{ width: '100%', height: '100%' }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} />
      <directionalLight position={[-4, -2, 2]} intensity={0.8} color="#F6D6D9" />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 3, 2]} scale={[6, 1.5, 1]} />
        <Lightformer form="rect" intensity={1.5} color="#F6D6D9" position={[-3, 0, 1]} scale={[1, 4, 1]} />
        <Lightformer form="ring" intensity={2} color="#E9B872" position={[3, -1, 2]} scale={1.5} />
        <Lightformer form="rect" intensity={1} color="#B6A4E0" position={[0, -3, -2]} scale={[6, 1, 1]} />
      </Environment>
      <Knot host={host} fixedU={fixedU} camZ={camZ} />
    </Canvas>
  );
}
