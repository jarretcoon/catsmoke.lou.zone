// The Las Vegas Boulevard Gateway Arches by the Strat (`?district=heroGateway`): two ribbons 80 feet high that cross over the road, dark by day and studded
// with bulbs that change colour together at night, and the city's sign hung where they cross. Light enough to be wanted from a good way off.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ALONG, ARCHES, ORIGIN, SIGN, THICK, halfWidth, onArch } from './heroGatewayPlan.ts';
import { Beams, mesh, std } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { clearing } from './laneClear.ts';
import { SANS, SCRIPT, Sheet, type } from './placeKit.ts';

const ID = 'hero-gateway';
/** Seen from this far up and down the Boulevard. */
const SEEN_FROM = 700;
const STEPS = 40;
/** Metres of ribbon to one repeat of the bulb picture. */
const TILE = 1.6;

/** Bulbs across the ribbon: small ones in rows, the big ones on both edges. `lit` paints only the light. */
function bulbs(g: Ctx, w: number, h: number, lit: boolean): void {
  g.fillStyle = lit ? '#000000' : '#23264a';
  g.fillRect(0, 0, w, h);
  const dot = (x: number, y: number, r: number) => {
    const f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, '#ffffff');
    f.addColorStop(0.6, lit ? '#e8e8e8' : '#c9ccd8');
    f.addColorStop(1, lit ? '#000000' : '#5a5f80');
    g.fillStyle = f;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  for (let r = 0; r < 4; r++) {
    for (let c = 1; c < 9; c++) dot((c + (r % 2 ? 0.25 : -0.25)) * (w / 9), (r + 0.5) * (h / 4), w * 0.017);
    for (const x of [0.026, 0.974]) dot(x * w, (r + 0.5) * (h / 4), w * 0.026);
  }
}

function* ribbons(b: DistrictBuilder): Generator<string, void, void> {
  const picture = (lit: boolean): THREE.Texture => {
    const c = b.res.canvas(256, 128);
    bulbs(c.getContext('2d') as Ctx, 256, 128, lit);
    const t = b.res.texture(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  const skin = std(b, { map: picture(false), emissiveMap: picture(true), emissive: 0xffffff, roughness: 0.5, metalness: 0.2 });
  b.nightGlow(skin, 0.12, 2.1);

  const pos: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i < ARCHES.length; i++) {
    const [a, c] = ARCHES[i];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const side = new THREE.Vector3(-(c[1] - a[1]) / len, 0, (c[0] - a[0]) / len);
    let run = 0;
    let last: { c: THREE.Vector3[]; v: number } | null = null;
    let before: THREE.Vector3 | null = null;
    for (let k = 0; k <= STEPS; k++) {
      // closer together at the feet, where the ribbon is steepest, than at the top
      const t = 0.5 - 0.5 * Math.cos((k / STEPS) * Math.PI) * 0.35 - 0.65 * (0.5 - k / STEPS);
      const p = new THREE.Vector3(...onArch(i, t));
      const e = 1e-3;
      const tangent = new THREE.Vector3(...onArch(i, Math.min(1, t + e))).sub(new THREE.Vector3(...onArch(i, Math.max(0, t - e)))).normalize();
      const up = side.clone().cross(tangent).normalize();
      if (up.y < 0) up.negate();
      p.x -= ORIGIN.x;
      p.z -= ORIGIN.z;
      if (before) run += p.distanceTo(before);
      before = p.clone();
      const w = halfWidth(t);
      const corner = (s: number, u: number) => p.clone().addScaledVector(side, s * w).addScaledVector(up, (u * THICK) / 2);
      const now = { c: [corner(-1, 1), corner(1, 1), corner(1, -1), corner(-1, -1)], v: run / TILE };
      if (last) {
        for (let q = 0; q < 4; q++) {
          const n = (q + 1) % 4;
          // top and bottom show the whole row of bulbs, the two edges only the big ones
          const [u0, u1] = q % 2 ? [0, 0.052] : [0, 1];
          for (const [v, u, tv] of [
            [last.c[q], u0, last.v], [last.c[n], u1, last.v], [now.c[n], u1, now.v],
            [last.c[q], u0, last.v], [now.c[n], u1, now.v], [now.c[q], u0, now.v],
          ] as const) {
            pos.push(v.x, v.y, v.z);
            uv.push(u, tv);
          }
        }
      }
      last = now;
    }
    yield 'arch';
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  // the faces must look outwards whichever way the ribbon was walked
  g.computeVertexNormals();
  const n = g.getAttribute('normal');
  const first = new THREE.Vector3(pos[0], pos[1], pos[2]).sub(new THREE.Vector3(...onArch(0, 0)).sub(new THREE.Vector3(ORIGIN.x, 0, ORIGIN.z)));
  if (first.dot(new THREE.Vector3(n.getX(0), n.getY(0), n.getZ(0))) < 0) {
    for (let k = 0; k < pos.length; k += 9) for (let j = 0; j < 3; j++) [pos[k + j], pos[k + 6 + j]] = [pos[k + 6 + j], pos[k + j]];
    for (let k = 0; k < uv.length; k += 6) for (let j = 0; j < 2; j++) [uv[k + j], uv[k + 4 + j]] = [uv[k + 4 + j], uv[k + j]];
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
  }
  mesh(b, g, skin).castShadow = true;

  // pink, violet, blue, white, gold and round again, a colour every twenty seconds or so
  const show = [0xff3fa4, 0x9a4dff, 0x3f7bff, 0xfff2dc, 0xffb63a].map((c) => new THREE.Color(c));
  b.every((_dt, t) => {
    const at = (t / 20) % show.length;
    const k = Math.floor(at);
    skin.emissive.copy(show[k]).lerp(show[(k + 1) % show.length], THREE.MathUtils.smoothstep(at - k, 0.75, 1));
  });
}

function* sign(b: DistrictBuilder): Generator<string, void, void> {
  const steel = std(b, { color: 0x6d7078, roughness: 0.4, metalness: 0.6 });
  const pale = std(b, { color: 0xb7b2a8, roughness: 0.9 });
  // feet: a stone block under each, turned with its arch and solid
  for (const pair of ARCHES) {
    const turn = -Math.atan2(pair[1][1] - pair[0][1], pair[1][0] - pair[0][0]);
    for (const [x, z] of pair) {
      const [px, pz] = [x - ORIGIN.x, z - ORIGIN.z];
      const m = mesh(b, new THREE.BoxGeometry(1.7, 1.1, 4.1), pale, px, 0.5, pz);
      m.rotation.y = turn;
      m.castShadow = true;
      b.collider(px - 1.5, px + 1.5, pz - 1.5, pz + 1.5, 0, 6, true);
    }
  }
  yield 'feet';

  const along = new THREE.Vector3(ALONG.x, 0, ALONG.z).normalize();
  const across = new THREE.Vector3(-along.z, 0, along.x);
  const { y, w, h } = SIGN;
  /** `u` across the road, `v` up from the sign's middle, `out` towards the north. */
  const p = (u: number, v: number, out: number) => new THREE.Vector3(0, y + v, 0).addScaledVector(across, u).addScaledVector(along, out);
  const outline: [number, number][] = [[-w / 2, -h * 0.06], [-w * 0.34, h * 0.36], [0, h / 2], [w * 0.36, h * 0.34], [w / 2, h * 0.08], [w * 0.36, -h * 0.34], [0, -h / 2], [-w * 0.34, -h * 0.36]];
  const D = 0.35;
  const pos: number[] = [];
  const tri = (...v: THREE.Vector3[]) => v.forEach((q) => pos.push(q.x, q.y, q.z));
  outline.forEach(([u, v], i) => {
    const [u2, v2] = outline[(i + 1) % outline.length];
    tri(p(u, v, D), p(u2, v2, D), p(u2, v2, -D), p(u, v, D), p(u2, v2, -D), p(u, v, -D));
  });
  const rim = new THREE.BufferGeometry();
  rim.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  rim.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  rim.computeVertexNormals();
  mesh(b, rim, std(b, { color: 0x8a6f9a, roughness: 0.4, metalness: 0.4, side: THREE.DoubleSide }));

  // the two faces are cut from one sheet: who comes from the south reads the city's name, who leaves is thanked
  const sheet = new Sheet(b, 1024, false);
  const face = (leaving: boolean) => (g: Ctx, W: number, H: number) => {
    const at = ([u, v]: [number, number]): [number, number] => [W / 2 + (u / w) * W, H / 2 - (v / h) * H];
    const shape = outline.map(([u, v]) => at([leaving ? -u : u, v]));
    g.clearRect(0, 0, W, H);
    g.beginPath();
    shape.forEach(([x, yy], i) => (i ? g.lineTo(x, yy) : g.moveTo(x, yy)));
    g.closePath();
    g.fillStyle = '#4a4656';
    g.fill();
    g.lineWidth = 9;
    g.strokeStyle = '#ffc4ee';
    g.stroke();
    type(g, leaving ? 'THE CITY OF' : 'CITY OF', W / 2, H * 0.22, W * 0.34, H * 0.12, { font: SANS });
    type(g, 'Las Vegas', W / 2, H * 0.51, W * 0.74, H * 0.4, { font: SCRIPT, color: '#ff6f9f', edge: '#5a1030', edgeW: 0.06 });
    if (leaving) type(g, 'THANKS YOU', W / 2, H * 0.8, W * 0.36, H * 0.13, { font: SANS });
  };
  for (const leaving of [false, true]) {
    const s = leaving ? 1 : -1;
    const out = s * (D + 0.02);
    const cell = sheet.cell(1000, Math.round((1000 * h) / w), face(leaving));
    // the reader stands on the side it faces: his left is the other way round on the two
    const l = leaving ? w / 2 : -w / 2;
    const v3 = (q: THREE.Vector3) => [q.x, q.y, q.z] as const;
    sheet.quad(cell, v3(p(l, h / 2, out)), v3(p(-l, h / 2, out)), v3(p(-l, -h / 2, out)), v3(p(l, -h / 2, out)));
  }
  yield* sheet.build(0.35, 1.15, { alphaTest: 0.5, roughness: 0.5 });

  // the pole to where the arches cross, and the cables that hold it still
  const steelwork = new Beams();
  steelwork.add(p(0, h / 2, 0), new THREE.Vector3(0, 24, 0), 0.22);
  for (let i = 0; i < 2; i++) {
    for (const t of [0.2, 0.8]) {
      const [x, yy, z] = onArch(i, t);
      const end = new THREE.Vector3(x - ORIGIN.x, yy - 0.2, z - ORIGIN.z);
      const u = Math.sign(end.dot(across)) * (w / 2);
      steelwork.add(p(u, 0, 0), end, 0.05);
      steelwork.add(p(u * 0.7, h * 0.3, 0), end, 0.05);
    }
  }
  steelwork.build(b, steel);
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  if (registry.has(ID)) return [ID];
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  const { x, z } = ORIGIN;
  await ensureTerrain({ minX: x - 30, minZ: z - 30, maxX: x + 30, maxZ: z + 30 });
  registry.add({
    id: ID,
    bounds: { minX: x - SEEN_FROM, maxX: x + SEEN_FROM, minZ: z - SEEN_FROM, maxZ: z + SEEN_FROM },
    origin: { x, z },
    version: 1,
    estimate: { vertices: 2500, geometryMB: 0.1, canvasMB: 5 },
    *build(b) {
      yield* ribbons(b);
      yield* sign(b);
    },
  });
  return [ID];
}
