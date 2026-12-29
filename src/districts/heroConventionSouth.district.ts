// The South Hall of the Las Vegas Convention Center (`?district=heroConventionSouth`): two floors of halls a third of a mile long south of Desert Inn
// Road, the round glass lobby at its west end, and the wide bridge of halls over the road to the Central Hall (heroConvention). Docks on the south.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { Foliage, foliageMaterial } from './foliage.ts';
import { Faces, PAVED_Y, badgeDoors, bollards, dockWall, dress, every, forecourt, hallLook, hallPanels, lobbyGlass, masts, once, portal, words, tint } from './hallKit.ts';
import type { P } from './hallKit.ts';
import { BRIDGE, BRIDGE_UNDER, BRIDGE_Y, DRUM, FLAGS, SOUTH, SOUTH_BOLLARDS, SOUTH_MASTS, SOUTH_ORIGIN, SOUTH_PLAZA, SOUTH_TREES, SOUTH_Y, legsAt } from './heroConventionPlan.ts';
import { lid, std } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import { Pile } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';
import { Sheet } from './placeKit.ts';
import { clearSolid, local, raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';

const O = SOUTH_ORIGIN;
const X = (x: number) => x - O.x;
const Z = (z: number) => z - O.z;

const wallLook = (b: DistrictBuilder) => once(b, 'hall wall', () => hallPanels(b, { base: '#cfc0b4', joint: '#b3a397', foot: '#a2938a', night: '#544842', door: true, tall: SOUTH_Y }));
const plainLook = (b: DistrictBuilder) => once(b, 'plain wall', () => hallPanels(b, { base: '#cfc0b4', joint: '#b3a397', foot: '#cfc0b4', night: '#544842', tall: SOUTH_Y, lamp: 0.35 }));
const glassLook = (b: DistrictBuilder) => once(b, 'storey', () => lobbyGlass(b, { fins: true, tall: 5.6 }));

/** The halls and the bridge over Desert Inn Road. */
function* halls(b: DistrictBuilder): Generator<string> {
  const [panel, dock, glass, teal, plain] = Array.from({ length: 5 }, () => new Faces(O));
  dress(SOUTH, 0, SOUTH_Y, SOUTH_Y, (x, z, nx, nz) => {
    if (nz > 0.9 && z > -1480 && x > 1830) return dock;
    if (nx > 0.9 && x > 2300) return dock;
    return panel;
  });
  // long bands of glass where the upper floor's lobby looks out: to the north over the road, and to the west
  glass.band([[2316, -1579.35], [1910, -1580.2]], 13.5, 19.1, 12, 5.6, { whole: true });
  glass.band([[1785.4, -1569.4], [1788.7, -1516.4]], 8, 19.2, 12, 5.6, { whole: true });
  yield 'south walls';
  const roofs = std(b, { color: 0xe9e8e3, roughness: 0.9 });
  lid(b, local(SOUTH, O), SOUTH_Y, roofs);
  yield 'south roof';

  // the bridge: panels with a long glass gallery on both sides, on round legs
  dress(BRIDGE, BRIDGE_UNDER, BRIDGE_Y, SOUTH_Y, (_x, _z, nx) => (Math.abs(nx) > 0.9 ? plain : null));
  glass.band([[1812.55, -1649.6], [1812.5, -1617.9], [1812.6, -1586.2]], 9.4, 15, 12, 5.6, { whole: true, flip: false });
  glass.band([[1906.3, -1581], [1905.95, -1617], [1905.1, -1649.6]], 9.4, 15, 12, 5.6, { whole: true });
  // under it the two halls' own walls, and what of the bridge stands over the Central Hall's roof
  panel.band([[1813.1, -1649.8], [1904.8, -1649.8]], 0, BRIDGE_UNDER, 12, SOUTH_Y, { whole: true });
  plain.band([[1904.8, -1649.9], [1813.1, -1649.9]], 13.4, BRIDGE_Y, 12, SOUTH_Y, { whole: true });
  lid(b, local(BRIDGE, O), BRIDGE_Y, roofs);
  teal.deck(BRIDGE, BRIDGE_UNDER, 6, true);
  const legs = new Pile();
  for (const [x, z] of legsAt()) {
    legs.add(new THREE.CylinderGeometry(0.6, 0.6, BRIDGE_UNDER, 14, 1, true), X(x), BRIDGE_UNDER / 2, Z(z));
    b.collider(X(x) - 0.55, X(x) + 0.55, Z(z) - 0.55, Z(z) + 0.55, 0, BRIDGE_UNDER, true);
  }
  // lamps in its underside
  const lamps = new Faces(O);
  for (let x = 1822; x < 1902; x += 12) for (const z of [-1640, -1628, -1616, -1604, -1592]) lamps.quad([x - 1, BRIDGE_UNDER - 0.04, z - 0.18], [x + 1, BRIDGE_UNDER - 0.04, z - 0.18], [x + 1, BRIDGE_UNDER - 0.04, z + 0.18], [x - 1, BRIDGE_UNDER - 0.04, z + 0.18]);
  tint(b, teal, 0xb9b1a7);
  tint(b, legs, 0xb9b1a7);
  tint(b, lamps, 'lamp');
  panel.mesh(b, wallLook(b));
  plain.mesh(b, plainLook(b));
  glass.mesh(b, glassLook(b), false);
  dock.mesh(b, once(b, 'docks', () => dockWall(b, { base: '#cfc0b4', joint: '#b3a397', tall: SOUTH_Y })));
  yield 'bridge';
  clearSolid(b, SOUTH, O, 0, SOUTH_Y, [], 8);
  yield 'solid south';
  clearSolid(b, BRIDGE, O, BRIDGE_UNDER, BRIDGE_Y, [], 8);
  b.building(X(2058), Z(-1525), 540, 108, '#dcd2c8', 'Convention Center South Hall');
  yield 'solid';
}

/** The round lobby: glass all round under a white band and a roof that stands out, the doors in a white box, the name. */
function* drum(b: DistrictBuilder, glow: Glow): Generator<string> {
  const { x, z, r, glass: top, y } = DRUM;
  const ring = (k: number): P[] => Array.from({ length: 33 }, (_, i) => {
    const a = (0.42 + (i / 32) * 1.16) * Math.PI + Math.PI / 2; // round by the west from south to north
    return [x + Math.sin(a) * k, z - Math.cos(a) * k] as P;
  });
  const line = [[1794, ring(r)[0][1]] as P, ...ring(r), [1789, ring(r)[32][1]] as P];
  const flip = true; // (going north round the west side, the outside is on the left)
  const [glass, skin, doors, under] = Array.from({ length: 4 }, () => new Faces(O));
  glass.band(line, 0, top, 12, 5.6, { flip });
  skin.band(line, top, y, 1.6, 3.5, { flip });
  // the roof's round edge
  const wide = [[1794, ring(r + 1.6)[0][1]] as P, ...ring(r + 1.6), [1794, ring(r + 1.6)[32][1]] as P];
  skin.band(wide, y, y + 1, 1.6, 1, { flip });
  const soffit = new Faces(O);
  soffit.deck(wide, y, 3, true);
  tint(b, soffit, 'soffit');
  skin.deck(wide, y + 1, 3);
  const fins = new Pile();
  for (const p of every(line.slice(1, -1), 3)) fins.add(new THREE.BoxGeometry(0.3, top, 0.12), X(p.x + p.uz * 0.12), top / 2, Z(p.z - p.ux * 0.12), 0, Math.atan2(p.ux, p.uz));
  portal(skin, doors, under, { at: [x - r + 0.6, z], ux: 0, uz: 1, half: 8, deep: 4.4, y: 5.4 });
  for (const s of [-1, 1]) b.collider(X(x - r - 3.8), X(x - r + 0.6), Z(z + s * 7.5 - 0.5), Z(z + s * 7.5 + 0.5), 0, 4.3, true);
  glass.mesh(b, glassLook(b), true);
  skin.mesh(b, hallLook(b, 'skin'));
  doors.mesh(b, once(b, 'doors', () => badgeDoors(b, 4.3)), false);
  tint(b, under, 'under');
  tint(b, fins, 'steel');
  clearSolid(b, line, O, 0, y, [], 4);
  yield 'drum';

  const paved = new Faces(O);
  paved.deck(SOUTH_PLAZA, PAVED_Y, 4);
  paved.mesh(b, forecourt(b), false);
  const signs = new Sheet(b, 1024, false);
  words(signs, O, 'SOUTH HALL', [x - r - 3.4, 5.5, z], 0, 1, 1.5, { px: 90 });
  // on the long wall that looks to the monorail, and on the bridge over the road
  const slant = Math.hypot(3.3, 53);
  words(signs, O, 'SOUTH HALL', [1786.6, 21, -1543], 3.3 / slant, 53 / slant, 2.6, { color: '#2f7f94', px: 90 });
  words(signs, O, 'LAS VEGAS CONVENTION CENTER', [1812.2, 16, -1617.9], 0, 1, 2, { color: '#2f7f94', px: 74 });
  words(signs, O, 'LAS VEGAS CONVENTION CENTER', [1906.5, 16, -1617], 0, -1, 2, { color: '#2f7f94', px: 74 });
  yield* signs.build(0.2, 1, { alphaTest: 0.5, roughness: 0.5 });
  yield 'names';

  bollards(b, O, every(SOUTH_BOLLARDS, 2.4).map((e): P => [e.x, e.z]));
  masts(b, O, SOUTH_MASTS);
  for (const [mx, mz] of SOUTH_MASTS) glow.point(X(mx), 8, Z(mz), new THREE.Color(0xfff0d8));
  // the nation's, the state's and the town's flags
  const [poles, cloth] = [new Pile(), [new Pile(), new Pile(), new Pile()]];
  for (const [i, [fx, fz]] of FLAGS.entries()) {
    const h = i === 1 ? 14 : 12.5;
    poles.add(new THREE.CylinderGeometry(0.06, 0.1, h, 8), X(fx), h / 2, Z(fz));
    poles.add(new THREE.SphereGeometry(0.13, 8, 6), X(fx), h, Z(fz));
    const flag = new THREE.PlaneGeometry(2.6, 1.6, 8, 1);
    const p = flag.getAttribute('position') as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin((p.getX(k) + 1.3) * 2.2) * 0.16);
    flag.computeVertexNormals();
    cloth[i].add(flag, X(fx + 1.36), h - 1, Z(fz));
    const back = flag.clone();
    back.index!.array.reverse();
    cloth[i].add(back, X(fx + 1.36), h - 1, Z(fz));
    b.collider(X(fx) - 0.12, X(fx) + 0.12, Z(fz) - 0.12, Z(fz) + 0.12, 0, h, true);
  }
  tint(b, poles, 0xd9dcdd);
  for (const [i, m] of [std(b, { color: 0x1f3f8f, roughness: 0.9 }), std(b, { color: 0xb3262e, roughness: 0.9 }), std(b, { color: 0x167f86, roughness: 0.9 })].entries()) cloth[i].mesh(b, m, true);
  yield 'flags';
  const leaves = new Foliage();
  for (const [i, [tx, tz]] of SOUTH_TREES.entries()) {
    leaves.broadleaf(X(tx), 0, Z(tz), 5.4 + (i % 3) * 0.6, i * 11 + 2);
    b.collider(X(tx) - 0.18, X(tx) + 0.18, Z(tz) - 0.18, Z(tz) + 0.18, 0, 3, true);
  }
  const trees = leaves.mesh(foliageMaterial(b));
  if (trees) b.root.add(trees);
  const benches = new Pile();
  for (const [bx, bz] of [[1741, -1480], [1747.6, -1486], [1754, -1492]]) {
    benches.add(new THREE.BoxGeometry(2, 0.12, 0.55), X(bx), 0.45, Z(bz));
    for (const k of [-0.75, 0.75]) benches.add(new THREE.BoxGeometry(0.16, 0.42, 0.5), X(bx + k), 0.21, Z(bz));
    for (const k of [-0.5, 0.5]) b.seat({ kind: 'bench', x: X(bx + k), y: 0, z: Z(bz), h: 0.5, yaw: 0, furniture: true });
    b.collider(X(bx) - 1, X(bx) + 1, Z(bz) - 0.27, Z(bz) + 0.27, 0, 0.5, true);
  }
  tint(b, benches, 0xb9b1a7);
  standers(b, 'south-front', ([[1757, -1492, -1.6], [1756, -1491, 1.2], [1757.4, -1502, -1.2], [1748, -1474, 0.4], [1762, -1514, -1.4]] as const).map(([sx, sz, yaw], i) => ({ x: X(sx), y: 0, z: Z(sz), yaw, pose: (['talk', 'talk', 'phone', 'free', 'pockets'] as const)[i] })));
  yield 'plaza';
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), { // nothing drawn or solid stays in a traffic lane (laneClear.ts)
    id: 'hero-convention-south',
    zone: 'Las Vegas Convention Center South Hall',
    origin: SOUTH_ORIGIN,
    site: { x0: 1720, x1: 2332, z0: -1651, z1: -1464 },
    seenFrom: 440,
    paving: null,
    estimate: { vertices: 27000, geometryMB: 1.1, canvasMB: 17 },
    pieces: [halls, drum],
  });
}
