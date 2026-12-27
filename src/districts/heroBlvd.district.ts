// BLVD at true size, by hand, where the map puts it: two blocks of two-storey fronts with a drive between them, the rust band and the glass rail of the
// open roof above, In-N-Out and the other third-floor rooms, the steel trees, the bench steps over the Strip, the sign post, the tall screen at PUMA's
// corner, and two pairs of moving escalators with a stair that he can climb. Numbers, tenants and sources: heroBlvdPlan.ts. Lab entry: `?district=heroBlvd`.
// The shops with an inside (heroBlvdPlan.ts SHOP_ROOMS, the ABC Store, In-N-Out) open when he comes near; every other door is shut, with a sign on it.
import * as THREE from 'three';
import type { Rideable } from '../rides.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { viewer } from '../world/builder.ts';
import { Merger, palmInto } from '../world/southKit.ts';
import { shopWindows } from './shopWindows.ts';
import type { Bay, Goods } from './shopWindows.ts';
import { paintBlvd } from './heroBlvdArt.ts';
import type { Art } from './heroBlvdArt.ts';
import type { Spot } from './signSheet.ts';
import { climbSolid, fillSolid, Front, Quads, rail, slope } from './heroBlvdKit.ts';
import type { Climb } from './heroBlvdKit.ts';
import { ABC_DOOR, BAND, BEDS, BOW, CORNER_X, COURT, DECK, DECK_FLOOR, DECK_RING, DOUGH, DOUGH_FENCE, DOUGH_PORCH, DOUGH_TABLES, inDough, LOUNGERS, NORTH_BASE, ORIGIN, RAIL, SITE, SOUTH, SOUTH_BASE, TOP, TREES, UNDER, UPPER_NORTH, UPPER_SOUTH } from './heroBlvdPlan.ts';
import { inset, lid, lit, mesh, picture, std } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import { clearing } from './laneClear.ts';
import { local, raiseDistrict, soffit, within } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';
import type { Ring } from './rowGeo.ts';
import { sitters } from './sitters.ts';
import { standers } from './standers.ts';

const X = (wx: number) => wx - ORIGIN.x;
const Z = (wz: number) => wz - ORIGIN.z;

interface Kit {
  mg: Merger;
  art: Art;
  signs: Quads;
  /** Printed walls and unlit plates off the same sheet. */
  prints: Quads;
  rooms: Quads;
  /** The street's shop windows as flat pictures, for whoever is too far off to look into the rooms behind them (shopWindows.ts). */
  street: Quads;
  bays: Bay[];
  upstairs: Quads;
  mat: Record<'dark' | 'black' | 'steel' | 'gold' | 'lamp' | 'amber' | 'white' | 'red' | 'neonRed' | 'wave' | 'soil' | 'cactus' | 'blue' | 'concrete' | 'wood' | 'glass' | 'grey', THREE.MeshStandardMaterial>;
  light: THREE.MeshStandardMaterial;
  shade: THREE.MeshStandardMaterial;
}

const kits = new WeakMap<DistrictBuilder, Kit>();

function kitOf(b: DistrictBuilder): Kit {
  let k = kits.get(b);
  if (k) return k;
  const seams = (wall: string, line: string) =>
    picture(b, 128, 128, (g) => {
      g.fillStyle = wall;
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = line;
      g.fillRect(0, 0, 128, 2);
      g.fillRect(0, 64, 128, 1);
      g.fillRect(0, 0, 2, 128);
    });
  const pale = seams('#d5cec4', '#a8a298');
  const deep = seams('#4a4648', '#2f2c2e');
  k = {
    mg: new Merger(),
    art: paintBlvd(b),
    signs: new Quads(),
    prints: new Quads(),
    rooms: new Quads(),
    street: new Quads(),
    bays: [],
    upstairs: new Quads(),
    light: lit(b, { map: pale, emissiveMap: pale, emissive: 0xffc6b8, roughness: 0.85 }, 0, 0.3),
    shade: std(b, { map: deep, roughness: 0.8, metalness: 0.15 }),
    mat: {
      dark: std(b, { color: 0x2b2c31, roughness: 0.6, metalness: 0.3 }),
      black: std(b, { color: 0x131418, roughness: 0.6 }),
      steel: std(b, { color: 0xa9adb3, roughness: 0.45, metalness: 0.6 }),
      gold: lit(b, { color: 0xe0a81c, emissive: 0xffc21a, roughness: 0.5 }, 0, 0.6),
      lamp: lit(b, { color: 0xf3e6bf, emissive: 0xffe2a0, roughness: 0.6 }, 0.12, 0.7),
      amber: lit(b, { color: 0xc98a3c, emissive: 0xffa234, roughness: 0.6 }, 0.05, 0.9),
      white: std(b, { color: 0xe9e6e0, roughness: 0.8 }),
      wave: lit(b, { color: 0xf4f6f7, emissive: 0xdff2ff, roughness: 0.5 }, 0, 0.5),
      red: lit(b, { color: 0xc9303a, emissive: 0xe8323e, roughness: 0.75 }, 0, 0.55),
      neonRed: lit(b, { color: 0xb81f2c, emissive: 0xff4a3c, roughness: 0.5 }, 0.1, 1),
      blue: lit(b, { color: 0x2450d8, emissive: 0x2f6bff, roughness: 0.4 }, 0.5, 1.3),
      soil: std(b, { color: 0x6d5a48, roughness: 1 }),
      cactus: std(b, { color: 0xa9a33e, roughness: 0.9 }),
      concrete: std(b, { color: 0xa39d94, roughness: 0.9 }),
      wood: std(b, { color: 0x8a6442, roughness: 0.8 }),
      grey: std(b, { color: 0x7f7a80, roughness: 0.85 }),
      glass: std(b, { color: 0xb7ccd6, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.24, depthWrite: false }),
    },
  };
  kits.set(b, k);
  return k;
}

/** Walls on an outline; each edge says how high it goes and what it is made of, or is left out. */
function skin(b: DistrictBuilder, ring: Ring, bay: number, y0: number, pick: (mx: number, mz: number, out: THREE.Vector2) => [THREE.Material, number] | null, bays: readonly Bay[] = []): void {
  const pts = local(ring, ORIGIN);
  const batches = new Map<THREE.Material, { pos: number[]; uv: number[] }>();
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const c = pts[(i + 1) % pts.length];
    const len = a.distanceTo(c);
    if (len < 0.05) continue;
    const got = pick((a.x + c.x) / 2 + ORIGIN.x, (a.y + c.y) / 2 + ORIGIN.z, new THREE.Vector2(a.y - c.y, c.x - a.x).normalize());
    if (!got) continue;
    const [m, y1] = got;
    let t = batches.get(m);
    if (!t) batches.set(m, (t = { pos: [], uv: [] }));
    const u = Math.max(1, Math.round(len / bay));
    const v = (y1 - y0) / bay;
    const part = (s0: number, s1: number, l: number, h: number) => {
      if (s1 - s0 < 1e-4 || h - l < 0.01) return;
      const [p, q] = [a.clone().lerp(c, s0), a.clone().lerp(c, s1)];
      t.pos.push(p.x, l, p.y, q.x, l, q.y, q.x, h, q.y, p.x, l, p.y, q.x, h, q.y, p.x, h, p.y);
      const [v0, v1] = [((l - y0) / (y1 - y0)) * v, ((h - y0) / (y1 - y0)) * v];
      t.uv.push(s0 * u, v0, s1 * u, v0, s1 * u, v1, s0 * u, v0, s1 * u, v1, s0 * u, v1);
    };
    // the windows somebody can look into, as stretches of this edge
    const dir = c.clone().sub(a).normalize();
    const holes = bays.flatMap((w) => {
      const ends = [w.f.at(w.u0, 0), w.f.at(w.u1, 0)].map(([x, z]) => new THREE.Vector2(x, z).sub(a));
      if (ends.some((p) => Math.abs(p.cross(dir)) > 0.5)) return [];
      const [s0, s1] = ends.map((p) => Math.max(0, Math.min(1, p.dot(dir) / len))).sort((p, q) => p - q);
      return (s1 - s0) * len > 0.6 ? [{ s0, s1, y0: w.y0, y1: w.y1 }] : [];
    });
    let from = 0;
    for (const o of holes.sort((p, q) => p.s0 - q.s0)) {
      part(from, o.s0, y0, y1);
      part(Math.max(from, o.s0), o.s1, y0, o.y0);
      part(Math.max(from, o.s0), o.s1, o.y1, y1);
      from = Math.max(from, o.s1);
    }
    part(from, 1, y0, y1);
  }
  for (const [m, t] of batches) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(t.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(t.uv, 2));
    g.computeVertexNormals();
    mesh(b, g, m);
  }
}

/** A pair of shut glass doors with long handles and a sign that says so. */
function doors(k: Kit, f: Front, u: number, d: number, h = 3, open = false): void {
  f.frame(k.mat.black, u - 1.15, u + 1.15, 0, h, 0.12, d - 0.06, d + 0.12);
  f.box(k.mat.black, u - 0.06, u + 0.06, 0, h, d - 0.02, d + 0.1);
  f.box(k.mat.black, u - 1.05, u + 1.05, 0, 0.22, d - 0.02, d + 0.08);
  for (const s of [-1, 1]) f.box(k.mat.steel, u + s * 0.2 - 0.025, u + s * 0.2 + 0.025, 0.8, 2.1, d + 0.1, d + 0.16);
  if (!open) f.picture(k.prints, u + 0.32, u + 0.92, 1.35, 1.62, d + 0.11, k.art.spot.closed);
}

/** A screen: its own copy of the sheet's texture (the picture itself is shared), stepped from frame to frame with a slow drift in between. */
function screenOf(b: DistrictBuilder, k: Kit, frames: readonly Spot[], hold: number, start: number, lamp = 1.1): THREE.MeshStandardMaterial {
  const t = b.res.texture(k.art.shows.clone());
  t.needsUpdate = true;
  const m = lit(b, { map: t, emissiveMap: t, roughness: 0.35 }, 0.55, lamp);
  const show = (time: number) => {
    const n = time / hold + start;
    const [x0, y0, x1, y1] = frames[Math.floor(n) % frames.length];
    const part = n % 1;
    const zoom = 0.94;
    t.repeat.set((x1 - x0) * zoom, (y1 - y0) * zoom);
    t.offset.set(x0 + (x1 - x0) * (1 - zoom) * part, y0 + (y1 - y0) * (1 - zoom) * (0.5 + 0.5 * Math.sin(part * Math.PI)));
  };
  show(0);
  b.every((_dt, time) => show(time));
  return m;
}
const WHOLE: Spot = [0, 0, 1, 1];

// ---- the two blocks, the band and the deck -----------------------------------------------------------------------------------

function* blocks(b: DistrictBuilder): Generator<string> {
  const k = kitOf(b);
  const { mg, mat } = k;

  // the bridge over the drive: its two long faces and the underside
  const over = new Front(mg, X(32.7), Z(960.9), X(32.95), Z(976.6));
  over.box(mat.dark, 0, over.len, UNDER, BAND[0], -0.3, 0.05);
  const back = new Front(mg, X(77.2), Z(975.6), X(70), Z(960));
  back.box(mat.dark, 0, back.len, UNDER, BAND[0], -0.3, 0.05);
  soffit(b, local([[32.7, 960.9], [77.2, 960], [77.2, 975.6], [32.9, 975.5]], ORIGIN), UNDER, mat.grey);
  for (let wx = 37; wx < 76; wx += 6.5) mg.box(mat.lamp, X(wx), UNDER - 0.04, Z(971.8), 1.8, 0.06, 0.24);

  // the rust-coloured band round the deck, lower along the bow, with its dark seams
  const paint = (dark: boolean) =>
    picture(b, 128, 128, (g) => {
      g.fillStyle = dark ? '#7a2c14' : '#a9512c';
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = dark ? '#6b2611' : '#9c4826';
      for (let x = 0; x < 128; x += 8) g.fillRect(x, 0, 3, 128);
      g.fillStyle = '#25262b';
      g.fillRect(0, 0, 7, 128);
      g.fillRect(0, 0, 128, 8);
      g.fillRect(0, 118, 128, 10);
    });
  const rust = lit(b, { map: paint(false), emissiveMap: paint(true), roughness: 0.7, metalness: 0.2 }, 0, 0.8);
  const edge = inset(local(DECK_RING, ORIGIN), -0.32);
  const bow = (mx: number, mz: number) => mx < 9.4 && mz > 1015.3 && mz < 1031.5;
  const tall = BAND[1] - BAND[0];
  const pos: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i < edge.length; i++) {
    const a = edge[i];
    const c = edge[(i + 1) % edge.length];
    const len = a.distanceTo(c);
    const [mx, mz] = [(a.x + c.x) / 2 + ORIGIN.x, (a.y + c.y) / 2 + ORIGIN.z];
    // the openings have no band of their own: their edges are the rails
    const open = (mx > 32.9 && mx < 37.4 && mz > 976 && mz < 985.6 && mx > 33.5) || (mz < 1072 && mz > 1066 && mx > 21 && mx < 43.5);
    if (len < 0.1 || open) continue;
    const y0 = bow(mx, mz) ? 10.9 : BAND[0];
    const n = Math.max(1, Math.round(len / 2.6));
    pos.push(a.x, y0, a.y, c.x, y0, c.y, c.x, y0 + tall, c.y, a.x, y0, a.y, c.x, y0 + tall, c.y, a.x, y0 + tall, a.y);
    uv.push(0, 0, n, 0, n, 1, 0, 0, n, 1, 0, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  mesh(b, g, rust);
  soffit(b, edge.filter((p) => !(p.x + ORIGIN.x < 9.2 && p.y + ORIGIN.z > 1016 && p.y + ORIGIN.z < 1031)), BAND[0], mat.dark);
  soffit(b, inset(local([[12.4, 1031.4], [9, 1031.4], [7.67, 1030.52], [6.93, 1028.68], [6.74, 1019.12], [7.48, 1016.55], [9.32, 1015.26], [12.4, 1014.6]], ORIGIN), -0.3), 10.9, std(b, { color: 0x9c4826, roughness: 0.8 }));

  // the deck: squares of three greys, laid like the photographs
  const squares = picture(b, 256, 256, (c) => {
    for (let j = 0; j < 8; j++) {
      for (let i = 0; i < 8; i++) {
        c.fillStyle = ['#8d8a88', '#6f6c6e', '#a39e98', '#7d7a7b', '#948f8b'][(i * 3 + j * 5 + ((i * j) % 3)) % 5];
        c.fillRect(i * 32, j * 32, 31, 31);
      }
    }
  });
  lid(b, local(DECK_FLOOR, ORIGIN), DECK, std(b, { map: squares, roughness: 0.92 }));
  yield 'blvd deck';

  // the steps of the bow, lit from under every bench, and the floor at their foot
  for (const [i, [x0, z0, z1]] of ([[11, 1015.6, 1030.4], [9.6, 1015.8, 1030.4], [8.2, 1016.9, 1030], [7, 1018.6, 1028.4]] as const).entries()) {
    const y = DECK - 0.45 * (i + 1);
    mg.box(mat.wood, X(x0 + 0.7), y - 0.06, Z((z0 + z1) / 2), 1.42, 0.12, z1 - z0);
    mg.box(mat.concrete, X(x0 + 0.7), (y - 0.12 + 11) / 2, Z((z0 + z1) / 2), 1.4, y - 0.12 - 11, z1 - z0);
    mg.box(mat.amber, X(x0 + 1.38), y + 0.12, Z((z0 + z1) / 2), 0.05, 0.12, z1 - z0 - 0.6);
    b.collider(X(x0), X(x0 + 1.4), Z(z0), Z(z1), 11, y, false);
    for (let z = z0 + 1.6; z < z1 - 1; z += 3) b.seat({ kind: 'step', x: X(x0 + 0.6), y: y - 0.45, z: Z(z), h: 0.45, yaw: -Math.PI / 2, furniture: true }); // looking at the Strip
  }
  for (const z of [BOW.z0, BOW.z1]) mg.box(mat.concrete, X(9.8), 12.6, Z(z), 5.2, 3.6, 0.24);

  // the glass rail: panes, a dark post at every seam, a bronze cap
  const line = inset(local(DECK_RING, ORIGIN), 0.15);
  for (let i = 0; i < line.length; i++) {
    const a = line[i];
    const c = line[(i + 1) % line.length];
    const len = a.distanceTo(c);
    if (len < 0.2) continue;
    const [mx, mz] = [(a.x + c.x) / 2 + ORIGIN.x, (a.y + c.y) / 2 + ORIGIN.z];
    // open where the flights arrive
    if ((mx > 36.5 && mx < 37.5 && mz > 976 && mz < 986) || (mx > 42.5 && mx < 43.5 && mz > 1066 && mz < 1074)) continue;
    const y = bow(mx, mz) ? BOW.floor : DECK;
    const f = new Front(mg, a.x, a.y, c.x, c.y);
    f.box(mat.glass, 0, len, y + 0.05, y + RAIL - DECK - 0.05, -0.02, 0.02);
    f.box(mat.dark, 0, len, y + RAIL - DECK - 0.05, y + RAIL - DECK + 0.03, -0.05, 0.05);
    const n = Math.max(1, Math.round(len / 2.6));
    for (let j = 0; j < n; j++) f.box(mat.dark, (j * len) / n - 0.05, (j * len) / n + 0.05, y, y + RAIL - DECK, -0.05, 0.05);
    rail(b, a.x, a.y, c.x, c.y, y - 0.4, y + 1.2);
  }

  // solids: the two blocks, the bridge, PUMA's corner over the open ground, the deck to stand on
  const notch = (wx: number, wz: number) => wx < COURT.x1 && wz > COURT.z0 - 0.4 && wz < COURT.z1 + 0.4;
  const [x0, x1, z0, z1] = [X(6), X(99), Z(887), Z(1074)];
  const world = (t: (wx: number, wz: number) => boolean) => (x: number, z: number) => t(x + ORIGIN.x, z + ORIGIN.z);
  fillSolid(b, x0, x1, z0, z1, 1, 0, BAND[0], true, world((wx, wz) => within(NORTH_BASE, wx, wz) || (within(SOUTH_BASE, wx, wz) && !notch(wx, wz))));
  b.collider(X(33), X(77), Z(961), Z(975.5), UNDER, BAND[0], true);
  b.collider(X(33), X(37), Z(COURT.z0), Z(COURT.z1), 0, 11.2, true);
  b.collider(X(7.4), X(CORNER_X), Z(1066.4), Z(1073.2), UNDER, BAND[0], true);
  yield 'blvd solids';
  fillSolid(b, x0, x1, z0, z1, 1, BAND[0], DECK, false, world((wx, wz) => within(DECK_FLOOR, wx, wz)));
  yield 'blvd deck solids';
}

// ---- the street fronts -------------------------------------------------------------------------------------------------------

/** The walls from the pavement to the band, open behind the shop windows; the edge the court's escalators pass over stops short of the band. */
function walls(b: DistrictBuilder, k: Kit): void {
  skin(b, NORTH_BASE, 4, 0, (_x, _z, out) => [out.x < -0.5 || out.y < -0.5 ? k.light : k.shade, BAND[0]], k.bays);
  skin(b, SOUTH_BASE, 4, 0, (mx, mz, out) => [out.y > 0.7 && mz > 1060 && mx < 50 ? k.shade : out.x < -0.5 && mx < 14 ? k.shade : k.light, mx < 34 && mz < 986 && out.x < -0.5 ? 11.4 : BAND[0]], k.bays);
}

function* fronts(b: DistrictBuilder): Generator<string> {
  const k = kitOf(b);
  const { mg, mat, art, signs, prints, rooms } = k;
  const { spot, room } = art;
  const run = (ax: number, az: number, bx: number, bz: number) => new Front(mg, X(ax), Z(az), X(bx), Z(bz));
  /** Glass with a room behind it, in panes about `w` wide. */
  const glass = (f: Front, u0: number, u1: number, y0: number, y1: number, d: number, s: Spot, w = 6, to = rooms) => {
    const n = Math.max(1, Math.round((u1 - u0) / w));
    for (let i = 0; i < n; i++) f.picture(to, u0 + ((u1 - u0) * i) / n, u0 + ((u1 - u0) * (i + 1)) / n, y0, y1, d, s);
  };
  /** The same on the street, where a cat puts his nose to it: a real room with what the shop sells in it, and this picture from further off. */
  const shop = (f: Front, u0: number, u1: number, y0: number, y1: number, d: number, goods: Goods, w: number, doors: readonly number[] = [], mitre?: Bay['mitre']) => {
    glass(f, u0, u1, y0, y1, d, room[goods], w, k.street);
    k.bays.push({ f, u0, u1, y0, y1, goods, doors, mitre });
    // the bars that hold the panes: one about every two metres and one over the doors
    const n = Math.max(1, Math.round((u1 - u0) / 2.1));
    for (let i = 0; i <= n; i++) {
      const at = u0 + ((u1 - u0) * i) / n;
      if (doors.every((q) => Math.abs(q - at) > 1.2)) f.box(mat.black, at - 0.035, at + 0.035, y0, y1, 0.03, 0.17);
    }
    if (y1 - y0 > 3.6) f.box(mat.black, u0, u1, 3.04, 3.11, 0.03, 0.16);
  };
  const lightbox = (f: Front, u: number, y0: number, y1: number, d = 0.75) => {
    f.box(mat.black, u - 0.42, u + 0.42, y0 - 0.08, y1 + 0.08, d - 0.3, d - 0.04);
    f.box(mat.lamp, u - 0.36, u + 0.36, y0, y1, d - 0.3, d);
  };
  const hall = (f: Front, m: THREE.Material, u0: number, u1: number, d = 0.12) => f.box(m, u0, u1, 0, BAND[0], 0, d);

  // -- the north block --
  const n = run(10.62, 887.19, 10.47, 961.08);
  const u = (wz: number) => wz - 887.19;
  signs.up(X(10.2), Z(887.9), X(10.2), Z(895.6), 12.5, 14.6, spot.blvd);
  signs.up(X(15.4), Z(886.78), X(11), Z(886.78), 12.6, 14.4, spot.blvd);
  // Boot Barn, behind its poster
  n.box(mat.black, u(897.2), u(905.6), 0, 12.2, 0, 0.14);
  n.picture(prints, u(897.5), u(903.7), 3.4, 12, 0.18, spot.boot);
  n.box(mat.white, u(897.2), u(905.6), 0, 3.2, 0.1, 0.3);
  lightbox(n, u(904.7), 5.4, 11.4);
  lightbox(n, u(904.7), 2.6, 4.8);
  // ABC Stores: the gold frame, the grey punched panel with its wavy foot, the shop below
  const [a0, a1] = [u(905.8), u(916.4)];
  n.frame(mat.gold, a0, a1, 0, 12.2, 0.55, 0, 1);
  // (the glass goes on up behind the wave)
  shop(n, a0 + 0.55, a1 - 0.55, 0.25, 6.4, 0.12, 'gifts', 6, [u(ABC_DOOR)]);
  n.box(mat.black, a0 + 0.55, a1 - 0.55, 0, 0.25, 0, 0.2);
  const wave = (t: number) => 5.6 + 0.75 * Math.sin(t * Math.PI * 1.6 + 0.4);
  for (let i = 0; i < 14; i++) {
    const [t0, t1] = [i / 14, (i + 1) / 14];
    const w = a1 - a0 - 1.1;
    const [p, q] = [n.at(a0 + 0.55 + t0 * w, 0.7), n.at(a0 + 0.55 + t1 * w, 0.7)];
    const [l, , r] = [spot.abc[0], 0, spot.abc[2]];
    signs.cut(p[0], p[1], q[0], q[1], wave(t0), wave(t1), 5.4, 11.65, [l + (r - l) * t0, spot.abc[1], l + (r - l) * t1, spot.abc[3]]);
  }
  // the white wave between the panel and the glass
  for (let i = 0; i < 14; i++) {
    const [p, q] = [i / 14, (i + 1) / 14].map((t) => {
      const [x, z] = n.at(a0 + 0.55 + t * (a1 - a0 - 1.1), 0.78);
      return new THREE.Vector3(x, wave(t), z);
    });
    mg.beam(mat.wave, p, q, 0.24, 6);
  }
  doors(k, n, u(ABC_DOOR), 0.2, 3, true);
  n.blade(mat.black, signs, a1 + 0.2, 4.6, 11.8, 1, 2.35, spot.abcBlade);
  // JD Sports: the lit yellow frame, black panels, the grey fin with the two letters
  const [j0, j1] = [u(917), u(930.4)];
  n.frame(mat.gold, j0, j1, 0, 12.2, 0.5, 0, 1.05);
  n.box(mat.black, j0 + 0.5, j1 - 0.5, 4.8, 11.7, 0, 0.35);
  const jm = (j0 + j1) / 2;
  shop(n, j0 + 0.5, j1 - 0.5, 0.2, 4.8, 0.12, 'shoes', 6.2, [jm - 3.4, jm + 3.4]);
  n.box(mat.grey, jm - 1.9, jm + 1.9, 3.4, 11.7, 0.2, 0.75);
  n.picture(signs, jm - 1.85, jm + 1.85, 7.2, 11.6, 0.78, spot.jd);
  for (const s of [-1, 1]) {
    n.picture(signs, jm + s * 4.1 - 0.7, jm + s * 4.1 + 0.7, 3.3, 4.9, 0.4, spot.jd);
    doors(k, n, jm + s * 3.4, 0.2, 2.9, true);
  }
  n.blade(mat.black, signs, j1 + 0.05, 4.4, 11.6, 1, 2.3, spot.jdBlade);
  // H&M: the deep grey portal, two tall screens, dark glass, the red letters
  const [h0, h1] = [u(931.2), u(945)];
  n.frame(mat.grey, h0, h1, 0, 12.2, 0.8, 0, 1.1);
  n.box(mat.black, h0 + 0.8, h1 - 0.8, 5, 11.4, 0, 0.2);
  shop(n, h0 + 0.8, h1 - 0.8, 0.2, 5, 0.12, 'clothes', 6.2, [-1.3, 1.3].map((s) => (h0 + h1) / 2 + s));
  for (const [i, at] of [h0 + 1.2, h0 + 4.9].entries()) {
    const q = new Quads();
    n.picture(q, at, at + 3.5, 5.3, 11.2, 0.26, WHOLE);
    q.build(b, screenOf(b, k, art.show.hm, 6, i * 0.5, 0.6));
  }
  const hm = spot.hmBlade;
  const tall = hm[3] - hm[1];
  n.picture(signs, h1 - 4, h1 - 1.2, 7, 9.4, 0.28, [hm[0], hm[1] + tall * 0.45, hm[2], hm[1] + tall * 0.63]);
  for (const s of [-1, 1]) doors(k, n, (h0 + h1) / 2 + s * 1.3, 0.2, 3, true);
  n.blade(mat.black, signs, h1 + 0.1, 5.6, 11.6, 1, 2.1, hm);
  // MINISO, behind its red wall
  n.box(mat.white, u(945.8), u(960.9), 10.2, 12.2, 0, 0.16);
  n.picture(prints, u(945.8), u(960.9), 0, 8.1, 0.2, spot.miniso);
  n.box(mat.white, u(945.8), u(960.9), 8.1, 10.4, 0.1, 0.2);
  yield 'blvd north fronts';

  // -- the south block --
  // adidas: the screen that wraps the corner into the drive, over the glass
  const corner = [[14.68, 988.08], [12.65, 989.54], [11.54, 991.01], [10.62, 993.77], [10.8, 999.6]].map(([x, z]) => [X(x), Z(z)] as const);
  const lengths = corner.slice(1).map((p, i) => Math.hypot(p[0] - corner[i][0], p[1] - corner[i][1]));
  const whole = lengths.reduce((p, c) => p + c, 0);
  // half the turn from one piece to the next: how much shorter the back of the window is there
  const turn = (i: number) => {
    if (i < 1 || i > 3) return null;
    const [p, q] = [corner[i - 1], corner[i]].map(([x, z], n) => Math.atan2(corner[i + n][1] - z, corner[i + n][0] - x));
    return Math.abs(Math.tan((q - p) / 2));
  };
  const wrap = new Quads();
  let done = 0;
  for (const [i, len] of lengths.entries()) {
    const f = new Front(mg, corner[i][0], corner[i][1], corner[i + 1][0], corner[i + 1][1]);
    // (the pieces reach past each other a little, so that the corners close)
    f.picture(wrap, -0.12, len + 0.12, 4.9, 12.1, 0.46, [done / whole, 0, (done + len) / whole, 1]);
    f.box(mat.black, -0.1, len + 0.1, 4.6, 4.9, 0, 0.5);
    f.box(mat.black, -0.1, len + 0.1, 12.05, 12.3, 0, 0.5);
    f.box(mat.black, -0.1, len + 0.1, 0, 0.3, 0, 0.22);
    shop(f, 0, len, 0.3, 4.6, 0.14, 'shoes', 6, i === 3 ? [len / 2] : [], [turn(i), turn(i + 1)]);
    if (i === 3) doors(k, f, len / 2, 0.2, 3, true);
    done += len;
  }
  wrap.build(b, screenOf(b, k, art.show.adidas, 5, 0, 0.75));
  // lululemon: the woven screen, warm windows under it
  const l = run(10.8, 999.8, 11.15, 1011.9);
  l.blade(mat.black, signs, 0, 4.4, 11.4, 0.5, 1.75, spot.adidasBlade);
  const lulu = new Quads();
  l.picture(lulu, 0.35, l.len - 0.25, 4.7, 12, 0.42, WHOLE);
  lulu.build(b, screenOf(b, k, art.show.lulu, 7, 1.5, 0.6));
  l.box(mat.white, 0.2, l.len - 0.1, 4.45, 4.7, 0, 0.5);
  l.picture(signs, 0.8, 5.4, 5, 5.9, 0.47, spot.lulu);
  shop(l, 0.35, l.len - 1.5, 0.3, 4.45, 0.14, 'clothes', 5.2, [5.6]);
  l.box(mat.white, l.len - 1.5, l.len, 0, 4.45, 0, 0.3);
  doors(k, l, 5.6, 0.2, 3, true);
  l.blade(mat.black, signs, l.len, 6.2, 12, 0.5, 1.9, spot.luluBlade);
  // Abercrombie & Fitch under the bow: a white pier, the rust louvres with the name, tall windows
  const f = run(11.17, 1012, 11.1, 1022.7);
  f.box(mat.white, 0.2, 1.9, 0, 10.9, 0, 0.5);
  f.box(mat.black, 1.9, f.len, 5.5, 10.9, 0, 0.2);
  f.picture(prints, 2.1, f.len - 0.3, 6.2, 10.6, 0.28, spot.anf);
  shop(f, 1.9, f.len, 0.3, 5.5, 0.14, 'clothes', 4.4, [7.6]);
  f.box(mat.black, 1.9, f.len, 0, 0.3, 0, 0.2);
  doors(k, f, 7.6, 0.2, 3, true);
  // Pandora: dark cladding, two lit boxes, the grey blade
  const p = run(11.1, 1022.8, 11.1, 1030.9);
  hall(p, mat.black, 0, 0.8);
  hall(p, mat.black, 5.6, p.len);
  p.box(mat.black, 0.8, 5.6, 3.6, BAND[0], 0, 0.12);
  p.box(mat.black, 0.8, 5.6, 0, 0.4, 0, 0.12);
  shop(p, 0.8, 5.6, 0.4, 3.6, 0.16, 'jewels', 4.8, [3.2]);
  p.box(mat.grey, 0.6, 5.8, 3.6, 4.1, 0, 0.35);
  doors(k, p, 3.2, 0.2, 2.8, true);
  p.blade(mat.black, signs, 0.1, 4.9, 10.4, 0.4, 1.7, spot.pandoraBlade);
  lightbox(p, 7, 5.6, 10.5);
  lightbox(p, 7, 2.4, 4.9);
  // Netflix House, opening in 2027: the red hoarding with its print, black mesh either side
  const x = run(9.51, 1032.73, 8.96, 1055.51);
  hall(x, mat.black, 0, x.len);
  x.box(mat.black, 3.7, 19.6, 2.8, 12.1, 0.1, 1.2, true);
  x.box(mat.red, 3.7, 19.6, 0, 2.8, 0.1, 1.24);
  x.picture(prints, 3.8, 19.5, 2.8, 12, 1.25, spot.netflix);
  for (const at of [1.6, 21.6]) {
    lightbox(x, at, 6, 11.6);
    lightbox(x, at, 2.8, 5.2);
  }
  yield 'blvd south fronts';

  // PUMA: two floors of glass behind a lattice of folded steel, the leaping cat, the lit word round the corner
  const w = run(6.19, 1055.9, 7.2, 1066.4);
  const c = run(7.2, 1066.4, 7.85, 1073.3);
  const s = run(7.9, 1073.3, CORNER_X, 1073.3);
  const lattice = (q: Front, u0: number, u1: number, y0: number, y1: number) => {
    const across = Math.max(1, Math.round((u1 - u0) / 2.7));
    const up = Math.max(1, Math.round((y1 - y0) / 3));
    const at = (i: number, j: number) => {
      const [px, pz] = q.at(u0 + ((u1 - u0) * i) / across, 0.34);
      return new THREE.Vector3(px, y0 + ((y1 - y0) * j) / up, pz);
    };
    for (let i = 0; i < across; i++) {
      for (let j = 0; j < up; j++) {
        if ((i + j) % 2) mg.beam(mat.steel, at(i, j), at(i + 1, j + 1), 0.09, 4);
        else mg.beam(mat.steel, at(i + 1, j), at(i, j + 1), 0.09, 4);
      }
    }
    for (let j = 0; j <= up; j++) q.box(mat.dark, u0, u1, y0 + ((y1 - y0) * j) / up - 0.05, y0 + ((y1 - y0) * j) / up + 0.05, 0.2, 0.36);
    for (let i = 0; i <= across; i++) q.box(mat.dark, u0 + ((u1 - u0) * i) / across - 0.05, u0 + ((u1 - u0) * i) / across + 0.05, y0, y1, 0.2, 0.36);
  };
  shop(w, 0.3, w.len, 0.2, 5, 0.16, 'shoes', 5.2, [9.1]);
  glass(w, 0.3, w.len, 5, BAND[0], 0.16, room.shoes, 5.2);
  w.box(mat.dark, 0.3, w.len, 4.9, 5.1, 0, 0.3);
  lattice(w, 0.3, w.len, 0.2, BAND[0]);
  glass(c, 0, c.len, UNDER, BAND[0], 0.16, room.shoes, 6.6);
  lattice(c, 0, c.len, UNDER, BAND[0]);
  w.picture(signs, 0.9, 8.1, 1.7, 12, 0.62, spot.puma);
  doors(k, w, 9.1, 0.4, 3, true);
  glass(s, 0, 9.4, UNDER, BAND[0], 0.16, room.shoes, 4.7);
  lattice(s, 0, 9.4, UNDER, BAND[0]);
  s.box(mat.grey, 1.3, 9, 6.2, 9.6, 0.36, 0.86, true);
  s.picture(signs, 1.4, 8.9, 6.3, 9.5, 0.89, spot.pumaWord);
  s.box(mat.dark, 9.4, s.len, UNDER, BAND[0], 0, 0.3);
  s.picture(prints, 10.2, 14, 6.6, 12, 0.34, spot.pumaGrey);
  // the corner's open ground floor: ceiling, columns, the directory, the painted wall the escalators climb past
  soffit(b, local([[7.2, 1066.4], [CORNER_X, 1066.4], [CORNER_X, 1073.3], [7.9, 1073.3]], ORIGIN), UNDER, mat.grey);
  mg.box(mat.dark, X(CORNER_X), (UNDER + BAND[0]) / 2, Z(1069.85), 0.3, BAND[0] - UNDER, 6.9);
  for (const wx of [15.5, 21.4]) {
    mg.box(mat.dark, X(wx), UNDER / 2, Z(1072.7), 0.6, UNDER, 0.6, 0, true);
    b.collider(X(wx) - 0.3, X(wx) + 0.3, Z(1072.7) - 0.3, Z(1072.7) + 0.3, 0, UNDER, true);
  }
  for (const wx of [10.5, 14, 17.5]) mg.box(mat.lamp, X(wx), UNDER - 0.04, Z(1069.8), 0.9, 0.06, 0.9);
  const under = run(7.2, 1066.4, 43, 1066.4);
  under.picture(prints, 4.6, 8, 1, 3.55, 0.1, spot.directory);
  under.box(mat.black, 4.5, 8.1, 0.9, 3.65, 0, 0.08);
  under.picture(prints, 15.4, 35, 4.6, 12.2, 0.1, spot.mural);
  // the same painting on the wall beside the court's stairs
  const court = run(33.2, 988.62, 14.8, 988.1);
  court.picture(prints, 0.6, court.len - 0.6, 4.6, 11.8, 0.1, spot.mural);
  for (const wz of [895, 912, 929, 946, 1003, 1020, 1037, 1052]) {
    // the light sticks along the pavement
    mg.box(mat.black, X(4.6), 1.6, Z(wz), 0.2, 3.2, 0.2);
    mg.box(mat.lamp, X(4.6), 4.1, Z(wz), 0.2, 1.8, 0.2);
    b.collider(X(4.6) - 0.12, X(4.6) + 0.12, Z(wz) - 0.12, Z(wz) + 0.12, 0, 5, true);
  }
  yield 'blvd puma';
}

// ---- the third floor -----------------------------------------------------------------------------------------------------------

const isBurger = (mx: number, mz: number) => mz > 930.7 && mx < 36.4;

function* roofTop(b: DistrictBuilder, glow: Glow): Generator<string> {
  const k = kitOf(b);
  const { mg, mat, art, signs, prints, rooms } = k;
  // white by day; after dark only what comes out of its windows and the red lines lights it, so the glass is the brighter of the two
  const cream = lit(b, { color: 0xe9e5df, emissive: 0xffa9b4, roughness: 0.85 }, 0, 0.045);
  const roof = std(b, { color: 0xb9b5ae, roughness: 0.95 });
  for (const ring of [UPPER_NORTH, UPPER_SOUTH]) {
    const pts = local(ring, ORIGIN);
    skin(b, ring, 6, DECK, (mx, mz) => [isBurger(mx, mz) || (mx < 20 && mz > 916) || (ring === UPPER_SOUTH && inDough(mx, mz)) ? cream : k.shade, TOP]);
    lid(b, pts, TOP + 0.02, roof);
    // the flat roof's edge, wider than the glass under it
    for (let i = 0; i < pts.length; i++) {
      const [a, c] = [pts[i], pts[(i + 1) % pts.length]];
      const len = a.distanceTo(c);
      if (len < 0.3) continue;
      const [mx, mz] = [(a.x + c.x) / 2 + ORIGIN.x, (a.y + c.y) / 2 + ORIGIN.z];
      const f = new Front(mg, a.x, a.y, c.x, c.y);
      if (ring === UPPER_SOUTH && inDough(mx, mz)) continue; // (its own front, below)
      const burger = isBurger(mx, mz);
      const white = burger || (mx < 20 && mz > 916);
      f.box(white ? mat.white : mat.concrete, -0.1, len + 0.1, TOP - (white ? 0.3 : 0.9), TOP + 0.5, -0.3, white ? 0.12 : 0.8);
      if (burger) {
        // two red lines round the top, a sill of white, the awning with its row of palms, warm windows
        for (const y of [18.75, 19.15]) f.box(mat.neonRed, 0, len, y, y + 0.11, 0, 0.09);
        if (len < 1.2) continue;
        const bays = Math.max(1, Math.round(len / 3.2));
        for (let n = 0; n < bays; n++) {
          const [u0, u1] = [(len * n) / bays + 0.18, (len * (n + 1)) / bays - 0.18];
          // two rooms, each also seen the other way round, so that no two panes side by side are the same
          const [r0, r1, r2, r3] = [art.room.diner, art.room.diner2][(n + i) % 2];
          f.picture(rooms, u0, u1, DECK + 0.75, DECK + 2.85, 0.06, (n + i) % 4 < 2 ? [r0, r1, r2, r3] : [r2, r1, r0, r3]);
          // the upper row of its tall windows, over the awning: the ceiling lamps show in them
          f.picture(rooms, u0, u1, DECK + 3.2, DECK + 4.2, 0.06, [r0, r3 - (r3 - r1) * 0.22, r2, r3]);
          f.box(mat.steel, (u0 + u1) / 2 - 0.03, (u0 + u1) / 2 + 0.03, DECK + 0.75, DECK + 4.2, 0.05, 0.1);
        }
        f.box(mat.white, 0, len, DECK + 2.75, DECK + 3.1, 0.05, 1);
        f.picture(prints, 0.05, len - 0.05, DECK + 2.77, DECK + 3.08, 1.02, art.spot.palms);
      } else if (!white && len > 2.5 && !(mx < 52.5 && mz > 1000)) {
        const bays = Math.max(1, Math.round(len / 6));
        for (let n = 0; n < bays; n++) f.picture(k.upstairs, (len * n) / bays, (len * (n + 1)) / bays, DECK + 0.1, TOP - 0.9, 0.08, art.room.upstairs);
      }
    }
    const dough = (x: number, z: number) => ring === UPPER_SOUTH && inDough(x + ORIGIN.x, z + ORIGIN.z);
    fillSolid(b, X(14), X(99), Z(887), Z(1041), 1, DECK, TOP + 0.5, true, (x, z) => within(ring, x + ORIGIN.x, z + ORIGIN.z) && !dough(x, z));
    // in small squares where a room opens behind a slanting front (src/gameplay/insides.ts HOWYA_BLVD)
    if (ring === UPPER_SOUTH) fillSolid(b, X(48), X(63), Z(984), Z(995), 0.25, DECK, TOP + 0.5, true, (x, z) => within(ring, x + ORIGIN.x, z + ORIGIN.z) && dough(x, z));
  }
  yield 'blvd third floor';

  howYa(b, k);
  // rooms nobody has taken yet: the property's own black boards, on the north building and down the long wall beside the pizza place
  const w = new Front(mg, X(18.47), Z(916.4), X(18.55), Z(930.73));
  const long = new Front(mg, X(52.24), Z(994.4), X(52.09), Z(1036.4));
  for (const [f, n] of [[w, 3], [long, 8]] as const) {
    f.box(mat.black, 0.1, f.len - 0.1, DECK, DECK + 3.95, 0, 0.1);
    for (let i = 0; i < n; i++) f.picture(prints, 0.15 + ((f.len - 0.3) * i) / n, 0.15 + ((f.len - 0.3) * (i + 1)) / n, DECK + 0.05, DECK + 3.9, 0.12, art.spot.boards);
  }
  // Silverlake Ramen, #306, says it opens soon: its poster near the south end, by the numbers of the doors
  long.box(mat.black, 32.6, 36.4, DECK + 0.1, DECK + 3.9, 0.1, 0.16);
  long.picture(prints, 32.8, 36.2, DECK + 0.3, DECK + 3.7, 0.18, art.spot.ramen);
  // In-N-Out's front, looking at the Strip: the doors, and the arrow over the rounded corner
  const burger = new Front(mg, X(15.29), Z(930.77), X(15.54), Z(957.8));
  doors(k, burger, 20.2, 0.12, 2.6);
  const face = new Front(mg, X(13.6), Z(956.1), X(18.8), Z(961.4));
  signs.up(...face.at(0.6, 1.5), ...face.at(6.8, 1.5), DECK + 2.5, DECK + 6.6, art.spot.innout);
  signs.up(...face.at(6.8, 1.3), ...face.at(0.6, 1.3), DECK + 2.5, DECK + 6.6, [art.spot.innout[2], art.spot.innout[1], art.spot.innout[0], art.spot.innout[3]]);
  for (const [u, y] of [[2.6, 3.5], [4.6, 3.5], [3.6, 5.2]]) {
    const [[x0, z0], [x1, z1]] = [face.at(u, 1.38), face.at(u, -0.6)];
    mg.beam(mat.steel, new THREE.Vector3(x0, DECK + y, z0), new THREE.Vector3(x1, DECK + y, z1), 0.07, 6);
  }

  // the two crossed palms on its patio
  const pair = new Merger();
  palmInto(pair, 0, 0, 7.4, 5, 0);
  for (const m of pair.flush(b)) (m.position.set(X(35.4), DECK, Z(964.6)), (m.rotation.z = 0.4));
  palmInto(pair, 0, 0, 7.4, 8, 0);
  for (const m of pair.flush(b)) m.position.set(X(34.6), DECK, Z(964.9)), (m.rotation.z = -0.4);
  b.collider(X(34.2), X(35.8), Z(964.3), Z(965.2), DECK, DECK + 2, true);
  // round white tables under red parasols
  for (const [tx, tz] of [[12.8, 934], [12.8, 939.5], [12.8, 945], [12.8, 950.4], [21, 963.5], [26.5, 963.5], [39.4, 956.5]] as const) {
    if (tx > 20 && tx < 32 && tz > 961) continue; // (the court is open there)
    const [x, z] = [X(tx), Z(tz)];
    mg.at(mat.white, new THREE.CylinderGeometry(0.62, 0.62, 0.07, 14), x, DECK + 0.76, z);
    mg.at(mat.white, new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6), x, DECK + 1.25, z);
    mg.at(mat.red, new THREE.CylinderGeometry(0.1, 1.35, 0.3, 14), x, DECK + 2.5, z);
    for (let i = 0; i < 4; i++) mg.at(mat.white, new THREE.CylinderGeometry(0.2, 0.16, 0.46, 8), x + Math.cos(i * 1.57 + 0.78) * 1.05, DECK + 0.23, z + Math.sin(i * 1.57 + 0.78) * 1.05);
    for (let i = 0; i < 4; i++) b.seat({ kind: 'bench', x: x + Math.cos(i * 1.57 + 0.78) * 1.05, y: DECK, z: z + Math.sin(i * 1.57 + 0.78) * 1.05, h: 0.46, yaw: Math.atan2(-Math.cos(i * 1.57 + 0.78), -Math.sin(i * 1.57 + 0.78)), exitBack: true });
    b.collider(x - 0.55, x + 0.55, z - 0.55, z + 0.55, DECK, DECK + 0.8, false);
  }
  yield 'blvd burgers';

  // the glass pavilion over the court, its white roof wider than its walls; nobody has moved in
  const pav: Ring = [[16.4, 990.6], [16.4, 1000.6], [36.6, 1000.6], [36.6, 990.6]];
  pav.forEach(([x0, z0], i) => {
    const [x1, z1] = pav[(i + 1) % pav.length];
    const f = new Front(mg, X(x0), Z(z0), X(x1), Z(z1));
    const n = Math.round(f.len / 5);
    for (let k0 = 0; k0 < n; k0++) f.picture(k.upstairs, (f.len * k0) / n, (f.len * (k0 + 1)) / n, DECK + 0.1, DECK + 4.4, 0.02, art.room.upstairs);
    f.box(mat.white, -1, f.len + 1, DECK + 4.4, DECK + 5.1, -1.2, 1);
    f.box(mat.lamp, 0, f.len, DECK + 4.3, DECK + 4.4, 0.05, 0.25);
    f.box(mat.dark, 0, f.len, DECK, DECK + 0.14, 0, 0.06);
  });
  lid(b, local(pav, ORIGIN), DECK + 4.9, roof);
  b.collider(X(16.4), X(36.6), Z(990.6), Z(1000.6), DECK, DECK + 5.1, true);

  // the lone block with the lift machinery in it, the bar, a small stage
  const box = (m: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => mg.box(m, X((x0 + x1) / 2), (y0 + y1) / 2, Z((z0 + z1) / 2), x1 - x0, y1 - y0, z1 - z0, 0, true);
  box(mat.grey, 17, 30, DECK, DECK + 3.6, 1034, 1044);
  box(mat.concrete, 16.8, 30.2, DECK + 3.6, DECK + 3.9, 1033.8, 1044.2);
  b.collider(X(17), X(30), Z(1034), Z(1044), DECK, DECK + 3.9, true);
  for (const [dx, dz] of [[16.95, 1037], [16.95, 1041.5]]) {
    box(mat.white, dx - 0.04, dx + 0.02, DECK, DECK + 2.2, dz - 0.55, dz + 0.55);
    box(mat.amber, dx - 0.2, dx, DECK + 2.7, DECK + 2.9, dz - 0.15, dz + 0.15);
  }
  box(mat.concrete, 45.2, 46.4, DECK, DECK + 1.1, 1006, 1014);
  box(mat.wood, 45, 46.5, DECK + 1.1, DECK + 1.2, 1005.8, 1014.2);
  // its back wall and its two ends, three lit shelves of bottles, the taps, the glasses; whoever pours stands between
  box(mat.black, 47.3, 47.5, DECK, DECK + 3, 1006, 1014);
  for (const z of [1006.05, 1013.95]) box(mat.black, 46.4, 47.4, DECK, DECK + 3, z - 0.06, z + 0.06);
  box(mat.wood, 46.95, 47.3, DECK, DECK + 0.95, 1006.2, 1013.8);
  for (const y of [0.98, 1.5, 2.02]) {
    box(mat.wood, 47, 47.3, DECK + y - 0.04, DECK + y, 1006.4, 1013.6);
    box(mat.amber, 47.26, 47.3, DECK + y + 0.02, DECK + y + 0.4, 1006.4, 1013.6);
    for (let i = 0; i < 24; i++) {
      const m = [mat.blue, mat.white, mat.red, mat.cactus, mat.amber, mat.gold][(i * 7 + Math.round(y * 10)) % 6];
      const [bx, bz] = [X(47.13), Z(1006.65 + i * 0.293)];
      mg.at(m, new THREE.CylinderGeometry(0.036, 0.04, 0.22, 7), bx, DECK + y + 0.11, bz);
      mg.at(m, new THREE.CylinderGeometry(0.014, 0.022, 0.11, 6), bx, DECK + y + 0.27, bz);
    }
  }
  for (const z of [1007.4, 1012.6]) {
    box(mat.steel, 45.95, 46.05, DECK + 1.2, DECK + 1.56, z - 0.03, z + 0.03);
    box(mat.steel, 45.94, 46.06, DECK + 1.5, DECK + 1.6, z - 0.42, z + 0.42);
    for (let i = 0; i < 4; i++) box([mat.red, mat.gold, mat.blue, mat.black][i], 45.9, 45.95, DECK + 1.56, DECK + 1.76, z - 0.33 + i * 0.22 - 0.02, z - 0.33 + i * 0.22 + 0.02);
  }
  for (let i = 0; i < 9; i++) mg.at(mat.glass, new THREE.CylinderGeometry(0.045, 0.034, 0.15, 8), X(46.2 + (i % 3) * 0.1), DECK + 1.275, Z(1009.7 + Math.floor(i / 3) * 0.11));
  for (const z of [1006.6, 1008.2, 1010, 1011.8, 1013.4]) {
    mg.at(mat.steel, new THREE.CylinderGeometry(0.035, 0.05, 0.76, 6), X(44.55), DECK + 0.38, Z(z));
    mg.at(mat.steel, new THREE.CylinderGeometry(0.21, 0.22, 0.03, 12), X(44.55), DECK + 0.02, Z(z));
    mg.at(mat.white, new THREE.CylinderGeometry(0.2, 0.18, 0.08, 12), X(44.55), DECK + 0.78, Z(z));
    b.collider(X(44.38), X(44.72), Z(z - 0.17), Z(z + 0.17), DECK, DECK + 0.8, false);
  }
  standers(b, 'bar', [{ x: X(46.68), y: DECK, z: Z(1008.6), yaw: -Math.PI / 2, pose: 'hold' }, { x: X(46.68), y: DECK, z: Z(1011.6), yaw: -Math.PI / 2 + 0.4, pose: 'free' }, { x: X(43.95), y: DECK, z: Z(1007.4), yaw: Math.PI / 2 - 0.3, pose: 'sip' }, { x: X(43.8), y: DECK, z: Z(1012.7), yaw: Math.PI / 2 + 0.3, pose: 'talk' }]);
  b.shopSpots.push({ kind: 'bar', position: b.toWorld(X(43.9), DECK, Z(1008.4), new THREE.Vector3()), end: b.toWorld(X(43.9), DECK, Z(1011.6), new THREE.Vector3()), radius: 1.8, label: 'BLVD Rooftop Bar' });
  box(mat.dark, 44.8, 47.6, DECK + 3, DECK + 3.2, 1005.6, 1014.4);
  b.collider(X(45), X(47.6), Z(1005.8), Z(1014.2), DECK, DECK + 3.2, true);
  signs.up(X(44.75), Z(1008), X(44.75), Z(1012), DECK + 3.25, DECK + 4.85, art.spot.bar);
  box(mat.black, 24, 30, DECK, DECK + 0.6, 1004, 1012);
  b.collider(X(24), X(30), Z(1004), Z(1012), DECK, DECK + 0.6, false);
  for (const z of [1004.3, 1011.7]) box(mat.steel, 28.9, 29.2, DECK + 0.6, DECK + 4.8, z - 0.15, z + 0.15);
  box(mat.steel, 28.9, 29.2, DECK + 4.5, DECK + 4.8, 1004.3, 1011.7);
  for (let i = 0; i < 5; i++) box(mat.lamp, 28.6, 28.9, DECK + 4.15, DECK + 4.45, 1005.2 + i * 1.45, 1005.6 + i * 1.45);
  // long benches of concrete and wood, lit from under
  for (const [bx, bz, along] of [[13.4, 1003, 1], [16, 1010, 1], [46, 944, 1], [38, 1050, 0], [22, 1052, 0], [60, 1046, 0]] as const) {
    const [hx, hz] = along ? [0.45, 2.2] : [2.2, 0.45];
    box(mat.concrete, bx - hx + 0.08, bx + hx - 0.08, DECK + 0.08, DECK + 0.4, bz - hz + 0.08, bz + hz - 0.08);
    box(mat.amber, bx - hx + 0.05, bx + hx - 0.05, DECK + 0.01, DECK + 0.09, bz - hz + 0.05, bz + hz - 0.05);
    box(mat.wood, bx - hx, bx + hx, DECK + 0.4, DECK + 0.48, bz - hz, bz + hz);
    b.collider(X(bx - hx), X(bx + hx), Z(bz - hz), Z(bz + hz), DECK, DECK + 0.48, false);
    for (const s of [-1.1, 1.1]) b.seat({ kind: 'bench', x: X(bx + (along ? 0 : s)), y: DECK, z: Z(bz + (along ? s : 0)), h: 0.48, yaw: along ? -Math.PI / 2 : 0, furniture: true });
  }
  // white settees in fours round a low table, as the roof is set out for the evening
  for (const [sx, sz] of [[14.6, 1048], [35.4, 1035], [38.5, 1008], [20, 1062], [34, 1062], [58, 1056]] as const) {
    for (const [dx, dz, w, d] of [[-1.7, 0, 0.8, 2.4], [1.7, 0, 0.8, 2.4], [0, -1.9, 2.4, 0.8]] as const) {
      box(mat.white, sx + dx - w / 2, sx + dx + w / 2, DECK + 0.04, DECK + 0.42, sz + dz - d / 2, sz + dz + d / 2);
      const [bx, bz] = [sx + dx + Math.sign(dx) * 0.3, sz + dz + Math.sign(dz) * 0.3];
      box(mat.white, bx - (dx ? 0.1 : w / 2), bx + (dx ? 0.1 : w / 2), DECK + 0.42, DECK + 0.78, bz - (dz ? 0.1 : d / 2), bz + (dz ? 0.1 : d / 2));
      b.collider(X(sx + dx - w / 2), X(sx + dx + w / 2), Z(sz + dz - d / 2), Z(sz + dz + d / 2), DECK, DECK + 0.42, false);
      for (const s of [-0.6, 0.6]) b.seat({ kind: 'bench', x: X(sx + dx + (dx ? 0 : s)), y: DECK, z: Z(sz + dz + (dx ? s : 0)), h: 0.42, yaw: Math.atan2(-dx, -dz), furniture: true });
    }
    box(mat.lamp, sx - 0.45, sx + 0.45, DECK, DECK + 0.34, sz - 0.45, sz + 0.45);
    b.collider(X(sx - 0.45), X(sx + 0.45), Z(sz - 0.45), Z(sz + 0.45), DECK, DECK + 0.34, false);
  }
  // the loungers in rows behind the bow, all looking at the Strip
  for (const [lx, lz] of LOUNGERS) {
    box(mat.white, lx - 0.45, lx + 0.45, DECK + 0.05, DECK + 0.4, lz - 0.95, lz + 0.95);
    box(mat.white, lx + 0.3, lx + 0.45, DECK + 0.4, DECK + 0.85, lz - 0.95, lz + 0.95);
    b.collider(X(lx - 0.45), X(lx + 0.45), Z(lz - 0.95), Z(lz + 0.95), DECK, DECK + 0.4, false);
    b.seat({ kind: 'lounger', x: X(lx - 0.05), y: DECK, z: Z(lz), h: 0.4, yaw: -Math.PI / 2, furniture: true });
  }
  // the raised beds: concrete walls, desert plants, timber benches on both long sides with amber light under them
  for (const [n, [x0, x1, z0, z1]] of BEDS.entries()) {
    box(mat.concrete, x0, x1, DECK, DECK + 0.85, z0, z1);
    box(mat.soil, x0 + 0.2, x1 - 0.2, DECK + 0.85, DECK + 0.88, z0 + 0.2, z1 - 0.2);
    b.collider(X(x0), X(x1), Z(z0), Z(z1), DECK, DECK + 0.85, false);
    const wide = x1 - x0 > z1 - z0;
    const len = wide ? x1 - x0 : z1 - z0;
    for (const side of [0, 1]) {
      for (let at = 1; at + 2.6 < len; at += 3.4) {
        const lie = (m: THREE.Material, from: number, to: number, y0: number, y1: number, trim: number) => {
          const [p0, p1] = side ? [(wide ? z1 : x1) + from, (wide ? z1 : x1) + to] : [(wide ? z0 : x0) - to, (wide ? z0 : x0) - from];
          if (wide) box(m, x0 + at + trim, x0 + at + 2.6 - trim, y0, y1, p0, p1);
          else box(m, p0, p1, y0, y1, z0 + at + trim, z0 + at + 2.6 - trim);
          return [p0, p1];
        };
        lie(mat.amber, 0, 0.3, DECK + 0.02, DECK + 0.36, 0.1);
        const [p0, p1] = lie(mat.wood, 0, 0.55, DECK + 0.38, DECK + 0.47, 0);
        if (wide) b.collider(X(x0 + at), X(x0 + at + 2.6), Z(p0), Z(p1), DECK, DECK + 0.47, false);
        else b.collider(X(p0), X(p1), Z(z0 + at), Z(z0 + at + 2.6), DECK, DECK + 0.47, false);
        const mid = (p0 + p1) / 2;
        b.seat({ kind: 'bench', x: X(wide ? x0 + at + 1.3 : mid), y: DECK, z: Z(wide ? mid : z0 + at + 1.3), h: 0.47, yaw: wide ? (side ? 0 : Math.PI) : side ? Math.PI / 2 : -Math.PI / 2, furniture: true });
      }
    }
    const count = Math.round(((x1 - x0) * (z1 - z0)) / 2.2);
    for (let i = 0; i < count; i++) {
      const [px, pz] = [x0 + 0.6 + (((i * 0.618 + n * 0.31) % 1) * (x1 - x0 - 1.2)), z0 + 0.6 + (((i * 0.382 * 1.9 + 0.17) % 1) * (z1 - z0 - 1.2))];
      if (i % 3 === 0) mg.at(mat.cactus, new THREE.IcosahedronGeometry(0.24, 1), X(px), DECK + 1.02, Z(pz));
      else mg.at(leaf(b), new THREE.IcosahedronGeometry(0.3 + (i % 4) * 0.07, 0), X(px), DECK + 1.05, Z(pz), i);
    }
  }
  // machines on the third floor's roof
  for (const [x0, x1, z0, z1, h] of [[58, 66, 902, 908, 2.2], [66, 72, 926, 934, 1.8], [22, 30, 902, 908, 1.6], [58, 68, 1006, 1014, 2], [60, 66, 1022, 1028, 1.6]]) box(mat.concrete, x0, x1, TOP, TOP + h, z0, z1);
  yield* trees(b, glow, k);
  sitters(b, (s) => (s.kind === 'bench' && s.x > 13.2) || s.kind === 'lounger', (i) => [1, 2, 5].includes(i % 7)); // most are free
  b.light(0xffcf9c, 9, 22, X(10.4), DECK + 2, Z(944), 0);
}

/** How Ya Dough'n's corner (heroBlvdPlan.ts DOUGH): glass on two storeys, the white band with its name, the porch and the tables inside the low fence. */
function howYa(b: DistrictBuilder, k: Kit): void {
  const { mg, mat, art } = k;
  const { side, a, b: turn, c, d, glass, door } = DOUGH;
  const at = (p: readonly [number, number], q: readonly [number, number]) => new Front(mg, X(p[0]), Z(p[1]), X(q[0]), Z(q[1]));
  const [s0, t0, s1, t1] = art.room.pizza;
  const part = (from: number, to: number): Spot => [s0 + (s1 - s0) * from, t0, s0 + (s1 - s0) * to, t1];
  for (const [f, bays, view] of [[at(side, a), 4, null], [at(a, turn), 4, part(0, 1)], [at(turn, c), 1, part(0.62, 0.95)], [at(c, d), 1, part(0.3, 0.6)]] as const) {
    if (view) f.picture(k.rooms, 0, f.len, DECK + 0.05, DECK + glass, 0.04, view);
    else for (let i = 0; i < bays; i++) f.picture(k.prints, (f.len * i) / bays, (f.len * (i + 1)) / bays, DECK + 0.05, DECK + glass, 0.04, [art.spot.film[0] + ((art.spot.film[2] - art.spot.film[0]) * (i % 2)) / 2, art.spot.film[1], art.spot.film[0] + ((art.spot.film[2] - art.spot.film[0]) * ((i % 2) + 1)) / 2, art.spot.film[3]]);
    for (let i = 0; i <= bays; i++) f.box(mat.black, (f.len * i) / bays - 0.05, (f.len * i) / bays + 0.05, DECK, DECK + glass, 0, 0.1);
    for (const y of [0, 2.72, glass - 0.12]) f.box(mat.black, 0, f.len, DECK + y, DECK + y + 0.12, 0, 0.1);
    f.box(mat.wave, 0, f.len, DECK + glass, TOP - 0.05, 0, 0.12);
    f.box(mat.black, -0.05, f.len + 0.05, TOP - 0.05, TOP + 0.3, -0.3, 0.3);
  }
  const front = at(a, turn);
  front.box(mat.black, door - 0.75, door - 0.62, DECK, DECK + 2.8, 0, 0.12);
  front.box(mat.black, door + 0.62, door + 0.75, DECK, DECK + 2.8, 0, 0.12);
  front.box(mat.gold, door + 0.5, door + 0.54, DECK + 0.9, DECK + 1.7, 0.1, 0.16);
  front.picture(k.signs, 0.95, 6.75, DECK + glass + 0.08, DECK + glass + 1.35, 0.16, art.spot.howya);
  const over = at(side, a);
  over.picture(k.signs, 2.6, 8.4, DECK + glass + 0.08, DECK + glass + 1.35, 0.16, art.spot.howya);

  // the porch: a flat black roof on black posts, dome lamps under it
  const { x0, x1, z0 } = DOUGH_PORCH;
  mg.box(mat.black, X((x0 + x1) / 2), DECK + 3.2, Z((z0 + a[1]) / 2), x1 - x0, 0.26, a[1] - z0, 0, true);
  mg.box(mat.wood, X((x0 + x1) / 2), DECK + 3.05, Z((z0 + a[1]) / 2), x1 - x0 - 0.3, 0.05, a[1] - z0 - 0.3);
  for (let i = 0; i < 4; i++) {
    const x = x0 + 0.12 + ((x1 - x0 - 0.24) * i) / 3;
    mg.box(mat.black, X(x), DECK + 1.54, Z(z0 + 0.12), 0.18, 3.08, 0.18, 0, true);
    b.collider(X(x) - 0.12, X(x) + 0.12, Z(z0), Z(z0 + 0.24), DECK, DECK + 3, true);
  }
  // the fence: posts, wires, a top of wood
  const fence = (list: Ring) => {
    for (let i = 0; i < list.length - 1; i++) {
      const [[px, pz], [qx, qz]] = [list[i], list[i + 1]];
      const f = at([px, pz], [qx, qz]);
      f.box(mat.wood, 0, f.len, DECK + 0.98, DECK + 1.04, -0.07, 0.07);
      for (const y of [0.16, 0.32, 0.48, 0.64, 0.8]) f.box(mat.dark, 0, f.len, DECK + y, DECK + y + 0.02, -0.01, 0.01);
      const n = Math.max(1, Math.round(f.len / 1.5));
      for (let j = 0; j <= n; j++) f.box(mat.black, (f.len * j) / n - 0.04, (f.len * j) / n + 0.04, DECK, DECK + 0.98, -0.05, 0.05);
      rail(b, X(px), Z(pz), X(qx), Z(qz), DECK, DECK + 1.04);
    }
  };
  fence(DOUGH_FENCE);
  fence([[x0 + 0.1, z0 + 0.1], [x1, z0 + 0.1], [x1, a[1]]]);
  // black tables of slats, four chairs each
  for (const [tx, tz] of DOUGH_TABLES) {
    const [x, z] = [X(tx), Z(tz)];
    for (let i = 0; i < 5; i++) mg.box(mat.dark, x, DECK + 0.74, z - 0.32 + i * 0.16, 0.8, 0.04, 0.13);
    mg.box(mat.black, x, DECK + 0.37, z, 0.08, 0.72, 0.08);
    mg.box(mat.black, x, DECK + 0.02, z, 0.5, 0.04, 0.5);
    b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, DECK, DECK + 0.76, false);
    for (const s of [-1, 1]) {
      const cx = x + s * 0.78;
      mg.box(mat.dark, cx, DECK + 0.45, z, 0.44, 0.04, 0.46);
      mg.box(mat.dark, cx + s * 0.21, DECK + 0.72, z, 0.03, 0.3, 0.46);
      for (const e of [-1, 1]) for (const g of [-1, 1]) mg.box(mat.black, cx + e * 0.2, DECK + (e === s ? 0.43 : 0.22), z + g * 0.21, 0.03, e === s ? 0.86 : 0.44, 0.03);
      b.seat({ kind: 'chair', x: cx, y: DECK, z, h: 0.47, yaw: -s * (Math.PI / 2), furniture: true, reach: 1.5 });
    }
  }
}

/** The steel trees: a waist of crossing rods that opens into a wide crown with three rings of light, in slowly turning colours. */
function* trees(b: DistrictBuilder, glow: Glow, k: Kit): Generator<string> {
  const rods = new Merger();
  // every third tree is lit violet, the others green to blue
  const violet = (i: number) => i % 3 === 1;
  const steel = lit(b, { color: 0x3f4a44, emissive: 0x1fae7c, roughness: 0.5, metalness: 0.5 }, 0, 0.55);
  const plum = lit(b, { color: 0x443f4a, emissive: 0x8a3cff, roughness: 0.5, metalness: 0.5 }, 0, 0.6);
  // the waist's width at each height, for a crown one metre across
  const shape: [number, number][] = [[0, 0.17], [0.28, 0.12], [0.55, 0.13], [0.75, 0.24], [0.9, 0.55], [1, 1]];
  const at = (turn: number, i: number) => {
    const [h, r] = shape[i];
    return new THREE.Vector3(Math.cos(turn) * r, h, Math.sin(turn) * r);
  };
  for (let n = 0; n < 16; n++) {
    for (const way of [1, -1]) {
      for (let i = 0; i < shape.length - 1; i++) rods.beam(steel, at((n / 16) * Math.PI * 2 + way * i * 0.13, i), at((n / 16) * Math.PI * 2 + way * (i + 1) * 0.13, i + 1), 0.011, 3);
    }
  }
  const [rod] = rods.flush(b);
  rod.removeFromParent();
  const ring = [1, 0.8, 0.6].map((r, i) => {
    const g = new THREE.TorusGeometry(r, 0.018, 5, 36);
    g.rotateX(Math.PI / 2);
    g.translate(0, 1 - i * 0.012, 0);
    return g;
  });
  const lights = new Merger();
  const neon = b.res.material(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  for (const g of ring) lights.add(g, neon);
  const [halo] = lights.flush(b);
  halo.removeFromParent();
  const many = (m: THREE.Mesh, mat: THREE.Material, list = TREES) => {
    const o = new THREE.InstancedMesh(b.res.geometry(m.geometry), mat, list.length);
    list.forEach(([x, z, r], i) => o.setMatrixAt(i, new THREE.Matrix4().makeScale(r, 6.4 + r * 0.3, r).setPosition(X(x), DECK, Z(z))));
    o.computeBoundingSphere();
    o.userData.dynamic = true;
    b.root.add(o);
    return o;
  };
  many(rod, steel, TREES.filter((_, i) => !violet(i))).castShadow = true;
  many(rod, plum, TREES.filter((_, i) => violet(i))).castShadow = true;
  const halos = many(halo, neon);
  const tint = new THREE.Color();
  TREES.forEach((_, i) => halos.setColorAt(i, tint.setHSL(violet(i) ? 0.77 : [0.4, 0.47, 0.36, 0.58, 0.44][i % 5], 0.9, 0.62)));
  b.every((_dt, t, night) => {
    neon.color.setScalar(0.35 + (0.5 + 0.12 * Math.sin(t * 0.5)) * night);
    plum.emissive.setHSL(0.77 + 0.07 * Math.sin(t * 0.07), 0.85, 0.5);
    steel.emissive.setHSL(0.43 + 0.14 * Math.sin(t * 0.09), 0.75, 0.4);
  });
  for (const [i, [x, z, r]] of TREES.entries()) {
    const c = new THREE.Color(violet(i) ? 0xa45cff : 0x39e6a8);
    for (let n = 0; n < 12; n++) glow.line(new THREE.Vector3(X(x) + Math.cos((n * Math.PI) / 6) * r, DECK + 6.4 + r * 0.3, Z(z) + Math.sin((n * Math.PI) / 6) * r), new THREE.Vector3(X(x) + Math.cos(((n + 1) * Math.PI) / 6) * r, DECK + 6.4 + r * 0.3, Z(z) + Math.sin(((n + 1) * Math.PI) / 6) * r), c);
    b.collider(X(x) - 0.4, X(x) + 0.4, Z(z) - 0.4, Z(z) + 0.4, DECK, DECK + 6, true);
    if (BEDS.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1)) continue; // (the bed is its planter)
    k.mg.at(k.mat.concrete, new THREE.CylinderGeometry(1.15, 1.2, 0.5, 14), X(x), DECK + 0.25, Z(z));
    for (let i = 0; i < 5; i++) k.mg.at(leaf(b), new THREE.IcosahedronGeometry(0.34, 0), X(x) + Math.cos(i * 1.3) * 0.85, DECK + 0.62, Z(z) + Math.sin(i * 1.3) * 0.85);
    b.collider(X(x) - 0.95, X(x) + 0.95, Z(z) - 0.95, Z(z) + 0.95, DECK, DECK + 0.5, false);
  }
  b.light(0x4ff0c0, 60, 40, X(46), DECK + 5, Z(972), 0);
  b.light(0x9a4cff, 70, 40, X(26), DECK + 5, Z(1022), 0);
  b.light(0x3fe0a0, 60, 40, X(41), DECK + 5, Z(1024), 0);
  b.light(0xffb870, 24, 26, X(16), DECK + 3, Z(1008), 0);
  yield 'blvd trees';
}

const leaves = new WeakMap<DistrictBuilder, THREE.Material>();
function leaf(b: DistrictBuilder): THREE.Material {
  let m = leaves.get(b);
  if (!m) leaves.set(b, (m = std(b, { color: 0x5f7a45, roughness: 0.95 })));
  return m;
}

// ---- the signs that stand on their own, the escalators -------------------------------------------------------------------------

function* posts(b: DistrictBuilder, glow: Glow): Generator<string> {
  const k = kitOf(b);
  const { mg, mat, art, signs } = k;
  // the sign post at the drive: BLVD, Hilton Grand Vacations, The Overlook, the parking board, Polo Towers
  const [px, pz] = [3.1, 983];
  mg.at(mat.dark, new THREE.CylinderGeometry(0.42, 0.42, 9.4, 14), X(px), 4.7, Z(pz), 0, true);
  b.collider(X(px) - 0.42, X(px) + 0.42, Z(pz) - 0.42, Z(pz) + 0.42, 0, 9, true);
  const boards: [string, number, number, number][] = [['polo', 9.3, 10.95, 6.4], ['park', 11.1, 14.7, 6.4], ['overlook', 14.85, 16.25, 6.4], ['hilton', 16.4, 20.6, 6.4], ['blvd', 20.7, 22.5, 5.8]];
  for (const [name, y0, y1, w] of boards) {
    mg.box(mat.black, X(px), (y0 + y1) / 2, Z(pz), w - 0.1, y1 - y0 - 0.06, name === 'blvd' ? 0.4 : 1.1, 0, true);
    const off = name === 'blvd' ? 0.24 : 0.58;
    signs.up(X(px - w / 2), Z(pz + off), X(px + w / 2), Z(pz + off), y0, y1, art.spot[name]);
    signs.up(X(px + w / 2), Z(pz - off), X(px - w / 2), Z(pz - off), y0, y1, art.spot[name]);
  }
  mg.box(mat.blue, X(px), 14.78, Z(pz), 6.5, 0.1, 1.2);

  // the tall screen at PUMA's corner: a dark mast edged in blue, both faces of the picture up and down the Strip
  // it is the building's own corner: a grey pier between PUMA's two glass fronts, half in the wall, that goes on up through the roof's edge as the mast
  const [mx, mz] = [8.15, 1072.9];
  mg.box(mat.concrete, X(mx), 5.75, Z(mz), 2.3, 11.5, 1.7, 0, true);
  mg.box(mat.dark, X(mx), 25.2, Z(mz), 2.4, 27.6, 1.8, 0, true);
  mg.box(mat.dark, X(mx + 6), DECK + 1.6, Z(mz - 0.1), 9.6, 3.4, 1, 0, true); // the picture stands on the roof's edge, not in the air
  b.collider(X(mx) - 1.15, X(mx) + 1.15, Z(mz) - 0.85, Z(mz) + 0.85, 0, 39, true);
  mg.box(mat.dark, X(mx + 6.3), 28.4, Z(mz), 10.6, 21.4, 1.5, 0, true);
  mg.box(mat.dark, X(mx - 0.5), 28.5, Z(mz), 3.2, 21.6, 1.96, 0, true); // the mast is wider beside the picture
  const face = new Quads();
  face.up(X(mx + 1.3), Z(mz + 0.78), X(mx + 11.4), Z(mz + 0.78), 18, 38.8, WHOLE);
  face.up(X(mx + 11.4), Z(mz - 0.78), X(mx + 1.3), Z(mz - 0.78), 18, 38.8, WHOLE);
  face.build(b, screenOf(b, k, art.show.pylon, 6, 0, 0.75));
  for (const z of [-1.01, 1.01]) for (const x of [-1.1, 1.1]) mg.box(mat.blue, X(mx) + x, 25, Z(mz) + z, 0.1, 27.4, 0.08);
  const blue = new THREE.Color(0x3f78ff);
  for (const x of [-1.1, 1.1]) glow.line(new THREE.Vector3(X(mx) + x, 11.4, Z(mz) + 0.95), new THREE.Vector3(X(mx) + x, 38.8, Z(mz) + 0.95), blue);
  glow.line(new THREE.Vector3(X(mx - 2.1), 39.3, Z(mz)), new THREE.Vector3(X(mx + 11.5), 39.3, Z(mz)), blue);

  // the three stacked blocks of letters on their round stone, at the drop-off behind
  mg.at(mat.concrete, new THREE.CylinderGeometry(2.1, 2.2, 0.6, 20), X(91.5), 0.3, Z(988), 0, true);
  const stack = picture(b, 192, 512, (g) => {
    g.fillStyle = '#6f757c';
    g.fillRect(0, 0, 192, 512);
    g.fillStyle = '#f4f6f8';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.strokeStyle = '#8fb6d8';
    g.lineWidth = 10;
    g.font = "150px 'Arial Black', Arial, sans-serif";
    ['B', 'LV', 'D'].forEach((s, i) => {
      g.strokeText(s, 96, 92 + i * 166, 176);
      g.fillText(s, 96, 92 + i * 166, 176);
    });
  }, false);
  mg.box(lit(b, { map: stack, emissiveMap: stack, roughness: 0.4, metalness: 0.3 }, 0, 0.7), X(91.5), 3.4, Z(988), 2, 5.6, 1.5, 0.5, true);
  b.collider(X(89.6), X(93.4), Z(986.1), Z(989.9), 0, 0.6, false);
  b.collider(X(90.5), X(92.5), Z(987), Z(989), 0, 6, true);

  yield* escalators(b, k);
  b.light(0xffe0b0, 30, 40, X(-1), 9, Z(925), 0);
  b.light(0xffd8c8, 28, 40, X(-1), 9, Z(1005), 0);
  b.light(0xffc0b8, 24, 40, X(-2), 9, Z(1045), 0);
  b.light(0xffd9a8, 26, 26, X(17), 4.6, Z(1070), 0);
  for (const x of [10, 14, 18]) mg.box(mat.lamp, X(x), UNDER - 0.05, Z(1070), 0.3, 0.1, 3.4);
  // everything gathered so far, one mesh a material
  mg.flush(b);
  const sheet = lit(b, { map: art.signs, emissiveMap: art.signs, roughness: 0.55, alphaTest: 0.5 }, 0.12, 0.7);
  const print = lit(b, { map: art.signs, emissiveMap: art.signs, roughness: 0.8, alphaTest: 0.5 }, 0, 0.42);
  const room = lit(b, { map: art.rooms, emissiveMap: art.rooms, color: 0xaab4bd, roughness: 0.18, metalness: 0.25 }, 0.08, 0.6);
  const upper = lit(b, { map: art.rooms, emissiveMap: art.rooms, color: 0xb8c4cc, roughness: 0.15, metalness: 0.35 }, 0.02, 0.4);
  signs.build(b, sheet);
  k.prints.build(b, print);
  k.rooms.build(b, room);
  walls(b, k);
  const flat = k.street.build(b, room);
  if (flat) shopWindows(b, k.bays, flat, mat.glass);
  yield 'blvd shop windows';
  k.upstairs.build(b, upper);
  yield 'blvd signs';
}

function* escalators(b: DistrictBuilder, k: Kit): Generator<string> {
  const { mg, mat } = k;
  const groove = std(b, { color: 0x55585e, roughness: 0.55, metalness: 0.5 });
  const lines: { c: Climb; z: number; up: boolean }[] = [];
  const pairs: [Climb, number, number, readonly [number, number] | null, string][] = [
    [{ x0: X(COURT.x0), x1: X(COURT.x1), top: DECK }, 977.75, 983.75, [979.1, 982.4], 'court'],
    [{ x0: X(SOUTH.x0), x1: X(SOUTH.x1), top: DECK }, 1068.2, 1071.9, null, 'south'],
  ];
  for (const [c, up, down, stair, id] of pairs) {
    for (const [wz, rises] of [[up, true], [down, false]] as const) {
      const z = Z(wz);
      slope(mg, mat.dark, c, z - 0.95, z + 0.95, -1, 0.8);
      for (const s of [-1, 1]) {
        slope(mg, mat.glass, c, z + s * 0.78 - 0.02, z + s * 0.78 + 0.02, 0.1, 0.9);
        slope(mg, mat.black, c, z + s * 0.78 - 0.06, z + s * 0.78 + 0.06, 1.02, 0.09);
        slope(mg, mat.gold, c, z + s * 0.92 - 0.03, z + s * 0.92 + 0.03, -0.1, 0.12);
      }
      climbSolid(b, c, z - 0.75, z + 0.75);
      lines.push({ c, z, up: rises });
      ride(b, c, z, rises, id);
    }
    if (stair) {
      const n = Math.round(DECK / 0.212);
      const run = (c.x1 - c.x0) / n;
      for (let i = 0; i < n; i++) {
        const y = ((i + 1) * DECK) / n;
        mg.box(mat.concrete, c.x0 + (i + 0.5) * run, y - 0.2, Z((stair[0] + stair[1]) / 2), run + 0.02, 0.4, stair[1] - stair[0]);
        if (i % 4 === 0) mg.box(mat.amber, c.x0 + i * run - 0.01, y - 0.1, Z((stair[0] + stair[1]) / 2), 0.03, 0.06, stair[1] - stair[0] - 0.3);
      }
      climbSolid(b, c, Z(stair[0]), Z(stair[1]));
    }
    // the dark sides of the opening where the flight comes up through the deck
    const [x0, x1] = id === 'court' ? [33, COURT.x1] : [CORNER_X, SOUTH.x1];
    const [z0, z1] = id === 'court' ? [COURT.z0, COURT.z1] : [SOUTH.z0, SOUTH.z1];
    if (id === 'court') for (const z of [z0, z1]) mg.box(mat.dark, X((x0 + x1) / 2), 12.8, Z(z), x1 - x0, 3.1, 0.12);
    else mg.box(mat.dark, X((x0 + x1) / 2), BAND[0] + 1, Z(z0), x1 - x0, 2.1, 0.12);
    mg.box(mat.dark, X(x1), 12.8, Z((z0 + z1) / 2), 0.12, 3, z1 - z0);
  }
  // the treads: one box, drawn as many times as there are steps, moving while somebody is near
  const EACH = 62;
  const tread = new THREE.InstancedMesh(b.res.geometry(new THREE.BoxGeometry(0.4, 0.2, 1.4)), groove, lines.length * EACH);
  tread.userData.dynamic = true;
  tread.receiveShadow = true;
  tread.frustumCulled = false;
  const m = new THREE.Matrix4();
  const place = (t: number) => {
    lines.forEach(({ c, z, up }, n) => {
      const run = c.x1 - c.x0;
      for (let i = 0; i < EACH; i++) {
        const go = ((i + t * 1.15) % EACH) / EACH;
        const s = up ? go : 1 - go;
        tread.setMatrixAt(n * EACH + i, m.makeTranslation(c.x0 + s * run, Math.max(0.02, s * c.top - 0.06), z));
      }
    });
    tread.instanceMatrix.needsUpdate = true;
  };
  place(0);
  b.root.add(tread);
  const mid = b.toWorld(X(26), 7, Z(1000));
  b.every((_dt, t) => {
    const far = viewer.cam.distanceTo(mid) > 190;
    tread.visible = !far;
    if (!far) place(t);
  });
  yield 'blvd escalators';
}

/** [G] at either end: he stands on a step and it takes him to the other end. He can walk it as well. */
function ride(b: DistrictBuilder, c: Climb, z: number, up: boolean, id: string): void {
  let going = false;
  let s = 0;
  const secs = 17;
  const at = (k: number, lift: number, out: THREE.Vector3) => b.toWorld(c.x0 + (c.x1 - c.x0) * k, c.top * k + lift, z, out);
  const r: Rideable = {
    id: `blvd-escalator-${id}-${up ? 'up' : 'down'}`,
    kind: 'elevator',
    label: up ? 'Escalator to The Overlook' : 'Escalator to the Strip',
    boardRadius: 1.7,
    boardPoint: (out) => b.toWorld(up ? c.x0 - 0.9 : c.x1 + 0.9, up ? 0 : c.top, z, out),
    seat: (out) => at(up ? s : 1 - s, 0.16, out),
    yaw: () => (up ? Math.PI / 2 : -Math.PI / 2),
    exitPoint: (out) => {
      if (s >= 0.99) return b.toWorld(up ? c.x1 + 1.6 : c.x0 - 1.6, up ? c.top + 0.05 : 0.05, z, out);
      return at(up ? s : 1 - s, 0.4, out);
    },
    canBoard: () => ({ ok: true }),
    onBoard: () => {
      going = true;
      s = 0;
    },
    onExit: () => {
      going = false;
      s = 0;
    },
    wantsExit: () => going && s >= 1,
    boardPrompt: up ? 'Press [G] to ride the escalator up to The Overlook' : 'Press [G] to ride the escalator down to the Strip',
    ridingPrompt: up ? 'Going up to The Overlook. [G] steps off.' : 'Going down to the Strip. [G] steps off.',
  };
  b.rideables.push(r);
  b.every((dt) => {
    if (going) s = Math.min(1, s + dt / secs);
  });
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  return raiseDistrict(registry, {
    id: 'hero-blvd',
    zone: 'BLVD Las Vegas',
    origin: ORIGIN,
    site: SITE,
    seenFrom: 400, near: LOW_NEAR,
    paving: (b, under) => {
      // the forecourt's small setts, in the dark greys and browns of the photographs
      const setts = picture(b, 256, 256, (g) => {
        g.fillStyle = '#3d3a3b';
        g.fillRect(0, 0, 256, 256);
        for (let y = 0; y < 16; y++) {
          for (let x = -1; x < 8; x++) {
            g.fillStyle = ['#6d6866', '#5c5859', '#7a736d', '#645d58'][(x * 5 + y * 3 + ((x * y) % 3) + 9) % 4];
            g.fillRect(x * 32 + (y % 2) * 16, y * 16, 30, 14);
          }
        }
      });
      setts.repeat.set((SITE.x1 - SITE.x0) / 4, (SITE.z1 - SITE.z0) / 4);
      return std(b, { map: setts, roughness: 0.95, ...under });
    },
    estimate: { vertices: 70000, geometryMB: 4, canvasMB: 30 },
    pieces: [blocks, fronts, roofTop, posts],
  });
}
