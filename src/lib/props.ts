/**
 * The five key-art objects, modelled in code so each one is plainly about its
 * love language: a love letter, an hourglass, a wrapped gift, breakfast on a
 * tray, and two hands reaching for each other (hand meshes from the
 * MIT-licensed WebXR Input Profiles). Each builder returns a group standing on
 * y = 0; the stage scales it to size. `update` runs every frame for anything
 * that moves on its own (the hourglass sand).
 */
import {
  CanvasTexture, Color, CylinderGeometry, ConeGeometry, DoubleSide, ExtrudeGeometry, Group, LatheGeometry,
  Mesh, MeshPhysicalMaterial, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2,
  type Material, type Object3D,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface Prop { root: Group; update?: (t: number) => void }
type Id = 'words' | 'time' | 'gifts' | 'acts' | 'touch';

const phys = (o: ConstructorParameters<typeof MeshPhysicalMaterial>[0]) => new MeshPhysicalMaterial(o);
const paper = () => phys({ color: 0xf6ecdc, roughness: 0.88, sheen: 0.4, sheenColor: new Color(0xffffff), side: DoubleSide });
const ceramic = () => phys({ color: 0xfbf6ef, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.15 });
const gold = () => phys({ color: 0xe2b04a, metalness: 1, roughness: 0.28 });
const glass = () => phys({ color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.2, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false, side: DoubleSide });
const satin = (c: number) => phys({ color: c, roughness: 0.32, sheen: 1, sheenRoughness: 0.35, sheenColor: new Color(0xffffff) });

const mesh = (g: ConstructorParameters<typeof Mesh>[0], m: Material, at?: [number, number, number], rot?: [number, number, number]) => {
  const o = new Mesh(g, m);
  if (at) o.position.set(...at);
  if (rot) o.rotation.set(...rot);
  return o;
};

/* ---------------------------------------------------------------- words */
async function letterTexture() {
  try { await document.fonts.load('700 64px "Mona Sans"'); } catch { /* falls back to system sans */ }
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 860;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f8f0e3';
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = 'rgba(179,32,47,0.16)';
  g.lineWidth = 3;
  for (let y = 250; y < 820; y += 92) { g.beginPath(); g.moveTo(90, y); g.lineTo(934, y); g.stroke(); }
  g.fillStyle = '#4a1a20';
  g.translate(512, 0);
  g.rotate(-0.025);
  g.textAlign = 'center';
  g.font = '800 104px "Mona Sans", system-ui, sans-serif';
  ['I’m so', 'proud', 'of you.'].forEach((l, i) => g.fillText(l, 0, 300 + i * 150));
  g.font = '600 60px "Mona Sans", system-ui, sans-serif';
  g.fillStyle = '#b3202f';
  g.fillText('— me', 200, 740);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

async function words(): Promise<Prop> {
  const root = new Group();
  const env = new Group();
  const W = 1.6, H = 1.0;
  const p = paper();
  env.add(mesh(new RoundedBoxGeometry(W, H, 0.02, 2, 0.008), p, [0, H / 2, 0]));
  // the open flap folds up behind the letter
  const flap = new Shape([new Vector2(-W / 2, 0), new Vector2(W / 2, 0), new Vector2(0, 0.5)]);
  env.add(mesh(new ExtrudeGeometry(flap, { depth: 0.01, bevelEnabled: false }), p, [0, H, -0.02], [-0.25, 0, 0]));
  // the letter, pulled halfway out
  const tex = await letterTexture();
  const sheet = new Mesh(new RoundedBoxGeometry(1.42, 1.19, 0.008, 2, 0.003), [p, p, p, p, phys({ map: tex, roughness: 0.85, sheen: 0.3 }), p]);
  sheet.position.set(0, H * 0.5 + 0.62, 0.016);
  sheet.rotation.z = 0.03;
  env.add(sheet);
  // front pocket with the classic V
  const front = new Shape([new Vector2(-W / 2, 0), new Vector2(W / 2, 0), new Vector2(W / 2, 0.68), new Vector2(0, 0.34), new Vector2(-W / 2, 0.68)]);
  env.add(mesh(new ExtrudeGeometry(front, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 1 }), paper(), [0, 0, 0.03]));
  // wax seal on the point of the V
  const wax = phys({ color: 0xf2473b, roughness: 0.3, clearcoat: 0.6 });
  env.add(mesh(new CylinderGeometry(0.13, 0.14, 0.035, 40), wax, [0, 0.33, 0.06], [Math.PI / 2, 0, 0]));
  env.add(mesh(new TorusGeometry(0.085, 0.014, 12, 40), wax, [0, 0.33, 0.08]));
  env.rotation.x = -0.08;
  root.add(env);
  return { root };
}

/* ----------------------------------------------------------------- time */
function time(): Prop {
  const root = new Group();
  const Hh = 1.6, neck = 0.035;
  const profile: Vector2[] = [];
  for (let k = 0; k <= 64; k++) {
    const y = (k / 64) * Hh;
    const u = Math.min(1, Math.abs(y - Hh / 2) / (Hh / 2));
    profile.push(new Vector2(neck + 0.42 * Math.sin(u * Math.PI * 0.86), y));
  }
  const g = glass();
  root.add(mesh(new LatheGeometry(profile, 72), g, [0, 0.1, 0]));
  const metal = gold();
  for (const y of [0.05, Hh + 0.15]) root.add(mesh(new CylinderGeometry(0.56, 0.56, 0.1, 64), metal, [0, y, 0]));
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + 0.4;
    root.add(mesh(new CylinderGeometry(0.028, 0.028, Hh, 16), metal, [Math.cos(a) * 0.5, Hh / 2 + 0.1, Math.sin(a) * 0.5]));
  }
  const sand = phys({ color: 0xf4c86a, roughness: 1 });
  const top = mesh(new ConeGeometry(0.3, 0.36, 48), sand);
  top.rotation.x = Math.PI;
  const topWrap = new Group(); topWrap.position.y = 0.1 + Hh / 2 + 0.02; topWrap.add(top); top.position.y = 0.18;
  const bottom = mesh(new ConeGeometry(0.34, 0.3, 48), sand);
  const botWrap = new Group(); botWrap.position.y = 0.1; botWrap.add(bottom); bottom.position.y = 0.15;
  const stream = mesh(new CylinderGeometry(0.008, 0.008, Hh / 2, 8), sand, [0, 0.1 + Hh / 4, 0]);
  root.add(topWrap, botWrap, stream);
  const update = (t: number) => {
    const p = (t % 40) / 40; // forty seconds of sand, then it starts again
    const a = Math.max(0.02, 1 - p), b = Math.max(0.12, p);
    topWrap.scale.set(Math.sqrt(a), a, Math.sqrt(a));
    botWrap.scale.set(Math.sqrt(b), b, Math.sqrt(b));
    stream.visible = p < 0.98;
  };
  update(14);
  return { root, update };
}

/* ---------------------------------------------------------------- gifts */
function gifts(): Prop {
  const root = new Group();
  const box = phys({ color: 0xfbf3ea, roughness: 0.42, sheen: 0.5, sheenColor: new Color(0xffffff) });
  const rib = satin(0xec5aa0);
  root.add(mesh(new RoundedBoxGeometry(1, 0.72, 1, 3, 0.025), box, [0, 0.36, 0]));
  root.add(mesh(new RoundedBoxGeometry(1.06, 0.17, 1.06, 3, 0.025), box, [0, 0.78, 0]));
  root.add(mesh(new RoundedBoxGeometry(0.16, 0.88, 1.075, 2, 0.01), rib, [0, 0.44, 0]));
  root.add(mesh(new RoundedBoxGeometry(1.075, 0.88, 0.16, 2, 0.01), rib, [0, 0.44, 0]));
  // the bow: two loops, a knot and two tails
  const loop = new TorusGeometry(0.17, 0.045, 16, 48);
  for (const s of [-1, 1]) {
    const l = mesh(loop, rib, [s * 0.17, 0.92, 0], [0.2, s * 0.3, s * 0.22]);
    l.scale.set(1.2, 0.55, 0.42);
    root.add(l);
    const tail = mesh(new RoundedBoxGeometry(0.11, 0.02, 0.36, 2, 0.008), rib, [s * 0.1, 0.875, 0.2], [0.15, s * 0.5, 0]);
    root.add(tail);
  }
  root.add(mesh(new SphereGeometry(0.07, 24, 16), rib, [0, 0.9, 0]));
  return { root };
}

/* ----------------------------------------------------------------- acts */
function acts(): Prop {
  const root = new Group();
  const wood = phys({ color: 0xc9935e, roughness: 0.55, clearcoat: 0.4 });
  root.add(mesh(new RoundedBoxGeometry(1.7, 0.05, 1.05, 2, 0.02), wood, [0, 0.025, 0]));
  for (const [w, d, x, z] of [[1.7, 0.04, 0, 0.505], [1.7, 0.04, 0, -0.505], [0.04, 1.05, 0.83, 0], [0.04, 1.05, -0.83, 0]] as const)
    root.add(mesh(new RoundedBoxGeometry(w, 0.12, d, 2, 0.015), wood, [x, 0.08, z]));
  const cer = ceramic();
  // mug of coffee
  const mugProfile = [new Vector2(0, 0), new Vector2(0.16, 0), new Vector2(0.17, 0.02), new Vector2(0.17, 0.32), new Vector2(0.15, 0.32), new Vector2(0.15, 0.03), new Vector2(0, 0.03)];
  const mug = new Group();
  mug.add(mesh(new LatheGeometry(mugProfile, 48), cer));
  mug.add(mesh(new CylinderGeometry(0.15, 0.15, 0.01, 40), phys({ color: 0x3a1a0c, roughness: 0.15, clearcoat: 1 }), [0, 0.27, 0]));
  const handle = mesh(new TorusGeometry(0.08, 0.022, 12, 32, Math.PI), cer, [0.17, 0.16, 0], [0, 0, -Math.PI / 2]);
  mug.add(handle);
  mug.position.set(0.48, 0.05, -0.12);
  root.add(mug);
  // plate with two slices of toast
  const plate = [new Vector2(0, 0), new Vector2(0.26, 0), new Vector2(0.34, 0.035), new Vector2(0.33, 0.045), new Vector2(0.25, 0.015), new Vector2(0, 0.015)];
  const p = new Group();
  p.add(mesh(new LatheGeometry(plate, 48), cer));
  const toast = phys({ color: 0xdca05a, roughness: 0.8 });
  p.add(mesh(new RoundedBoxGeometry(0.3, 0.045, 0.3, 3, 0.03), toast, [-0.05, 0.04, 0], [0, 0.3, 0]));
  p.add(mesh(new RoundedBoxGeometry(0.3, 0.045, 0.3, 3, 0.03), toast, [0.06, 0.08, 0.03], [0.05, -0.25, 0]));
  p.add(mesh(new RoundedBoxGeometry(0.09, 0.025, 0.09, 2, 0.01), phys({ color: 0xf7e7a0, roughness: 0.4 }), [0.06, 0.115, 0.03], [0, 0.4, 0]));
  p.position.set(-0.32, 0.05, 0.02);
  root.add(p);
  // a folded napkin and a spoon
  root.add(mesh(new RoundedBoxGeometry(0.34, 0.025, 0.2, 2, 0.01), satin(0x16a86e), [0.2, 0.07, 0.3], [0, -0.2, 0]));
  const spoon = new Group();
  spoon.add(mesh(new RoundedBoxGeometry(0.3, 0.012, 0.025, 2, 0.005), gold()));
  const bowl = mesh(new SphereGeometry(0.045, 20, 12), gold(), [0.17, 0, 0]);
  bowl.scale.set(1.3, 0.35, 0.9);
  spoon.add(bowl);
  spoon.position.set(0.2, 0.09, 0.3);
  spoon.rotation.y = -0.2;
  root.add(spoon);
  // juice
  const g = glass();
  root.add(mesh(new CylinderGeometry(0.09, 0.08, 0.26, 32, 1, true), g, [0.62, 0.18, 0.3]));
  root.add(mesh(new CylinderGeometry(0.083, 0.075, 0.19, 32), phys({ color: 0xf39a2b, roughness: 0.2, transparent: true, opacity: 0.85 }), [0.62, 0.15, 0.3]));
  return { root };
}

/* ---------------------------------------------------------------- touch */
async function touch(loader: GLTFLoader, url: (name: string) => string): Promise<Prop> {
  const root = new Group();
  const skin = phys({ color: 0xf7e3d6, roughness: 0.48, sheen: 0.6, sheenColor: new Color(0xffd6cf) });
  const [l, r] = await Promise.all([loader.loadAsync(url('hand-left')), loader.loadAsync(url('hand-right'))]);
  const place = (o: Object3D, side: -1 | 1) => {
    o.traverse((m) => { if ((m as Mesh).isMesh) { (m as Mesh).material = skin; (m as Mesh).frustumCulled = false; } });
    o.scale.setScalar(6);
    const g = new Group();
    g.add(o);
    // the model's fingers run along -y: roll the palm, then turn the hand to reach across the gap
    o.rotation.y = side < 0 ? -1.2 : 1.9;
    const reach = new Group();
    reach.add(g);
    reach.rotation.z = -side * (Math.PI / 2 - 0.12);
    reach.position.set(side * 0.86, 0.45 + (side < 0 ? 0.04 : -0.04), 0);
    return reach;
  };
  root.add(place(l.scene, -1), place(r.scene, 1));
  return { root };
}

export async function buildProp(id: Id, loader: GLTFLoader, url: (name: string) => string): Promise<Prop> {
  switch (id) {
    case 'words': return words();
    case 'time': return time();
    case 'gifts': return gifts();
    case 'acts': return acts();
    case 'touch': return touch(loader, url);
  }
}
