// The castle: the casino's long battlemented base, the two keeps, every turret where the map has it with its blue, red or gold roof, the moat, the
// raised walkway over it, and the drawbridge to doors that are shut.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { lit, mesh, picture, std } from './heroLuxorKit.ts';
import { cone, lid, local, merlons, solid, spark, walls } from './heroExcaliburKit.ts';
import type { Lights } from './heroExcaliburKit.ts';
import { facade } from './heroExcaliburTowers.ts';
import { KINGS } from './heroExcaliburSign.ts';
import { led } from './ledBoards.ts';
import { clearSolid } from './rowGeo.ts';
import { BRIDGE_SETS, DECK_TOP, DECK_UNDER, inSpan } from './stripBridges.ts';
import { KEEPS, LEVEL_M, MOAT, ORIGIN, PODIUM, PODIUM_HEIGHT, ROUNDS, SQUARES, WALKWAY } from './heroExcaliburPlan.ts';

/** Which colour each turret's roof is, by its OSM way (from the photos: two big blue ones in front, red and gold behind). */
const BLUE: ReadonlySet<number> = new Set([114857392, 114857399, 114866549, 114866547, 114871424]);
const GOLD: ReadonlySet<number> = new Set([114857376, 114857395, 114866102]);
/** The gate on the north-east face, between its two turrets, looking north-east at the corner. */
const GATE = { x: -151.5, z: 1674.5, turn: (3 * Math.PI) / 4 } as const;
const BRIDGE = { half: 4.2, length: 17 } as const;
/** The front of the castle: the middle of the line between its two big blue turrets (ways 114857392 and 114857399), looking the way the gate does. */
const FRONT = { x: -190.3, z: 1713.7 } as const;
/** The corner block with the video screens, on the walkway's wide end. */
const CORNER = { x: -74, z: 1665, half: 8, height: 22 } as const;

export function* buildCastle(b: DistrictBuilder, lights: Lights): Generator<string> {
  const stone = facade(b, '#e3d6b8', '#b7a57c', 0.8);
  const pale = lit(b, { color: 0xe8e1cf, emissive: 0xa8a08c, roughness: 0.88 }, 0, 0.75);
  const roofing = std(b, { color: 0x9a907c, roughness: 0.92 });
  const slits = picture(b, 256, 128, (g) => {
    g.fillStyle = '#e8e1cf';
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#2c3040';
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(i * 64 + 22, 112);
      g.lineTo(i * 64 + 22, 46);
      g.arc(i * 64 + 32, 46, 10, Math.PI, 0);
      g.lineTo(i * 64 + 42, 112);
      g.fill();
    }
  });
  slits.repeat.set(2, 1);
  const band = lit(b, { map: slits, emissiveMap: slits, roughness: 0.85 }, 0, 0.8);
  const red = lit(b, { color: 0xc4222c, emissive: 0x9a1118, roughness: 0.45 }, 0, 1.35);
  const blue = lit(b, { color: 0x1d86cf, emissive: 0x0f55b4, roughness: 0.4, metalness: 0.2 }, 0, 1.4);
  const gold = lit(b, { color: 0xc3a04c, emissive: 0x7a5a14, roughness: 0.35, metalness: 0.65 }, 0, 1.1);
  const gilt = std(b, { color: 0xd8a63a, roughness: 0.35, metalness: 0.8 });

  // ---- the casino's base, solid, with battlements
  const podium = local(PODIUM);
  walls(b, podium, 0, PODIUM_HEIGHT, stone, 4, 3.6);
  lid(b, podium, PODIUM_HEIGHT, roofing);
  merlons(b, podium, PODIUM_HEIGHT, pale, 3.4, 1.3);
  solid(b, podium, 0, PODIUM_HEIGHT);
  yield 'castle base';

  // ---- the keeps and the square turret bases
  for (const ring of KEEPS) {
    const pts = local(ring);
    walls(b, pts, PODIUM_HEIGHT, 9 * LEVEL_M, stone, 4, 3.6);
    lid(b, pts, 9 * LEVEL_M, roofing);
    merlons(b, pts, 9 * LEVEL_M, pale, 3, 1.5);
  }
  for (const s of SQUARES) {
    const pts = local(s.ring);
    const top = s.levels * LEVEL_M;
    walls(b, pts, PODIUM_HEIGHT, top, stone, 4, 3.6);
    lid(b, pts, top, roofing);
    merlons(b, pts, top, pale, 2.6, 1.4);
  }
  yield 'keeps';

  // ---- the round turrets
  for (const t of ROUNDS) {
    const x = t.x - ORIGIN.x;
    const z = t.z - ORIGIN.z;
    const top = t.levels <= 5 ? Math.max(14, t.levels * LEVEL_M) : t.levels * LEVEL_M;
    const r = t.r;
    mesh(b, new THREE.CylinderGeometry(r, r * 1.02, top, 22), pale, x, top / 2, z);
    mesh(b, new THREE.CylinderGeometry(r * 1.015, r * 1.015, Math.min(4.2, r), 22, 1, true), band, x, top - Math.min(4.2, r) / 2 - 2.2, z);
    mesh(b, new THREE.CylinderGeometry(r * 1.24, r, 1.8, 22), pale, x, top + 0.2, z); // the corbel
    mesh(b, new THREE.CylinderGeometry(r * 1.24, r * 1.24, 0.5, 22), pale, x, top + 1.35, z);
    const roof = BLUE.has(t.id) ? blue : GOLD.has(t.id) ? gold : red;
    if (t.levels === 5) {
      // the low drums by the moat are open-topped, with battlements
      const tooth = new THREE.BoxGeometry(1.2, 1.5, 0.7);
      const n = Math.max(8, Math.round((r * 6.28) / 2.4));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const o = mesh(b, tooth, pale, x + Math.cos(a) * r * 1.18, top + 2.3, z + Math.sin(a) * r * 1.18);
        o.rotation.y = -a + Math.PI / 2;
      }
    } else {
      cone(b, x, top + 1.6, z, r * 0.98, t.levels === 4 ? 5.5 : Math.max(11, r * 2.5), roof, gilt, 20, t.levels === 4 ? undefined : lights);
    }
    // the small ones stand on the porte-cochere's arms, past the base
    if (t.levels === 4) b.collider(x - r, x + r, z - r, z + r, 0, top, true);
  }
  yield 'turrets';

  buildFront(b, stone, pale, red, gilt, lights);
  buildCorner(b, stone, pale, red, gilt, lights);
  yield 'castle front';

  buildMoat(b, pale);
  yield 'moat';
  buildWalkway(b, pale, roofing);
  buildGate(b, pale, gilt);
}

/** The drawbridge's ground in the district's own numbers: a point `out` metres from the gate and `across` it. */
function gatePoint(out: number, across: number): [number, number] {
  const s = Math.sin(GATE.turn);
  const c = Math.cos(GATE.turn);
  return [GATE.x - ORIGIN.x + s * out + c * across, GATE.z - ORIGIN.z + c * out - s * across];
}

/** The curtain wall between the two front turrets with its great arch, and the square tower with the tall red roof behind it. */
function buildFront(b: DistrictBuilder, stone: THREE.Material, pale: THREE.Material, red: THREE.Material, gilt: THREE.Material, lights: Lights): void {
  const s = Math.sin(GATE.turn);
  const c = Math.cos(GATE.turn);
  const fx = FRONT.x - ORIGIN.x;
  const fz = FRONT.z - ORIGIN.z;
  const at = (out: number, across: number) => new THREE.Vector2(fx + s * out + c * across, fz + c * out - s * across);
  const wall = local([at(5, -14), at(5, 14), at(1, 14), at(1, -14)].map((p) => [p.x + ORIGIN.x, p.y + ORIGIN.z] as const));
  walls(b, wall, PODIUM_HEIGHT, 24, stone, 4, 3.6);
  lid(b, wall, 24, pale);
  merlons(b, wall, 24, pale, 2.8, 1.5);
  // the arch: dark inside, the portcullis across it
  const arch = new THREE.Shape();
  arch.moveTo(-6.5, 0);
  arch.lineTo(-6.5, 5);
  arch.absarc(0, 5, 6.5, Math.PI, 0, true);
  arch.lineTo(6.5, 0);
  const face = at(5.08, 0);
  const dark = mesh(b, new THREE.ShapeGeometry(arch, 16), std(b, { color: 0x1a1716, roughness: 1 }), face.x, PODIUM_HEIGHT, face.y);
  dark.rotation.y = GATE.turn;
  const iron = std(b, { color: 0x8a6a3a, roughness: 0.6, metalness: 0.4 });
  for (let i = -5; i <= 5; i += 2) {
    const p = at(5.2, i);
    mesh(b, new THREE.BoxGeometry(0.3, 5 + Math.sqrt(42.25 - i * i), 0.2), iron, p.x, PODIUM_HEIGHT + (5 + Math.sqrt(42.25 - i * i)) / 2, p.y).rotation.y = GATE.turn;
  }
  // the square tower behind: a diamond to the map's grid, like the keeps
  const mid = at(-7, 0);
  const h = 6.5;
  const tower = local([at(-7 + h, -h), at(-7 + h, h), at(-7 - h, h), at(-7 - h, -h)].map((p) => [p.x + ORIGIN.x, p.y + ORIGIN.z] as const));
  walls(b, tower, PODIUM_HEIGHT, 35, stone, 4, 3.6);
  mesh(b, new THREE.ConeGeometry(h * 1.62, 19, 4), red, mid.x, 35 + 9.5, mid.y);
  mesh(b, new THREE.SphereGeometry(0.7, 10, 8), gilt, mid.x, 54.3, mid.y);
  mesh(b, new THREE.CylinderGeometry(0.08, 0.14, 3, 6), gilt, mid.x, 55.6, mid.y);
  for (let i = 0; i < 16; i++) {
    const p = at(-7 + h * 0.95, (i / 15 - 0.5) * 8);
    spark(lights, p.x, 38.5, p.y, (red as THREE.MeshStandardMaterial).color);
  }
}

/** The corner block facing the crossing: battlements, a small red-roofed turret at each corner, a video screen on the two faces the street sees. */
function buildCorner(b: DistrictBuilder, stone: THREE.Material, pale: THREE.Material, red: THREE.Material, gilt: THREE.Material, lights: Lights): void {
  const x = CORNER.x - ORIGIN.x;
  const z = CORNER.z - ORIGIN.z;
  const h = CORNER.half;
  const pts = local([[CORNER.x - h, CORNER.z - h], [CORNER.x + h, CORNER.z - h], [CORNER.x + h, CORNER.z + h], [CORNER.x - h, CORNER.z + h]]);
  walls(b, pts, 0, CORNER.height, stone, 4, 3.6);
  lid(b, pts, CORNER.height, pale);
  merlons(b, pts, CORNER.height, pale, 2.6, 1.3);
  solid(b, pts, 0, CORNER.height, 4);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      mesh(b, new THREE.CylinderGeometry(1.5, 1.5, 9, 14), pale, x + sx * h, CORNER.height - 1.5, z + sz * h);
      cone(b, x + sx * h, CORNER.height + 3, z + sz * h, 1.6, 5, red, gilt, 14, lights);
    }
  }
  const screen = led(b, { w: 12, h: 6.8, px: 30, hold: 6, pages: KINGS });
  const frame = std(b, { color: 0x2a2320, roughness: 0.7 });
  for (const [dx, dz, turn] of [[0, -1, Math.PI], [1, 0, Math.PI / 2]] as const) {
    mesh(b, new THREE.BoxGeometry(12.6, 7.4, 0.3), frame, x + dx * (h + 0.1), 13, z + dz * (h + 0.1)).rotation.y = turn;
    screen.face(x + dx * (h + 0.3), 13, z + dz * (h + 0.3), turn);
  }
}

function onBridge(x: number, z: number): boolean {
  const s = Math.sin(GATE.turn);
  const c = Math.cos(GATE.turn);
  const dx = x - (GATE.x - ORIGIN.x);
  const dz = z - (GATE.z - ORIGIN.z);
  const out = dx * s + dz * c;
  const across = dx * c - dz * s;
  return out > -2 && out < BRIDGE.length + 2 && Math.abs(across) < BRIDGE.half + 1;
}

/** The moat: still water inside a low stone edge that stops at the drawbridge. */
function buildMoat(b: DistrictBuilder, stone: THREE.Material): void {
  const pts = local(MOAT);
  lid(b, pts, 0.12, std(b, { color: 0x1d5560, roughness: 0.08, metalness: 0.55 }));
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const c = pts[(i + 1) % pts.length];
    const len = a.distanceTo(c);
    const n = Math.max(1, Math.ceil(len / 2.5));
    const angle = -Math.atan2(c.y - a.y, c.x - a.x);
    for (let k = 0; k < n; k++) {
      const x = a.x + ((c.x - a.x) * (k + 0.5)) / n;
      const z = a.y + ((c.y - a.y) * (k + 0.5)) / n;
      if (onBridge(x, z)) continue;
      const o = mesh(b, new THREE.BoxGeometry(len / n, 1.3, 0.7), stone, x, 0.65, z);
      o.rotation.y = angle;
      mesh(b, new THREE.BoxGeometry(0.9, 0.5, 0.9), stone, x, 1.55, z).rotation.y = angle;
      const hx = Math.abs(Math.cos(angle)) * (len / n / 2) + 0.35;
      const hz = Math.abs(Math.sin(angle)) * (len / n / 2) + 0.35;
      b.collider(x - hx, x + hx, z - hz, z + hz, 0, 1.3, true);
    }
  }
}

/** Where the footbridges over Tropicana and the Boulevard come in: no parapet there. */
const BRIDGES = BRIDGE_SETS.flatMap((s) => (s.joins === WALKWAY ? s.decks : []));

/** The raised walkway from the corner to the castle, on columns. It is as high as the footbridges it joins, and Lou walks from one to the other over it. */
function buildWalkway(b: DistrictBuilder, stone: THREE.Material, roofing: THREE.Material): void {
  const pts = local(WALKWAY);
  const tooth = new THREE.BoxGeometry(0.8, 0.8, 0.5);
  const parapet = lit(b, { color: 0xe8e1cf, emissive: 0xa8a08c, roughness: 0.88, side: THREE.DoubleSide }, 0, 0.6);
  const floor = DECK_TOP - 0.06; // the bridges' own floors lie just over it where they reach in
  const top = DECK_TOP + 1.2;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const c = pts[(i + 1) % pts.length];
    const len = a.distanceTo(c);
    const n = Math.max(1, Math.round(len / 0.5));
    const angle = -Math.atan2(c.y - a.y, c.x - a.x);
    const at = (t: number): [number, number] => [a.x + (c.x - a.x) * t, a.y + (c.y - a.y) * t];
    let from = -1;
    for (let k = 0; k <= n; k++) {
      const [mx, mz] = at((k + 0.5) / n);
      const shut = k < n && !BRIDGES.some((d) => inSpan(mx + ORIGIN.x, mz + ORIGIN.z, d));
      if (shut) b.collider(mx - 0.32, mx + 0.32, mz - 0.32, mz + 0.32, DECK_UNDER, top, true);
      if (shut && from < 0) from = k;
      if (shut || from < 0) continue;
      const [x, z] = at((from + k) / 2 / n);
      const run = ((k - from) / n) * len;
      if (run < 0.6 && k - from < n) {
        from = -1;
        continue;
      }
      mesh(b, new THREE.BoxGeometry(run + 0.3, top - DECK_UNDER, 0.35), parapet, x, (top + DECK_UNDER) / 2, z).rotation.y = angle;
      for (let q = 0; q < Math.floor(run / 2.4); q++) {
        const [tx, tz] = at((from + ((q + 0.5) / Math.floor(run / 2.4)) * (k - from)) / n);
        mesh(b, tooth, stone, tx, top + 0.4, tz).rotation.y = angle;
      }
      from = -1;
    }
  }
  lid(b, pts, floor, roofing);
  clearSolid(b, WALKWAY, ORIGIN, DECK_UNDER, floor, [], 1, false);
  // its underside, which faces down
  const under = new THREE.ShapeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(p.x, p.y))));
  under.rotateX(Math.PI / 2);
  mesh(b, under, stone, 0, DECK_UNDER, 0);
  const inside = (x: number, z: number) => {
    let hit = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i];
      const c = pts[j];
      if (a.y > z !== c.y > z && x < ((c.x - a.x) * (z - a.y)) / (c.y - a.y) + a.x) hit = !hit;
    }
    return hit;
  };
  const placed: Array<[number, number]> = [];
  const xs = pts.map((p) => p.x);
  const zs = pts.map((p) => p.y);
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += 1.5) {
    for (let z = Math.min(...zs); z <= Math.max(...zs); z += 1.5) {
      if (!inside(x, z) || onBridge(x, z) || placed.some(([px, pz]) => Math.hypot(px - x, pz - z) < 14)) continue;
      // by the edge: a step of 4 m some way leads off the deck
      if (inside(x + 4, z) && inside(x - 4, z) && inside(x, z + 4) && inside(x, z - 4)) continue;
      placed.push([x, z]);
      mesh(b, new THREE.CylinderGeometry(0.7, 0.85, DECK_UNDER, 12), stone, x, DECK_UNDER / 2, z);
      b.collider(x - 0.75, x + 0.75, z - 0.75, z + 0.75, 0, DECK_UNDER, true);
    }
  }
}

/** The drawbridge out over the moat and the gate at its head: arch, shut oak doors, the portcullis down in front of them. */
function buildGate(b: DistrictBuilder, stone: THREE.Material, gilt: THREE.Material): void {
  const group = new THREE.Group();
  const [gx, gz] = gatePoint(0, 0);
  group.position.set(gx, 0, gz);
  group.rotation.y = GATE.turn;
  b.root.add(group);
  const part = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
    const o = new THREE.Mesh(b.res.geometry(g), m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    group.add(o);
    return o;
  };
  const oak = std(b, { color: 0x4a2f18, roughness: 0.8 });
  const iron = std(b, { color: 0x20201f, roughness: 0.5, metalness: 0.8 });
  part(new THREE.BoxGeometry(11.6, 1.6, 3.4), stone, 0, 6.3, 0.6);
  for (const s of [-1, 1]) part(new THREE.BoxGeometry(1.8, 5.6, 3.4), stone, s * 4.9, 2.8, 0.6);
  part(new THREE.BoxGeometry(8, 5.5, 0.4), oak, 0, 2.75, 1.0);
  for (let i = -3; i <= 3; i++) part(new THREE.BoxGeometry(0.14, 5.5, 0.14), iron, i * 1.15, 2.75, 1.5);
  for (let j = 1; j <= 4; j++) part(new THREE.BoxGeometry(8, 0.14, 0.14), iron, 0, j * 1.15, 1.5);
  // the drawbridge's planks, its side beams and the two chains up to the wall
  part(new THREE.BoxGeometry(BRIDGE.half * 2, 0.3, BRIDGE.length), oak, 0, 0.25, 1.6 + BRIDGE.length / 2);
  for (const s of [-1, 1]) {
    part(new THREE.BoxGeometry(0.4, 1, BRIDGE.length), oak, s * BRIDGE.half, 0.7, 1.6 + BRIDGE.length / 2);
    const from = new THREE.Vector3(s * (BRIDGE.half - 0.3), 6.2, 2.3);
    const to = new THREE.Vector3(s * (BRIDGE.half - 0.3), 1.2, 1.6 + BRIDGE.length - 0.6);
    const chain = part(new THREE.CylinderGeometry(0.09, 0.09, from.distanceTo(to), 6), gilt, 0, 0, 0);
    chain.position.copy(from).add(to).multiplyScalar(0.5);
    chain.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  }
  // solid: the gate itself, the planks underfoot and the two side beams (the gate looks along a diagonal, so each is a row of small boxes)
  const box = (out: number, across: number, half: number, y0: number, y1: number, wall: boolean) => {
    const [x, z] = gatePoint(out, across);
    b.collider(x - half, x + half, z - half, z + half, y0, y1, wall);
  };
  for (let across = -4.8; across <= 4.8; across += 1.2) box(1.0, across, 0.9, 0, 6, true);
  for (let out = 2.6; out <= BRIDGE.length + 1; out += 1.6) {
    for (let across = -2.6; across <= 2.6; across += 1.7) box(out, across, 1.1, 0, 0.4, false);
    for (const s of [-1, 1]) box(out, s * BRIDGE.half, 0.5, 0, 1.2, true);
  }
}
