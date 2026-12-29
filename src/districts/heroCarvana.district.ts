// The car vending tower on Twain Avenue (`?district=heroCarvana`): eleven storeys of glass with a car on every side of every level, lit like a slot machine, on the
// showroom it grows out of. Lou can buy one here (garage.ts): it comes down the shaft, the bay's door goes up, and it rolls out to him.
import * as THREE from 'three';
import type { Vend } from '../garage.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildCar } from '../world/vehicles';
import { getCarGeos } from '../world/westKit';
import { Faces, lobbyGlass, masts, outward, tint, words, type P, type V } from './hallKit.ts';
import { CARVANA_IDS, COIN, CROWN, FOOT, HOUSE, LAMPS, LEVELS, LOT, MID, ORIGIN, PAD, POD, SHOW, showAt, SLOTS, STALLS, STEP, TOP, TOWER } from './heroCarvanaPlan.ts';
import { Pile } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';
import { disc, fill, Sheet, shop } from './placeKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { plantLotCars } from './s2LotCars.ts';

const O = ORIGIN;
export { CARVANA_IDS };
const NAVY = 0x0a1a33, LIGHT = 0xd9dde0;
const X = (x: number): number => x - O.x, Z = (z: number): number => z - O.z;
const rect = (x0: number, x1: number, z0: number, z1: number): P[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const grown = (ring: readonly (readonly [number, number])[], d: number): P[] => ring.map(([x, z]) => [x + Math.sign(x - MID[0]) * d, z + Math.sign(z - MID[1]) * d] as const);

const sheets = new WeakMap<DistrictBuilder, Sheet>();
function signs(b: DistrictBuilder): Sheet {
  let s = sheets.get(b);
  if (!s) sheets.set(b, (s = new Sheet(b, 1024, true)));
  return s;
}

function* showroom(b: DistrictBuilder): Generator<string> {
  const H = HOUSE, wall = new Faces(O), band = new Faces(O), roof = new Faces(O), glass = new Faces(O), gear = new Faces(O), white = new Faces(O), blue = new Faces(O);
  const ring = outward(rect(H.x0, H.x1, H.z0, H.z1));
  // glass on the west side by the tower and all along the south, but for the bay
  const west: P[][] = [[[H.x0, -831], [H.x0, H.z1]]];
  const south: P[][] = [[[H.x0, H.z1], [POD.x0, H.z1]], [[POD.x1, H.z1], [H.x1, H.z1]]];
  wall.band(ring, 0, 3.9, 4, 4, { closed: true });
  for (const l of west) glass.band(l.map(([x, z]) => [x - 0.05, z] as const), 0.15, 3.5, 9, 3.6, { from: 0.02 });
  for (const l of south) glass.band(l.map(([x, z]) => [x, z + 0.05] as const), 0.15, 3.5, 9, 3.6, { from: 0.02 });
  band.band(outward(rect(H.x0 - 0.12, H.x1 + 0.12, H.z0 - 0.12, H.z1 + 0.12)), 3.75, H.top + 0.45, 4, 4, { closed: true });
  band.deck(rect(H.x0 - 0.12, H.x1 + 0.12, H.z0 - 0.12, H.z1 + 0.12), 3.75, 4, true);
  roof.deck(rect(H.x0, H.x1, H.z0, H.z1), H.top, 4);
  band.band([...outward(rect(H.x0 + 0.15, H.x1 - 0.15, H.z0 + 0.15, H.z1 - 0.15))].reverse(), H.top, H.top + 0.45, 4, 4, { closed: true });
  for (const [x, z, l, t, h] of [[-793, -838, 1.6, 1.1, 1.3], [-778, -838.5, 1.3, 1.3, 1.1], [-776, -834.5, 0.9, 0.7, 0.8]] as const) gear.bar(x, z, 1, 0, l, t, H.top, H.top + h);
  // a door for those who work there
  gear.bar(H.x0 - 0.02, -836.6, 0, 1, 0.55, 0.05, 0.05, 2.35);
  b.collider(X(H.x0), X(H.x1), Z(H.z0), Z(H.z1), 0, H.top, true);
  yield 'showroom walls';
  // the bay: a blue band, a white roof, light under it
  blue.band(outward(rect(POD.x0 - 0.1, POD.x1 + 0.1, H.z1, POD.z1 + 0.1)), 3.2, POD.top + 0.25, 4, 4, { closed: true });
  white.deck(rect(POD.x0, POD.x1, H.z1, POD.z1), POD.top + 0.2, 4);
  white.deck(rect(POD.x0 - 0.1, POD.x1 + 0.1, H.z1, POD.z1 + 0.1), 3.2, 4, true);
  white.deck(rect(POD.x0, POD.x1, H.z1, POD.z1), 0.06, 4);
  const posts = new Pile();
  for (const x of [POD.x0, POD.x1]) for (const z of [H.z1 + 0.2, (H.z1 + POD.z1) / 2, POD.z1]) posts.add(new THREE.BoxGeometry(0.12, 3.2, 0.12), X(x), 1.6, Z(z));
  // where the coin goes in: a post with a slot as wide as a plate
  posts.add(new THREE.BoxGeometry(0.62, 1.18, 0.4), X(COIN[0]), 0.59, Z(COIN[1]) - 0.75);
  b.collider(X(COIN[0]) - 0.31, X(COIN[0]) + 0.31, Z(COIN[1]) - 0.95, Z(COIN[1]) - 0.55, 0, 1.18, true);
  b.collider(X(POD.x0) - 0.1, X(POD.x1) + 0.1, Z(H.z1), Z(POD.z1) + 0.1, 0, POD.top, true);
  tint(b, wall, LIGHT);
  tint(b, band, 0x2b3038);
  tint(b, roof, 0x8d9296);
  tint(b, gear, 0xb4b9bd);
  tint(b, white, 'under');
  tint(b, blue, 0x1f78d8);
  tint(b, posts, 'steel');
  glass.mesh(b, lobbyGlass(b, { metres: 9, tall: 3.6, night: 1.1 }), false);
  yield 'showroom';
}

function* tower(b: DistrictBuilder): Generator<string> {
  const frame = new Pile(), tray = new Faces(O), crown = new Faces(O), cap = new Faces(O);
  const at = (p: readonly [number, number], y: number): THREE.Vector3 => new THREE.Vector3(X(p[0]), y, Z(p[1]));
  const n = TOWER.length, half = 2.75, core = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([i, j]) => [MID[0] + i * half, MID[1] + j * half] as const);
  const mullions: (readonly [number, number])[] = [...TOWER];
  for (let i = 0; i < n; i++) {
    const [a, c] = [TOWER[i], TOWER[(i + 1) % n]], len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (len > 5) for (const u of [1 / 3, 2 / 3]) mullions.push([a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u]);
  }
  for (const [i, p] of mullions.entries()) frame.bar(at(p, i < n ? 0 : FOOT - 0.5), at(p, TOP), i < n ? 0.09 : 0.05, 4);
  for (const p of core) frame.bar(at(p, 0), at(p, TOP), 0.11, 4);
  for (let l = 0; l <= LEVELS; l++) {
    const y = FOOT + l * STEP;
    for (let i = 0; i < n; i++) frame.bar(at(TOWER[i], y), at(TOWER[(i + 1) % n], y), 0.07, 4);
    for (let i = 0; i < 4; i++) {
      frame.bar(at(core[i], y), at(core[(i + 1) % 4], y), 0.07, 4);
      // out to the corners of the glass, and a brace across the shaft's side
      for (const k of [i * 2, i * 2 + 1]) frame.bar(at(core[i], y), at(TOWER[k % n], y), 0.05, 4);
      if (l < LEVELS && l % 2 === i % 2) frame.bar(at(core[i], y), at(core[(i + 1) % 4], y + STEP), 0.04, 4);
    }
    if (l < LEVELS) for (const [x, z, yaw] of SLOTS) for (const s of [-0.62, 0.62]) tray.bar(x + Math.cos(yaw) * s, z - Math.sin(yaw) * s, Math.sin(yaw), Math.cos(yaw), 2.5, 0.2, y + 0.02, y + 0.12);
    if (l % 4 === 3) yield 'tower frame';
  }
  tint(b, frame, 'steel');
  tint(b, tray, 0x707880);
  yield 'tower trays';
  // the crown, its letters on four sides and its round badge on the four cut corners
  const ring = outward(grown(TOWER, 0.32));
  crown.band(ring, TOP - 0.1, CROWN, 4, 4, { closed: true });
  crown.deck(ring, TOP - 0.1, 4, true);
  cap.deck(ring, CROWN, 4);
  tint(b, crown, NAVY);
  tint(b, cap, 0x9aa0a4);
  const s = signs(b);
  const badge = s.cell(200, 200, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    disc(g, '#ffffff', w / 2, h / 2, w * 0.49);
    disc(g, '#0c2144', w / 2, h / 2, w * 0.45);
    // a car head-on, a halo over it
    fill(g, '#ffffff', w * 0.3, h * 0.5, w * 0.4, h * 0.16);
    fill(g, '#ffffff', w * 0.36, h * 0.4, w * 0.28, h * 0.12);
    fill(g, '#ffffff', w * 0.32, h * 0.64, w * 0.09, h * 0.08);
    fill(g, '#ffffff', w * 0.59, h * 0.64, w * 0.09, h * 0.08);
    fill(g, '#0c2144', w * 0.4, h * 0.43, w * 0.2, h * 0.06);
    g.strokeStyle = '#ffd23c';
    g.lineWidth = w * 0.03;
    g.beginPath();
    g.ellipse(w / 2, h * 0.3, w * 0.15, h * 0.045, 0, 0, Math.PI * 2);
    g.stroke();
  });
  const wide = grown(TOWER, 0.4);
  for (let i = 0; i < n; i++) {
    const [a, c] = [wide[i], wide[(i + 1) % n]], len = Math.hypot(c[0] - a[0], c[1] - a[1]), mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
    let [nx, nz] = [(c[1] - a[1]) / len, -(c[0] - a[0]) / len];
    if ((mx - MID[0]) * nx + (mz - MID[1]) * nz < 0) [nx, nz] = [-nx, -nz];
    const [rx, rz] = [nz, -nx]; // to the reader's right
    if (len > 5) words(s, O, 'CARVANA', [mx, TOP + 0.95, mz] as V, rx, rz, 1.25, { px: 110 });
    else {
      const r = 1.12, y = (TOP + CROWN) / 2, q = (u: number, h: number): V => [X(mx + rx * u), y + h, Z(mz + rz * u)];
      s.quad(badge, q(-r, r), q(r, r), q(r, -r), q(-r, -r));
    }
  }
  yield 'tower crown';
  yield* s.build(0.35, 1.5, { roughness: 0.5, alphaTest: 0.4 });
  yield 'tower signs';
}

/** What moves or changes colour is not joined to the rest: the glass, the lights, the cars, the bay's door and the car that comes down. */
function* works(b: DistrictBuilder): Generator<string> {
  const put = (o: THREE.Object3D | null): void => {
    if (o) b.mount.add(o);
  };
  const loose = (f: Faces, m: THREE.Material): THREE.Mesh | null => {
    const o = f.mesh(b, m, false);
    if (o) b.mount.attach(o);
    return o;
  };
  const pane = b.res.material(new THREE.MeshStandardMaterial({ color: 0x8fc4e8, transparent: true, opacity: 0.14, roughness: 0.06, metalness: 0.35, depthWrite: false, side: THREE.DoubleSide }));
  const skin = new Faces(O);
  skin.band(outward(TOWER), FOOT - 0.4, TOP, 4, 4, { closed: true });
  for (const x of [POD.x0, POD.x1]) skin.band([[x, HOUSE.z1], [x, POD.z1]], 0.1, 3.2, 4, 4);
  loose(skin, pane);
  const leaf = new Faces(O);
  leaf.band([[POD.x0, POD.z1], [POD.x1, POD.z1]], 0.1, 3.2, 4, 4);
  const door = loose(leaf, pane);
  yield 'tower glass';

  // lights in three sets that take turns, as on a slot machine: round every level and up the cut corners
  const sets = [0, 1, 2].map(() => new Faces(O)), rim = new Faces(O), pads = new Faces(O), glow = outward(grown(TOWER, -0.12));
  for (let l = 0; l <= LEVELS; l++) sets[l % 3].band(glow, FOOT + l * STEP - 0.16, FOOT + l * STEP - 0.05, 4, 4, { closed: true });
  for (const [i, p] of grown(TOWER, 0.03).entries()) for (let l = 0; l < LEVELS; l++) sets[(l + i) % 3].bar(p[0], p[1], 1, 0, 0.05, 0.05, FOOT + l * STEP + 0.2, FOOT + (l + 1) * STEP - 0.3);
  const over = outward(grown(TOWER, 0.36));
  for (const y of [TOP + 0.02, CROWN - 0.16]) rim.band(over, y, y + 0.14, 4, 4, { closed: true });
  // four strips in the ground and two rows of low lamps show the car the way out
  for (const s of [-1.15, 1.15]) pads.deck(rect(PAD.x + s - 0.12, PAD.x + s + 0.12, POD.z1 + 0.6, PAD.z + 3), 0.05, 4);
  for (const x of [-3.2, 3.2]) for (let i = 0; i < 4; i++) pads.bar(PAD.x + x, POD.z1 + 1.4 + i * 2.4, 1, 0, 0.09, 0.09, 0.75, 0.95);
  const bright = sets.map(() => b.res.material(new THREE.MeshBasicMaterial({ color: 0xffffff }))), blue = b.res.material(new THREE.MeshBasicMaterial({ color: 0x3aa0ff })), white = b.res.material(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  sets.forEach((f, i) => loose(f, bright[i]));
  loose(rim, blue);
  loose(pads, white);
  const stubs = new Pile();
  for (const x of [-3.2, 3.2]) for (let i = 0; i < 4; i++) stubs.add(new THREE.CylinderGeometry(0.06, 0.06, 0.75, 6), X(PAD.x + x), 0.375, Z(POD.z1 + 1.4 + i * 2.4));
  stubs.mesh(b, b.res.material(new THREE.MeshStandardMaterial({ color: 0x3a4148, roughness: 0.6 })));
  yield 'tower lights';

  // the cars: the far models, their shading in their colours, for they stand in light day and night
  const geos = getCarGeos(), paints = [0xe33b2e, 0xf2a21c, 0x2fa84f, 0x2f7fe0, 0xe9edf0, 0xd9482b, 0xb9c2ca, 0x1f5fc4, 0xf4c52a, 0x8f1f2c], col = new THREE.Color(), m4 = new THREE.Matrix4();
  const lit = b.res.material(new THREE.MeshBasicMaterial({ vertexColors: true })), dark = b.res.material(new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x20242b }));
  const shaded = (g: THREE.BufferGeometry): THREE.BufferGeometry => {
    const o = new THREE.BufferGeometry(), p = g.attributes.position, nr = g.attributes.normal, rgb = new Float32Array(p.count * 3);
    o.setAttribute('position', p.clone());
    if (g.index) o.setIndex(g.index.clone());
    for (let i = 0; i < p.count; i++) {
      const y = nr ? nr.getY(i) : 1, side = nr ? Math.abs(nr.getX(i)) : 0;
      rgb.fill(Math.max(0.16, 0.5 + 0.42 * y + 0.1 * side), i * 3, i * 3 + 3);
    }
    o.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    return b.res.geometry(o);
  };
  const list: { kind: number; m: THREE.Matrix4; c: number }[] = [];
  for (let l = 0; l < LEVELS; l++) for (const [i, [x, z, yaw]] of SLOTS.entries()) {
    if (l === 6 && i === 0) continue; // (the one that was just sold)
    const kind = (l * 3 + i * 5) % 7 === 3 ? 3 : (l * 2 + i) % 3 === 1 ? 1 : 0;
    list.push({ kind, m: new THREE.Matrix4().makeRotationY(yaw + (i % 2 ? 0 : (l % 2) * Math.PI)).setPosition(X(x), FOOT + l * STEP + 0.12, Z(z)).scale(new THREE.Vector3(0.94, 0.94, 0.94)), c: paints[(l * 4 + i * 7) % paints.length] });
  }
  for (const kind of [0, 1, 3]) {
    const some = list.filter((q) => q.kind === kind);
    if (!some.length) continue;
    for (const [g, mat, tinted] of [[geos.paint[kind], lit, true], [geos.trim[kind], dark, false]] as const) {
      const o = new THREE.InstancedMesh(shaded(g), mat, some.length);
      some.forEach((q, i) => {
        o.setMatrixAt(i, m4.copy(q.m));
        if (tinted) o.setColorAt(i, col.set(q.c));
      });
      o.name = 'tower cars';
      o.frustumCulled = false;
      put(o);
    }
    yield 'tower cars';
  }

  const hue = new THREE.Color();
  let clock = 0;
  let show: { t: number; car: THREE.Object3D; done: () => void } | null = null;
  const vend = (e: Event): void => {
    const d = (e as CustomEvent<Vend>).detail;
    if (show || !d || Math.hypot(d.x - COIN[0], d.z - COIN[1]) > 40) return;
    d.taken = true;
    const car = buildCar(d.kind, d.color).group;
    b.mount.add(car);
    show = { t: 0, car, done: () => d.done(PAD.x, PAD.z, PAD.yaw) };
  };
  b.every((dt, _t, night) => {
    clock += dt;
    const k = 0.4 + 0.6 * night, fast = show ? 7 : 1.6;
    bright.forEach((m, i) => {
      const on = show ? Math.floor(clock * fast) % 3 === i : true;
      hue.setHSL((0.56 + 0.09 * Math.sin(clock * 0.35 + i * 1.3) + (show ? clock * 0.4 + i / 3 : 0)) % 1, 0.85, on ? 0.66 : 0.2);
      m.color.copy(hue).multiplyScalar(k * (night > 0.5 ? 1.25 : 1));
    });
    blue.color.setRGB(0.2 * k, 0.62 * k, 1.5 * k);
    white.color.setScalar(0.5 + 0.8 * night);
    lit.color.setScalar(0.72 + 0.4 * night);
    if (!show) return;
    show.t += dt;
    const p = showAt(show.t);
    show.car.position.set(X(p.x), p.y, Z(p.z));
    show.car.rotation.y = p.yaw;
    if (door) door.position.y = p.door * 3;
    if (show.t >= SHOW.out && show.car.visible) {
      show.car.visible = false;
      show.done();
    }
    if (show.t < SHOW.out + 1.6) return;
    b.mount.remove(show.car);
    if (door) door.position.y = 0;
    show = null;
  });
  if (typeof window !== 'undefined') {
    window.addEventListener('catsmoke:vend', vend);
    b.res.onDispose(() => window.removeEventListener('catsmoke:vend', vend));
  }
  yield 'tower works';
}

function* lot(b: DistrictBuilder): Generator<string> {
  const line = new Faces(O), curb = new Faces(O);
  for (let i = 0; i <= STALLS.length; i++) line.deck(rect(-764, -758.6, -845.56 + i * 3, -845.44 + i * 3), 0.045, 4);
  curb.bar(-758, -836, 0, 1, 10, 0.12, 0, 0.16);
  tint(b, line, 0xe6e8e8);
  tint(b, curb, 0xc4c2bb);
  masts(b, O, LAMPS, 7.5);
  plantLotCars(b, [[0, 1, 0xe8eaed], [1, 0, 0x244e86], [3, 1, 0x48505c], [4, 3, 0xa8242c]].map(([i, kind, color]) => ({ x: X(STALLS[i][0]), z: Z(STALLS[i][1]), yaw: -Math.PI / 2, kind, color })));
  shop(b, O, COIN[0], COIN[1], 'Carvana', 'cars out of the tower: buy one, or pay by the month', 'dealer');
  yield 'lot';
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), {
    id: 'hero-carvana',
    zone: 'Carvana',
    origin: ORIGIN,
    site: LOT,
    seenFrom: 700,
    paving: 0x4a4c50,
    estimate: { vertices: 52000, geometryMB: 4, canvasMB: 10 },
    pieces: [showroom, tower, lot, works],
  });
}
