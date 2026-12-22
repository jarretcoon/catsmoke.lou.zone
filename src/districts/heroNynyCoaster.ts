// The Big Apple Coaster's red track, along its line (heroNynyRide.ts), on the columns that carry it. The trains are in heroNynyTrain.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { NYNY_OSM } from './heroNynyMap.ts';
import { Pile, glowing, inside, solid } from './heroNynyKit.ts';
import { rideLine } from './heroNynyRide.ts';
import { buildTrains } from './heroNynyTrain.ts';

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
    const ground = roofed ? y0 + 15 : y0;
    if (head.y - ground < 1.5) {
      prev = null;
      continue;
    }
    const foot = new THREE.Vector3(head.x, ground, head.z);
    posts.bar(foot, head, 0.34, 6);
    if (!roofed) b.collider(head.x - 0.35, head.x + 0.35, head.z - 0.35, head.z + 0.35, y0, head.y - 0.5, true);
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
  buildTrains(b, line);
  yield 'trains';
}
