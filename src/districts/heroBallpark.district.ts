// The Athletics' ballpark, half built, as it stood in the middle of December 2026 (`?district=heroBallpark`): the bowl's three decks round the dirt of the
// field, four of the roof's five arches with the trusses between them, the first piece of the fifth on its north foot, the first roof panels low on the
// south-west side, the teal towers that hold the arches up until they are done, and the red cranes. The fence has one gate, and it stands open.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ARCHES, BACK, CRANES, FENCE, FRONT, GATE, ORIGIN, RIM, SHORING, SITE, STANDS, WAY_IN, belt, onArch, round, uv } from './heroBallparkPlan.ts';
import type { Arch, Crane } from './heroBallparkPlan.ts';
import { Beams, mesh, picture, std } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import { HEAVY, SANS, fill, type } from './placeKit.ts';
import { yard } from './heroBallparkYard.ts';
import { YARD } from './heroBallparkPlan.ts';
import { clearing, lanes } from './laneClear.ts';
import { clearSolid, raiseDistrict } from './rowKit.ts';
import { PLANTING_NEAR } from './seenFrom.ts';

const BAYS = 36;
const Y = new THREE.Vector3(0, 1, 0);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x - ORIGIN.x, y, z - ORIGIN.z);
/** The field's axes as directions. */
const OUT = new THREE.Vector3(-Math.SQRT1_2, 0, -Math.SQRT1_2);

/** Quads gathered into one mesh, with their pictures' corners. */
class Skin {
  private pos: number[] = [];
  private uvs: number[] = [];

  quad(a: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, e: THREE.Vector3, u0 = 0, u1 = 1, v0 = 0, v1 = 1): void {
    for (const [p, u, v] of [[a, u0, v0], [c, u1, v0], [d, u1, v1], [a, u0, v0], [d, u1, v1], [e, u0, v1]] as const) {
      this.pos.push(p.x, p.y, p.z);
      this.uvs.push(u, v);
    }
  }

  build(b: DistrictBuilder, m: THREE.Material): void {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    g.computeVertexNormals();
    mesh(b, g, m);
  }
}

/** Angles from a0 to a1 round the bowl, every five degrees or so. */
const steps = (a0: number, a1: number): number[] => {
  const n = Math.max(1, Math.round(Math.abs(a1 - a0) / 0.09));
  return Array.from({ length: n + 1 }, (_, i) => a0 + ((a1 - a0) * i) / n);
};
const at = (a: number, f: number, y: number): THREE.Vector3 => {
  const [x, z] = round(a, f);
  return V(x, y, z);
};

// ---- the bowl ----------------------------------------------------------------------------------------------------------------------------------------------

/** Concrete steps for the seats that are not in yet: a light edge and a shadow to each, an aisle now and then. */
function risers(g: Ctx, w: number, h: number): void {
  fill(g, '#b4aea2', 0, 0, w, h);
  for (let i = 0; i < 12; i++) {
    fill(g, '#cfc9bc', 0, (i * h) / 12, w, h / 34);
    fill(g, '#77726a', 0, ((i + 0.72) * h) / 12, w, h / 40);
  }
  for (let i = 0; i < 24; i++) fill(g, '#c4beb1', w * 0.02, (i * h) / 24, w * 0.045, h / 60);
  fill(g, 'rgba(60,56,50,0.5)', w * 0.075, 0, 2, h);
}
/** The outside between the floors: yellow sheathing board where it is closed in, steel studs and dark floors where it is not. */
function shell(g: Ctx, w: number, h: number): void {
  fill(g, '#2b2a28', 0, 0, w, h);
  for (const y of [0.0, 0.3, 0.56, 0.98]) fill(g, '#9b968c', 0, y * h, w, h * 0.035);
  for (let i = 0; i < 16; i++) fill(g, '#8d8980', (i * w) / 16, 0, w * 0.007, h);
  fill(g, '#d9b53a', 0, h * 0.335, w * 0.56, h * 0.225);
  for (let i = 1; i < 14; i++) fill(g, 'rgba(120,90,10,0.45)', (i * w * 0.56) / 14, h * 0.335, 1.5, h * 0.225);
  fill(g, 'rgba(120,90,10,0.45)', 0, h * 0.445, w * 0.56, 1.5);
  for (const x of [0.06, 0.2, 0.34, 0.47]) fill(g, '#26292c', w * x, h * 0.38, w * 0.045, h * 0.12);
  fill(g, '#a8a99f', w * 0.62, h * 0.04, w * 0.3, h * 0.26);
  for (let i = 1; i < 9; i++) fill(g, 'rgba(60,62,60,0.4)', w * (0.62 + (i * 0.3) / 9), h * 0.04, 1.5, h * 0.26);
  for (let i = 0; i < 26; i++) fill(g, '#b9bcc0', w * (0.58 + i * 0.016), h * 0.595, 2, h * 0.385);
  for (const y of [0.27, 0.53]) fill(g, 'rgba(226,84,34,0.75)', 0, h * y, w, h * 0.03);
}

function* bowl(b: DistrictBuilder): Generator<string> {
  b.building(0, 0, 220, 214, '#b9b2a4', 'A’s ballpark (being built)');
  const concrete = std(b, { color: 0xa9a59b, roughness: 0.95 });
  const under = std(b, { color: 0x6f6b64, roughness: 0.95, side: THREE.DoubleSide });
  const seats = std(b, { map: picture(b, 256, 512, (g) => risers(g, 256, 512)), roughness: 0.95 });
  const skin = std(b, { map: picture(b, 1024, 512, (g) => shell(g, 1024, 512)), roughness: 0.9 });
  const net = std(b, { color: 0xe2552a, roughness: 0.9, transparent: true, opacity: 0.6, side: THREE.DoubleSide });
  const [tread, back, slabs, rails, walls, soff] = [new Skin(), new Skin(), new Skin(), new Skin(), new Skin(), new Skin()];
  const ring = (s: Skin, a0: number, a1: number, f0: number, y0: number, f1: number, y1: number, tile: number) => {
    let u = 0;
    const list = steps(a0, a1);
    for (let i = 0; i + 1 < list.length; i++) {
      const [p, q, r, t] = [at(list[i], f0, y0), at(list[i + 1], f0, y0), at(list[i + 1], f1, y1), at(list[i], f1, y1)];
      const du = p.distanceTo(q) / tile;
      s.quad(p, q, r, t, u, u + du);
      u += du;
    }
  };
  // three decks of steps, each on its slab, open underneath to the walk behind it (the ways round are chosen so that every face looks to the field)
  for (const [f0, y0, f1, y1, lip] of [[FRONT, 2.6, 0.67, 10.5, 1.1], [0.61, 13, 0.72, 18.6, 1.4], [0.65, 21, BACK, RIM, 1.4]] as const) {
    ring(tread, STANDS, -STANDS, f0, y0, f1, y1, 9);
    ring(walls, STANDS, -STANDS, f0, y0 - lip, f0, y0, 6);
    ring(rails, STANDS, -STANDS, f0, y0, f0, y0 + 1.1, 6);
    ring(soff, -STANDS, STANDS, f0, y0 - lip, f1, y1 - 1.2, 6);
  }
  for (const y of [7, 14, 20.5]) {
    ring(slabs, STANDS, -STANDS, 0.69, y, BACK, y, 8);
    ring(walls, STANDS, -STANDS, 0.69, y - 0.7, 0.69, y, 6);
    ring(soff, -STANDS, STANDS, 0.69, y - 0.7, BACK, y - 0.7, 8);
  }
  ring(back, -STANDS, STANDS, BACK, 0, BACK, RIM, 62);
  // the ends of the stands, cut off square
  for (const s of [1, -1]) {
    const e = (f: number, y: number) => at(s * STANDS, f, y);
    for (const [p, q, r, t] of [[e(FRONT, 0), e(BACK, 0), e(BACK, 7), e(FRONT, 2.6)], [e(0.61, 11.8), e(BACK, 13), e(BACK, 14.4), e(0.61, 13)], [e(0.65, 19.6), e(BACK, 19.6), e(BACK, RIM), e(0.65, 21)]]) soff.quad(p, q, r, t);
  }
  yield 'ballpark stands';

  // the low deck round the outfield, each side up to the way in
  for (const s of [1, -1]) {
    const [a0, a1] = s > 0 ? [STANDS, WAY_IN] : [-WAY_IN, -STANDS];
    ring(slabs, a1, a0, 0.7, 7, BACK, 7, 8);
    ring(walls, a1, a0, 0.7, 0, 0.7, 7, 6);
    ring(walls, a0, a1, BACK, 0, BACK, 7, 6);
    ring(rails, a1, a0, 0.7, 7, 0.7, 8.1, 6);
    ring(rails, a0, a1, BACK, 7, BACK, 8.1, 6);
    const e = (f: number, y: number) => at(s * WAY_IN, f, y);
    soff.quad(e(0.7, 0), e(BACK, 0), e(BACK, 7), e(0.7, 7));
    clearSolid(b, belt(a0, a1, 0.7, BACK), ORIGIN, 0, 7);
  }
  tread.build(b, seats);
  back.build(b, skin);
  slabs.build(b, concrete);
  walls.build(b, concrete);
  soff.build(b, under);
  rails.build(b, net);
  clearSolid(b, belt(-STANDS, STANDS, FRONT, BACK), ORIGIN, 0, RIM);

  // columns behind the seats, floor to floor, and the raker beams under the upper deck
  const steel = new Beams();
  for (const a of steps(-STANDS, STANDS)) {
    steel.add(at(a, 0.73, 0), at(a, 0.73, 24), 0.9);
    steel.add(at(a, 0.68, 20.5), at(a, BACK, RIM - 2.4), 0.7);
  }
  steel.build(b, std(b, { color: 0x4d4a47, roughness: 0.7, metalness: 0.4 }));
  yield 'ballpark decks';
}

// ---- the roof ----------------------------------------------------------------------------------------------------------------------------------------------

interface Node {
  /** The two upper chords, towards home and towards the outfield, and the lower one. */
  readonly home: THREE.Vector3;
  readonly out: THREE.Vector3;
  readonly low: THREE.Vector3;
}
/** The arch's own bays, closer together at the feet. */
const tAt = (i: number) => Math.sin((i / BAYS - 0.5) * Math.PI);

function node(a: Arch, t: number): Node {
  const p = V(...onArch(a, t));
  const e = 1e-3;
  const along = V(...onArch(a, Math.min(1, t + e))).sub(V(...onArch(a, Math.max(-1, t - e)))).normalize();
  const up = along.clone().cross(OUT).normalize();
  if (up.y < 0 || (Math.abs(up.y) < 0.02 && up.dot(p) < 0)) up.negate();
  // slim where it meets the ground
  const k = 0.45 + 0.55 * Math.min(1, (1 - Math.abs(t)) * 6);
  return {
    home: p.clone().addScaledVector(OUT, -3.4 * k).addScaledVector(up, 1),
    out: p.clone().addScaledVector(OUT, 3.4 * k).addScaledVector(up, 1),
    low: p.clone().addScaledVector(up, 1 - 5.4 * k),
  };
}

function* roof(b: DistrictBuilder, glow: Glow): Generator<string> {
  const white = std(b, { color: 0xd9dde0, roughness: 0.45, metalness: 0.25 });
  const chords = new Beams();
  const webs = new Beams();
  const nodes = ARCHES.map((a) => Array.from({ length: BAYS + 1 }, (_, i) => node(a, tAt(i))));
  const pale = std(b, { color: 0xa9a59b, roughness: 0.95 });
  for (const [k, a] of ARCHES.entries()) {
    const n = nodes[k];
    for (let i = 0; i <= BAYS; i++) {
      if (tAt(i) < a.from - 1e-6 || tAt(i) > a.to) continue;
      webs.add(n[i].home, n[i].out, 0.38);
      webs.add(n[i].home, n[i].low, 0.38);
      webs.add(n[i].out, n[i].low, 0.38);
      if (i % 4 === 2) glow.point(n[i].low.x, n[i].low.y - 0.4, n[i].low.z, new THREE.Color(0xfff0d8));
      if (i === BAYS || tAt(i + 1) > a.to) continue;
      const m = n[i + 1];
      for (const c of ['home', 'out', 'low'] as const) chords.add(n[i][c], m[c], 0.78);
      const [p, q] = i % 2 ? [n[i], m] : [m, n[i]];
      webs.add(p.low, q.home, 0.38);
      webs.add(p.low, q.out, 0.38);
      webs.add(p.home, q.out, 0.32);
    }
    // the feet: a concrete block each, solid
    for (const t of [-1, 1]) {
      const [x, , z] = onArch(a, t);
      const p = V(x, 1, z);
      mesh(b, new THREE.BoxGeometry(6, 2.4, 6), pale, p.x, 0.9, p.z).rotation.y = Math.PI / 4;
      b.collider(p.x - 3.6, p.x + 3.6, p.z - 3.6, p.z + 3.6, 0, 9, true);
    }
    yield 'ballpark arch';
  }

  // the trusses from arch to arch, with the rails the panels will lie on
  const lift = (p: THREE.Vector3, q: THREE.Vector3, k: number, up: number) => p.clone().lerp(q, k).addScaledVector(Y, up);
  for (let k = 0; k + 1 < ARCHES.length - 1; k++) {
    for (let i = 1; i < BAYS; i++) {
      const [p, q] = [nodes[k][i].out, nodes[k + 1][i].home];
      const top = [p, lift(p, q, 1 / 3, 1.6), lift(p, q, 2 / 3, 1.6), q];
      for (let j = 0; j < 3; j++) webs.add(top[j], top[j + 1], 0.42);
      if (i % 2 === 0) {
        const [r, s] = [nodes[k][i].low, nodes[k + 1][i].low];
        const mid = r.clone().lerp(s, 0.5).addScaledVector(Y, 0.6);
        webs.add(r, mid, 0.36);
        webs.add(mid, s, 0.36);
        for (const j of [1, 2]) webs.add(mid, top[j], 0.3);
      }
      if (i + 1 < BAYS) for (const j of [1, 2]) webs.add(top[j], lift(nodes[k][i + 1].out, nodes[k + 1][i + 1].home, j / 3, 1.6), 0.3);
    }
    yield 'ballpark trusses';
  }
  chords.build(b, white);
  webs.build(b, white);

  // the first panels: low on the south-west side, between the arches nearest home plate
  const sheet = std(b, { map: picture(b, 128, 128, (g) => {
    fill(g, '#aebccb', 0, 0, 128, 128);
    for (let i = 0; i < 8; i++) fill(g, i % 2 ? '#c2cedb' : '#94a4b6', i * 16, 0, 3, 128);
    fill(g, '#70808f', 0, 0, 128, 4);
    fill(g, '#70808f', 0, 0, 4, 128);
  }), roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide });
  const panels = new Skin();
  for (const [k, i0, i1] of [[0, BAYS - 9, BAYS - 2], [1, BAYS - 5, BAYS - 2]] as const) {
    for (let i = i0; i < i1; i++) for (let j = 0; j < 3; j++) {
      const corner = (n: number, s: number) => lift(nodes[k][n].out, nodes[k + 1][n].home, s / 3, s === 0 || s === 3 ? 0.35 : 1.95);
      panels.quad(corner(i, j), corner(i, j + 1), corner(i + 1, j + 1), corner(i + 1, j), 0, 3, 0, 2);
    }
  }
  panels.build(b, sheet);
  yield 'ballpark panels';
}

// ---- the site ----------------------------------------------------------------------------------------------------------------------------------------------

/** A square lattice mast from `p` to `q`, `w` wide at the start and `w1` at the end. */
function lattice(s: Beams, p: THREE.Vector3, q: THREE.Vector3, w: number, w1: number, bay: number, leg: number): void {
  const along = q.clone().sub(p);
  const len = along.length();
  along.normalize();
  const side = Math.abs(along.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : Y.clone().cross(along).normalize();
  const up = along.clone().cross(side).normalize();
  const n = Math.max(2, Math.round(len / bay));
  const corner = (i: number, c: number) => {
    const h = (w + ((w1 - w) * i) / n) / 2;
    return p.clone().addScaledVector(along, (len * i) / n).addScaledVector(side, c === 0 || c === 3 ? -h : h).addScaledVector(up, c < 2 ? -h : h);
  };
  for (let c = 0; c < 4; c++) {
    s.add(corner(0, c), corner(n, c), leg);
    for (let i = 0; i < n; i++) s.add(corner(i, i % 2 ? c : (c + 1) % 4), corner(i + 1, i % 2 ? (c + 1) % 4 : c), leg * 0.5);
  }
}

function crane(b: DistrictBuilder, red: Beams, dark: Beams, body: THREE.Material, black: THREE.Material, glow: Glow, c: Crane): void {
  const p = V(c.at[0], 0, c.at[1]);
  const over = V(c.over[0], 0, c.over[1]);
  const dir = over.sub(p).normalize();
  const turn = Math.atan2(dir.x, dir.z);
  const side = Y.clone().cross(dir);
  const put = (w: number, h: number, d: number, m: THREE.Material, s: number, y: number, f: number) => {
    const o = mesh(b, new THREE.BoxGeometry(w, h, d), m, ...p.clone().addScaledVector(side, s).addScaledVector(dir, f).setY(y).toArray());
    o.rotation.y = turn;
  };
  const deck = c.mast ?? 2.6;
  if (c.mast) {
    lattice(red, p.clone(), p.clone().setY(c.mast), 2.4, 2.4, 3, 0.24);
    b.collider(p.x - 1.6, p.x + 1.6, p.z - 1.6, p.z + 1.6, 0, c.mast, true);
  } else {
    for (const s of [-3.4, 3.4]) put(1.5, 1.7, 10.5, black, s, 0.85, 0);
    b.collider(p.x - 6, p.x + 6, p.z - 6, p.z + 6, 0, 6, true);
  }
  put(4.6, 2.8, 7.5, body, 0, deck + 1.4, -1.5);
  put(5.4, 3.2, 2.4, black, 0, deck + 1.6, -6.2);
  const foot = p.clone().addScaledVector(dir, 2.4).setY(deck + 1);
  const a = THREE.MathUtils.degToRad(c.up);
  const tip = foot.clone().addScaledVector(dir, Math.cos(a) * c.boom).setY(foot.y + Math.sin(a) * c.boom);
  const near = foot.clone().lerp(tip, 0.08);
  lattice(red, foot, near, 0.8, 2.5, 3, 0.22);
  lattice(red, near, tip, 2.5, 1.5, 3.4, 0.24);
  // the mast behind it, and the cables that hold the boom and the load
  const stay = p.clone().addScaledVector(dir, -c.boom * 0.16).setY(deck + c.boom * 0.3);
  lattice(red, p.clone().addScaledVector(dir, 0.5).setY(deck + 2.4), stay, 1.5, 1, 3.4, 0.18);
  for (const s of [-0.8, 0.8]) {
    dark.add(stay.clone().addScaledVector(side, s), tip.clone().addScaledVector(side, s * 0.6), 0.09);
    dark.add(stay.clone().addScaledVector(side, s), p.clone().addScaledVector(dir, -6).addScaledVector(side, s * 2).setY(deck + 3), 0.09);
  }
  const hook = tip.clone().setY(Math.max(10, tip.y * 0.42));
  dark.add(tip, hook, 0.12);
  mesh(b, new THREE.BoxGeometry(1, 1.8, 1), body, hook.x, hook.y - 0.9, hook.z);
  glow.point(tip.x, tip.y + 0.8, tip.z, new THREE.Color(0xff2a20));
}

function* works(b: DistrictBuilder, glow: Glow): Generator<string> {
  const red = new Beams();
  const teal = new Beams();
  const dark = new Beams();
  const pale = new Beams();
  const body = std(b, { color: 0xc4141c, roughness: 0.5, metalness: 0.2 });
  const black = std(b, { color: 0x1d1d1f, roughness: 0.8 });
  for (const c of CRANES) crane(b, red, dark, body, black, glow, c);
  yield 'ballpark cranes';

  // the towers under the arches: four masts tied together, up to the lower chord
  for (const [k, t] of SHORING) {
    const n = node(ARCHES[k], t);
    const top = n.low.y - 1.2;
    for (const [dx, dz] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) lattice(teal, new THREE.Vector3(n.low.x + dx, 0, n.low.z + dz), new THREE.Vector3(n.low.x + dx, top, n.low.z + dz), 1.7, 1.7, 3.6, 0.26);
    for (let y = 8; y < top; y += 12) for (const [x0, z0, x1, z1] of [[-3, -3, 3, -3], [3, -3, 3, 3], [3, 3, -3, 3], [-3, 3, -3, -3]]) teal.add(new THREE.Vector3(n.low.x + x0, y, n.low.z + z0), new THREE.Vector3(n.low.x + x1, y, n.low.z + z1), 0.35);
    mesh(b, new THREE.BoxGeometry(8.6, 1.2, 8.6), black, n.low.x, top + 0.5, n.low.z);
    b.collider(n.low.x - 4, n.low.x + 4, n.low.z - 4, n.low.z + 4, 0, top, true);
  }
  // pieces of the last arch, on blocks in the dirt where they are put together
  for (const [u, v, len, w] of [[4, 6, 26, 5], [18, -26, 20, 4], [-24, -14, 16, 2.6]] as const) {
    const [x, z] = uv(u, v);
    const [x1, z1] = uv(u, v + len);
    lattice(pale, V(x, 0.7 + w / 2, z), V(x1, 0.7 + w / 2, z1), w, w, 3.2, 0.5);
    for (let s = 2; s < len; s += 5) {
      const [cx, cz] = uv(u, v + s);
      b.collider(cx - ORIGIN.x - 3, cx - ORIGIN.x + 3, cz - ORIGIN.z - 3, cz - ORIGIN.z + 3, 0, w + 0.7, true);
    }
  }
  red.build(b, body);
  teal.build(b, std(b, { color: 0x1f5a5c, roughness: 0.6, metalness: 0.3 }));
  dark.build(b, black);
  pale.build(b, std(b, { color: 0xd9dde0, roughness: 0.45, metalness: 0.25 }));
  // stacks and steel boxes round the field
  const tones = [0x2c5f9a, 0x23262b, 0x8f3a22, 0xd8d4c8].map((color) => std(b, { color, roughness: 0.8 }));
  for (const [i, [u, v]] of ([[-36, 34], [-36, 27], [-46, -6], [44, 40], [-14, -44], [52, 8], [8, 50]] as const).entries()) {
    const [x, z] = uv(u, v);
    const across = i % 2 === 0;
    const [w, d] = across ? [6.1, 2.4] : [2.4, 6.1];
    mesh(b, new THREE.BoxGeometry(w, 2.6, d), tones[i % 4], x - ORIGIN.x, 1.3, z - ORIGIN.z);
    b.collider(x - ORIGIN.x - w / 2, x - ORIGIN.x + w / 2, z - ORIGIN.z - d / 2, z - ORIGIN.z + d / 2, 0, 2.6, true);
  }
  yield 'ballpark works';

  // the fence, its boards painted, and the gate that stands open
  const boards = std(b, { map: picture(b, 1024, 128, (g) => {
    fill(g, '#dfe0dc', 0, 0, 1024, 128);
    for (let i = 0; i < 24; i++) fill(g, 'rgba(90,92,90,0.35)', (i * 1024) / 24, 0, 2, 128);
    fill(g, '#0b4a34', 0, 34, 1024, 60);
    type(g, 'LAS VEGAS BALLPARK', 260, 64, 400, 40, { font: HEAVY, color: '#f3c33a' });
    type(g, 'OPENING 2028', 740, 64, 300, 38, { font: HEAVY, color: '#ffffff' });
    fill(g, '#f0c21c', 940, 6, 66, 24);
    type(g, 'HARD HATS', 973, 18, 60, 14, { font: SANS, color: '#17181a' });
  }), roughness: 0.9, side: THREE.DoubleSide });
  const fence = new Skin();
  const list = steps(-Math.PI + GATE, Math.PI - GATE);
  let u = 0;
  for (let i = 0; i + 1 < list.length; i++) {
    // going round from the outside every picture reads left to right
    const [p, q] = [at(list[i], FENCE, 0), at(list[i + 1], FENCE, 0)];
    const len = p.distanceTo(q);
    fence.quad(p, q, q.clone().setY(2.6), p.clone().setY(2.6), u, u - len / 21);
    u -= len / 21;
    const n = Math.ceil(len / 2.4);
    for (let k = 0; k < n; k++) {
      const c = p.clone().lerp(q, (k + 0.5) / n);
      const [hx, hz] = [Math.abs(q.x - p.x) / n / 2 + 0.12, Math.abs(q.z - p.z) / n / 2 + 0.12];
      b.collider(c.x - hx, c.x + hx, c.z - hz, c.z + hz, 0, 2.6, true);
    }
  }
  fence.build(b, boards);
  const post = std(b, { color: 0xf0c21c, roughness: 0.7 });
  for (const s of [1, -1]) {
    const p = at(s * (Math.PI - GATE), FENCE, 0);
    mesh(b, new THREE.CylinderGeometry(0.16, 0.16, 3.4, 8), post, p.x, 1.7, p.z);
    // the leaf, swung back against the fence outside
    const q = at(s * (Math.PI - GATE * 2.05), FENCE + 0.012, 0);
    const leaf = new Beams();
    for (const y of [0.4, 1.4, 2.4]) leaf.add(p.clone().setY(y), q.clone().setY(y), 0.09);
    for (let k = 0; k <= 4; k++) leaf.add(p.clone().lerp(q, k / 4).setY(0.3), p.clone().lerp(q, k / 4).setY(2.5), 0.09);
    leaf.build(b, post);
  }
  // work lights on the stands' rim, for the night shift
  for (const a of steps(-STANDS, STANDS).filter((_, i) => i % 5 === 2)) {
    const p = at(a, BACK - 0.01, RIM);
    glow.point(p.x, RIM + 3.2, p.z, new THREE.Color(0xffffff));
  }
  b.light(0xfff0d8, 160, 120, 0, 40, 0, 0);
  yield 'ballpark fence';
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const road = await lanes();
  const open = await clearing(registry); // nothing of the yard's in a traffic lane (laneClear.ts)
  const YARD_ID = 'hero-ballpark-yard';
  if (!registry.has(YARD_ID)) {
    const [ex, ez] = [YARD.map(([x]) => x), YARD.map(([, z]) => z)];
    open.add({
      id: YARD_ID,
      bounds: { minX: Math.min(...ex) - 4, maxX: Math.max(...ex), minZ: Math.min(...ez), maxZ: Math.max(...ez) },
      origin: { x: 200, z: 1760 },
      version: 1,
      near: PLANTING_NEAR,
      estimate: { vertices: 120000, geometryMB: 6, canvasMB: 6 },
      build: (b) => yard(b, road),
    });
  }
  const xs = SITE.map(([x]) => x);
  const zs = SITE.map(([, z]) => z);
  const bowlIds = await raiseDistrict(registry, {
    id: 'hero-ballpark',
    zone: 'The A’s ballpark',
    origin: ORIGIN,
    site: { x0: Math.min(...xs) - 16, x1: Math.max(...xs) + 16, z0: Math.min(...zs) - 14, z1: Math.max(...zs) + 16 },
    seenFrom: 700,
    paving: 0xb79c78,
    estimate: { vertices: 90000, geometryMB: 5, canvasMB: 6 },
    pieces: [bowl, roof, works],
  });
  return [...bowlIds, YARD_ID];
}
