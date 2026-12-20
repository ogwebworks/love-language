/**
 * The keepsake cabinet: one real object per love language (CC0, from Poly
 * Haven and the Khronos sample models; see public/models/CREDITS.md), each
 * standing in its own niche under its own lamp.
 *
 * One WebGL canvas draws every object on the page. Each object is tied to a
 * DOM element (a "slot", usually an arched niche); every frame the object is
 * rendered into that element's rectangle with its own camera and lights, so
 * the 3D follows the layout at any size. A slot's lamp can be dimmed or lit
 * (setLit), objects turn slowly while lit, lean towards the pointer, and turn
 * as their slot travels up the screen.
 */
import { isPreview } from './url';
import {
  ACESFilmicToneMapping, Box3, DirectionalLight, Group, HemisphereLight, MathUtils,
  Mesh, PerspectiveCamera, PMREMGenerator, Scene, Sphere, SpotLight, SRGBColorSpace, Vector3,
  WebGLRenderer, type Material, type Object3D, type Texture,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type LangId = 'words' | 'time' | 'gifts' | 'acts' | 'touch';
export const ORDER: LangId[] = ['words', 'time', 'gifts', 'acts', 'touch'];
const LAMP: Record<LangId, number> = { words: 0xf2473b, time: 0xf6b800, gifts: 0xec5aa0, acts: 0x16a86e, touch: 0xa98be6 };
/** how each object faces the viewer at rest */
const TURN: Record<LangId, number> = { words: -0.35, time: 0, gifts: 0.3, acts: 0.5, touch: -0.25 };
/** framing: >1 brings the camera closer */
const ZOOM: Record<LangId, number> = { words: 1.3, time: 1.4, gifts: 1.25, acts: 1.45, touch: 1.3 };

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
        mm.opacity = 0.5;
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

export interface CabinetOptions { base: string; reduced?: boolean }
export interface SlotOptions {
  /** 0 = lamp off (a faint glow), 1 = lamp fully on */
  lit?: number;
  /** turn the object as its slot crosses the screen */
  scrollTurn?: boolean;
  onReady?: () => void;
}

interface Slot {
  el: HTMLElement; id: LangId; scene: Scene; camera: PerspectiveCamera; holder: Group;
  lamp: SpotLight; rim: SpotLight; fill: HemisphereLight; key: DirectionalLight;
  lit: number; litTarget: number; appear: number; ready: boolean; scrollTurn: boolean;
  px: number; py: number; tx: number; ty: number; spin: number; visible: boolean;
}

export function createCabinet(canvas: HTMLCanvasElement, opts: CabinetOptions) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.autoClear = false;

  const pmrem = new PMREMGenerator(renderer);
  const env: Texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const loader = new GLTFLoader();
  // The site's models are meshopt-compressed, which needs WebAssembly. Previews ship
  // them decoded, because artifact hosts block WebAssembly, so they skip the decoder.
  const decoder = isPreview()
    ? Promise.resolve()
    : import('three/examples/jsm/libs/meshopt_decoder.module.js').then(({ MeshoptDecoder }) => { loader.setMeshoptDecoder(MeshoptDecoder); });
  const cache = new Map<LangId, Promise<Object3D>>();
  const load = (id: LangId) => {
    if (!cache.has(id)) {
      cache.set(id, decoder.then(() => (isPreview() ? loadPreview(loader, `${opts.base}models/`, id) : loader.loadAsync(`${opts.base}models/${id}.glb`)).then((gltf) => {
        const root = gltf.scene;
        // the journals lie flat on a desk; tip them up so the open pages face the viewer
        if (id === 'words') root.rotation.x = 1.05;
        clearGlass(root);
        // every object is scaled to the same bounding sphere and centred
        const box = new Box3().setFromObject(root);
        const sphere = box.getBoundingSphere(new Sphere());
        root.scale.multiplyScalar(1 / (sphere.radius || 1));
        box.setFromObject(root);
        root.position.sub(box.getCenter(new Vector3()));
        const wrap = new Group();
        wrap.add(root);
        return wrap;
      })));
    }
    return cache.get(id)!;
  };

  const slots: Slot[] = [];
  const used = new Set<LangId>();
  let dirty = true;

  const register = (el: HTMLElement, id: LangId, so: SlotOptions = {}) => {
    const scene = new Scene();
    scene.environment = env;
    scene.environmentIntensity = 0.5;
    const camera = new PerspectiveCamera(30, 1, 0.1, 50);
    const holder = new Group();
    holder.rotation.y = TURN[id];
    scene.add(holder);
    // the niche lamp: a warm spot from above and in front
    const lamp = new SpotLight(0xfff6ec, 0, 12, 0.55, 0.85, 1.2);
    lamp.position.set(0.4, 3.4, 2.2);
    lamp.target = holder;
    // a coloured rim from behind, the language's own light
    const rim = new SpotLight(LAMP[id], 0, 9, 0.7, 0.7, 1.3);
    rim.position.set(-1.6, 1.6, -2.6);
    rim.target = holder;
    // the lavender room bounces soft violet back up; the key gives form
    const fill = new HemisphereLight(0xffffff, 0xc9c0ff, 0.6);
    const key = new DirectionalLight(0xffffff, 0.6);
    key.position.set(2.5, 2, 3);
    scene.add(lamp, rim, fill, key);
    const lit = so.lit ?? 1;
    const s: Slot = { el, id, scene, camera, holder, lamp, rim, fill, key, lit: opts.reduced ? lit : 0, litTarget: lit, appear: 0, ready: false, scrollTurn: Boolean(so.scrollTurn), px: 0, py: 0, tx: 0, ty: 0, spin: 0, visible: false };
    slots.push(s);
    load(id).then((base) => {
      const obj = used.has(id) ? base.clone(true) : base;
      used.add(id);
      holder.add(obj);
      s.ready = true;
      if (opts.reduced) s.appear = 1;
      so.onReady?.();
      dirty = true;
    }).catch(() => { /* a missing model leaves its niche empty */ });
    return {
      setLit(v: number) { s.litTarget = v; dirty = true; },
      setPointer(nx: number, ny: number) { if (!opts.reduced) { s.tx = nx; s.ty = ny; dirty = true; } },
    };
  };

  let w = 0, h = 0;
  const resize = () => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 1.6 : 1.75));
    renderer.setSize(w, h, false);
    dirty = true;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  let raf = 0, last = performance.now(), active = true, drew = false;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!active || document.hidden) return;
    if (canvas.clientWidth !== w || canvas.clientHeight !== h) resize();
    if (!w) return;
    const cr = canvas.getBoundingClientRect();
    const t = now / 1000;
    let any = false;
    for (const s of slots) {
      const r = s.el.getBoundingClientRect();
      const x = r.left - cr.left, y = r.top - cr.top;
      s.visible = s.ready && r.width > 4 && r.height > 4 && y < h && y + r.height > 0 && x < w && x + r.width > 0;
      if (!s.visible) continue;
      any = true;
      const k = opts.reduced ? 1 : 1 - Math.exp(-dt * 3.2);
      s.lit += (s.litTarget - s.lit) * k;
      s.appear = Math.min(1, s.appear + dt * 1.2);
      s.px += (s.tx - s.px) * (1 - Math.exp(-dt * 4));
      s.py += (s.ty - s.py) * (1 - Math.exp(-dt * 4));
      // lit objects turn slowly on their shelf; dark ones barely breathe
      if (!opts.reduced) s.spin += dt * (0.05 + s.lit * 0.3);
      const pass = s.scrollTurn ? MathUtils.clamp((y + r.height / 2 - h / 2) / h, -1, 1) : 0;
      s.holder.rotation.y = TURN[s.id] + s.spin + pass * 0.9 + s.px * 0.6;
      s.holder.rotation.x = -s.py * 0.25 + pass * 0.12;
      const e = 1 - Math.pow(1 - s.appear, 3);
      s.holder.scale.setScalar(Math.max(0.001, opts.reduced ? 1 : 0.6 + 0.4 * e));
      s.holder.position.y = opts.reduced ? 0 : (1 - e) * -0.4 + Math.sin(t * 0.9 + s.spin) * 0.015;
      const L = s.lit;
      s.lamp.intensity = 8 + L * 50;
      s.rim.intensity = 6 + L * 26;
      s.fill.intensity = 0.7 + L * 0.5;
      s.key.intensity = 0.6 + L * 1.1;
      s.scene.environmentIntensity = 0.45 + L * 0.45;
      // fit the unit sphere inside the slot, whatever its shape
      const aspect = r.width / r.height;
      s.camera.aspect = aspect;
      const vf = MathUtils.degToRad(s.camera.fov);
      const hf = 2 * Math.atan(Math.tan(vf / 2) * aspect);
      const d = (1.08 / Math.sin(Math.min(vf, hf) / 2)) / ZOOM[s.id];
      // aim above the object so it sits low in the niche, near the shelf
      const lift = Math.max(0, 1 / aspect - 1) * 0.55 + 0.12;
      s.camera.position.set(0, d * 0.14 + lift, d);
      s.camera.lookAt(0, lift, 0);
      s.camera.updateProjectionMatrix();
    }
    // when every slot has left the screen, wipe the last frame once
    if (!any) {
      if (drew) { renderer.setScissorTest(false); renderer.clear(); drew = false; }
      return;
    }
    drew = true;
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);
    for (const s of slots) {
      if (!s.visible) continue;
      const r = s.el.getBoundingClientRect();
      const x = r.left - cr.left, y = r.top - cr.top;
      const yy = h - (y + r.height);
      renderer.setViewport(x, yy, r.width, r.height);
      renderer.setScissor(x, yy, r.width, r.height);
      renderer.render(s.scene, s.camera);
    }
    dirty = false;
  };
  raf = requestAnimationFrame(tick);

  return {
    register,
    setActive(on: boolean) {
      if (on && !active) dirty = true;
      if (!on && active) { renderer.setScissorTest(false); renderer.clear(); drew = false; }
      active = on;
    },
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); pmrem.dispose(); },
  };
}

export function webglOK() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}
