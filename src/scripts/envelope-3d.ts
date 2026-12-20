/**
 * The sealed letter: a real-time 3D envelope, built entirely in code.
 *
 * One sticky canvas sits behind the hero and the letter section. The
 * envelope first rides in the hero's slot showing its address side, then
 * lifts to centre stage and flips to the seal. Scrolling cracks the wax
 * seal, swings the flap open, draws the letter out and drops the envelope
 * away; the letter opens its gate fold (two half panels) to face you and the HTML sheet
 * (the real, accessible content) is pinned exactly over it and writes in.
 *
 * Keepsake polaroids (studio renders of the five love languages) peek
 * out from behind the envelope in the hero and slide out from behind the
 * letter, one per language, as its lines write in.
 *
 * Loaded lazily from home-motion.ts, only with motion allowed and WebGL.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

type Opts = {
  scene: HTMLElement; // wrapper around hero + letter section (drives progress)
  host: HTMLElement; // sticky canvas host
  slot: HTMLElement; // hero slot the envelope rides in
  pin: HTMLElement; // sticky layer that holds the HTML sheet
  sheet: HTMLElement; // the HTML letter, positioned over the 3D one
  section: HTMLElement; // letter section (its height sets the scroll length)
  go?: (y: number) => void; // smooth-scroll to a page offset (Lenis), if any
  photos?: { src: string; label: string; ink: string }[]; // the five keepsakes, in letter order
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const eio = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eout = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

// story beats, in screens scrolled since the top of the scene.
// `end` is where the scene lets go: the next section rises while the letter is sent away.
const T = {
  lift: [0.05, 0.9], crack: [0.9, 1.3], flap: [1.22, 1.9], slide: [1.85, 2.65],
  drop: [2.4, 3.05], unfoldA: [2.62, 3.15], unfoldC: [2.88, 3.42], centre: [2.6, 3.45],
  write: 3.45, out: [4.95, 5.7], end: 4.95,
} as const;

// envelope + letter proportions (world units)
const W = 2.2, H = 1.4, FD = 0.86;
const LW = W * 0.9, LH = H * 0.93;
// polaroid (letter units): white frame, square photo, caption strip
const PW = 0.78, PH = PW * (620 / 512);

const PLUM = '#5a2a82', DEEP = '#3b1c58', PINK = '#f3c4dc';
// the envelope is plum card so it stands off the lilac page; the wax is rose
const CARD = '#3a1858', WAX = '#7a0f36';

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!] as const;
}

/** paper: base colour, soft fibres and fine grain */
function paper(ctx: CanvasRenderingContext2D, w: number, h: number, base: string, seed = 1, dark = false) {
  let s = seed * 9301;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  ctx.lineCap = 'round';
  for (let i = 0; i < (w * h) / 260; i++) {
    const x = rnd() * w, y = rnd() * h, l = 4 + rnd() * 14, a = rnd() * Math.PI;
    ctx.strokeStyle = rnd() > 0.5 ? `rgba(40,16,64,${0.05 + rnd() * 0.06})` : `rgba(255,255,255,${dark ? 0.04 + rnd() * 0.06 : 0.25 + rnd() * 0.3})`;
    ctx.lineWidth = 0.6 + rnd() * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + rnd() * 3, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * 10;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

function tex(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** the address side: "For you" in script and a postage stamp */
function addressTexture() {
  const [c, x] = makeCanvas(1024, 652);
  paper(x, 1024, 652, CARD, 3, true);
  // stamp
  const sx = 790, sy = 60, sw = 160, sh = 196;
  x.fillStyle = '#fff';
  x.fillRect(sx - 10, sy - 10, sw + 20, sh + 20);
  x.fillStyle = CARD;
  for (let i = 0; i <= 10; i++) {
    for (const [px, py] of [[sx - 10 + i * (sw + 20) / 10, sy - 10], [sx - 10 + i * (sw + 20) / 10, sy + sh + 10], [sx - 10, sy - 10 + i * (sh + 20) / 10], [sx + sw + 10, sy - 10 + i * (sh + 20) / 10]]) {
      x.beginPath(); x.arc(px!, py!, 6, 0, Math.PI * 2); x.fill();
    }
  }
  x.fillStyle = PINK; x.fillRect(sx, sy, sw, sh);
  x.fillStyle = PLUM;
  x.font = '700 92px "Dancing Script"'; x.textAlign = 'center';
  x.fillText('love', sx + sw / 2, sy + 118);
  x.font = '600 22px Figtree'; x.fillText('30 questions', sx + sw / 2, sy + 168);
  // postmark: rings and waves over the stamp corner
  x.strokeStyle = 'rgba(243,196,220,0.5)'; x.lineWidth = 3;
  x.beginPath(); x.arc(sx - 6, sy + 150, 62, 0, Math.PI * 2); x.stroke();
  x.beginPath(); x.arc(sx - 6, sy + 150, 50, 0, Math.PI * 2); x.stroke();
  x.font = '600 16px Figtree'; x.fillStyle = 'rgba(243,196,220,0.6)'; x.fillText('LOVE LANGUAGE LAB', sx - 6, sy + 156);
  for (let k = 0; k < 4; k++) {
    x.beginPath();
    for (let i = 0; i <= 40; i++) { const px = sx + 60 + i * 6, py = sy + 120 + k * 16 + Math.sin(i * 0.6) * 5; i ? x.lineTo(px, py) : x.moveTo(px, py); }
    x.stroke();
  }
  // address
  x.textAlign = 'left'; x.fillStyle = PINK;
  x.font = '700 150px "Dancing Script"';
  x.fillText('For you', 150, 420);
  x.strokeStyle = 'rgba(243,196,220,0.35)'; x.lineWidth = 2;
  for (let k = 0; k < 2; k++) { x.beginPath(); x.moveTo(160, 480 + k * 56); x.lineTo(700, 480 + k * 56); x.stroke(); }
  return tex(c);
}

/** inside lining: pink with a fine plum lattice */
function linerTexture() {
  const [c, x] = makeCanvas(512, 512);
  x.fillStyle = PINK; x.fillRect(0, 0, 512, 512);
  x.strokeStyle = 'rgba(90,42,130,0.22)'; x.lineWidth = 2;
  for (let i = -512; i < 1024; i += 28) {
    x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 512, 512); x.stroke();
    x.beginPath(); x.moveTo(i, 512); x.lineTo(i + 512, 0); x.stroke();
  }
  x.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 512; i += 28) for (let j = 0; j < 512; j += 28) { x.beginPath(); x.arc(i + 14, j, 2.4, 0, Math.PI * 2); x.fill(); }
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** envelope paper for the pocket and flap, with the side folds drawn in */
function pocketTexture() {
  const [c, x] = makeCanvas(1024, 652);
  paper(x, 1024, 652, CARD, 5, true);
  // fold seams from the bottom corners to the middle
  x.strokeStyle = 'rgba(20,6,34,0.35)'; x.lineWidth = 3;
  x.beginPath(); x.moveTo(0, 652); x.lineTo(512, 300); x.lineTo(1024, 652); x.stroke();
  x.strokeStyle = 'rgba(255,255,255,0.14)'; x.lineWidth = 2;
  x.beginPath(); x.moveTo(0, 648); x.lineTo(512, 296); x.lineTo(1024, 648); x.stroke();
  return tex(c);
}

/** the letter: one tall sheet, faint rules and two fold creases */
function letterTexture() {
  const w = 1024, h = Math.round((1024 * 2 * LH) / LW);
  const [c, x] = makeCanvas(w, h);
  paper(x, w, h, '#fffefe', 7);
  for (const k of [1, 3]) {
    const y = (h * k) / 4;
    const g = x.createLinearGradient(0, y - 18, 0, y + 18);
    g.addColorStop(0, 'rgba(90,60,120,0)'); g.addColorStop(0.5, 'rgba(90,60,120,0.09)'); g.addColorStop(0.52, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(90,60,120,0)');
    x.fillStyle = g; x.fillRect(0, y - 18, w, 36);
  }
  return tex(c);
}

/** emboss for the seal: a ring and a script L, white on black */
function sealBump() {
  const [c, x] = makeCanvas(512, 512);
  const g = x.createRadialGradient(256, 256, 120, 256, 256, 256);
  g.addColorStop(0, '#000'); g.addColorStop(0.8, '#222'); g.addColorStop(1, '#666');
  x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  x.strokeStyle = '#fff'; x.lineWidth = 10;
  x.beginPath(); x.arc(256, 256, 168, 0, Math.PI * 2); x.stroke();
  x.lineWidth = 4;
  x.beginPath(); x.arc(256, 256, 146, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#fff'; x.font = '700 250px "Dancing Script"'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('L', 248, 270);
  return tex(c, false);
}

/** a polaroid: white frame with grain, the photo once it loads, a handwritten caption */
function polaroidTexture(src: string, label: string, ink: string) {
  const [c, x] = makeCanvas(512, 620);
  paper(x, 512, 620, '#fdfcfa', label.length + 11);
  x.fillStyle = '#e9e1f4'; x.fillRect(26, 26, 460, 460);
  x.fillStyle = ink; x.font = '700 64px "Dancing Script"'; x.textAlign = 'center';
  x.fillText(label, 256, 574);
  const t = tex(c);
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    x.drawImage(img, 26, 26, 460, 460);
    // a soft sheen across the print
    const g = x.createLinearGradient(26, 26, 486, 486);
    g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.05)');
    x.fillStyle = g; x.fillRect(26, 26, 460, 460);
    x.strokeStyle = 'rgba(42,26,61,0.12)'; x.lineWidth = 2; x.strokeRect(26, 26, 460, 460);
    t.needsUpdate = true;
  };
  img.src = src;
  return t;
}

function softShadow() {
  const [c, x] = makeCanvas(256, 256);
  const g = x.createRadialGradient(128, 128, 10, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return tex(c, false);
}

/** shape uvs come out in shape units; map them to 0..1 */
function fitUV(t: THREE.Texture, w: number, h: number, ox: number, oy: number) {
  const c = t.clone();
  c.repeat.set(1 / w, 1 / h);
  c.offset.set(ox, oy);
  c.needsUpdate = true;
  return c;
}

/** a wax blob outline, slightly uneven */
const sealR = 0.23;
const rAt = (a: number) => sealR * (1 + 0.055 * Math.sin(a * 5 + 0.4) + 0.03 * Math.sin(a * 11 + 1.3) + 0.02 * Math.sin(a * 17));

function sealHalves() {
  const top = Math.PI / 2, bottom = Math.PI * 1.5;
  const crack: [number, number][] = [];
  const n = 7;
  for (let i = 0; i <= n; i++) {
    const y = lerp(-rAt(bottom), rAt(top), i / n);
    const x = i === 0 || i === n ? 0 : (i % 2 ? 0.035 : -0.03) + Math.sin(i * 2.1) * 0.012;
    crack.push([x, y]);
  }
  const outline = (a0: number, a1: number) => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 40; i++) { const a = lerp(a0, a1, i / 40); pts.push([Math.cos(a) * rAt(a), Math.sin(a) * rAt(a)]); }
    return pts;
  };
  const left = [...outline(top, bottom), ...crack];
  const right = [...outline(-Math.PI / 2, Math.PI / 2), ...[...crack].reverse()];
  const geo = (pts: [number, number][]) => {
    const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.022, bevelSegments: 4, curveSegments: 8 });
    g.computeVertexNormals();
    return g;
  };
  return [geo(left), geo(right)] as const;
}

export function startEnvelope(o: Opts) {
  const mobile = () => innerWidth < 760;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile() ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setClearColor(0x000000, 0);
  o.host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(-3, 4, 6);
  const fill = new THREE.DirectionalLight(0xf3c4dc, 0.7);
  fill.position.set(4, -2, 3);
  scene.add(key, fill, new THREE.HemisphereLight(0xffffff, 0xc9b4f7, 0.45));

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.set(0, 0, 10);

  // materials
  const paperMat = (map: THREE.Texture, side: THREE.Side = THREE.FrontSide) =>
    new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.35, roughness: 0.9, metalness: 0, side });
  const liner = linerTexture();
  const pocket = pocketTexture();
  const address = addressTexture();
  const letterTex = letterTexture();
  const shadowTex = softShadow();

  // envelope: rig (position/scale) > tilt (rotation) > parts
  const envRig = new THREE.Group();
  const envTilt = new THREE.Group();
  envRig.add(envTilt);
  scene.add(envRig);

  const linerMat = paperMat(liner);
  liner.repeat.set(2, 1.3);
  const back = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.01), [
    paperMat(pocket), paperMat(pocket), paperMat(pocket), paperMat(pocket), linerMat, paperMat(address),
  ]);
  envTilt.add(back);

  const pocketShape = new THREE.Shape();
  pocketShape.moveTo(-W / 2, -H / 2); pocketShape.lineTo(W / 2, -H / 2); pocketShape.lineTo(W / 2, H / 2);
  pocketShape.lineTo(0.06, -H * 0.04); pocketShape.quadraticCurveTo(0, -H * 0.075, -0.06, -H * 0.04); pocketShape.lineTo(-W / 2, H / 2);
  const pocketMesh = new THREE.Mesh(new THREE.ShapeGeometry(pocketShape, 12), paperMat(fitUV(pocket, W, H, 0.5, 0.5), THREE.DoubleSide));
  pocketMesh.position.z = 0.03;
  envTilt.add(pocketMesh);

  const flapShape = new THREE.Shape();
  flapShape.moveTo(-W / 2, 0); flapShape.lineTo(W / 2, 0); flapShape.lineTo(0.09, -FD + 0.05);
  flapShape.quadraticCurveTo(0, -FD - 0.02, -0.09, -FD + 0.05); flapShape.lineTo(-W / 2, 0);
  const flapGeo = new THREE.ShapeGeometry(flapShape, 12);
  const hinge = new THREE.Group();
  hinge.position.set(0, H / 2, 0.006);
  const flapOut = new THREE.Mesh(flapGeo, paperMat(fitUV(pocket, W, FD, 0.5, 1)));
  const flapIn = new THREE.Mesh(flapGeo, new THREE.MeshStandardMaterial({ map: fitUV(liner, W / 6, FD / 4, 0.5, 1), roughness: 0.85, side: THREE.BackSide }));
  for (const m of [flapOut, flapIn]) { m.position.z = 0.03; hinge.add(m); }
  envTilt.add(hinge);

  // wax seal at the flap tip, in two halves along a crack
  const bump = sealBump();
  const sealTex = fitUV(bump, sealR * 2.3, sealR * 2.3, 0.5, 0.5);
  const sealMat = new THREE.MeshPhysicalMaterial({ color: WAX, roughness: 0.62, metalness: 0, envMapIntensity: 0.25, specularIntensity: 0.25, clearcoat: 0.08, clearcoatRoughness: 0.35, bumpMap: sealTex, bumpScale: 1.1, transparent: true });
  const [gl, gr] = sealHalves();
  const seal = new THREE.Group();
  seal.position.set(0, H / 2 - FD + 0.07, 0.048);
  const halves = [new THREE.Mesh(gl, sealMat.clone()), new THREE.Mesh(gr, sealMat.clone())];
  seal.add(...halves);
  envTilt.add(seal);

  const envShadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.35, H * 1.55), new THREE.MeshBasicMaterial({ map: shadowTex, color: DEEP, transparent: true, opacity: 0.42, depthWrite: false }));
  envShadow.position.set(0.12, -0.2, -0.45);
  envRig.add(envShadow);

  // letter: rig > tilt > body (slides) > middle panel + hinged top and bottom panels
  const letterRig = new THREE.Group();
  const letterTilt = new THREE.Group();
  const body = new THREE.Group();
  letterRig.add(letterTilt); letterTilt.add(body); scene.add(letterRig);
  // gate fold: a full middle panel with half-height panels above and below.
  // v0..v1 is the panel's slice of the one letter texture.
  const panelGeo = (h: number, v0: number, v1: number) => {
    const g = new THREE.PlaneGeometry(LW, h);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setY(i, lerp(v0, v1, uv.getY(i)));
    return g;
  };
  const letterMat = new THREE.MeshStandardMaterial({ map: letterTex, bumpMap: letterTex, bumpScale: 0.2, roughness: 0.95 });
  const backMat = new THREE.MeshStandardMaterial({ map: letterTex, roughness: 0.95, side: THREE.BackSide });
  const panel = (h: number, v0: number, v1: number) => {
    const g = new THREE.Group();
    const geo = panelGeo(h, v0, v1);
    g.add(new THREE.Mesh(geo, letterMat), new THREE.Mesh(geo, backMat));
    return g;
  };
  const midP = panel(LH, 0.25, 0.75);
  body.add(midP);
  const hingeA = new THREE.Group(); hingeA.position.y = LH / 2;
  const pA = panel(LH / 2, 0.75, 1); pA.position.set(0, LH / 4, 0.002); hingeA.add(pA);
  const hingeC = new THREE.Group(); hingeC.position.y = -LH / 2;
  const pC = panel(LH / 2, 0, 0.25); pC.position.set(0, -LH / 4, 0.004); hingeC.add(pC);
  body.add(hingeA, hingeC);
  const letterShadow = new THREE.Mesh(new THREE.PlaneGeometry(LW * 1.3, LH * 2.3), new THREE.MeshBasicMaterial({ map: shadowTex, color: DEEP, transparent: true, opacity: 0, depthWrite: false }));
  letterShadow.position.set(0.1, -0.16, -0.4);
  body.add(letterShadow);

  // keepsakes: polaroids with a slight curl and a soft shadow of their own
  const photos = o.photos ?? [];
  const polaroidGeo = new THREE.PlaneGeometry(PW, PH, 10, 1);
  {
    const pos = polaroidGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) { const k = pos.getX(i) / (PW / 2); pos.setZ(i, 0.022 * k * k); }
    polaroidGeo.computeVertexNormals();
  }
  const polaroidBack = new THREE.MeshStandardMaterial({ color: '#f4f0ec', roughness: 0.85, side: THREE.BackSide });
  const snapShadowGeo = new THREE.PlaneGeometry(PW * 1.35, PH * 1.3);
  const makePolaroid = (map: THREE.Texture) => {
    const g = new THREE.Group();
    // unlit so the prints keep their true colours
    g.add(new THREE.Mesh(polaroidGeo, new THREE.MeshBasicMaterial({ map, color: '#f3f1f5', toneMapped: false })), new THREE.Mesh(polaroidGeo, polaroidBack));
    const sh = new THREE.Mesh(snapShadowGeo, new THREE.MeshBasicMaterial({ map: shadowTex, color: DEEP, transparent: true, opacity: 0.3, depthWrite: false }));
    sh.position.set(0.06, -0.08, -0.05);
    g.add(sh);
    return g;
  };
  const maps = photos.map((p) => polaroidTexture(p.src, p.label, p.ink));
  // on the letter: tucked behind it until their line is written
  const snaps = maps.map((m) => { const g = makePolaroid(m); body.add(g); return g; });
  // in the hero: the first three peek out from behind the envelope
  const peeks = maps.slice(0, 3).map((m) => { const g = makePolaroid(m); g.rotation.y = Math.PI; envTilt.add(g); return g; });
  const peekAt = [[-0.6, 0.22], [0.04, -0.05], [0.64, -0.2]] as const;

  // viewport in world units at z = 0
  let vw = 1, vh = 1, Vh = 1, Vw = 1;
  const resize = () => {
    vw = o.host.clientWidth; vh = o.host.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, mobile() ? 1.5 : 1.75));
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh; camera.updateProjectionMatrix();
    Vh = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    Vw = Vh * camera.aspect;
    // the scene runs for T.end screens; the letter section supplies the rest
    const heroH = o.scene.offsetHeight - o.section.offsetHeight;
    o.section.style.height = `${Math.max(innerHeight * 3, T.end * innerHeight + innerHeight - heroH)}px`;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(o.host);
  resize();

  // pointer tilt (fine pointers only), damped
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e: PointerEvent) => { if (e.pointerType === 'mouse') { tilt.tx = (e.clientY / innerHeight - 0.5) * 2; tilt.ty = (e.clientX / innerWidth - 0.5) * 2; } };
  addEventListener('pointermove', onMove, { passive: true });

  const born = performance.now();
  const v3 = new THREE.Vector3();
  const corners = [new THREE.Vector3(-LW / 2, LH, 0), new THREE.Vector3(LW / 2, -LH, 0)];
  const lines = [...o.sheet.querySelectorAll<HTMLElement>('[data-line]')];
  let running = false, raf = 0, firstFrame = true, wasShown = false, lastFade = '';
  const size = { w: 0, h: 0 };

  // "The languages" links and keyboard focus land where the letter is fully written
  const sceneTop = () => o.scene.getBoundingClientRect().top + scrollY;
  const readY = () => sceneTop() + (T.out[0] - 0.12) * innerHeight;
  const go = (y: number) => (o.go ? o.go(y) : scrollTo({ top: y }));
  const onClick = (e: MouseEvent) => {
    const a = (e.target as Element).closest?.('a[href$="#languages"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); e.stopPropagation();
    go(readY());
    history.replaceState(null, '', '#languages');
  };
  document.addEventListener('click', onClick, true);
  o.sheet.addEventListener('focusin', () => {
    const t = -o.scene.getBoundingClientRect().top / innerHeight;
    if (t < T.write + 0.9 || t > T.out[0]) scrollTo({ top: readY() });
  });
  if (location.hash === '#languages') requestAnimationFrame(() => scrollTo({ top: readY() }));

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    // reads first
    const sr = o.scene.getBoundingClientRect();
    const slot = o.slot.getBoundingClientRect();
    const host = o.host.getBoundingClientRect();
    const pin = o.pin.getBoundingClientRect();
    const t = -sr.top / innerHeight;
    const time = (now - born) / 1000;

    tilt.x += (tilt.tx - tilt.x) * 0.06; tilt.y += (tilt.ty - tilt.y) * 0.06;
    const tw = 1 - seg(t, 0.6, 1.3);

    // hero pose: fit the slot, address side out, slightly turned
    const cx = slot.left + slot.width / 2 - host.left, cy = slot.top + slot.height / 2 - host.top;
    const hs = Math.min((slot.width / vw) * Vw / W, (slot.height / vh) * Vh / H) * (mobile() ? 1 : 1.08);
    const hero = { x: (cx / vw - 0.5) * Vw, y: -(cy / vh - 0.5) * Vh, s: hs, rx: 0.14, ry: Math.PI - 0.3, rz: -0.06 };
    // centre stage: the seal side, facing you
    const cs = Math.min(((mobile() ? 0.84 : 0.62) * Vw) / W, (0.46 * Vh) / H);
    const centre = { x: 0, y: mobile() ? 0.02 * Vh : -0.02 * Vh, s: cs, rx: -0.05, ry: 0, rz: 0.02 };

    const intro = eout(clamp((now - born) / 1600));
    const L = eio(seg(t, T.lift[0], T.lift[1]));
    // a gentle float on arrival that settles after a few seconds
    const calm = 1 - seg(time, 6, 9);
    const bob = Math.sin(time * 1.3) * 0.035 * calm;
    const px = lerp(hero.x, centre.x, L), py = lerp(hero.y, centre.y, L) + bob * lerp(hero.s, centre.s, L) + (1 - intro) * 1.6;
    const ps = lerp(hero.s, centre.s, L);
    const rx = lerp(hero.rx, centre.rx, L) + tilt.x * 0.12 * tw + Math.sin(time * 0.9) * 0.02 * calm;
    const ry = lerp(hero.ry, centre.ry, L) + tilt.y * 0.18 * tw - (1 - intro) * 0.9;
    const rz = lerp(hero.rz, centre.rz, L) + Math.sin(time * 0.7) * 0.012 * calm + (1 - intro) * 0.25;

    const drop = eio(seg(t, T.drop[0], T.drop[1]));
    envRig.position.set(px, py - drop * Vh * 0.95, 0);
    envRig.scale.setScalar(ps);
    envTilt.rotation.set(rx + drop * 0.5, ry, rz - drop * 0.15);
    envRig.visible = drop < 1;

    // the seal cracks: a hairline opens first, then the halves fall away
    const c = seg(t, T.crack[0], T.crack[1]);
    const gap = eout(seg(c, 0, 0.28)), fall = eio(seg(c, 0.3, 1));
    // keepsakes peeking over the envelope's top edge; they duck back down as you scroll
    const peek = eout(seg(time, 1.0, 2.4)) * (1 - eio(seg(t, 0.02, 0.4))) * (mobile() ? 0.55 : 1);
    peeks.forEach((g, i) => {
      const [x, r] = peekAt[i]!;
      const s = 0.74;
      g.visible = peek > 0.002 && L < 0.45;
      g.scale.setScalar(s);
      g.position.set(x, H / 2 - (PH * s) / 2 - 0.03 + peek * PH * s * (0.5 - i * 0.04), 0.07 + i * 0.012);
      g.rotation.z = r * (0.4 + 0.6 * peek);
    });

    halves.forEach((h, i) => {
      const d = i ? 1 : -1;
      h.position.set(d * (gap * 0.018 + fall * 0.42), -fall * fall * 1.5, fall * 0.25);
      h.rotation.set(fall * 1.4, d * fall * 0.7, d * (gap * 0.06 + fall * 1.1));
      (h.material as THREE.MeshPhysicalMaterial).opacity = 1 - seg(c, 0.7, 1);
    });
    seal.visible = c < 1;

    // the flap swings open
    hinge.rotation.x = -eio(seg(t, T.flap[0], T.flap[1])) * Math.PI * 1.03;

    // the letter follows the envelope (without its drop), slides out, then comes to you
    const slide = eio(seg(t, T.slide[0], T.slide[1]));
    const u = eio(seg(t, T.centre[0], T.centre[1]));
    const wide = Vw / Vh > 0.95;
    const fs = wide ? Math.min((0.82 * Vh) / (2 * LH), (0.44 * Vw) / LW) : Math.min((0.84 * Vh) / (2 * LH), (0.92 * Vw) / LW);
    // at the end the letter is sent on, up and out of view
    const out = eio(seg(t, T.out[0], T.out[1]));
    letterRig.position.set(lerp(px, 0, u), lerp(py, (wide ? -0.045 : -0.02) * Vh, u) + out * Vh * 0.55, 0);
    letterRig.scale.setScalar(lerp(ps, fs, u));
    letterTilt.rotation.set(lerp(rx, 0, u) - out * 0.25, lerp(ry, 0, u), lerp(rz, 0, u) + out * 0.12);
    body.position.set(0, lerp(-0.04 + slide * LH * 1.08, 0, u), lerp(0.016, 0, u));
    hingeA.rotation.x = lerp(-Math.PI, 0, eio(seg(t, T.unfoldA[0], T.unfoldA[1])));
    hingeC.rotation.x = lerp(Math.PI, 0, eio(seg(t, T.unfoldC[0], T.unfoldC[1])));
    // hidden while its back would show through the envelope's address side
    letterRig.visible = L > 0.55;
    (letterShadow.material as THREE.MeshBasicMaterial).opacity = 0.3 * u;

    // each keepsake slides out from behind the letter as its line is written
    if (snaps.length) {
      const side = (Vw / fs - LW) / 2, m = (Vh / fs - 2 * LH) / 2;
      const cs = wide ? clamp((side - 0.1) / (PW * 0.92), 0.5, 1.05) : clamp((m * 1.25) / PH, 0.42, 0.78);
      snaps.forEach((g, k) => {
        let x: number, y: number, r: number;
        if (wide) {
          const left = k % 2 === 0;
          x = (left ? -1 : 1) * (LW / 2 + Math.max(side * 0.4, PW * cs * 0.46)) + [0.02, 0.04, -0.12, 0.02, 0.06][k]!;
          y = [0.96, 0.52, 0, -0.6, -0.96][k]!;
          r = [-0.1, 0.08, 0.06, -0.07, -0.05][k]!;
        } else {
          const topRow = k < 2;
          x = topRow ? [-0.5, 0.52][k]! : [-0.62, 0.02, 0.64][k - 2]!;
          y = (topRow ? 1 : -1) * (LH + m * 0.42);
          r = [-0.12, 0.1, 0.08, -0.05, -0.1][k]!;
        }
        const st = T.write + (2 + k) * 0.13;
        const e = eio(seg(t, st - 0.1, st + 0.4));
        g.visible = letterRig.visible && t > T.slide[0] && e > 0;
        g.position.set(lerp(0.04 * (k - 2), x * (1 + out * 0.25), e), lerp(0.06 * (k - 2), y, e), -0.06 + k * 0.006);
        g.rotation.z = lerp(r * 0.4, r, e) + Math.sin(e * Math.PI) * 0.12 * (k % 2 ? -1 : 1);
        g.scale.setScalar(lerp(0.85, cs, e));
        // a little parallax with the mouse, prints at different depths
        const depth = 0.03 + (k % 3) * 0.015;
        g.position.x += tilt.y * depth * e; g.position.y -= tilt.x * depth * e;
      });
    }

    renderer.render(scene, camera);

    // writes: pin the HTML sheet over the unfolded letter and write it in
    if (t > T.centre[0]) {
      scene.updateMatrixWorld();
      const p = corners.map((k) => { v3.copy(k); body.localToWorld(v3).project(camera); return [(v3.x * 0.5 + 0.5) * vw + host.left - pin.left, (-v3.y * 0.5 + 0.5) * vh + host.top - pin.top]; });
      // size changes only on resize; position rides on transform
      const w = p[1]![0] - p[0]![0], h = p[1]![1] - p[0]![1];
      // the size is frozen once the letter is sent away, so the text never outgrows a tilting sheet
      if (out === 0 && (Math.abs(w - size.w) > 0.5 || Math.abs(h - size.h) > 0.5)) {
        size.w = w; size.h = h;
        o.sheet.style.width = `${w}px`; o.sheet.style.height = `${h}px`;
      }
      o.sheet.style.transform = `translate3d(${p[0]![0]}px, ${p[0]![1]}px, 0)`;
    }
    const shown = u > 0.98 && out < 1;
    if (shown !== wasShown) { wasShown = shown; o.sheet.classList.toggle('is-shown', shown); }
    // the writing fades as the sheet tilts away, so it never drifts off the paper
    const fade = out > 0 ? (1 - seg(out, 0.3, 0.75)).toFixed(3) : '';
    if (fade !== lastFade) { lastFade = fade; o.sheet.style.opacity = fade; }
    lines.forEach((l, i) => {
      const r = eio(seg(t, T.write + i * 0.13, T.write + 0.24 + i * 0.13));
      l.style.clipPath = `inset(-0.4em ${(100 - r * 100).toFixed(2)}% -0.5em -0.3em)`;
    });

    if (firstFrame) { firstFrame = false; document.documentElement.classList.add('gl-on'); }
  };

  const io = new IntersectionObserver(([e]) => {
    if (e!.isIntersecting && !running) { running = true; raf = requestAnimationFrame(frame); }
    else if (!e!.isIntersecting && running) { running = false; cancelAnimationFrame(raf); }
  });
  io.observe(o.scene);
}
