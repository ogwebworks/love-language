/**
 * Key art for the poster series: one real object per love language (CC0,
 * from Poly Haven and the Khronos sample models; see public/models/CREDITS.md),
 * floating in a golden-hour sky with no floor or shadow, among code-modelled
 * white doves (lib/doves.ts).
 *
 * The canvas is transparent: the sky is CSS behind it, and poster titles sit
 * between the two, so each object passes through its own title.
 *
 * Home mode: the objects hang in one vertical column, top to bottom, in the
 * same order as the page. Scrolling lowers the camera down the column:
 * setProgress(0 → 6) runs from the hero (flowers, at the top) through
 * words … touch, then drops below the last one. Each object turns as the
 * camera passes it, so the scroll visibly drives the scene.
 * Single mode: one object on a slow turntable, for guide pages.
 */
import { isPreview } from './url';
import {
  ACESFilmicToneMapping, Box3, Color, DirectionalLight, Group, HemisphereLight, MathUtils,
  Mesh, PerspectiveCamera, PMREMGenerator, Scene, SpotLight, SRGBColorSpace,
  Vector3, WebGLRenderer, type Material, type Object3D,
} from 'three';
import { createDoves } from './doves';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type LangId = 'words' | 'time' | 'gifts' | 'acts' | 'touch';
export const ORDER: LangId[] = ['words', 'time', 'gifts', 'acts', 'touch'];
const LAMP: Record<LangId, number> = { words: 0xf2473b, time: 0xf6b800, gifts: 0xec5aa0, acts: 0x16a86e, touch: 0xa98be6 };
/** largest dimension of each object, in scene units */
const SIZE: Record<LangId, number> = { words: 1.75, time: 1.15, gifts: 1.35, acts: 1.7, touch: 1.9 };
/** each object faces the camera a little differently */
const TURN: Record<LangId, number> = { words: -0.3, time: 0, gifts: 0.4, acts: 0.35, touch: -0.2 };
/** vertical distance between objects in the column */
const DROP = 3.4;
/** wide, low objects come closer so each one fills its poster */
const ZOOM: Record<LangId, number> = { words: 0.95, time: 1, gifts: 1, acts: 0.6, touch: 0.8 };
// With no floor, each object is lifted into the lower half of its title
const LIFT: Record<LangId, number> = { words: 0.22, time: 0.02, gifts: 0.05, acts: 0.4, touch: 0.25 };

interface Shot { pos: Vector3; target: Vector3; ay: number }
export interface StageOptions { base: string; only?: LangId; reduced?: boolean; onModel?: (loaded: number, total: number) => void }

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
        mm.opacity = 0.42;
        mm.depthWrite = false;
        mm.needsUpdate = true;
      }
    }
  });
}

/**
 * Previews ship each model as glTF JSON with its geometry as base64 ("_bin")
 * and textures as separate image files, because artifact hosts may block
 * data: and blob: fetches. Rebuild a GLB in memory and parse it, so the only
 * requests are the JSON file and plain image files.
 */
async function loadPreview(loader: GLTFLoader, dir: string, id: string) {
  const res = await fetch(`${dir}${id}.gltf.json`);
  if (!res.ok) throw new Error(`model ${id}: ${res.status}`);
  const json = await res.json();
  const raw = atob(json.buffers[0]._bin as string);
  delete json.buffers[0]._bin;
  const bin = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bin[i] = raw.charCodeAt(i);
  const enc = new TextEncoder().encode(JSON.stringify(json));
  const jsonLen = Math.ceil(enc.length / 4) * 4, binLen = Math.ceil(bin.length / 4) * 4;
  const glb = new Uint8Array(12 + 8 + jsonLen + 8 + binLen);
  const dv = new DataView(glb.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, glb.length, true);
  dv.setUint32(12, jsonLen, true); dv.setUint32(16, 0x4e4f534a, true);
  glb.fill(0x20, 20, 20 + jsonLen); glb.set(enc, 20);
  const b0 = 20 + jsonLen;
  dv.setUint32(b0, binLen, true); dv.setUint32(b0 + 4, 0x004e4942, true);
  glb.set(bin, b0 + 8);
  return loader.parseAsync(glb.buffer, dir);
}

export function createStage(canvas: HTMLCanvasElement, opts: StageOptions) {
  const single = Boolean(opts.only);
  // Home: the hero's flowers sit at the top of the column, then the five posters in page order
  const slots: LangId[] = opts.only ? [opts.only] : ['gifts', ...ORDER];
  const mobile = () => canvas.clientWidth / Math.max(1, canvas.clientHeight) < 0.85;

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.8;

  const camera = new PerspectiveCamera(28, 1, 0.1, 120);

  // Golden hour: cobalt sky light from above, a low warm sun in front and to
  // the right, and a hot back light from below where the sun sits in the painting
  scene.add(new HemisphereLight(0x8fb4ff, 0xffb46b, 1.05));
  const sun = new DirectionalLight(0xffd6a0, 2.6);
  const glow = new DirectionalLight(0xffa04a, 2.2);
  scene.add(sun, sun.target, glow, glow.target);
  scene.add(camera);
  const doves = single || opts.reduced ? null : createDoves(camera, mobile() ? 4 : 7);

  const holders: Group[] = [];
  const slotY = (i: number) => -i * DROP;
  let dirty = true, active = true;

  slots.forEach((id, i) => {
    const s = SIZE[id];
    const holder = new Group();
    holder.position.set(0, slotY(i) + LIFT[id] * s, 0);
    holder.rotation.y = TURN[id];
    scene.add(holder);
    holders.push(holder);
    // a soft rim in the language's colour, from behind
    const rim = new SpotLight(LAMP[id], 32, 9, 0.6, 0.6, 1.3);
    rim.position.set(1.6, slotY(i) + 2.6, -3);
    rim.target = holder;
    scene.add(rim);
  });

  // Models load top-down; a model used twice (the hero's flowers) is cloned
  const loader = new GLTFLoader();
  // The site's models are meshopt-compressed, which needs WebAssembly. Previews ship
  // them decoded, because artifact hosts block WebAssembly, so they skip the decoder.
  const decoder = isPreview()
    ? Promise.resolve()
    : import('three/examples/jsm/libs/meshopt_decoder.module.js').then(({ MeshoptDecoder }) => { loader.setMeshoptDecoder(MeshoptDecoder); });
  const appear: { obj: Object3D; t: number }[] = [];
  const cache = new Map<LangId, Promise<Object3D>>();
  const load = (id: LangId) => {
    if (!cache.has(id)) {
      cache.set(id, decoder.then(() => (isPreview() ? loadPreview(loader, `${opts.base}models/`, id) : loader.loadAsync(`${opts.base}models/${id}.glb`)).then((gltf) => {
        const root = gltf.scene;
        // the journals lie flat on a desk; tip them up so the open pages face the viewer
        if (id === 'words') root.rotation.x = 1.05;
        clearGlass(root);
        const box = new Box3().setFromObject(root);
        const size = box.getSize(new Vector3());
        root.scale.multiplyScalar(SIZE[id] / Math.max(size.x, size.y, size.z));
        box.setFromObject(root);
        const c = box.getCenter(new Vector3());
        root.position.sub(new Vector3(c.x, box.min.y, c.z));
        const wrap = new Group();
        wrap.add(root);
        return wrap;
      })));
    }
    return cache.get(id)!;
  };
  (async () => {
    let n = 0;
    const used = new Set<LangId>();
    for (let i = 0; i < slots.length; i++) {
      const id = slots[i]!;
      try {
        const base = await load(id);
        const obj = used.has(id) ? base.clone(true) : base;
        used.add(id);
        obj.scale.setScalar(opts.reduced ? 1 : 0.001);
        holders[i]!.add(obj);
        appear.push({ obj, t: 0 });
      } catch {
        /* a missing model leaves its poster without key art */
      }
      opts.onModel?.(++n, slots.length);
      dirty = true;
    }
  })();

  // One frontal shot per slot; ay = where the object's centre sits on screen (0 top, 1 bottom)
  const frame = (i: number, ay: number, far = 1): Shot => {
    const id = slots[i]!;
    const s = SIZE[id];
    const y = slotY(i);
    const dist = ((mobile() ? 3.9 : 3.3) * s + 0.9) * (single ? Math.max(ZOOM[id], 0.9) : ZOOM[id]) * far;
    return { pos: new Vector3(-0.25 * s, y + s * 0.55 + dist * 0.2, dist), target: new Vector3(0, y + s * 0.42, 0), ay };
  };
  const shots = (): Shot[] => {
    const m = mobile();
    if (single) return [frame(0, 0.55)];
    const hero = m ? frame(0, 0.47, 1.35) : frame(0, 0.5);
    const steps = ORDER.map((_, k) => frame(k + 1, m ? 0.42 : 0.5));
    const last = steps[steps.length - 1]!;
    // keep falling past the last object, pulling back as the page takes over
    const down = new Vector3(0, -DROP * 0.8, 0);
    const exit: Shot = { pos: last.pos.clone().add(down).add(new Vector3(0, 0, 3)), target: last.target.clone().add(down), ay: 0.5 };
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
    doves?.resize(camera.fov, camera.aspect);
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
    // the sun travels with the camera, so every object gets the same daylight
    sun.position.set(look.x + 5, look.y + 2.5, look.z + 6);
    sun.target.position.copy(look);
    glow.position.set(look.x - 2, look.y - 4, look.z - 6);
    glow.target.position.copy(look);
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
    if (!opts.reduced) {
      const t = now / 1000;
      holders.forEach((hd, i) => {
        const id = slots[i]!;
        // scroll turns each object as the camera passes it: in from one side, out the other
        const pass = single ? 0 : MathUtils.clamp(cur - i, -1.2, 1.2);
        hd.rotation.y = TURN[id] + pass * 1.3 + Math.sin(t * 0.35 + i) * 0.22;
        hd.rotation.x = pass * 0.25;
        hd.position.y = slotY(i) + (LIFT[id] + Math.sin(t * 0.8 + i * 1.7) * 0.04) * SIZE[id];
      });
      doves?.update(dt, t, (cur - before) * DROP * 0.5);
      moving = true;
    }
    if (moving || dirty) { apply(); renderer.render(scene, camera); dirty = false; }
  };
  raf = requestAnimationFrame(tick);

  return {
    setProgress(p: number) { target = p; },
    setPointer(nx: number, ny: number) { if (!opts.reduced) { px.tx = nx; px.ty = ny; } },
    setActive(on: boolean) { if (on && !active) dirty = true; active = on; },
    dispose() { cancelAnimationFrame(raf); doves?.dispose(); ro.disconnect(); renderer.dispose(); pmrem.dispose(); },
  };
}

export function webglOK() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}
