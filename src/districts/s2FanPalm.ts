// S2-D9: the Town Square street palm, a Washingtonia fan palm as the photos show it (S2/town-square-las-vegas/05 and town-square-park/01): a straight, pale, thick trunk, a skirt of dead
// straw-coloured fronds hanging under the crown, and a round crown of fan-shaped fronds with split, drooping tips. Pure geometry: no picture, no canvas, no random (a seed picks the lean,
// the turn of the crown and the frond count, the same way every time). Local coordinates, the foot of the trunk at the origin. About 230 vertices.
import * as THREE from 'three';

/** The 0..1 stream of a seed (the same generator the trees use). */
function stream(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export interface FanPalm {
  trunk: THREE.BufferGeometry;
  /** The live fronds (double-sided cloth, green). */
  fronds: THREE.BufferGeometry;
  /** The dead fronds hanging under the crown (double-sided, straw). */
  skirt: THREE.BufferGeometry;
  /** Where the crown sits: the height of the top of the trunk. */
  crownY: number;
}

/** Fronds in the crown, and the points of a frond's rim (one more than its fan triangles). */
export const FRONDS = 15;
export const RIM_POINTS = 13;

function build(pos: number[], idx: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A fan palm of total height `h` (m), 6 to 14. The trunk is 0.88 of it, the crown the rest. */
export function fanPalm(h: number, seed: number): FanPalm {
  const r = stream(seed + 5);
  const crownY = h * 0.88;
  // the trunk: a tapering ten-sided column with a slight lean, built as a stack of three rings so it is not a perfectly straight pipe
  const lean = (r() - 0.5) * 0.7;
  const leanZ = (r() - 0.5) * 0.7;
  const sides = 10;
  const rings: [number, number][] = [[0, 0.48], [crownY * 0.1, 0.36], [crownY * 0.55, 0.31], [crownY, 0.29]];
  const tp: number[] = [];
  const ti: number[] = [];
  for (const [y, rad] of rings) {
    const k = y / crownY;
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      tp.push(Math.cos(a) * rad + lean * k * k, y, Math.sin(a) * rad + leanZ * k * k);
    }
  }
  for (let ring = 0; ring + 1 < rings.length; ring++) {
    for (let s = 0; s < sides; s++) {
      const a = ring * sides + s;
      const b = ring * sides + ((s + 1) % sides);
      const c = a + sides;
      const d = b + sides;
      ti.push(a, c, b, b, c, d);
    }
  }
  const top = new THREE.Vector3(lean, crownY, leanZ);
  // the live fronds: each a fan from the end of its stalk, its rim jagged (the split leaflets) and drooping toward the tips
  const fp: number[] = [];
  const fi: number[] = [];
  const turn = r() * Math.PI * 2;
  for (let f = 0; f < FRONDS; f++) {
    const a = turn + (f / FRONDS) * Math.PI * 2 + (r() - 0.5) * 0.25;
    // the lower fronds hang, the upper ones stand: the elevation runs from -0.15 rad to 1.05 rad around the ring in an irregular order
    const elev = -0.12 + ((f * 7) % FRONDS) / FRONDS * 1.15 + (r() - 0.5) * 0.12;
    const hx = Math.cos(a);
    const hz = Math.sin(a);
    const fwd = new THREE.Vector3(hx * Math.cos(elev), Math.sin(elev), hz * Math.cos(elev));
    const side = new THREE.Vector3(-hz, 0, hx);
    const stalk = 0.8 + r() * 0.3;
    const hub = top.clone().addScaledVector(fwd, stalk);
    hub.y -= 0.12 * Math.max(0, -Math.sin(elev)) + 0.05;
    const R = 2.05 + r() * 0.45;
    const base = fp.length / 3;
    fp.push(hub.x, hub.y, hub.z);
    for (let k = 0; k < RIM_POINTS; k++) {
      const u = k / (RIM_POINTS - 1) - 0.5; // -0.5..0.5
      const ang = u * 2.3;
      const jag = k % 2 === 0 ? 1 : 0.88;
      const rad = R * jag;
      const droop = (0.2 + 1.9 * Math.abs(u) + (elev < 0.3 ? 0.9 : 0.35)) * R * 0.3;
      const p = hub.clone().addScaledVector(fwd, Math.cos(ang) * rad).addScaledVector(side, Math.sin(ang) * rad);
      p.y -= droop;
      fp.push(p.x, p.y, p.z);
    }
    for (let k = 0; k + 1 < RIM_POINTS; k++) fi.push(base, base + 1 + k, base + 2 + k);
  }
  // the skirt: dead fronds hanging from just under the crown, flaring a little
  const sp: number[] = [];
  const si: number[] = [];
  const DEAD = 12;
  for (let f = 0; f < DEAD; f++) {
    const a = (f / DEAD) * Math.PI * 2 + r() * 0.4;
    const len = 1.9 + r() * 1.3;
    const hx = Math.cos(a);
    const hz = Math.sin(a);
    const base = sp.length / 3;
    const w = 0.34;
    sp.push(top.x + hx * 0.3 - hz * w, top.y - 0.05, top.z + hz * 0.3 + hx * w);
    sp.push(top.x + hx * 0.3 + hz * w, top.y - 0.05, top.z + hz * 0.3 - hx * w);
    sp.push(top.x + hx * 0.78, top.y - len, top.z + hz * 0.78);
    si.push(base, base + 1, base + 2);
  }
  return { trunk: build(tp, ti), fronds: build(fp, fi), skirt: build(sp, si), crownY };
}
