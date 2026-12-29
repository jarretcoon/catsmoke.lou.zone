// The Las Vegas Festival Grounds at Sahara Avenue and the Boulevard on a show night: 37 acres of worn asphalt with the four white masts, a black truss stage
// with its screens and a crowd in front of it, the big white tent, a row of food stalls, the cream fence with its gate, and billboards on poles.
// Where everything stands: festivalPlan.ts. Lab entry: `?district=heroFestival`.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { hashString, makeRng } from '../streaming/rng.ts';
import { POSE } from '../humanKit.ts';
import '../world/circusPromenadeCatalogs';
import '../world/festivalCatalogs';
import { viewer } from '../world/builder';
import { bench } from '../world/props';
import { addGroundDetail } from '../world/groundDetail.ts';
import * as R from '../world/realScale.ts';
import { Merger, palmInto, v3 } from '../world/southKit.ts';
import { buildGuests } from '../world/sphere/inside/guests.ts';
import type { Guest } from '../world/sphere/inside/guests.ts';
import { ASPHALT, BENCHES, BOARDS, CORNER, CRATES, CROWD, DESK, FENCES, GATE, GROUNDS, MASTS, MAST_H, ORIGIN, PALMS, RAIL_X, SITE, STAGE, STALLS, STALL_HALF, TABLES, TENT } from './festivalPlan.ts';
import type { Spot } from './festivalPlan.ts';
import { lid, lit, mesh, picture, std } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import { clearing } from './laneClear.ts';
import { show } from './ledArt.ts';
import { led } from './ledBoards.ts';
import { SLAB, Sheet, fill, type } from './placeKit.ts';
import type { Paint, V3 } from './placeKit.ts';
import { lettering, panel, raiseDistrict } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';
import { adopt } from './s1Welcome.ts';

const X = (wx: number): number => wx - ORIGIN.x;
const Z = (wz: number): number => wz - ORIGIN.z;
const WEST = -Math.PI / 2;
const MIX = [0xff3a7a, 0x3ab4ff, 0xffc23a, 0x8a4aff].map((c) => new THREE.Color(c));

/** A square lattice truss from `a` to `c`: four chords and a zigzag on each side. */
function truss(mg: Merger, m: THREE.Material, a: THREE.Vector3, c: THREE.Vector3, w: number, step = w * 1.3): void {
  const run = c.clone().sub(a);
  const len = run.length();
  const dir = run.clone().divideScalar(len);
  const p = Math.abs(dir.y) > 0.9 ? v3(1, 0, 0) : v3(0, 1, 0);
  const q = dir.clone().cross(p).normalize();
  const corner = ([i, j]: readonly number[], s: number): THREE.Vector3 => a.clone().addScaledVector(dir, s).addScaledVector(p, (i * w) / 2).addScaledVector(q, (j * w) / 2);
  const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  for (const e of ring) mg.beam(m, corner(e, 0), corner(e, len), 0.045, 4, 0.045, true);
  const n = Math.max(1, Math.round(len / step));
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) mg.beam(m, corner(ring[(k + i) % 4], (i * len) / n), corner(ring[(k + i + 1) % 4], ((i + 1) * len) / n), 0.022, 3);
}

/** The wear on the asphalt: sun-bleached and patched areas, old stripes, turning tracks. One soft picture over the whole 37 acres. */
function* ground(b: DistrictBuilder): Generator<string> {
  const xs = GROUNDS.map(([x]) => x);
  const zs = GROUNDS.map(([, z]) => z);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const roll = makeRng(hashString('festival ground'));
  const [w, h] = [1024, 512];
  const art = picture(b, w, h, (g) => {
    const px = w / (x1 - x0);
    const at = (x: number, z: number): [number, number] => [(x - x0) * px, ((z - z0) / (z1 - z0)) * h];
    const blot = (x: number, z: number, r: number, c: string, a: number): void => {
      const [u, v] = at(x, z);
      const s = g.createRadialGradient(u, v, 0, u, v, r * px);
      s.addColorStop(0, `rgba(${c},${a})`);
      s.addColorStop(0.55, `rgba(${c},${a * 0.6})`);
      s.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = s;
      g.fillRect(u - r * px, v - r * px, 2 * r * px, 2 * r * px);
    };
    for (let i = 0; i < 170; i++) blot(x0 + roll() * (x1 - x0), z0 + roll() * (z1 - z0), 4 + roll() ** 2 * 34, roll() < 0.62 ? '176,170,158' : '22,22,24', 0.1 + roll() * 0.26);
    for (let i = 0; i < 9; i++) blot(700 + roll() * 180, -3120 + roll() * 90, 12 + roll() * 16, '142,96,66', 0.22);
    g.lineWidth = 0.8;
    for (let i = 0; i < 46; i++) { // sealed cracks and turning tracks
      const [u, v] = at(x0 + roll() * (x1 - x0), z0 + roll() * (z1 - z0));
      g.strokeStyle = roll() < 0.5 ? 'rgba(16,16,18,0.5)' : 'rgba(190,184,172,0.28)';
      g.beginPath();
      g.arc(u, v, 14 + roll() * 60, roll() * 6.28, roll() * 6.28 + 0.8);
      g.stroke();
    }
    g.fillStyle = 'rgba(226,224,216,0.5)';
    for (let r = 0; r < 7; r++) for (let i = 0; i < 40; i++) if (roll() < 0.55) g.fillRect(...at(1000 + i * 7, -3160 + r * 26), 3, 1);
  }, false);
  const ring = ASPHALT.map(([x, z]) => new THREE.Vector2(x, z));
  const pos: number[] = [];
  const uv: number[] = [];
  for (const t of THREE.ShapeUtils.triangulateShape(ring, [])) {
    const [a, c, d] = t.map((i) => ring[i]);
    const up = (c.y - a.y) * (d.x - a.x) - (c.x - a.x) * (d.y - a.y) > 0;
    for (const p of up ? [a, c, d] : [a, d, c]) {
      pos.push(X(p.x), 0, Z(p.y));
      uv.push((p.x - x0) / (x1 - x0), 1 - (p.y - z0) / (z1 - z0));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  // over the tile's own ground cover (which writes no depth), under every road
  const o = mesh(b, g, addGroundDetail(std(b, { map: art, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: 0.6, polygonOffsetUnits: 0.6 }), { kind: 'asphalt', wear: 0.8 }), 0, -0.012, 0);
  o.castShadow = false;
  yield 'festival ground';

  lid(b, CORNER.map(([x, z]) => new THREE.Vector2(X(x), Z(z))), 0.02, std(b, { color: 0xc9c2b4, roughness: 0.95 }));
  yield 'festival corner';
}

function* masts(b: DistrictBuilder, glow: Glow): Generator<string> {
  const mg = new Merger();
  const white = std(b, { color: 0xeeeeea, roughness: 0.5 });
  const lamp = lit(b, { color: 0xfff6e0 }, 0.2, 2.2);
  const warm = new THREE.Color(0xfff0cc);
  for (const [wx, wz] of MASTS) {
    const [x, z] = [X(wx), Z(wz)];
    mg.beam(white, v3(x, 0, z), v3(x, MAST_H, z), 0.42, 12, 0.26, true);
    mg.box(std(b, { color: 0xb9b2a4, roughness: 0.9 }), x, 0.35, z, 1.8, 0.7, 1.8);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const p = (r: number, y: number): THREE.Vector3 => v3(x + Math.cos(a) * r, y, z + Math.sin(a) * r);
      mg.beam(white, p(0.3, 12.2), p(4.9, MAST_H), 0.22, 7, 0.16, true); // the flare
      mg.beam(white, p(0.3, 15.6), p(3.1, MAST_H - 1.1), 0.13, 5);
      const c = ((i + 1) / 6) * Math.PI * 2 + 0.4;
      mg.beam(white, p(4.9, MAST_H), v3(x + Math.cos(c) * 4.9, MAST_H, z + Math.sin(c) * 4.9), 0.15, 5);
      mg.beam(white, p(0.3, 10), p(2.1, 9), 0.12, 5); // the short arms that carry the floods
      const f = p(2.2, 8.85);
      mg.box(lamp, f.x, f.y, f.z, 0.55, 0.3, 0.55, -a);
      glow.point(f.x, f.y - 0.2, f.z, warm);
    }
    b.collider(x - 0.9, x + 0.9, z - 0.9, z + 0.9, 0, 0.7);
    b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, MAST_H, true);
  }
  for (const i of [0, 3]) b.light(0xfff0d0, 120, 60, X(MASTS[i][0]), 9, Z(MASTS[i][1]), 0);
  adopt(b, mg.flush(b));
  yield 'festival masts';
}

function* stage(b: DistrictBuilder, glow: Glow): Generator<string> {
  const S = STAGE;
  const mg = new Merger();
  const black = std(b, { color: 0x1c1c20, roughness: 0.8 });
  const steel = std(b, { color: 0x34363c, roughness: 0.45, metalness: 0.6 });
  const deck = std(b, { color: 0x2a2a2e, roughness: 0.7 });
  const [x0, x1, z0, z1] = [X(S.x0), X(S.x1), Z(S.z0), Z(S.z1)];
  const cz = (z0 + z1) / 2;
  mg.box(deck, (x0 + x1) / 2, S.top / 2, cz, x1 - x0, S.top, z1 - z0, 0, true);
  mg.box(black, x0 - 0.02, S.top - 0.09, cz, 0.06, 0.18, z1 - z0);
  b.collider(x0, x1, z0, z1, 0, S.top);
  for (const z of [z0 - 1.2, z1 + 1.2]) { // the steps up at both ends
    for (let i = 0; i < 4; i++) {
      const [a, top] = [x1 - 4 - i * 0.6, S.top - 0.36 * (i + 1)];
      mg.box(steel, a - 0.3, top / 2, z, 0.6, top, 2.2);
      b.collider(a - 0.6, a, z - 1.1, z + 1.1, 0, top);
    }
    mg.box(steel, x1 - 2, S.top / 2, z, 4, S.top, 2.2);
    b.collider(x1 - 4, x1, z - 1.1, z + 1.1, 0, S.top);
  }
  yield 'stage deck';

  const towers = [z0 - 3.4, z1 + 3.4];
  for (const z of towers) for (const x of [x0 + 0.6, x1 - 0.6]) {
    truss(mg, steel, v3(x, 0, z), v3(x, S.roof + 1.4, z), 1);
    b.collider(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 0, S.roof, true);
  }
  yield 'stage towers';
  for (const x of [x0 - 1.4, x0 + 5, (x0 + x1) / 2 + 2, x1 - 0.6]) truss(mg, steel, v3(x, S.roof, towers[0] - 1), v3(x, S.roof, towers[1] + 1), 0.8);
  for (const z of towers) truss(mg, steel, v3(x0 - 1.8, S.roof, z), v3(x1, S.roof, z), 0.8);
  yield 'stage trusses';
  // the roof skin, a shallow arch from side to side, and the black cloth at the back and the wings
  const skin = std(b, { color: 0x17171a, roughness: 0.75, side: THREE.DoubleSide });
  const arch = new THREE.CylinderGeometry(46, 46, x1 - x0 + 4, 20, 1, true, -0.47, 0.94);
  arch.rotateX(-Math.PI / 2);
  arch.rotateY(Math.PI / 2);
  arch.translate((x0 + x1) / 2 - 1, S.roof + 3.6 - 46, cz);
  mg.add(arch, skin, true);
  mg.box(black, x1 - 0.1, (S.roof + S.top) / 2, cz, 0.12, S.roof - S.top, z1 - z0 + 6);
  b.collider(x1 - 0.2, x1, z0, z1, S.top, S.roof, true);
  for (const s of [-1, 1]) {
    const z = s < 0 ? z0 - 3.4 : z1 + 3.4;
    mg.box(black, x0 + 0.1, 7.4, z, 0.14, 11.6, 6.6);
    b.collider(x0, x0 + 0.3, z - 3.3, z + 3.3, 0, 13, true);
    // the speakers: a bent hang of cabinets and the subs under it
    for (let i = 0; i < 9; i++) mg.box(black, x0 - 1.6 + i * i * 0.014, 13.6 - i * 0.46, s < 0 ? z0 + 0.6 : z1 - 0.6, 0.72, 0.42, 1.5);
    for (let i = 0; i < 4; i++) mg.box(black, x0 - 0.9, 0.45, cz + s * (8 + i * 1.5), 1, 0.9, 1.35);
  }
  // on the deck: the riser with the drummer, amplifiers, floor monitors
  mg.box(black, x0 + 10.5, S.top + 0.4, cz, 4, 0.8, 5);
  b.collider(x0 + 8.5, x0 + 12.5, cz - 2.5, cz + 2.5, S.top, S.top + 0.8);
  for (const z of [-8, -6.6, 6.6, 8]) {
    mg.box(black, x0 + 11, S.top + 0.75, cz + z, 0.7, 1.5, 1.2);
    b.collider(x0 + 10.65, x0 + 11.35, cz + z - 0.6, cz + z + 0.6, S.top, S.top + 1.5, true);
  }
  for (const z of [-7, -2.4, 2.4, 7]) mg.box(black, x0 + 1, S.top + 0.2, cz + z, 0.6, 0.4, 0.9);
  // the lamps under the two front trusses, each a different colour after dark
  const caps = MIX.map((c) => lit(b, { color: c, emissive: c }, 0.25, 3));
  for (const [r, x] of [x0 - 1.4, x0 + 5].entries()) for (let i = 0; i < 12; i++) {
    const z = z0 + 1.5 + (i * (z1 - z0 - 3)) / 11;
    const c = (i + r * 2) % 4;
    mg.box(black, x, S.roof - 0.8, z, 0.4, 0.6, 0.4);
    mg.box(caps[c], x, S.roof - 1.12, z, 0.3, 0.06, 0.3);
    glow.point(x, S.roof - 1.2, z, MIX[c]);
    glow.line(v3(x, S.roof - 1.2, z), v3(x + 1 + ((i * 5) % 7), S.top + 0.1, cz + (z - cz) * 0.55), MIX[c].clone().multiplyScalar(0.35));
  }
  adopt(b, mg.flush(b));
  b.light(0xff4a8a, 160, 45, x0 + 4, 12, cz - 8, 0);
  b.light(0x4ab0ff, 160, 45, x0 + 4, 12, cz + 8, 0);
  yield 'stage gear';

  const pages = [
    show({ bg: ['#2a0a4a', '#c01a6a'], art: 'singer', ink: '#ffd23a', head: ['LIVE', 'TONIGHT'], sub: 'LAS VEGAS FESTIVAL GROUNDS', move: 'rays', change: 'wipe' }),
    show({ bg: ['#03183a', '#0a6aa8'], art: 'guitar', ink: '#7ae0ff', head: ['LOUD'], sub: 'AND PROUD OF IT', move: 'sparkle', change: 'blinds' }),
    show({ bg: ['#1a1204', '#b05a0a'], art: 'crown', ink: '#ffe08a', head: ['THE KING', 'IS IN'], sub: 'THANK YOU VERY MUCH', move: 'sparkle', change: 'fade' }),
  ];
  led(b, { w: 24, h: 9.6, px: 21, pages, hold: 7, ahead: 0 }).face(x1 - 0.22, S.top + 6.2, cz, WEST);
  led(b, { w: 4.8, h: 8, px: 32, pages: [pages[0], pages[2]], hold: 7, ahead: 0 }).face(x0 - 0.02, 7.6, z0 - 3.4, WEST).face(x0 - 0.02, 7.6, z1 + 3.4, WEST);
  yield 'stage screens';
}

/** The audience, the rail they lean on, and the sound desk in the middle of them. */
export function audience(): Guest[] {
  const roll = makeRng(hashString('festival audience'));
  const out: { x: number; z: number; g: Guest }[] = [];
  const poses = [POSE.cheer, POSE.cheer, POSE.cheer, POSE.film, POSE.photo, POSE.gawk, POSE.sip, POSE.free, POSE.phone];
  for (let i = 0; i < 1400 && out.length < 165; i++) {
    const x = CROWD.x1 - 0.7 - roll() ** 1.7 * (CROWD.x1 - CROWD.x0);
    const z = CROWD.z0 + roll() * (CROWD.z1 - CROWD.z0);
    if (Math.abs(x - DESK.x) < 5.5 && Math.abs(z - DESK.z) < 5.5) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 0.85)) continue;
    // everybody looks at the middle of the stage, more or less
    const a = Math.atan2((STAGE.z0 + STAGE.z1) / 2 - z, STAGE.x0 + 4 - x) + (roll() - 0.5) * 0.4;
    out.push({ x, z, g: { t: -X(x), s: Z(z), y: 0, ft: -Math.cos(a), fs: Math.sin(a), pose: poses[Math.floor(roll() * poses.length) % poses.length], mate: 0 } });
  }
  return out.map((o) => o.g);
}

function* people(b: DistrictBuilder, glow: Glow): Generator<string> {
  const mg = new Merger();
  const steel = std(b, { color: 0xa8adb2, roughness: 0.4, metalness: 0.7 });
  const [z0, z1] = [Z(CROWD.z0), Z(CROWD.z1)];
  const rx = X(RAIL_X);
  for (let z = z0; z < z1 - 0.1; z += 2.5) {
    for (const y of [0.12, 1.1]) mg.beam(steel, v3(rx, y, z), v3(rx, y, z + 2.4), 0.03, 5);
    for (let i = 0; i <= 8; i++) mg.beam(steel, v3(rx, 0.12, z + i * 0.3), v3(rx, 1.1, z + i * 0.3), 0.012, 3);
    mg.box(steel, rx + 0.35, 0.04, z + 1.2, 0.8, 0.05, 2.3);
  }
  b.collider(rx - 0.08, rx + 0.12, z0, z1, 0, 1.12, true);
  // the desk: a low platform under a black tent
  const black = std(b, { color: 0x1e1e22, roughness: 0.8 });
  const [dx, dz] = [X(DESK.x), Z(DESK.z)];
  mg.box(black, dx, 0.3, dz, 6, 0.6, 6, 0, true);
  b.collider(dx - 3, dx + 3, dz - 3, dz + 3, 0, 0.6);
  for (const i of [-2.8, 2.8]) for (const k of [-2.8, 2.8]) mg.beam(steel, v3(dx + i, 0, dz + k), v3(dx + i, 3.6, dz + k), 0.06, 6);
  const roof = new THREE.ConeGeometry(4.5, 1.5, 4, 1);
  roof.rotateY(Math.PI / 4);
  roof.translate(dx, 4.35, dz);
  mg.add(roof, black, true);
  mg.box(steel, dx + 1.6, 1.1, dz, 0.9, 1, 4.4);
  b.collider(dx + 1.15, dx + 2.05, dz - 2.2, dz + 2.2, 0.6, 1.6, true);
  mg.box(lit(b, { color: 0x9adfff }, 0.4, 1.5), dx + 1.5, 1.66, dz, 0.6, 0.1, 4);
  glow.point(dx + 1.5, 1.8, dz, new THREE.Color(0x9adfff));
  adopt(b, mg.flush(b));
  yield 'festival rail';

  const y = R.y(ORIGIN.x, ORIGIN.z);
  const group = new THREE.Group();
  group.name = 'festival-audience';
  group.position.set(0, y - b.frame.y, 0);
  b.scene.add(group);
  const folk = buildGuests(b, group, audience(), true);
  const cam = new THREE.Vector3();
  b.every((_dt, time) => {
    cam.set(X(viewer.cam.x), viewer.cam.y - y, Z(viewer.cam.z));
    folk.update(cam, Math.hypot(cam.x, cam.z) < 210, time);
  });
  const deck = y + STAGE.top;
  const mid = (STAGE.z0 + STAGE.z1) / 2;
  b.crowd.performers.push(
    { kind: 'elvis', x: STAGE.x0 + 3, z: mid, y: deck, facing: WEST },
    { kind: 'drummer', x: STAGE.x0 + 10.5, z: mid, y: deck + 0.8, facing: WEST },
    { kind: 'showgirl', x: STAGE.x0 + 5, z: mid - 5, y: deck, facing: WEST },
    { kind: 'showgirl', x: STAGE.x0 + 5, z: mid + 5, y: deck, facing: WEST },
  );
  // those who come and go between the gate, the stalls and the crowd (Lou can stop them)
  const walks: Spot[][] = [
    [[1243, -3008], [1200, -3014], [1150, -3006], [1110, -2998]],
    [[1244, -3011], [1205, -3030], [1190, -3046]],
    [[1106, -2996], [1130, -3020], [1160, -3048]],
    [[1090, -2996], [1080, -3040], [1070, -3090]],
    [[1070, -3100], [1100, -3098], [1130, -3104], [1160, -3096]],
    [[1118, -2996], [1150, -3012], [1200, -3008]],
  ];
  const carry = ['yard-drink', 'camera', 'bag', 'none', 'cig', 'yard-drink'] as const;
  walks.forEach((pts, i) => b.crowd.tourists.push({ pts: pts.map(([x, z]) => [x, z]), prop: carry[i % carry.length], y }, { pts: [...pts].reverse().map(([x, z]) => [x + 1.2, z + 1.2]), prop: carry[(i + 2) % carry.length], y }));
  yield 'festival people';
}

const stripes = ([a, c]: readonly [string, string], n: number): Paint => (g, w, h, dark) => {
  for (let i = 0; i < n; i++) fill(g, i % 2 ? c : a, (i * w) / n, 0, w / n + 1, h);
  if (dark) fill(g, 'rgba(0,0,0,0.72)', 0, 0, w, h);
};

/** The food row and the big tent. */
function* tents(b: DistrictBuilder, glow: Glow): Generator<string> {
  const mg = new Merger();
  const sheet = new Sheet(b, 1024, true);
  const cloth = std(b, { color: 0xf4f3ee, roughness: 0.8, side: THREE.DoubleSide });
  const wood = std(b, { color: 0x8a6a48, roughness: 0.8 });
  const steel = std(b, { color: 0x9aa0a6, roughness: 0.4, metalness: 0.7 });
  const H = STALL_HALF;
  const warm = new THREE.Color(0xffd79a);
  const y = R.y(ORIGIN.x, ORIGIN.z);
  for (const s of STALLS) { // a stall looks north, toward the stage field
    const [x, z] = [X(s.x), Z(s.z)];
    for (const i of [-H, H]) for (const k of [-H, H]) mg.beam(steel, v3(x + i, 0, z + k), v3(x + i, 2.7, z + k), 0.05, 6);
    const roof = new THREE.ConeGeometry(H * 1.5, 1.9, 4, 1, true);
    roof.rotateY(Math.PI / 4);
    roof.translate(x, 3.62, z);
    mg.add(roof, cloth, true);
    mg.box(wood, x, 0.52, z - H + 0.3, H * 2 - 0.2, 1.04, 0.5, 0, true);
    mg.box(steel, x, 1.07, z - H + 0.25, H * 2, 0.06, 0.7);
    mg.box(cloth, x, 1.35, z + H - 0.05, H * 2, 2.7, 0.05);
    for (const i of [-H, H]) mg.box(cloth, x + i, 1.35, z, 0.05, 2.7, H * 2);
    b.collider(x - H, x + H, z - H, z - H + 0.6, 0, 1.1);
    b.collider(x - H, x + H, z + H - 0.2, z + H, 0, 2.7, true);
    for (const i of [-H, H]) b.collider(x + i - 0.1, x + i + 0.1, z - H, z + H, 0, 2.7, true);
    // the valance on three sides, the name over the counter, the board at the back
    const val = sheet.cell(256, 26, stripes(s.cloth, 11));
    const q = (c: ReturnType<Sheet['cell']>, a: number, e: number, ya: number, yb: number, at: number): void => sheet.quad(c, [x + e, yb, z + at], [x + a, yb, z + at], [x + a, ya, z + at], [x + e, ya, z + at]);
    q(val, -H - 0.05, H + 0.05, 2.3, 2.72, -H - 0.08);
    for (const i of [-1, 1]) {
      const at = x + i * (H + 0.08);
      const [n, f] = i > 0 ? [z - H, z + H] : [z + H, z - H];
      sheet.quad(val, [at, 2.72, f], [at, 2.72, n], [at, 2.3, n], [at, 2.3, f]);
    }
    const name = sheet.cell(420, 96, (g, w, h, dark) => {
      fill(g, s.cloth[0], 0, 0, w, h);
      g.globalAlpha = dark ? 0.95 : 1;
      type(g, s.name.toUpperCase(), w / 2, h * 0.52, w * 0.9, h * 0.62, { font: SLAB, color: '#ffffff' });
    });
    q(name, -H + 0.1, H - 0.1, 2.74, 3.72, -H - 0.12);
    const menu = sheet.cell(220, 120, (g, w, h, dark) => {
      fill(g, dark ? '#2a2218' : '#22262a', 0, 0, w, h);
      type(g, 'MENU', w / 2, h * 0.13, w * 0.5, h * 0.14, { color: '#ffd23a' });
      s.hint.split(', ').forEach((t, i) => type(g, t.toUpperCase(), w / 2, h * (0.36 + i * 0.22), w * 0.88, h * 0.14, { color: '#f4efe2' }));
    });
    q(menu, -H + 0.5, H - 0.5, 1.25, 2.55, H - 0.1);
    // the lamps along the front
    for (let i = 0; i <= 6; i++) glow.point(x - H + (i * H) / 3, 2.26, z - H - 0.1, warm);
    b.crowd.tourists.push({ pts: [[s.x + 0.4, s.z + 0.2], [s.x + 0.4, s.z]], prop: 'none', y });
    b.shopSpots.push({ kind: s.kind, position: b.toWorld(x, 0, z - H - 0.8), radius: 2.2, label: s.name, hint: s.hint, ...(s.catalog ? { catalog: s.catalog } : {}) });
  }
  yield 'food stalls';

  // the big tent: white cloth on bays of 5 m, its merchandise counter at the east end
  const T = TENT;
  const [x0, x1, z0, z1] = [X(T.x0), X(T.x1), Z(T.z0), Z(T.z1)];
  const cz = (z0 + z1) / 2;
  const pos: number[] = [];
  const face = (...p: V3[]): void => { for (let i = 1; i + 1 < p.length; i++) pos.push(...p[0], ...p[i], ...p[i + 1]); };
  face([x0, T.eave, z0 - 0.4], [x0, T.ridge, cz], [x1, T.ridge, cz], [x1, T.eave, z0 - 0.4]);
  face([x1, T.eave, z1 + 0.4], [x1, T.ridge, cz], [x0, T.ridge, cz], [x0, T.eave, z1 + 0.4]);
  face([x0, 0, z0], [x0, T.eave, z0], [x1, T.eave, z0], [x1, 0, z0]);
  face([x1, 0, z1], [x1, T.eave, z1], [x0, T.eave, z1], [x0, 0, z1]);
  for (const x of [x0, x1]) face([x, 0, z0], [x, T.eave, z0], [x, T.ridge, cz], [x, T.eave, z1], [x, 0, z1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  // (the cloth is lit from inside after dark)
  mesh(b, g, lit(b, { color: 0xf4f3ee, emissive: 0xfff0d8, roughness: 0.8, side: THREE.DoubleSide }, 0, 0.32));
  for (let x = x0; x <= x1 + 0.01; x += 5) {
    for (const s of [-1, 1]) {
      mg.box(steel, x, T.eave / 2, s < 0 ? z0 - 0.06 : z1 + 0.06, 0.14, T.eave, 0.1);
      mg.beam(steel, v3(x, T.eave + 0.05, s < 0 ? z0 - 0.4 : z1 + 0.4), v3(x, T.ridge + 0.06, cz), 0.05, 4);
    }
  }
  b.collider(x0, x1, z0, z1, 0, T.eave, true);
  b.building((x0 + x1) / 2, cz, x1 - x0, z1 - z0, '#ecebe4', 'Festival tent');
  const merch = sheet.cell(640, 130, (c, w, h) => {
    fill(c, '#15161c', 0, 0, w, h);
    type(c, 'FESTIVAL MERCH', w / 2, h * 0.52, w * 0.9, h * 0.62, { font: SLAB, color: '#ffd23a' });
  });
  const east = (c: ReturnType<Sheet['cell']>, za: number, zb: number, ya: number, yb: number, at: number): void => sheet.quad(c, [at, yb, cz + zb], [at, yb, cz + za], [at, ya, cz + za], [at, ya, cz + zb]);
  east(merch, -4.6, 4.6, 3.6, 5.4, x1 + 0.08);
  const wares = sheet.cell(560, 150, (c, w, h, dark) => {
    fill(c, dark ? '#4a3a22' : '#3a3630', 0, 0, w, h);
    const shirts = ['#15161c', '#b01e5a', '#0f6f78', '#e8c23a', '#f4f3ee', '#1c4fa0', '#15161c'];
    shirts.forEach((col, i) => { // the shirts on the wall
      const u = w * (0.075 + i * 0.142);
      c.fillStyle = col;
      c.beginPath();
      ([[-26, 18], [-10, 10], [10, 10], [26, 18], [33, 42], [20, 48], [20, 104], [-20, 104], [-20, 48], [-33, 42]] as const).forEach(([a, e], k) => (k ? c.lineTo(u + a, e + 10) : c.moveTo(u + a, e + 10)));
      c.fill();
      type(c, ['LV', 'LOU', 'LIVE', 'LV', 'MEOW', 'TOUR', 'LOUD'][i], u, 62, 34, 16, { color: col === '#f4f3ee' || col === '#e8c23a' ? '#15161c' : '#ffffff' });
    });
  });
  east(wares, -4.2, 4.2, 1.15, 3.4, x1 + 0.07);
  mg.box(wood, x1 + 1.3, 0.52, cz, 0.7, 1.04, 8.6, 0, true);
  mg.box(steel, x1 + 1.3, 1.07, cz, 0.85, 0.06, 8.8);
  b.collider(x1 + 0.95, x1 + 1.65, cz - 4.3, cz + 4.3, 0, 1.1);
  b.crowd.tourists.push({ pts: [[T.x1 + 0.6, (T.z0 + T.z1) / 2 - 1.5], [T.x1 + 0.6, (T.z0 + T.z1) / 2 + 1.5]], prop: 'none', y });
  b.shopSpots.push({ kind: 'store', position: b.toWorld(x1 + 2.6, 0, cz), radius: 2.6, label: 'Festival Merch', hint: 'a tour shirt, a poster, a glow stick', catalog: 'fest-merch' });
  b.light(0xffe0b0, 12, 22, x1 + 5, 4.6, cz, 0);
  b.light(0xffe0b0, 34, 40, X(1101), 6.4, Z(-3005), 0);
  yield 'festival tent';

  // standing tables, benches, strings of lamps over the food court
  for (const [tx, tz] of TABLES) {
    const [x, z] = [X(tx), Z(tz)];
    mg.beam(cloth, v3(x, 0, z), v3(x, 1.08, z), 0.3, 14, 0.38, true);
    mg.beam(cloth, v3(x, 1.08, z), v3(x, 1.12, z), 0.42, 16, 0.42);
    b.collider(x - 0.36, x + 0.36, z - 0.36, z + 0.36, 0, 1.12);
  }
  for (const [bx, bz, yaw] of BENCHES) {
    b.add(bench(), X(bx), 0, Z(bz), yaw);
    b.seat({ kind: 'bench', x: X(bx), y: 0, z: Z(bz), h: 0.49, yaw });
  }
  const poles: Spot[] = [[1078, -2997], [1101, -2997], [1125, -2997], [1078, -3019], [1101, -3019], [1125, -3019]];
  for (const [px, pz] of poles) {
    mg.beam(steel, v3(X(px), 0, Z(pz)), v3(X(px), 5.2, Z(pz)), 0.06, 6);
    b.collider(X(px) - 0.1, X(px) + 0.1, Z(pz) - 0.1, Z(pz) + 0.1, 0, 5.2, true);
  }
  const wire = std(b, { color: 0x202022, roughness: 0.8 });
  for (const [i, k] of [[0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [1, 4], [2, 5], [0, 4], [1, 5]] as const) {
    const [p, r] = [poles[i], poles[k]];
    let last: THREE.Vector3 | null = null;
    for (let s = 0; s <= 10; s++) {
      const u = s / 10;
      const at = v3(X(p[0] + (r[0] - p[0]) * u), 5.1 - 4 * 0.9 * u * (1 - u), Z(p[1] + (r[1] - p[1]) * u));
      if (last) mg.beam(wire, last, at, 0.012, 3);
      if (s % 10) glow.point(at.x, at.y - 0.06, at.z, warm);
      last = at;
    }
  }
  adopt(b, mg.flush(b));
  yield* sheet.build(0.06, 0.8, { roughness: 0.6 });
  yield 'food court';
}

function* edge(b: DistrictBuilder, glow: Glow): Generator<string> {
  const mg = new Merger();
  const cream = std(b, { color: 0xd9cfb8, roughness: 0.85 });
  const FENCE_H = 2.4;
  // the cream steel fence: upright slats, drawn on one picture that repeats every 2.5 m
  const slats = picture(b, 128, 128, (g) => {
    g.fillStyle = '#b7ad96';
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i % 2 ? '#e2d9c3' : '#d3c9b1';
      g.fillRect(i * 8 + 1, 0, 6, 128);
    }
    g.fillStyle = '#c8bea6';
    g.fillRect(0, 6, 128, 7);
    g.fillRect(0, 112, 128, 7);
  });
  const pos: number[] = [];
  const uv: number[] = [];
  for (const run of FENCES) for (let i = 0; i + 1 < run.length; i++) {
    const [[ax, az], [cx, cz]] = [run[i], run[i + 1]];
    const len = Math.hypot(cx - ax, cz - az);
    const [p, q] = [[X(ax), Z(az)], [X(cx), Z(cz)]];
    pos.push(p[0], 0, p[1], q[0], 0, q[1], q[0], FENCE_H, q[1], p[0], 0, p[1], q[0], FENCE_H, q[1], p[0], FENCE_H, p[1]);
    uv.push(0, 0, len / 2.5, 0, len / 2.5, 1, 0, 0, len / 2.5, 1, 0, 1);
    const n = Math.max(1, Math.round(len / 2.5));
    for (let k = 0; k <= n; k++) {
      const [x, z] = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n];
      mg.box(cream, x, FENCE_H / 2 + 0.05, z, 0.12, FENCE_H + 0.1, 0.12);
      if (k === n) break;
      const [e, f] = [p[0] + ((q[0] - p[0]) * (k + 1)) / n, p[1] + ((q[1] - p[1]) * (k + 1)) / n];
      b.collider(Math.min(x, e) - 0.08, Math.max(x, e) + 0.08, Math.min(z, f) - 0.08, Math.max(z, f) + 0.08, 0, FENCE_H, true);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  mesh(b, g, std(b, { map: slats, roughness: 0.8, side: THREE.DoubleSide }));
  yield 'festival fence';

  // the gate on the Boulevard: two lattice legs and the name over the way in, both faces
  const steel = std(b, { color: 0x2c2e34, roughness: 0.5, metalness: 0.5 });
  const [gx, gz] = [X(GATE.at[0]), Z(GATE.at[1])];
  const [ux, uz] = GATE.along;
  const half = GATE.wide / 2;
  for (const s of [-half, half]) {
    const [x, z] = [gx + ux * s, gz + uz * s];
    truss(mg, steel, v3(x, 0, z), v3(x, 8.6, z), 0.7);
    b.collider(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0, 8.6, true);
  }
  truss(mg, steel, v3(gx - ux * half, 5.3, gz - uz * half), v3(gx + ux * half, 5.3, gz + uz * half), 0.5);
  const name = lettering(b, 'LAS VEGAS FESTIVAL GROUNDS', 10.6, 2.2, { color: '#ffd23a', back: '#17181e', font: "900 100px 'Arial Black', Arial, sans-serif", day: 0.3, night: 1 });
  const [nx, nz] = [-uz, ux]; // out toward the Boulevard
  for (const s of [1, -1]) panel(b, name, gx + nx * 0.42 * s, 7.1, gz + nz * 0.42 * s, 10.6, 2.2, Math.atan2(nx * s, nz * s));
  mg.box(steel, gx, 7.1, gz, 0.8, 2.3, 10.7, Math.atan2(ux, uz));
  for (let i = 0; i <= 14; i++) glow.point(gx + nx * 0.5 + ux * (-5.3 + (i * 10.6) / 14), 5.9, gz + nz * 0.5 + uz * (-5.3 + (i * 10.6) / 14), new THREE.Color(0xffd98a));
  yield 'festival gate';

  // the billboards: a pole, a frame, a face each way
  const pole = std(b, { color: 0x6e7074, roughness: 0.6, metalness: 0.4 });
  for (const o of BOARDS) {
    const [x, z] = [X(o.x), Z(o.z)];
    const [sin, cos] = [Math.sin(o.yaw), Math.cos(o.yaw)];
    mg.beam(pole, v3(x, 0, z), v3(x, o.foot, z), 0.5, 12, 0.45, true);
    mg.box(pole, x, o.foot + 2.2, z, 14.8, 4.6, 0.7, o.yaw, true);
    b.collider(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 0, o.foot, true);
    const [ground, ink] = o.paint;
    const art = picture(b, 512, 150, (c) => {
      c.fillStyle = ground;
      c.fillRect(0, 0, 512, 150);
      type(c, o.words[0], 256, 58, 470, 78, { font: SLAB, color: ink });
      type(c, o.words[1], 256, 122, 440, 24, { color: ink });
    }, false);
    const face = lit(b, { map: art, emissiveMap: art, roughness: 0.6 }, 0.05, 0.75);
    for (const s of [1, -1]) panel(b, face, x + sin * 0.38 * s, o.foot + 2.2, z + cos * 0.38 * s, 14.4, 4.2, o.yaw + (s < 0 ? Math.PI : 0));
    // the walkway with its lamps below each face
    for (const s of [1, -1]) mg.box(pole, x + sin * 1 * s, o.foot - 0.2, z + cos * 1 * s, 14.4, 0.08, 0.8, o.yaw);
  }
  yield 'billboards';

  for (const [i, [px, pz]] of PALMS.entries()) {
    const h = 9 + (i % 3) * 1.4;
    palmInto(mg, X(px), Z(pz), h, Math.round(px + pz), 0);
    b.collider(X(px) - 0.3, X(px) + 0.3, Z(pz) - 0.3, Z(pz) + 0.3, 0, h, true);
  }
  // the shipping containers behind the stage, ribbed
  for (const [cx, cz, turn, color] of CRATES) {
    const [x, z] = [X(cx), Z(cz)];
    const [w, d] = turn ? [2.44, 12.2] : [12.2, 2.44];
    const m = std(b, { color, roughness: 0.7, metalness: 0.3 });
    mg.box(m, x, 1.3, z, w, 2.6, d, 0, true);
    for (let i = -10; i <= 10; i++) for (const s of [-1, 1]) mg.box(m, turn ? x + s * 1.23 : x + i * 0.58, 1.3, turn ? z + i * 0.58 : z + s * 1.23, turn ? 0.06 : 0.24, 2.4, turn ? 0.24 : 0.06);
    b.collider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0, 2.6);
  }
  adopt(b, mg.flush(b));
  yield 'festival palms';
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  return raiseDistrict(registry, {
    id: 'hero-festival',
    zone: 'Las Vegas Festival Grounds',
    origin: ORIGIN,
    site: SITE,
    seenFrom: 420, near: LOW_NEAR,
    paving: null,
    estimate: { vertices: 90000, geometryMB: 6, canvasMB: 16 },
    pieces: [ground, masts, stage, people, tents, edge],
  });
}
