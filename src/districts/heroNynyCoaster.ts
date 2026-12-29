// The Big Apple Coaster's red track, along its line (heroNynyRide.ts), on the columns that carry it. The trains are in heroNynyTrain.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { NYNY_OSM } from './heroNynyMap.ts';
import { Pile, glowing, inside, solid } from './heroNynyKit.ts';
import { BORE, rideLine, tunnelWalls } from './heroNynyRide.ts';
import { roofAt } from './theParkPlan.ts';
import type { RideLine } from './heroNynyRide.ts';
import { buildTrains } from './heroNynyTrain.ts';

/** The last stretch, indoors: a brick housing on the roof with a black and yellow mouth, and behind it a lit tunnel down to the station. */
function tunnel(b: DistrictBuilder, line: RideLine): void {
  const walls = tunnelWalls(line);
  const pos: number[] = [];
  const quad = (p: THREE.Vector3, q: THREE.Vector3, a: number, c: number): void => {
    // from p to q along the track, from height a to height c
    pos.push(p.x, p.y + a, p.z, q.x, q.y + a, q.z, q.x, q.y + c, q.z, p.x, p.y + a, p.z, q.x, q.y + c, q.z, p.x, p.y + c, p.z);
  };
  const flat = (p: (typeof walls)[number], q: (typeof walls)[number], h: number): void => {
    pos.push(p.l.x, p.l.y + h, p.l.z, q.l.x, q.l.y + h, q.l.z, q.r.x, q.r.y + h, q.r.z, p.l.x, p.l.y + h, p.l.z, q.r.x, q.r.y + h, q.r.z, p.r.x, p.r.y + h, p.r.z);
  };
  for (let i = 1; i < walls.length; i++) {
    const [p, q] = [walls[i - 1], walls[i]];
    quad(p.l, q.l, -BORE.down, BORE.up);
    quad(p.r, q.r, -BORE.down, BORE.up);
    flat(p, q, -BORE.down);
    flat(p, q, BORE.up);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const brick = solid(b, 0x6e3a2c, 0.95);
  brick.side = THREE.DoubleSide;
  b.add(new THREE.Mesh(g, brick));

  // the mouth: two posts and a beam, striped like the side of a cab
  const [yellow, black] = [new Pile(), new Pile()];
  const m = walls[0];
  const yaw = Math.atan2(m.l.z - m.r.z, m.r.x - m.l.x);
  const at = (s: number): THREE.Vector3 => m.r.clone().lerp(m.l, (s + 1) / 2);
  const tall = BORE.up + BORE.down;
  for (const s of [-1.1, 1.1]) for (let i = 0; i < 6; i++) (i % 2 ? black : yellow).add(new THREE.BoxGeometry(0.5, tall / 6, 0.6), at(s).x, m.at.y - BORE.down + ((i + 0.5) * tall) / 6, at(s).z, 0, yaw);
  for (let i = 0; i < 9; i++) (i % 2 ? black : yellow).add(new THREE.BoxGeometry((BORE.half * 2 + 1) / 9, 0.7, 0.6), at((i - 4) / 3.7).x, m.at.y + BORE.up + 0.35, at((i - 4) / 3.7).z, 0, yaw);
  yellow.mesh(b, solid(b, 0xf4c21b, 0.5));
  black.mesh(b, solid(b, 0x15161a, 0.6));

  // lamps along both walls, every four metres
  const lamps = new Pile();
  for (let i = 4; i < walls.length - 2; i += 5) {
    for (const p of [walls[i].l, walls[i].r]) {
      const w = p.clone().lerp(walls[i].at, 0.04);
      const n = walls[i + 1].at;
      lamps.add(new THREE.BoxGeometry(0.08, 0.14, 1.1), w.x, w.y + 2.3, w.z, 0, Math.atan2(n.x - walls[i].at.x, n.z - walls[i].at.z));
    }
  }
  const glow = b.res.material(new THREE.MeshBasicMaterial({ color: 0xffe2b0 }));
  lamps.mesh(b, glow);
}

export function* buildCoaster(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const red = glowing(b, 0xb3233c, 0xff2440, 0.16); // the rails are picked out faintly at night
  const post = solid(b, 0xd8cba6, 0.6, 0.25);
  const line = rideLine(y0);
  yield 'line';
  // a tie every metre and a half: two rails, and the spine under them
  const SEG = Math.floor(line.n / 2);
  const left: THREE.Vector3[] = [];
  const right: THREE.Vector3[] = [];
  const spine: THREE.Vector3[] = [];
  const ties = new Pile();
  for (let i = 0; i < SEG; i++) {
    if (i % 200 === 199) yield 'track';
    const [p, side, up] = [line.pos[i * 2], line.left[i * 2], line.up[i * 2]];
    const l = p.clone().addScaledVector(side, 0.6);
    const r = p.clone().addScaledVector(side, -0.6);
    const s = p.clone().addScaledVector(up, -0.75);
    left.push(l);
    right.push(r);
    spine.push(s);
    ties.bar(l, s, 0.07, 4);
    ties.bar(r, s, 0.07, 4);
    ties.bar(l, r, 0.07, 4);
  }
  yield 'track frame';
  for (const [line, r] of [
    [left, 0.16],
    [right, 0.16],
    [spine, 0.3],
  ] as const) {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line, true), SEG, r, 6, true);
    b.add(new THREE.Mesh(g, red));
    yield 'rail';
  }
  ties.mesh(b, red);
  yield 'rails';

  // a column about every twelve metres, braced to the one before it
  const posts = new Pile();
  const block = NYNY_OSM['way/115661793'];
  const every = Math.round(12 / (line.length / SEG));
  let prev: { foot: THREE.Vector3; head: THREE.Vector3 } | null = null;
  for (let i = 0; i < SEG; i += every) {
    const head = spine[i];
    // (no column in the loop, where the spine is over the rails)
    if (line.up[i * 2].y < 0.3) {
      prev = null;
      continue;
    }
    const roofed = inside(block, head.x, head.z);
    const ground = roofed ? y0 + 15 : y0 + roofAt(head.x, head.z);
    if (head.y - ground < 1.5) {
      prev = null;
      continue;
    }
    const foot = new THREE.Vector3(head.x, ground, head.z);
    posts.bar(foot, head, 0.34, 6);
    if (!roofed) b.collider(head.x - 0.35, head.x + 0.35, head.z - 0.35, head.z + 0.35, ground, head.y - 0.5, true);
    if (prev && prev.head.distanceTo(head) < 20) {
      posts.bar(prev.foot, head, 0.13, 4);
      posts.bar(foot, prev.head, 0.13, 4);
      if (head.y - ground > 14) {
        const h = Math.min(prev.head.y, head.y) - ground;
        posts.bar(new THREE.Vector3(prev.foot.x, ground + h / 2, prev.foot.z), new THREE.Vector3(foot.x, ground + h / 2, foot.z), 0.13, 4);
      }
    }
    prev = { foot, head };
  }
  posts.mesh(b, post);
  yield 'supports';
  tunnel(b, line);
  yield 'tunnel';
  buildTrains(b, line);
  yield 'trains';
}
