// The front of Circus Circus, where the entrance drive comes in from the Boulevard: the striped big top on its round wall, the
// name along the top of the roof, the rows of bulbs, and the arched porte-cochere with the name on its front. Shapes from dated
// photos of the entrance; the drive's own place is the map's.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { lamps } from './heroCaesarsKit.ts';
import { Pile, Skin, board, canvasTexture, footprintColliders, glowing, rect, solid, throughHaze, words, type FacadeStyle, type Pt } from './heroNynyKit.ts';

/** Out of the entrance wall, toward the Boulevard, and along it. */
const N = [0.89, 0.456] as const;
const T = [-0.456, 0.89] as const;
/** The middle of the entrance wall. */
const WALL = [888.5, -2409.5] as const;

const HALF = 20;
const FASCIA = 2.6;
const R_TENT = 37;
/** The big top's centre: its round wall comes just past the entrance wall. */
const C: Pt = [WALL[0] - N[0] * (R_TENT - 1.5), WALL[1] - N[1] * (R_TENT - 1.5)];
const EAVE = 16;
const PEAK = 28; // a broad, shallow roof: any taller and it hides the name on the tower behind it from the Boulevard
const STRIPES = 32;

const at = (s: number, d: number): Pt => [WALL[0] + T[0] * s + N[0] * d, WALL[1] + T[1] * s + N[1] * d];
const arch = (s: number): number => 1 - (s / HALF) ** 2;
/** How far the canopy reaches out, and how high its underside is, across its width. */
const reach = (s: number): number => 16 + 7 * arch(s);
const lift = (s: number): number => 6.2 + 3.6 * arch(s);

/** One light bulb: the fewest corners that still read as a point of light. */
const bulb = (p: Pile, x: number, y: number, z: number, r = 0.22): void => p.add(new THREE.TetrahedronGeometry(r), x, y, z);

/** Pink and white stripes running from the peak to the eaves. */
export function bigTop(b: DistrictBuilder, ring: ReadonlyArray<Pt>, y0: number, eave: number, peak: number, stripes: number): void {
  const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length;
  const cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  const pos: number[] = [];
  const uv: number[] = [];
  const lengths = [0];
  for (let i = 0; i < ring.length; i++) {
    const c = ring[(i + 1) % ring.length];
    lengths.push(lengths[i] + Math.hypot(c[0] - ring[i][0], c[1] - ring[i][1]));
  }
  const total = lengths[ring.length];
  // a tent sags between its eaves and its peak: an inner ring lower than a straight cone would be
  const inner = (p: Pt): Pt => [cx + (p[0] - cx) * 0.45, cz + (p[1] - cz) * 0.45];
  const mid = y0 + eave + (peak - eave) * 0.42;
  const P = (p: Pt, y: number, u: number, v: number) => {
    pos.push(p[0], y, p[1]);
    uv.push(u, v);
  };
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const c = ring[(i + 1) % ring.length];
    const u0 = lengths[i] / total;
    const u1 = lengths[i + 1] / total;
    P(a, y0 + eave, u0, 0), P(c, y0 + eave, u1, 0), P(inner(c), mid, u1, 0.55);
    P(a, y0 + eave, u0, 0), P(inner(c), mid, u1, 0.55), P(inner(a), mid, u0, 0.55);
    P(inner(a), mid, u0, 0.55), P(inner(c), mid, u1, 0.55), P([cx, cz], y0 + peak, (u0 + u1) / 2, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const t = canvasTexture(b, 1024, 64, (c) => {
    const w = 1024 / stripes;
    for (let i = 0; i < stripes; i++) {
      c.fillStyle = i % 2 ? '#f2e9ec' : '#c2326a';
      c.fillRect(i * w, 0, w + 1, 64);
    }
    c.fillStyle = '#d9b25a';
    c.fillRect(0, 56, 1024, 8);
  });
  const m = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, roughness: 0.6, side: THREE.DoubleSide })));
  b.nightGlow(m, 0, 0.45);
  const mesh = new THREE.Mesh(g, m);
  mesh.castShadow = true;
  b.add(mesh);
  const spike = new Pile();
  spike.add(new THREE.CylinderGeometry(0.2, 0.35, 7, 6), cx, y0 + peak + 3.2, cz);
  spike.add(new THREE.SphereGeometry(0.8, 10, 8), cx, y0 + peak + 7, cz);
  spike.mesh(b, solid(b, 0xd9b25a, 0.35, 0.6), true);
}

/** A strip of quads between two lines of points. */
function strip(a: ReadonlyArray<THREE.Vector3>, c: ReadonlyArray<THREE.Vector3>): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const P = (v: THREE.Vector3, u: number, w: number) => {
    pos.push(v.x, v.y, v.z);
    uv.push(u, w);
  };
  const n = a.length - 1;
  for (let i = 0; i < n; i++) {
    P(a[i], i / n, 0), P(a[i + 1], (i + 1) / n, 0), P(c[i + 1], (i + 1) / n, 1);
    P(a[i], i / n, 0), P(c[i + 1], (i + 1) / n, 1), P(c[i], i / n, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** CIRCUS in spaced bulb letters: warm orange faces, a dark red edge and a row of lamps down the middle of every stroke. */
function bulbName(c: CanvasRenderingContext2D, w: number, h: number): void {
  c.clearRect(0, 0, w, h);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `900 ${Math.round(h * 0.96)}px Georgia, serif`;
  [...'CIRCUS'].forEach((ch, i) => {
    const x = (w * (i + 0.5)) / 6;
    const most = (w / 6) * 0.86;
    c.lineWidth = h * 0.09;
    c.strokeStyle = '#8a1420';
    c.strokeText(ch, x, h * 0.54, most);
    c.fillStyle = '#ff8a1e';
    c.fillText(ch, x, h * 0.54, most);
    c.setLineDash([0.1, h * 0.085]);
    c.lineCap = 'round';
    c.lineWidth = h * 0.045;
    c.strokeStyle = '#ffeeb0';
    c.strokeText(ch, x, h * 0.54, most);
    c.setLineDash([]);
  });
}

/** The round wall, the big top on it, the gold band at the eaves, the bulbs down the seams and the name on the roof. */
export function* entranceTent(b: DistrictBuilder, y0: number, wallStyle: FacadeStyle): Generator<string, void, void> {
  const ring: Pt[] = Array.from({ length: STRIPES * 2 }, (_, i) => {
    const a = (i / (STRIPES * 2)) * Math.PI * 2;
    return [C[0] + Math.cos(a) * R_TENT, C[1] + Math.sin(a) * R_TENT] as Pt;
  });
  const wall = new Skin(wallStyle);
  wall.prism(ring, y0, y0 + EAVE, lamps(y0, EAVE, 0.7), y0);
  wall.mesh(b);
  footprintColliders(b, ring, y0, y0 + EAVE, 3);
  bigTop(b, ring, y0, EAVE, PEAK, STRIPES);

  const gold = new Pile();
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i];
    const q = ring[(i + 1) % ring.length];
    for (const y of [y0 + EAVE - 1.5, y0 + EAVE + 0.1]) gold.bar(new THREE.Vector3(p[0], y, p[1]), new THREE.Vector3(q[0], y, q[1]), 0.3, 5);
  }
  gold.mesh(b, glowing(b, 0xd9b25a, 0xffcf6a, 0.6), true);
  yield 'big top';

  // bulbs: along the eaves and up every other seam, on the side people see
  const bulbs = new Pile();
  const front = Math.atan2(N[1], N[0]);
  const seen = (a: number): boolean => Math.cos(a - front) > -0.25;
  const out = R_TENT + 0.45;
  for (let i = 0; i < 160; i++) {
    const a = (i / 160) * Math.PI * 2;
    if (seen(a)) bulb(bulbs, C[0] + Math.cos(a) * out, y0 + EAVE + 0.55, C[1] + Math.sin(a) * out, 0.3);
  }
  const mid = EAVE + (PEAK - EAVE) * 0.42;
  for (let s = 0; s < STRIPES; s++) {
    const a = (s / STRIPES) * Math.PI * 2;
    if (!seen(a)) continue;
    // the same profile as the tent: eave, a lower inner ring, the peak
    const profile: ReadonlyArray<[number, number]> = [[R_TENT, EAVE], [R_TENT * 0.45, mid], [0.5, PEAK]];
    for (let k = 0; k + 1 < profile.length; k++) {
      const [r0, h0] = profile[k];
      const [r1, h1] = profile[k + 1];
      const n = Math.round(Math.hypot(r1 - r0, h1 - h0) / 1.9);
      for (let j = 1; j <= n; j++) {
        const r = r0 + ((r1 - r0) * j) / n;
        bulb(bulbs, C[0] + Math.cos(a) * r, y0 + h0 + ((h1 - h0) * j) / n + 0.3, C[1] + Math.sin(a) * r);
      }
    }
  }
  bulbs.mesh(b, glowing(b, 0xfff1cf, 0xffd27a, 2.2, 0.15));
  yield 'big top bulbs';

  // two words of bulb letters low on the roof, the crest of the porte-cochere standing in the gap between them, on a rail held
  // off the roof. Low, so from across the Boulevard they stay under the name on the tower behind.
  const rail = new Pile();
  const nameOut = 34.5;
  const roofAt = y0 + EAVE + ((R_TENT - nameOut) / (R_TENT * 0.55)) * (PEAK - EAVE) * 0.42;
  const foot = roofAt + 0.2;
  const P = (s: number, d: number, y: number) => new THREE.Vector3(C[0] + N[0] * d + T[0] * s, y, C[1] + N[1] * d + T[1] * s);
  rail.bar(P(-16.4, nameOut, foot), P(16.4, nameOut, foot), 0.18, 5);
  for (const s of [-16, -10, -4, 4, 10, 16]) rail.bar(P(s, nameOut, foot), P(s * 0.9, nameOut - 2.2, foot), 0.14, 4);
  rail.mesh(b, solid(b, 0xd9b25a, 0.35, 0.6));
  const ry = Math.atan2(N[0], N[1]);
  // the name runs from the left as the Boulevard sees it, which is +T to -T
  for (const s of [9.9, -9.9]) {
    const at = P(s, nameOut + 0.2, foot + 1.33);
    board(b, 12.6, 2.6, at.x, at.y, at.z, ry, 22, bulbName, 1.9, true);
  }
  yield 'big top name';
}

/** The porte-cochere: a wide arch out from the entrance wall, its name on the front, lit from underneath. */
export function* entranceCanopy(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const SEG = 28;
  const ss = Array.from({ length: SEG + 1 }, (_, i) => HALF - (i / SEG) * HALF * 2);
  const v = (s: number, d: number, y: number): THREE.Vector3 => {
    const [x, z] = at(s, d);
    return new THREE.Vector3(x, y0 + y, z);
  };
  const back = -1.5;
  const maroon = new Pile();
  // the top and the two ends
  maroon.add(strip(ss.map((s) => v(s, back, lift(s) + FASCIA)), ss.map((s) => v(s, reach(s), lift(s) + FASCIA))));
  for (const s of [-HALF, HALF]) maroon.add(strip([v(s, back, lift(s)), v(s, reach(s), lift(s))], [v(s, back, lift(s) + FASCIA), v(s, reach(s), lift(s) + FASCIA)]));
  const skin = glowing(b, 0x7a1c45, 0xff4f86, 0.3);
  skin.side = THREE.DoubleSide;
  maroon.mesh(b, skin, true);

  // the ceiling, a dimmer gold so the bulbs on it stand out after dark, with its gold ribs
  const ceiling = new Pile();
  ceiling.add(strip(ss.map((s) => v(s, back, lift(s))), ss.map((s) => v(s, reach(s), lift(s)))));
  const soffit = glowing(b, 0xa9823c, 0xffb347, 0.14);
  soffit.side = THREE.DoubleSide;
  ceiling.mesh(b, soffit, true);
  const gold = new Pile();
  for (let k = 1; k <= 4; k++)
    for (let i = 0; i < SEG; i += 2) {
      const [s0, s1] = [ss[i], ss[i + 2]];
      gold.bar(v(s0, reach(s0) * (k / 4.6), lift(s0) - 0.15), v(s1, reach(s1) * (k / 4.6), lift(s1) - 0.15), 0.18, 4);
    }
  // a crest over the middle and two smaller curls beside it
  const ry = Math.atan2(N[0], N[1]);
  for (const [s, r] of [[0, 2.6], [4.4, 1.3], [-4.4, 1.3]] as const) {
    const [x, z] = at(s, reach(s) - 0.4);
    gold.add(new THREE.CircleGeometry(r, 14, 0, Math.PI), x, y0 + lift(s) + FASCIA, z, 0, ry);
    gold.add(new THREE.TorusGeometry(r, 0.22, 5, 14, Math.PI), x, y0 + lift(s) + FASCIA, z, 0, ry);
    gold.add(new THREE.SphereGeometry(r * 0.22, 8, 6), x, y0 + lift(s) + FASCIA + r + 0.1, z);
  }
  const posts: Pt[] = [];
  for (const s of [-17, 17]) {
    const [x, z] = at(s, reach(s) - 1.4);
    gold.add(new THREE.CylinderGeometry(0.55, 0.55, lift(s), 10), x, y0 + lift(s) / 2, z);
    posts.push([x, z]);
  }
  const gilt = glowing(b, 0xd9b25a, 0xffcf6a, 0.55);
  gilt.side = THREE.DoubleSide;
  gold.mesh(b, gilt, true);
  for (const [x, z] of posts) footprintColliders(b, rect(x, z, 1.2, 1.2), y0, y0 + 6, 1);

  // the front band with the name, following the arch
  const t = canvasTexture(b, 2048, 144, (c) => {
    c.fillStyle = '#7a1c45';
    c.fillRect(0, 0, 2048, 144);
    c.fillStyle = '#a8456f';
    for (let y = 16; y < 144; y += 24) for (let x = (y % 48) / 2; x < 2048; x += 24) c.fillRect(x, y, 6, 6);
    c.fillStyle = '#d9b25a';
    c.fillRect(0, 0, 2048, 8);
    c.fillRect(0, 136, 2048, 8);
    c.fillStyle = '#7a1c45';
    c.fillRect(530, 14, 988, 116);
    words(c, 'CIRCUS CIRCUS', 1024, 76, 960, 112, "900 #px Georgia, serif", '#fff3d0');
  });
  const m = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.08, roughness: 0.55, side: THREE.DoubleSide })));
  b.nightGlow(m, 0.08, 1);
  const band = new THREE.Mesh(strip(ss.map((s) => v(s, reach(s), lift(s))), ss.map((s) => v(s, reach(s), lift(s) + FASCIA))), m);
  band.castShadow = true;
  b.add(band);
  yield 'canopy';

  const bulbs = new Pile();
  for (let s = -HALF; s <= HALF; s += 0.85)
    for (const [y, d] of [[lift(s) - 0.1, reach(s) + 0.15], [lift(s) + FASCIA + 0.12, reach(s) + 0.1]] as const) {
      const p = v(s, d, y);
      bulb(bulbs, p.x, p.y, p.z);
    }
  for (let s = -HALF + 1; s < HALF; s += 2)
    for (const k of [0.33, 0.55, 0.78]) {
      const p = v(s, reach(s) * k, lift(s) - 0.3);
      bulb(bulbs, p.x, p.y, p.z, 0.3);
    }
  bulbs.mesh(b, glowing(b, 0xfff1cf, 0xffd27a, 2.2, 0.2));
  yield 'canopy bulbs';
}
