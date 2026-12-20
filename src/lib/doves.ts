/**
 * White doves, modelled in code: an ellipsoid body, a head with a small
 * beak and eyes, a fanned tail and two-part wings with scalloped feathers.
 * They fly across the evening in camera space, flap, glide, and drift up
 * faster while the page scrolls down.
 */
import {
  ConeGeometry, DoubleSide, Group, MathUtils, Mesh, MeshStandardMaterial, Shape, ShapeGeometry,
  SphereGeometry, type Camera,
} from 'three';

const feather = new MeshStandardMaterial({ color: 0xfbf6ee, roughness: 0.82, metalness: 0, side: DoubleSide });
const beakMat = new MeshStandardMaterial({ color: 0xc9a08f, roughness: 0.6 });
const eyeMat = new MeshStandardMaterial({ color: 0x1a1410, roughness: 0.3 });

/** shapes are drawn in x (span) / y (forward), then laid flat with forward = +z */
function flat(shape: Shape) {
  const g = new ShapeGeometry(shape, 6);
  g.rotateX(Math.PI / 2);
  return g;
}

/** a trailing edge of rounded feather tips from (x0, y0) to (x1, y1) */
function scallop(s: Shape, x0: number, y0: number, x1: number, y1: number, n: number, depth: number) {
  for (let i = 1; i <= n; i++) {
    const ta = (i - 1) / n, tb = i / n, tm = (ta + tb) / 2;
    s.quadraticCurveTo(MathUtils.lerp(x0, x1, tm), MathUtils.lerp(y0, y1, tm) - depth, MathUtils.lerp(x0, x1, tb), MathUtils.lerp(y0, y1, tb));
  }
}

function innerWing() {
  const s = new Shape();
  s.moveTo(0, 0.16);
  s.quadraticCurveTo(0.3, 0.2, 0.56, 0.12);
  s.lineTo(0.56, -0.2);
  scallop(s, 0.56, -0.2, 0, -0.3, 5, 0.07);
  s.closePath();
  return flat(s);
}

function outerWing() {
  const s = new Shape();
  s.moveTo(0, 0.12);
  s.quadraticCurveTo(0.45, 0.12, 0.86, -0.06);
  // long primaries fan back from the tip
  const tips: [number, number][] = [[0.8, -0.16], [0.7, -0.22], [0.58, -0.26], [0.45, -0.27], [0.3, -0.25], [0.14, -0.23], [0, -0.2]];
  let [px, py] = [0.86, -0.06];
  for (const [x, y] of tips) {
    s.quadraticCurveTo((px + x) / 2 + 0.03, Math.min(py, y) - 0.06, x, y);
    [px, py] = [x, y];
  }
  s.closePath();
  return flat(s);
}

function tail() {
  const s = new Shape();
  s.moveTo(-0.07, 0);
  s.lineTo(-0.2, -0.36);
  scallop(s, -0.2, -0.36, 0.2, -0.36, 6, 0.05);
  s.lineTo(0.07, 0);
  s.closePath();
  return flat(s);
}

interface Dove { root: Group; wings: { inner: Group; outer: Group }[]; speed: number; phase: number; rate: number; dir: number; depth: number; y: number; glide: number }

export function createDoves(camera: Camera, count: number) {
  const flock = new Group();
  camera.add(flock);
  const body = new SphereGeometry(0.5, 24, 16);
  const head = new SphereGeometry(0.12, 18, 12);
  const eye = new SphereGeometry(0.016, 8, 6);
  const beak = new ConeGeometry(0.03, 0.1, 10);
  beak.rotateX(Math.PI / 2);
  const gInner = innerWing(), gOuter = outerWing(), gTail = tail();

  const make = (): Dove => {
    const root = new Group();
    const torso = new Mesh(body, feather);
    torso.scale.set(0.34, 0.3, 0.86);
    root.add(torso);
    const h = new Mesh(head, feather);
    h.position.set(0, 0.1, 0.42);
    root.add(h);
    const b = new Mesh(beak, beakMat);
    b.position.set(0, 0.08, 0.56);
    root.add(b);
    for (const sx of [-1, 1]) {
      const e = new Mesh(eye, eyeMat);
      e.position.set(0.085 * sx, 0.13, 0.48);
      root.add(e);
    }
    const t = new Mesh(gTail, feather);
    t.position.set(0, 0.02, -0.36);
    t.rotation.x = -0.12;
    root.add(t);
    const wings: Dove['wings'] = [];
    for (const sx of [1, -1]) {
      const side = new Group();
      side.scale.x = sx; // the left wing is the right one, mirrored
      side.position.set(0, 0.08, 0.1);
      const inner = new Group();
      inner.position.x = 0.12;
      inner.add(new Mesh(gInner, feather));
      const outer = new Group();
      outer.position.x = 0.55;
      outer.add(new Mesh(gOuter, feather));
      inner.add(outer);
      side.add(inner);
      root.add(side);
      wings.push({ inner, outer });
    }
    flock.add(root);
    return { root, wings, speed: 0, phase: Math.random() * 6, rate: 0, dir: 1, depth: 0, y: 0, glide: 0 };
  };

  const doves: Dove[] = [];
  let halfW = 4, halfH = 3;
  const spawn = (d: Dove, anywhere: boolean) => {
    d.depth = MathUtils.randFloat(7, 15);
    d.dir = Math.random() < 0.5 ? 1 : -1;
    d.speed = MathUtils.randFloat(0.9, 1.6);
    d.rate = MathUtils.randFloat(7, 9.5);
    d.y = MathUtils.randFloat(-0.9, 0.9);
    d.glide = Math.random() * 4;
    const span = halfW * (d.depth / 10) + 1.5;
    d.root.position.set(anywhere ? MathUtils.randFloat(-span, span) : -d.dir * span, d.y * halfH * (d.depth / 10), -d.depth);
    d.root.scale.setScalar(MathUtils.randFloat(0.38, 0.55));
  };
  for (let i = 0; i < count; i++) { const d = make(); spawn(d, true); doves.push(d); }

  return {
    /** visible half-width and half-height at 10 units from the camera */
    resize(fovDeg: number, aspect: number) {
      halfH = Math.tan(MathUtils.degToRad(fovDeg / 2)) * 10;
      halfW = halfH * aspect;
    },
    /** dt in seconds; lift = how far the page scrolled this frame (camera units) */
    update(dt: number, t: number, lift: number) {
      for (const d of doves) {
        const span = halfW * (d.depth / 10) + 1.5;
        const p = d.root.position;
        p.x += d.dir * d.speed * dt;
        // scrolling down the page sends the birds up past the camera
        p.y += lift * (14 / d.depth) + Math.sin(t * 0.7 + d.phase) * 0.12 * dt;
        const top = halfH * (d.depth / 10) + 1.2;
        if (Math.abs(p.x) > span || p.y > top || p.y < -top) spawn(d, false);
        // flap in bursts, then glide with the wings held up a little
        d.glide -= dt;
        if (d.glide < -2.2) d.glide = MathUtils.randFloat(1.5, 4);
        const flapping = d.glide > 0 ? 1 : 0.12;
        d.phase += dt * d.rate * (0.35 + 0.65 * flapping);
        const f = Math.sin(d.phase);
        for (const w of d.wings) {
          w.inner.rotation.z = (0.18 + f * 0.75 * flapping) + (1 - flapping) * 0.12;
          w.outer.rotation.z = Math.sin(d.phase - 0.7) * 0.6 * flapping + 0.05;
        }
        d.root.position.y += -f * 0.006 * flapping;
        // face the direction of flight, three-quarters on so the wings read
        d.root.rotation.set(0.12 - f * 0.05 * flapping, d.dir * Math.PI / 2 - d.dir * 0.55, d.dir * -0.08);
      }
    },
    dispose() { camera.remove(flock); body.dispose(); head.dispose(); eye.dispose(); beak.dispose(); gInner.dispose(); gOuter.dispose(); gTail.dispose(); },
  };
}
