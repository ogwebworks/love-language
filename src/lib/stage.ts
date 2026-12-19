/**
 * The night studio: five real objects on plinths under five coloured lamps,
 * one per love language. Models are CC0 / CC-BY glTF from the Khronos sample
 * library, compressed with meshopt + WebP (see public/models/CREDITS.md).
 *
 * Home mode: the row recedes into the dark; scroll moves the camera from the
 * wide hero shot to each object in turn (setProgress 0 → 6).
 * Single mode: one object on a turntable, for guide pages.
 */
import {
  ACESFilmicToneMapping, Box3, CanvasTexture, Color, CylinderGeometry, DirectionalLight, Fog, Group,
  HemisphereLight, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, AdditiveBlending, NormalBlending, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, Scene, SpotLight, SRGBColorSpace, TorusGeometry, Vector3, WebGLRenderer, Object3D,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type LangId = 'words' | 'time' | 'gifts' | 'acts' | 'touch';
export const ORDER: LangId[] = ['words', 'time', 'gifts', 'acts', 'touch'];
const LAMP: Record<LangId, number> = { words: 0xf2473b, time: 0xf6b800, gifts: 0xec5aa0, acts: 0x16a86e, touch: 0xa98be6 };
/** largest dimension of each object, in metres-ish scene units */
const SIZE: Record<LangId, number> = { words: 1.2, time: 0.8, gifts: 1.45, acts: 1.15, touch: 2.2 };
/** each object faces the camera a little differently */
const TURN: Record<LangId, number> = { words: -0.5, time: 0.6, gifts: 0, acts: 0.3, touch: -0.35 };
const GAP = 3.6;
const BG = 0x13090f;

interface Shot { pos: Vector3; target: Vector3; ax: number; ay: number }
export interface StageOptions { base: string; only?: LangId; reduced?: boolean; onModel?: (loaded: number, total: number) => void }

function radial(inner: string, outer: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export function createStage(canvas: HTMLCanvasElement, opts: StageOptions) {
  const ids = opts.only ? [opts.only] : ORDER;
  const single = Boolean(opts.only);
  const mobile = () => canvas.clientWidth / Math.max(1, canvas.clientHeight) < 0.85;

  const cssBg = getComputedStyle(canvas).getPropertyValue('--stage-bg').trim();
  const bgCol = new Color(cssBg || '#13090f');
  const light = bgCol.getHSL({ h: 0, s: 0, l: 0 }).l > 0.6;
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  scene.background = bgCol.clone();
  scene.fog = new Fog(bgCol.getHex(), single ? 8 : 7, single ? 20 : 30);
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = light ? 0.9 : 0.4;

  const camera = new PerspectiveCamera(30, 1, 0.1, 80);

  // Floor: a dark, slightly glossy stage
  const floor = new Mesh(new PlaneGeometry(120, 120), new MeshStandardMaterial({ color: bgCol.clone().multiplyScalar(light ? 0.92 : 0.85), roughness: 0.6, metalness: 0, envMapIntensity: 0.12 }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  scene.add(new HemisphereLight(0xffffff, bgCol.getHex(), light ? 1.4 : 0.35));
  const key = new DirectionalLight(0xfff1ea, light ? 1.8 : 1.0);
  key.position.set(-5, 9, 7);
  scene.add(key);

  const poolTex = radial('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
  const shadowTex = radial('rgba(0,0,0,0.55)', 'rgba(0,0,0,0)');
  const holders: Group[] = [];
  let dirty = true, active = true;

  ids.forEach((id, i) => {
    const x = i * GAP;
    const r = Math.max(0.9, SIZE[id] * 0.55);
    const plinth = new Mesh(new CylinderGeometry(r, r * 1.04, 0.72, 72), new MeshStandardMaterial({ color: light ? 0xffffff : bgCol.clone().lerp(new Color(0xffffff), 0.06).getHex(), roughness: 0.55 }));
    plinth.position.set(x, 0.36, 0);
    scene.add(plinth);
    const rim = new Mesh(new TorusGeometry(r + 0.004, 0.007, 8, 128), new MeshBasicMaterial({ color: LAMP[id] }));
    rim.rotation.x = Math.PI / 2;
    rim.position.set(x, 0.72, 0);
    scene.add(rim);

    const pool = new Mesh(new PlaneGeometry(7, 7), new MeshBasicMaterial({ map: poolTex, color: LAMP[id], transparent: true, opacity: light ? 0.2 : 0.32, blending: light ? NormalBlending : AdditiveBlending, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(x, 0.003, 0);
    scene.add(pool);

    const shadow = new Mesh(new PlaneGeometry(r * 2, r * 2), new MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(x, 0.722, 0);
    scene.add(shadow);

    const holder = new Group();
    holder.position.set(x, 0.72, 0);
    holder.rotation.y = TURN[id];
    scene.add(holder);
    holders.push(holder);

    const spot = new SpotLight(LAMP[id], light ? 30 : 55, 10, 0.42, 0.75, 1.5);
    spot.position.set(x + 0.8, 5, 2.2);
    spot.target = holder;
    scene.add(spot);
    const fill = new SpotLight(0xffe7dd, 18, 9, 0.5, 0.9, 1.5);
    fill.position.set(x - 2.2, 3.4, 3.2);
    fill.target = holder;
    scene.add(fill);
  });

  // Models: load in order so the nearest object appears first
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  let loaded = 0;
  const appear: { obj: Object3D; t: number }[] = [];
  (async () => {
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i]!;
      try {
        const gltf = await loader.loadAsync(`${opts.base}models/${id}.glb`);
        const root = gltf.scene;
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
        /* a missing model leaves an empty, lit plinth */
      }
      loaded++;
      opts.onModel?.(loaded, ids.length);
      dirty = true;
    }
  })();

  // Camera shots
  const shots = (): Shot[] => {
    const m = mobile();
    const mid = GAP * 2;
    if (single) {
      const id = ids[0]!;
      const f = SIZE[id] / 1.2;
      return [{ pos: new Vector3(-1.2 * f, 0.9 + 0.9 * f, (m ? 4.6 : 4) * f + 0.8), target: new Vector3(0, 0.72 + SIZE[id] * 0.36, 0), ax: 0.5, ay: 0.52 }];
    }
    const hero: Shot = m
      ? { pos: new Vector3(-2.4, 2.6, 8.6), target: new Vector3(mid, 0.9, -0.6), ax: 0.55, ay: 0.2 }
      : { pos: new Vector3(-2.6, 2.7, 9.6), target: new Vector3(mid, 0.85, -0.6), ax: 0.74, ay: 0.56 };
    const steps = ids.map((id, i): Shot => {
      const x = i * GAP;
      const f = SIZE[id] / 1.2;
      const back = m ? 1.35 : 1;
      return {
        pos: new Vector3(x - 1.25 * f, 0.95 + 0.8 * f, (3.1 * f + 0.7) * back),
        target: new Vector3(x, 0.72 + SIZE[id] * 0.36, 0),
        ax: m ? 0.5 : 0.7,
        ay: m ? 0.3 : 0.52,
      };
    });
    const exit: Shot = { pos: new Vector3(mid, 9, 15), target: new Vector3(mid, 0, -1), ax: 0.5, ay: 0.5 };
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
    camera.fov = mobile() ? 38 : 30;
    SHOTS = shots();
    dirty = true;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  // State
  let target = 0, cur = 0, raf = 0, last = performance.now();
  const px = { x: 0, y: 0, tx: 0, ty: 0 };
  const pos = new Vector3(), look = new Vector3();
  const ease = (t: number) => t * t * (3 - 2 * t);

  const apply = () => {
    const n = SHOTS.length - 1;
    const p = MathUtils.clamp(cur, 0, n);
    const k = Math.min(n - 1, Math.floor(p));
    const t = n === 0 ? 0 : ease(MathUtils.clamp(p - k, 0, 1));
    const a = SHOTS[k]!, b = SHOTS[Math.min(n, k + 1)]!;
    pos.lerpVectors(a.pos, b.pos, t);
    look.lerpVectors(a.target, b.target, t);
    // gentle parallax from the pointer
    pos.x += px.x * 0.35; pos.y += px.y * 0.2;
    camera.position.copy(pos);
    camera.lookAt(look);
    const ax = MathUtils.lerp(a.ax, b.ax, t), ay = MathUtils.lerp(a.ay, b.ay, t);
    camera.setViewOffset(w, h, -(ax - 0.5) * w, (0.5 - ay) * h, w, h);
    camera.updateProjectionMatrix();
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!active || document.hidden || !w) return;
    const before = cur;
    cur = opts.reduced ? target : cur + (target - cur) * (1 - Math.exp(-dt * 5));
    px.x += (px.tx - px.x) * (1 - Math.exp(-dt * 3));
    px.y += (px.ty - px.y) * (1 - Math.exp(-dt * 3));
    let moving = Math.abs(cur - before) > 1e-5 || Math.abs(px.tx - px.x) > 1e-4 || Math.abs(px.ty - px.y) > 1e-4;
    for (const a of appear) {
      if (a.t < 1) { a.t = Math.min(1, a.t + dt * 1.6); const e = 1 - Math.pow(1 - a.t, 3); a.obj.scale.setScalar(Math.max(0.001, e)); moving = true; }
    }
    if (!opts.reduced) { for (const hd of holders) hd.rotation.y += dt * 0.12; moving = true; }
    if (moving || dirty) { apply(); renderer.render(scene, camera); dirty = false; }
  };
  raf = requestAnimationFrame(frame);

  return {
    setProgress(p: number) { target = p; },
    setPointer(nx: number, ny: number) { if (!opts.reduced) { px.tx = nx; px.ty = ny; } },
    setActive(on: boolean) { if (on && !active) dirty = true; active = on; },
    get shotCount() { return SHOTS.length; },
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); pmrem.dispose(); },
  };
}

export function webglOK() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}
