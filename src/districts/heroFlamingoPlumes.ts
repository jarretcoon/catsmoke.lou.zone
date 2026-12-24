// The Flamingo's three neon plumes, where they really stand (fitted from photographs of April and November 2026 against the tower's roof corners):
// the great flower on the south corner with the gold name over it, the lotus on the long front, and the red wings on a stepped urn at the north
// point with a framed board under a gold crest. All the tubes and bulbs are one mesh with one material. The tubes run the way the real ones do
// (timed from a film of the sign): six to a group, one of the six dark, the dark one climbing the petal a little under four times a second, while
// the bulbs flicker and the names stand still.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { carry, glowing } from './heroNynyKit.ts';
import { show } from './ledArt.ts';
import { led } from './ledBoards.ts';
import { bent, hang, letterFace, placed, solidShape } from './signLetters.ts';
import type { Letters } from './signLetters.ts';

type V = THREE.Vector3;
const v3 = (x: number, y: number, z: number): V => new THREE.Vector3(x, y, z);

/** World: each plume's foot, and the way it looks. */
export const PLUMES = {
  great: { x: 7.2, z: -79.2, out: [-0.8, 0.6], foot: 11 },
  lotus: { x: 1.75, z: -139, out: [-1, 0], foot: 8.6 },
  north: { x: 0.6, z: -196.1, out: [-1, 0], foot: 14 },
} as const;

const TUBES = 0;
const BULBS = 1;
const PAINT = 2;
const LINE = 3;

const RED = 0xff2a1c;
const PINK = 0xff2f86;
const ORANGE = 0xff6a14;
const GOLD = 0xffc25a;
const CREAM = 0xe8dcc0;
const VIOLET = 0x6a48ff;
const CYAN = 0x56d8e8;

/** Farther than this the running tubes are a shimmer of a few pixels: the clock stands. */
const NEAR_M = 700;
const SEEN_S = 0.3;
/** The clock starts over here: whole turns of the six tubes at 22 steps a second. */
const TURN_S = 60;
/** The name in the house's hand, drawn heavy. */
const name = (w: number, h: number, depth: number, heavy: number): Letters =>
  solidShape(`flamingo-name|${heavy}`, w, h, depth, (g, cw, ch) => {
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.lineJoin = g.lineCap = 'round';
    g.font = FONT.replace('#', '200');
    const m = g.measureText('Flamingo');
    const wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    const tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const k = Math.min((cw - 6) / (wide + 200 * heavy), (ch - 6) / (tall + 200 * heavy));
    g.setTransform(k, 0, 0, k, cw / 2 + ((m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2) * k, ch / 2 + ((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2) * k);
    g.lineWidth = 200 * heavy;
    g.strokeText('Flamingo', 0, 0);
    g.fillText('Flamingo', 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
  });

const FONT = 'italic bold #px "Brush Script MT", "Segoe Script", cursive';

/** Petals, bulbs and paint of one sign, in the sign's own frame: x to the right as seen from the street, y up, z towards the viewer. */
class Neon {
  private geos: THREE.BufferGeometry[] = [];
  private from = 0;

  /** A sheet of nu by nv cells. `at(s, t)`: s runs -1 to 1 across, t 0 to 1 along; `half`: half its width there, metres. */
  sheet(kind: number, color: number, nu: number, nv: number, at: (s: number, t: number) => V, half: (t: number) => number, out: (p: V) => V): void {
    const pos: number[] = [];
    const data: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const c = new THREE.Color(color);
    let run = 0;
    let last: V | null = null;
    const facing = v3(0, 0, 0);
    for (let j = 0; j <= nv; j++) {
      const t = j / nv;
      const mid = at(0, t);
      if (last) run += mid.distanceTo(last);
      last = mid;
      for (let i = 0; i <= nu; i++) {
        const s = (i / nu) * 2 - 1;
        const p = at(s, t);
        pos.push(p.x, p.y, p.z);
        data.push(kind, s * half(t), run, half(t));
        col.push(c.r, c.g, c.b);
        if (i < nu && j < nv) {
          const a = j * (nu + 1) + i;
          idx.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1);
        }
      }
    }
    // the front is the side that looks out
    for (const [i, j] of [[0.3, 0.3], [0.7, 0.6]]) {
      const s = i * 2 - 1;
      const p = at(s, j);
      const n = at(s + 0.05, j).sub(p).cross(at(s, j + 0.02).sub(p)).normalize();
      facing.x += n.dot(out(p));
    }
    if (facing.x < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('plume', new THREE.Float32BufferAttribute(data, 4));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    this.geos.push(g);
  }

  /** A round pipe along a path: a string of bulbs, a neon line or a bracket. */
  pipe(kind: number, color: number, r: number, n: number, at: (t: number) => V, sides = 4): void {
    const frames = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      const p = at(t);
      const d = at(Math.min(1, t + 0.02)).sub(at(Math.max(0, t - 0.02))).normalize();
      const a = Math.abs(d.y) > 0.9 ? v3(1, 0, 0) : v3(0, 1, 0);
      const x = a.cross(d).normalize();
      return { p, x, y: d.clone().cross(x) };
    });
    const middle = at(0.5);
    this.sheet(
      kind,
      color,
      sides,
      n,
      (s, t) => {
        const f = frames[Math.min(n, Math.round(t * n))];
        const a = s * Math.PI;
        return f.p.clone().addScaledVector(f.x, Math.cos(a) * r).addScaledVector(f.y, Math.sin(a) * r);
      },
      () => r,
      (p) => p.clone().sub(middle),
    );
    // which way a pipe's skin looks follows from how it was wound, not from its middle
    const g = this.geos[this.geos.length - 1];
    const pos = g.getAttribute('position');
    const nor = g.getAttribute('normal');
    let sum = 0;
    for (let i = 0; i < pos.count; i++) {
      const f = frames[Math.floor(i / (sides + 1))];
      sum += (pos.getX(i) - f.p.x) * nor.getX(i) + (pos.getY(i) - f.p.y) * nor.getY(i) + (pos.getZ(i) - f.p.z) * nor.getZ(i);
    }
    if (sum < 0) {
      const ix = g.index!;
      for (let i = 0; i < ix.count; i += 3) {
        const k = ix.getX(i + 1);
        ix.setX(i + 1, ix.getX(i + 2));
        ix.setX(i + 2, k);
      }
      g.computeVertexNormals();
    }
  }

  /** A feather along a path: a hollow blade of cross tubes between two rows of bulbs, or (gold) a field of bulbs that ends in a point. */
  feather(color: number, wide: number, path: (t: number) => V, o: { kind?: number; rim?: number; steps?: number; out?: V; fat?: number } = {}): void {
    const kind = o.kind ?? TUBES;
    const steps = o.steps ?? 10;
    const out = o.out ?? v3(0, 0, 1);
    const fat = o.fat ?? 0.62;
    // widest a little under the middle, closing to a point
    const half = (t: number): number => (wide / 2) * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + 0.9 * Math.pow(t, fat))), 0.8) + 0.02;
    const across = (t: number): V => path(Math.min(1, t + 0.03)).sub(path(Math.max(0, t - 0.03))).cross(out).normalize();
    const at = (s: number, t: number): V => path(t).addScaledVector(across(t), s * half(t)).addScaledVector(out, 0.32 * half(t) * (1 - s * s));
    this.sheet(kind, color, kind === BULBS ? 2 : 4, steps, at, half, () => out);
    if (o.rim) for (const s of [-1, 1]) this.pipe(BULBS, GOLD, o.rim, steps, (t) => at(s, t));
  }

  ring(kind: number, color: number, r0: number, r1: number, y0: number, y1: number, z: number, n = 20): void {
    this.sheet(
      kind,
      color,
      n,
      1,
      (s, t) => v3(Math.sin(s * Math.PI) * (r0 + (r1 - r0) * t), y0 + (y1 - y0) * t, z + Math.cos(s * Math.PI) * (r0 + (r1 - r0) * t)),
      (t) => Math.PI * (r0 + (r1 - r0) * t),
      (p) => (Math.abs(y1 - y0) < 0.01 ? v3(0, y0 > 9 ? 1 : -1, 0) : v3(p.x, 0, p.z - z)),
    );
  }

  /** Puts what was drawn since the last time at (x, y, z), looking along `turn`. */
  stand(x: number, y: number, z: number, turn: number): void {
    for (const g of this.geos.slice(this.from)) {
      g.rotateY(turn);
      g.translate(x, y, z);
    }
    this.from = this.geos.length;
  }

  merged(): THREE.BufferGeometry {
    const g = mergeGeometries(this.geos, false)!;
    for (const x of this.geos) x.dispose();
    return g;
  }
}

const HEAD = /* glsl */ `
uniform float plumeClock;
uniform float plumeNight;
varying vec4 vPlume;
vec3 plumeGlow = vec3(0.0);
float plumeHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
`;

const LIGHT = /* glsl */ `#include <color_fragment>
{
  vec3 tint = diffuseColor.rgb;
  float kind = vPlume.x;
  if (kind < 0.5) {
    float q = vPlume.z / 0.24;
    float wide = fwidth(q);
    // six tubes to a group, one dark, the dark one climbing
    float dark = step(mod(floor(q) - floor(plumeClock * 22.0), 6.0), 0.5);
    dark = mix(dark, 0.1667, smoothstep(1.2, 2.6, wide));
    float d = abs(fract(q) - 0.5);
    float tube = mix(smoothstep(0.2 + wide * 0.5, 0.07, d), 0.42, smoothstep(0.35, 0.8, wide));
    float lit = 1.0 - 0.88 * dark;
    // the pan behind the tubes takes their color
    plumeGlow = tint * (0.2 + 0.72 * tube) * lit + vec3(0.1, 0.07, 0.07) * tube * lit * (1.0 - smoothstep(0.1, 0.5, wide));
    diffuseColor.rgb = mix(tint * 0.4, mix(tint, vec3(1.0), 0.1), tube);
  } else if (kind < 1.5) {
    vec2 p = vPlume.yz / 0.3 + vec2(0.5, 0.0);
    vec2 id = floor(p);
    float wide = max(fwidth(p.x), fwidth(p.y));
    float h = plumeHash(id);
    float off = step(0.72, fract(h * 7.0 + floor(plumeClock * 5.0 + h * 5.0) * 0.383));
    float bulb = mix(smoothstep(0.42, 0.16, length(fract(p) - 0.5)) * (1.0 - 0.75 * off), 0.36, smoothstep(0.3, 0.9, wide));
    plumeGlow = tint * (0.26 + 0.62 * bulb) + vec3(0.1, 0.09, 0.06) * bulb;
    diffuseColor.rgb = mix(tint * 0.72, vec3(1.0, 0.95, 0.82), bulb);
  } else if (kind < 2.5) {
    plumeGlow = tint * 0.16;
  } else {
    plumeGlow = tint * 0.86;
  }
  if (!gl_FrontFacing) {
    plumeGlow = vec3(0.0);
    diffuseColor.rgb = vec3(0.16, 0.13, 0.12);
  }
}`;

/** The three plumes; `origin` is the district's. */
export function* flamingoPlumes(b: DistrictBuilder, origin: { x: number; z: number }): Generator<string, void, void> {
  const neon = new Neon();
  const stand = (p: { x: number; z: number; out: readonly [number, number] | readonly number[] }): number => {
    const turn = Math.atan2(p.out[0], p.out[1]);
    neon.stand(p.x - origin.x, 0, p.z - origin.z, turn);
    return turn;
  };
  /** A point of a sign's own frame in the district's numbers. */
  const world = (p: { x: number; z: number }, turn: number, x: number, z: number): [number, number] => [p.x - origin.x + Math.cos(turn) * x + Math.sin(turn) * z, p.z - origin.z - Math.sin(turn) * x + Math.cos(turn) * z];

  // ---- the flower's heart: petals round an onion, closing to a point
  const heart = (y0: number, high: number, wide: number, deep: number, z0: number, petals: readonly number[], reach: number, seam: (i: number) => boolean): void => {
    const shape = new THREE.CatmullRomCurve3([v3(0.42, 0, 0), v3(0.78, 0.15, 0), v3(1, 0.38, 0), v3(0.95, 0.6, 0), v3(0.7, 0.79, 0), v3(0.3, 0.92, 0), v3(0.02, 1.03, 0)]);
    const n = petals.length;
    const step = (2 * reach) / n;
    const at = (a: number, t: number, more = 1): V => {
      const p = shape.getPoint(t);
      return v3(Math.sin(a) * p.x * wide * more, y0 + p.y * high, z0 + Math.cos(a) * p.x * deep * more);
    };
    petals.forEach((color, i) => {
      const a = -reach + (i + 0.5) * step;
      neon.sheet(TUBES, color, 4, 12, (s, t) => at(a + (s * step) / 2, t, 1 + 0.07 * (1 - s * s)), (t) => shape.getPoint(t).x * wide * step * 0.5, (p) => v3(p.x, 0, p.z - z0 + 0.01));
      if (i && seam(i)) neon.pipe(BULBS, GOLD, 0.13, 12, (t) => at(a - step / 2, t, 1.03));
    });
    for (const s of [-1, 1]) neon.pipe(BULBS, GOLD, 0.2, 14, (t) => at(s * Math.min(reach, Math.PI / 2), t, 1.04));
    // the tip
    neon.feather(GOLD, high * 0.11, (t) => v3(0, y0 + high * (0.97 + t * 0.14), z0 + deep * 0.05), { kind: BULBS, steps: 4 });
  };
  /** A blade from the foot, leaning over to its side; what goes far out goes back round the corner too. */
  const curve = (x0: number, y0: number, z: number, lean: number, long: number, curl: number, back = 0) => (t: number): V => {
    const a = lean + curl * t * t;
    const x = x0 + Math.sin(a) * long * t;
    return v3(x, y0 + Math.cos(a) * long * t, z - (back > 0 ? Math.max(0, Math.hypot(back, x) - back) : 0));
  };

  // ---- the great one, on the south corner
  {
    const p = PLUMES.great;
    const y = p.foot;
    const B = 4.5;
    // the drum it stands on, bulbs all over, with its neon lines
    neon.ring(BULBS, GOLD, 5.3, 5.3, 5.2, 8.6, -3.6, 28);
    neon.ring(PAINT, 0x7a3a5a, 5.3, 6.1, 8.6, 8.9, -3.6, 28);
    neon.ring(PAINT, 0x5b2c4c, 6.1, 6.1, 8.9, 10.7, -3.6, 28);
    neon.ring(PAINT, 0x5b2c4c, 6.1, 1, 10.7, 10.75, -3.6, 28);
    neon.ring(PAINT, CREAM, 1, 5.3, 5.19, 5.2, -3.6, 28);
    for (const [h, color] of [[9.1, VIOLET], [9.8, VIOLET], [10.5, CYAN], [5.3, PINK]] as const)
      neon.pipe(LINE, color, 0.08, 30, (t) => v3(Math.sin((t - 0.5) * 4.6) * (h < 6 ? 5.4 : 6.2), h, -3.6 + Math.cos((t - 0.5) * 4.6) * (h < 6 ? 5.4 : 6.2)));
    // low feathers sweep along both walls, tubes between rows of bulbs
    for (const s of [-1, 1]) {
      for (const [lean, long, wide, color, curl, z] of [[1.52, 15.5, 2.5, RED, -0.12, -0.6], [1.34, 13.5, 2.6, PINK, 0.06, 0], [1.1, 11, 2.7, RED, 0.2, 0.5], [0.72, 9.2, 2.9, PINK, 0.22, 0.9]] as const)
        neon.feather(color, wide, curve(s * 1.2, y + 0.3, z, s * lean, long, s * curl, B), { rim: 0.15, steps: 14 });
      // the gold flames that stand up between them
      for (const [x0, lean, long, wide, curl] of [[1.6, 0.34, 9.6, 1.9, 0.4], [2, 0.5, 8.6, 2, -0.25], [2.6, 0.62, 10, 1.7, 0.35], [2.6, 0.84, 9.4, 1.9, -0.2], [3, 0.98, 11, 1.6, 0.3], [3.2, 1.12, 11, 1.8, -0.2], [4, 1.24, 12, 1.4, 0.2], [4.4, 1.36, 12.4, 1.3, -0.2]] as const)
        neon.feather(GOLD, wide, curve(s * x0, y + 0.6, -0.75, s * lean, long, s * curl, B), { kind: BULBS, steps: 9 });
    }
    heart(y, 8, B, 3.6, -0.6, [RED, PINK, ORANGE, RED, ORANGE, PINK, PINK, ORANGE, RED, ORANGE, PINK, RED], 1.95, (i) => i % 2 === 0);
    // the frame that holds the name up
    for (const x of [-3.6, -1.6, 1.6, 3.6]) neon.pipe(PAINT, 0x7a2230, 0.1, 1, (t) => v3(x * (0.75 + 0.25 * t), y + 5.6 + t * (3.5 - Math.abs(x) * 0.12), -1.6 + t * 0.2), 4);
    neon.pipe(PAINT, 0x7a2230, 0.13, 12, (t) => v3((t - 0.5) * 9.4, y + 9.1 - Math.pow((t - 0.5) * 9.4, 2) * 0.035, -1.4), 4);
    const turn = stand(p);
    yield 'great plume';
    const big = name(11.4, 4.4, 0.35, 0.1);
    yield 'great name';
    for (const g of [big.face, big.side]) {
      const q = g.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) - q.getX(i) * q.getX(i) * 0.035);
    }
    bent(big, 9);
    const [nx, nz] = world(p, turn, 0, -1.2 - 9);
    hang(b, placed(big, nx, y + 10.9, nz, turn), letterFace(b, { color: 0xf6e4b4, glow: 0xffd890, night: 0.98, day: 0.45, bulbs: 0.24 }), glowing(b, 0xa83a34, 0xc04a30, 0.4));
  }

  yield 'great plume and name';
  // ---- the lotus, on the long front over the doors
  {
    const p = PLUMES.lotus;
    const y = p.foot;
    // the canopy it grows from
    const fascia = (at: number): V => v3((at - 0.5) * 19, 0, 0.9 - 1.1 * Math.pow((at - 0.5) * 2, 4));
    neon.sheet(PAINT, 0x8a5a2a, 14, 1, (s, t) => fascia((s + 1) / 2).setY(5.4 + t * 3.1), () => 9.5, () => v3(0, 0, 1));
    neon.sheet(PAINT, 0x5a3a22, 14, 1, (s, t) => { const f = fascia((s + 1) / 2); return v3(f.x, 8.5, f.z + (-1.4 - f.z) * t); }, () => 9.5, () => v3(0, 1, 0));
    neon.sheet(PAINT, CREAM, 14, 1, (s, t) => { const f = fascia((s + 1) / 2); return v3(f.x, 5.4, f.z + (-1.4 - f.z) * t); }, () => 9.5, () => v3(0, -1, 0));
    for (const [h, color] of [[8.35, CYAN], [5.55, VIOLET]] as const) neon.pipe(LINE, color, 0.07, 20, (t) => fascia(t).setY(h).add(v3(0, 0, 0.06)));
    neon.pipe(BULBS, GOLD, 0.14, 20, (t) => fascia(t).setY(8.6));
    for (const s of [-1, 1]) {
      neon.feather(PINK, 1.7, curve(s * 1.4, y + 0.1, 0.1, s * 1.02, 8.3, s * -0.14), { rim: 0.12, steps: 10 });
      neon.feather(ORANGE, 1.5, curve(s * 1.7, y + 0.1, 0.35, s * 0.62, 6.6, s * -0.36), { rim: 0.12, steps: 10 });
      for (const [x0, lean, long, wide, curl] of [[1.7, 0.2, 6.6, 1.3, 0.3], [1.9, 0.5, 7, 1.4, -0.2], [2.1, 0.62, 7.2, 1.2, 0.3], [2.2, 0.86, 8, 1.3, -0.2], [2.3, 0.98, 7.8, 1, 0.25], [2.4, 1.2, 8, 0.9, -0.2]] as const)
        neon.feather(GOLD, wide, curve(s * x0, y + 0.1, -0.15, s * lean, long, s * curl), { kind: BULBS, steps: 8 });
    }
    heart(y, 6.3, 2.7, 1.5, -0.2, [ORANGE, ORANGE, PINK, PINK, ORANGE, ORANGE], 1.5, (i) => i === 2 || i === 4);
    const turn = stand(p);
    const [nx, nz] = world(p, turn, 0, 0.92);
    hang(b, placed(name(5.8, 2.1, 0.2, 0.05), nx, 6.95, nz, turn), letterFace(b, { color: 0xff7aa8, glow: 0xff5a96, night: 0.86, day: 0.3 }), b.res.material(new THREE.MeshStandardMaterial({ color: 0x7a1c40, roughness: 0.5 })));
  }

  yield 'lotus';
  // ---- the north point: red wings on a stepped urn, the framed board on its mast, the gold crest over it
  {
    const p = PLUMES.north;
    const y = p.foot;
    let h = y;
    for (const [r, tall] of [[0.55, 0.5], [0.95, 0.5], [1.4, 0.55], [1.95, 0.6], [2.5, 0.7]] as const) {
      neon.ring(PAINT, CREAM, r, r, h, h + tall, -0.2, 18);
      neon.ring(PAINT, 0xc9b88e, 0.05, r, h - 0.01, h, -0.2, 18);
      neon.pipe(BULBS, GOLD, 0.1, 18, (t) => v3(Math.sin((t - 0.5) * 5) * r, h + tall - 0.05, -0.2 + Math.cos((t - 0.5) * 5) * r));
      h += tall;
    }
    neon.ring(PAINT, CREAM, 2.5, 0.2, h, h + 0.02, -0.2, 18);
    for (const s of [-1, 1]) {
      for (const [y0, lean, long, wide, color, curl] of [[-0.9, 1.62, 10.5, 1.7, RED, -0.12], [-0.3, 1.42, 9.4, 1.8, RED, -0.05], [0, 1.16, 7.4, 1.6, ORANGE, 0.12]] as const)
        neon.feather(color, wide, curve(s * 0.9, h + y0, 1.1, s * lean, long, s * curl, 7), { rim: 0.13, steps: 12 });
      neon.feather(RED, 1.1, curve(s * 0.7, h, 0.9, s * 0.35, 4.6, s * 0.95), { rim: 0.1, steps: 10 });
      neon.feather(RED, 0.95, curve(s * 0.3, h, 1.1, s * 0.12, 5.4, s * 0.7), { rim: 0.1, steps: 10 });
    }
    // two boards in a V on a mast that stands on the roof behind the point
    const W = 9.6;
    const H = 6.2;
    const Y = 24.2;
    const V_TURN = 0.86;
    neon.pipe(PAINT, 0x6b6a70, 0.35, 1, (t) => v3(0, 16 + t * 14, -3.4), 8);
    for (const s of [-1, 1]) {
      // from the point of the V back along the board
      const along = (u: number, up: number, o: number): V => v3(s * (Math.cos(V_TURN) * u + Math.sin(V_TURN) * o), Y + up, -1.7 - Math.sin(V_TURN) * u + Math.cos(V_TURN) * o);
      const out = v3(s * Math.sin(V_TURN), 0, Math.cos(V_TURN));
      neon.sheet(PAINT, 0x3a1626, 1, 1, (a, t) => along(0.1 + ((a + 1) / 2) * (W + 0.8), (t - 0.5) * (H + 0.9), 0.06), () => W / 2, () => out);
      for (const up of [-1, 1]) neon.pipe(BULBS, GOLD, 0.16, 6, (t) => along(0.1 + t * (W + 0.8), up * (H / 2 + 0.45), 0.1));
      neon.pipe(BULBS, GOLD, 0.16, 4, (t) => along(W + 0.9, (t - 0.5) * (H + 0.9), 0.1));
      for (const u of [2.5, 7]) neon.pipe(PAINT, 0x6b6a70, 0.12, 1, (t) => along(u, -H / 2 + 0.5 - t * 3.6, -0.2), 4);
    }
    // the crest
    for (const [x0, lean, long, wide, curl] of [[0, 0, 6.4, 1.2, 0], [-0.5, -0.24, 6, 1.1, -0.3], [0.5, 0.24, 6, 1.1, 0.3], [-0.9, -0.55, 5.2, 1, -0.45], [0.9, 0.55, 5.2, 1, 0.45], [-1.2, -0.95, 4.2, 0.8, -0.3], [1.2, 0.95, 4.2, 0.8, 0.3]] as const)
      for (const f of [0, Math.PI]) neon.feather(GOLD, wide, curve(x0, Y + H / 2 - 0.1, f ? -1.6 : -1.4, lean, long, curl), { kind: BULBS, steps: 8, out: v3(0, 0, f ? -1 : 1) });
    const turn = stand(p);
    const board = led(b, {
      w: W,
      h: H,
      px: 24,
      hold: 8,
      ahead: 3,
      pages: [
        show({ bg: ['#ff5a96', '#8a1f6a'], head: ['Flamingo'], sub: 'LAS VEGAS', subColor: '#ffe0b0', font: FONT, move: 'flow', change: 'wipe' }),
        show({ bg: ['#0aa6c8', '#04506e'], head: ['GO POOL'], sub: 'DAYCLUB', subColor: '#ffd94a', move: 'water', change: 'push' }),
        show({ bg: ['#10285a', '#081430'], head: ['CATEGORY 10'], over: 'NOW OPEN ON THE CORNER', subColor: '#ffb050', move: 'rays', change: 'blinds' }),
      ],
    });
    for (const s of [-1, 1]) {
      const u = 0.5 + W / 2;
      const [x, z] = world(p, turn, s * (Math.cos(V_TURN) * u + Math.sin(V_TURN) * 0.14), -1.7 - Math.sin(V_TURN) * u + Math.cos(V_TURN) * 0.14);
      board.face(x, Y, z, turn + s * V_TURN);
    }
  }

  yield 'north plume';
  // ---- one mesh, one material
  const uniforms = { plumeClock: { value: 0 }, plumeNight: { value: 0.2 } };
  const m = b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }));
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 plume;\nvarying vec4 vPlume;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlume = plume;');
    sh.fragmentShader = carry(sh.fragmentShader)
      .replace('#include <common>', `#include <common>\n${HEAD}`)
      .replace('#include <color_fragment>', LIGHT)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += plumeGlow * plumeNight;');
  };
  m.customProgramCacheKey = () => 'flamingo-plumes';
  const g = b.res.geometry(neon.merged());
  g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'flamingo-plumes';
  const middle = new THREE.Vector3();
  let seen = 0;
  mesh.onBeforeRender = (_r, _s, camera) => {
    middle.copy(g.boundingSphere!.center).applyMatrix4(mesh.matrixWorld);
    const e = camera.matrixWorld.elements;
    if (Math.hypot(e[12] - middle.x, e[13] - middle.y, e[14] - middle.z) < NEAR_M) seen = SEEN_S;
  };
  b.every((dt, _t, night) => {
    uniforms.plumeNight.value = 0.22 + 0.68 * night;
    if (seen <= 0) return;
    seen -= dt;
    uniforms.plumeClock.value = (uniforms.plumeClock.value + dt) % TURN_S;
  });
  b.root.add(mesh);

  for (const [p, color, power, reach, h] of [[PLUMES.great, 0xff5a5a, 14, 50, 9], [PLUMES.lotus, 0xff5f9a, 9, 36, 7], [PLUMES.north, 0xff7050, 9, 36, 12]] as const)
    b.light(color, power, reach, p.x - origin.x + p.out[0] * 8, h, p.z - origin.z + p.out[1] * 8, 0.1);
}
