/**
 * Key art for the poster series: five real objects, one per love language,
 * standing on an infinite red sweep. Models are CC0 / CC-BY glTF from the
 * Khronos sample library, compressed with meshopt + WebP
 * (public/models/CREDITS.md).
 *
 * The canvas is transparent: the red sweep is CSS behind it, and poster
 * titles sit between the two, so each object stands in front of its title.
 *
 * Home mode: the camera frames one object per screen; setProgress(0 → 6)
 * moves from the hero (the vase) through words … touch, then pulls away.
 * Single mode: one object on a turntable, for guide pages.
 */
import { isPreview } from './url';
import {
  ACESFilmicToneMapping, Box3, CanvasTexture, Color, DirectionalLight, Fog, Group, HemisphereLight, MathUtils,
  Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, SpotLight, SRGBColorSpace,
  Vector3, WebGLRenderer, type Material, type Object3D,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type LangId = 'words' | 'time' | 'gifts' | 'acts' | 'touch';
export const ORDER: LangId[] = ['words', 'time', 'gifts', 'acts', 'touch'];
const LAMP: Record<LangId, number> = { words: 0xf2473b, time: 0xf6b800, gifts: 0xec5aa0, acts: 0x16a86e, touch: 0xa98be6 };
/** largest dimension of each object, in scene units */
const SIZE: Record<LangId, number> = { words: 1.25, time: 0.85, gifts: 1.5, acts: 1.2, touch: 2.3 };
/** each object faces the camera a little differently */
const TURN: Record<LangId, number> = { words: -0.45, time: 0.5, gifts: 0, acts: 0.3, touch: -0.3 };
const GAP = 4.2;
/** wide, low objects come closer so each one fills its poster */
const ZOOM: Record<LangId, number> = { words: 1, time: 0.92, gifts: 1, acts: 0.82, touch: 0.72 };

interface Shot { pos: Vector3; target: Vector3; ay: number }
export interface StageOptions { base: string; only?: LangId; reduced?: boolean; onModel?: (loaded: number, total: number) => void }

function radial(stops: [number, string][]) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [o, col] of stops) grad.addColorStop(o, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Transmission needs an opaque scene behind it; on a transparent canvas, glass becomes see-through instead. */
function clearGlass(root: Object3D) {
  root.traverse((o) => {
    const mats = (o as Mesh).material as Material | Material[] | undefined;
    if (!mats) return;
    for (const m of Array.isArray(mats) ? mats : [mats]) {
      const mm = m as Material & { transmission?: number };
      if (mm.transmission && mm.transmission > 0) {
        mm.transmission = 0;
        mm.transparent = true;
        mm.opacity = 0.28;
        mm.depthWrite = false;
        mm.needsUpdate = true;
      }
    }
  });
}

export function createStage(canvas: HTMLCanvasElement, opts: StageOptions) {
  const ids = opts.only ? [opts.only] : ORDER;
  const single = Boolean(opts.only);
  const mobile = () => canvas.clientWidth / Math.max(1, canvas.clientHeight) < 0.85;
  const sweep = new Color(getComputedStyle(canvas).getPropertyValue('--stage-bg').trim() || '#b3202f');

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  // neighbours fade into the red as they recede
  scene.fog = new Fog(sweep.getHex(), 9, 17);
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new PerspectiveCamera(28, 1, 0.1, 80);

  // light bouncing off the red sweep, plus a cream key from above
  scene.add(new HemisphereLight(0xfff3ef, sweep.getHex(), 0.9));
  const key = new DirectionalLight(0xfff1e8, 1.4);
  key.position.set(-3, 8, 6);
  scene.add(key);

  const poolTex = radial([[0, 'rgba(255,243,239,0.55)'], [0.45, 'rgba(255,243,239,0.16)'], [1, 'rgba(255,243,239,0)']]);
  const shadowTex = radial([[0, 'rgba(40,0,6,0.7)'], [0.5, 'rgba(40,0,6,0.3)'], [1, 'rgba(40,0,6,0)']]);
  const holders: Group[] = [];
  let dirty = true, active = true;

  ids.forEach((id, i) => {
    const x = i * GAP;
    const s = SIZE[id];
    const pool = new Mesh(new PlaneGeometry(s * 3.2, s * 3.2), new MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, fog: false }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(x, 0.001, 0);
    scene.add(pool);
    const shadow = new Mesh(new PlaneGeometry(s * 1.25, s * 1.25), new MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, fog: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(x, 0.002, 0);
    scene.add(shadow);

    const holder = new Group();
    holder.position.set(x, 0, 0);
    holder.rotation.y = TURN[id];
    scene.add(holder);
    holders.push(holder);

    // key art lighting: cream spot overhead, a rim in the language's colour behind
    const spot = new SpotLight(0xfff3ef, 38, 12, 0.38, 0.85, 1.4);
    spot.position.set(x - 0.6, 6, 2.6);
    spot.target = holder;
    scene.add(spot);
    const rim = new SpotLight(LAMP[id], 90, 9, 0.6, 0.6, 1.3);
    rim.position.set(x + 1.6, 2.6, -3);
    rim.target = holder;
    scene.add(rim);
  });

  // Models load nearest-first: the hero object, then the rest in order
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const appear: { obj: Object3D; t: number }[] = [];
  const queue = single ? [0] : [2, 0, 1, 3, 4];
  (async () => {
    let n = 0;
    for (const i of queue) {
      const id = ids[i]!;
      try {
        // Static previews can't serve .glb, so they ship the same model as embedded glTF JSON.
        const gltf = await loader.loadAsync(`${opts.base}models/${id}${isPreview() ? '.gltf.json' : '.glb'}`);
        const root = gltf.scene;
        clearGlass(root);
        const box = new Box3().setFromObject(root);
        const size = box.getSize(new Vector3());
        root.scale.setScalar(SIZE[id] / Math.max(size.x, size.y, size.z));
        box.setFromObject(root);
        const c = box.getCenter(new Vector3());
        root.position.set(-c.x, -box.min.y, -c.z);
        const wrap = new Group();
        wrap.add(root);
        wrap.scale.setScalar(opts.reduced ? 1 : 0.001);
        holders[i]!.add(wrap);
        appear.push({ obj: wrap, t: 0 });
      } catch {
        /* a missing model leaves its pool of light empty */
      }
      opts.onModel?.(++n, ids.length);
      dirty = true;
    }
  })();

  // One frontal shot per object; ay = where the object's centre sits on screen (0 top, 1 bottom)
  const frame = (i: number, ay: number): Shot => {
    const id = ids[i]!;
    const x = i * GAP;
    const s = SIZE[id];
    const dist = ((mobile() ? 3.9 : 3.3) * s + 0.9) * ZOOM[id];
    return { pos: new Vector3(x - 0.25 * s, s * 0.55 + dist * 0.22, dist), target: new Vector3(x, s * 0.42, 0), ay };
  };
  const shots = (): Shot[] => {
    const m = mobile();
    if (single) return [frame(0, 0.55)];
    const hero = frame(2, m ? 0.4 : 0.5);
    const steps = ids.map((_, i) => frame(i, m ? 0.42 : 0.5));
    const last = steps[steps.length - 1]!;
    const exit: Shot = { pos: last.pos.clone().add(new Vector3(0, 3, 4)), target: last.target.clone(), ay: 0.3 };
    return [hero, ...steps, exit];
  };
  let SHOTS = shots();

  let w = 0, h = 0;
  const resize = () => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, mobile() ? 1.5 : 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = mobile() ? 34 : 28;
    SHOTS = shots();
    dirty = true;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  let target = 0, cur = 0, raf = 0, last = performance.now();
  const px = { x: 0, y: 0, tx: 0, ty: 0 };
  const pos = new Vector3(), look = new Vector3();
  const ease = (t: number) => t * t * (3 - 2 * t);

  const apply = () => {
    const n = SHOTS.length - 1;
    const p = MathUtils.clamp(cur, 0, n);
    const k = Math.min(Math.max(0, n - 1), Math.floor(p));
    const t = n === 0 ? 0 : ease(MathUtils.clamp(p - k, 0, 1));
    const a = SHOTS[k]!, b = SHOTS[Math.min(n, k + 1)]!;
    pos.lerpVectors(a.pos, b.pos, t);
    look.lerpVectors(a.target, b.target, t);
    pos.x += px.x * 0.4; pos.y += px.y * 0.25;
    camera.position.copy(pos);
    camera.lookAt(look);
    const ay = MathUtils.lerp(a.ay, b.ay, t);
    camera.setViewOffset(w, h, 0, (0.5 - ay) * h, w, h);
    camera.updateProjectionMatrix();
  };

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!active || document.hidden) return;
    if (canvas.clientWidth !== w || canvas.clientHeight !== h) resize();
    if (!w) return;
    const before = cur;
    cur = opts.reduced ? target : cur + (target - cur) * (1 - Math.exp(-dt * 4.5));
    px.x += (px.tx - px.x) * (1 - Math.exp(-dt * 3));
    px.y += (px.ty - px.y) * (1 - Math.exp(-dt * 3));
    let moving = Math.abs(cur - before) > 1e-5 || Math.abs(px.tx - px.x) > 1e-4 || Math.abs(px.ty - px.y) > 1e-4;
    for (const a of appear) {
      if (a.t < 1) { a.t = Math.min(1, a.t + dt * 1.4); a.obj.scale.setScalar(Math.max(0.001, 1 - Math.pow(1 - a.t, 3))); moving = true; }
    }
    if (!opts.reduced) { for (const hd of holders) hd.rotation.y += dt * 0.14; moving = true; }
    if (moving || dirty) { apply(); renderer.render(scene, camera); dirty = false; }
  };
  raf = requestAnimationFrame(tick);

  return {
    setProgress(p: number) { target = p; },
    setPointer(nx: number, ny: number) { if (!opts.reduced) { px.tx = nx; px.ty = ny; } },
    setActive(on: boolean) { if (on && !active) dirty = true; active = on; },
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); pmrem.dispose(); },
  };
}

export function webglOK() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}
