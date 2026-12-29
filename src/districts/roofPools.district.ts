// The pool gardens on the resorts' roofs, for whoever looks down from the Eiffel Tower, the High Roller, the Strat or a landing plane: pale paving, water a hand
// below its rim, loungers with their feet to it, parasols, cabanas, hedges and trees. Where each one is and what stands on it: roofPoolsPlan.ts.
// Nobody walks up here, so nothing is solid; the rooms underneath are walked in, and the map's own water for these pools lies down there, out of sight.
import * as THREE from 'three';
import { soft } from './leafBlob.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { driftWater, waterMaterial } from '../world/poolWater.ts';
import { Foliage, foliageMaterial } from './foliage.ts';
import { Glow, lit, picture, std } from './heroParisKit.ts';
import { hash, Soup } from './roofPoolKit.ts';
import { ROOF_DECKS, inside, offset, signedArea, toEdge } from './roofPoolsPlan.ts';
import type { At, Courts, House, Look, Pt, Ring, RoofDeck, Round } from './roofPoolsPlan.ts';

/** How high the paving lies over the roof, so that the pools have a depth. */
const RAISED = 0.6;
const WHITE = 0xf4f1ea;
const TEAK = 0x8a6440;
const EARTH = 0x6d5a40;
const LAWN = 0x6f9440;
const BRONZE = 0x6fa695;
const WARM = new THREE.Color(0xffd29a);
const LAMP = new THREE.Color(0xf2f6ff);

/** The meshes of a deck. */
interface Parts {
  y: number;
  look: Look;
  /** Paving and walls, with the slabs' picture; hedges and lawns, with a picture of leaves; everything else that is solid; cloth, lit from under it at night. */
  stone: Soup;
  green: Soup;
  plain: Soup;
  cloth: Soup;
  leaves: Foliage;
  glow: Glow;
}

function lounger(p: Parts, x: number, z: number, yaw: number, cloth: number): void {
  p.plain.at(x, p.y, z, yaw, () => {
    p.plain.slab(0, 0.1, 0.22, 0.7, 0.26, 1.46, cloth, WHITE);
    p.plain.at(0, 0.3, -0.5, 0, () => {
      // the back stands up at the end away from the water
      const [w, t, s] = [0.34, 0.52, -0.62];
      p.plain.face([[-w, 0.06, 0], [w, 0.06, 0], [w, t, s], [-w, t, s]], cloth, 1, undefined, true);
    });
  });
}

function parasol(p: Parts, x: number, z: number, colors: readonly number[], r = 1.55, y = p.y): void {
  p.plain.drum(x, y, z, 0.04, 0.04, 2.3, 4, 0xc9ccd0);
  p.cloth.tent(x, y + 2.2, z, r, 0.6, 8, colors, 0.16, x);
}

function cabana(p: Parts, [x, z, yaw]: At, cloth: number): void {
  p.cloth.at(x, p.y, z, yaw, () => {
    p.cloth.tent(0, 2.5, 0, 2.75, 1.15, 4, [cloth], 0.4, Math.PI / 4);
    // its back and the drawn curtains
    p.cloth.face([[-1.85, 0, -1.8], [1.85, 0, -1.8], [1.85, 2.4, -1.8], [-1.85, 2.4, -1.8]], cloth, 0.8);
    p.cloth.face([[1.85, 0, -1.85], [-1.85, 0, -1.85], [-1.85, 2.4, -1.85], [1.85, 2.4, -1.85]], cloth, 0.9);
    for (const s of [-1, 1]) for (const e of [-1, 1]) p.cloth.box(s * 1.8, 0, e * 1.7, 0.16, 2.4, e < 0 ? 0.5 : 0.24, cloth);
  });
  p.plain.at(x, p.y, z, yaw, () => {
    p.plain.box(0, 0, -0.5, 3, 0.45, 1.9, TEAK, p.look.beds[0]);
  });
  p.glow.point(x, p.y + 2.2, z, WARM);
}

/** A big bed under a hood of striped cloth. */
function daybed(p: Parts, [x, z, yaw]: At): void {
  const [a, b] = [p.look.beds[0], WHITE];
  p.plain.at(x, p.y, z, yaw, () => p.plain.box(0, 0, 0, 2.6, 0.5, 2.1, WHITE, a));
  p.cloth.at(x, p.y, z, yaw, () => {
    const n = 7;
    for (let i = 0; i < n; i++) {
      const [u0, u1] = [-1.35 + (2.7 * i) / n, -1.35 + (2.7 * (i + 1)) / n];
      const c = i % 2 ? b : a;
      p.cloth.face([[u0, 1.95, 0.55], [u1, 1.95, 0.55], [u1, 2.1, -1.1], [u0, 2.1, -1.1]], c);
      p.cloth.face([[u0, 1.55, 0.55], [u1, 1.55, 0.55], [u1, 1.95, 0.55], [u0, 1.95, 0.55]], c, 0.9);
      p.cloth.face([[u1, 0.4, -1.1], [u0, 0.4, -1.1], [u0, 2.1, -1.1], [u1, 2.1, -1.1]], c, 0.85);
    }
  });
}

function urn(p: Parts, [x, z]: Pt): void {
  p.plain.at(x, p.y, z, 0, () => {
    p.plain.box(0, 0, 0, 2.1, 0.35, 2.1, WHITE);
    p.plain.box(0, 0.35, 0, 1.5, 1.35, 1.5, WHITE);
    p.plain.box(0, 1.7, 0, 1.8, 0.16, 1.8, WHITE);
    p.plain.drum(0, 1.86, 0, 0.42, 0.24, 0.3, 8, WHITE);
    p.plain.drum(0, 2.16, 0, 0.26, 0.78, 0.85, 10, WHITE);
    p.plain.drum(0, 3.01, 0, 0.86, 0.86, 0.12, 10, WHITE, EARTH);
  });
  p.green.ball(x, p.y + 3.2, z, 0.7, p.look.hedge, 1.2, 7, 3, 0.3);
  p.glow.point(x, p.y + 0.5, z, WARM);
}

/** A walk-through arch of green bronze with roses on it. */
function arch(p: Parts, [x, z, yaw]: At): void {
  p.plain.at(x, p.y, z, yaw, () => {
    const [half, spring, n] = [2, 2.3, 8];
    for (const e of [-0.45, 0.45]) {
      for (const s of [-1, 1]) p.plain.box(s * half, 0, e, 0.13, spring, 0.13, BRONZE);
      for (let i = 0; i < n; i++) {
        const at = (k: number, r: number): [number, number] => [Math.cos((k / n) * Math.PI) * r, spring + Math.sin((k / n) * Math.PI) * r];
        const [a, b, c, d] = [at(i, half + 0.1), at(i + 1, half + 0.1), at(i + 1, half - 0.08), at(i, half - 0.08)];
        p.plain.face([[d[0], d[1], e + 0.05], [a[0], a[1], e + 0.05], [b[0], b[1], e + 0.05], [c[0], c[1], e + 0.05]], BRONZE);
        p.plain.face([[c[0], c[1], e - 0.05], [b[0], b[1], e - 0.05], [a[0], a[1], e - 0.05], [d[0], d[1], e - 0.05]], BRONZE);
        if (e > 0) p.plain.face([[a[0], a[1], 0.5], [a[0], a[1], -0.5], [b[0], b[1], -0.5], [b[0], b[1], 0.5]], BRONZE);
      }
    }
  });
  for (const s of [-1, 1]) p.green.ball(x + Math.cos(yaw) * s * 2.1, p.y + 0.9, z - Math.sin(yaw) * s * 2.1, 0.75, p.look.hedge, 1.9, 7, 4, 0.35, 1.5);
}

function tub(p: Parts, [x, z]: Pt): void {
  const h = 1.7 + hash(x, z) * 0.5;
  p.stone.at(x, p.y, z, 0, () => p.stone.box(0, 0, 0, 2.1, 0.75, 2.1, p.look.stone, EARTH));
  p.green.ball(x, p.y + 0.75, z, 0.85, p.look.hedge, 1, 7, 2, 0.3, 0.6);
  p.plain.drum(x, p.y + 0.7, z, 0.1, 0.07, h, 4, 0x6b5238);
  p.green.ball(x, p.y + 0.9 + h, z, 1.35, p.look.hedge, 1.75, 8, 5, 0.32, 1.05);
}

function house(p: Parts, q: House, base: number): void {
  const top = base + q.h;
  p.stone.wall(q.ring, base, top + (q.kind === 'flat' ? 0.45 : 0), q.wall, true, 0.85);
  if (q.kind === 'flat') {
    p.stone.wall(offset(q.ring, -0.4), top, top + 0.45, q.wall, false);
    p.stone.band(q.ring, 0, -0.4, top + 0.45, q.rim ?? WHITE);
    p.stone.flat(offset(q.ring, -0.4), top, q.roof);
  } else {
    const eave = offset(q.ring, 0.7);
    const ridge = offset(q.ring, -Math.min(4.2, Math.sqrt(Math.abs(signedArea(q.ring))) / 4));
    const turned = signedArea(q.ring) < 0;
    for (let i = 0; i < eave.length; i++) {
      const j = (i + 1) % eave.length;
      const f: [number, number, number][] = [[eave[i][0], top - 0.1, eave[i][1]], [ridge[i][0], top + 2, ridge[i][1]], [ridge[j][0], top + 2, ridge[j][1]], [eave[j][0], top - 0.1, eave[j][1]]];
      p.plain.face(turned ? f.reverse() : f, q.roof, 0.95 + (i % 2) * 0.08);
    }
    p.stone.flat(ridge, top + 2.02, 0xcfc4b0);
  }
  if (!q.bays) return;
  // dark openings between the posts, all along every wall
  const s = signedArea(q.ring) > 0 ? 1 : -1;
  q.ring.forEach(([ax, az], i) => {
    const [bx, bz] = q.ring[(i + 1) % q.ring.length];
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.floor(len / 3.6);
    p.cloth.at(ax, base, az, Math.atan2(s * (bz - az), -s * (bx - ax)), () => {
      for (let k = 0; k < n; k++) {
        const m = -s * (len * (k + 0.5)) / n;
        p.cloth.face([[m - 1.25, 0.1, 0.05], [m + 1.25, 0.1, 0.05], [m + 1.25, q.h - 0.9, 0.05], [m - 1.25, q.h - 0.9, 0.05]], 0x4a4038);
      }
    });
  });
}

function round(p: Parts, q: Round): void {
  const top = p.y + q.h;
  if (q.posts) {
    for (let i = 0; i < 8; i++) p.plain.drum(q.x + Math.cos((i / 8) * 6.283) * q.r * 0.86, p.y, q.z + Math.sin((i / 8) * 6.283) * q.r * 0.86, 0.22, 0.18, q.h, 6, WHITE);
    p.plain.drum(q.x, top - 0.5, q.z, q.r, q.r, 0.5, 20, WHITE, 0x8a8276);
    p.plain.drum(q.x, p.y, q.z, q.r * 0.5, q.r * 0.5, 1.1, 12, TEAK, 0xe4d8c0);
    p.glow.point(q.x, top - 0.7, q.z, WARM);
  } else p.stone.drum(q.x, p.y, q.z, q.r, q.r, q.h, 24, p.look.stone, p.look.stone);
  if (q.kind === 'tent') p.plain.tent(q.x, top, q.z, q.r * 1.12, q.r * 0.72, 12, [q.color, tone(q.color, 0.86)], 0.35);
  else p.plain.ball(q.x, top, q.z, q.r * 0.96, q.color, 1, 20, 5, 0, 0.5);
}

/** What one court covers with its lines, in metres (20 by 44 feet). */
const COURT = { w: 6.1, l: 13.41, kitchen: 2.13 };
const courtRing = ([x, z, yaw]: At): Ring => {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + (i * COURT.w * c) / 2 + (j * COURT.l * s) / 2, z - (i * COURT.w * s) / 2 + (j * COURT.l * c) / 2] as const);
};
/** The painted ground with the courts let into it, their lines and nets, the fence of thin rails and the lamps over it all. */
function courts(p: Parts, q: Courts): void {
  p.plain.flat(q.ground, p.y, q.color, q.at.map(courtRing));
  for (const at of q.at) {
    p.plain.flat(courtRing(at), p.y, q.play);
    p.plain.at(at[0], p.y, at[1], at[2], () => {
      const stripe = (x: number, z: number, w: number, d: number): void => p.plain.face([[x - w / 2, 0.05, z + d / 2], [x + w / 2, 0.05, z + d / 2], [x + w / 2, 0.05, z - d / 2], [x - w / 2, 0.05, z - d / 2]], WHITE);
      for (const s of [-1, 1]) {
        stripe((s * COURT.w) / 2, 0, 0.09, COURT.l);
        stripe(0, (s * COURT.l) / 2, COURT.w, 0.09);
        stripe(0, s * COURT.kitchen, COURT.w, 0.09);
        stripe(0, (s * (COURT.l / 2 + COURT.kitchen)) / 2, 0.09, COURT.l / 2 - COURT.kitchen);
        p.plain.box(s * (COURT.w / 2 + 0.3), 0, 0, 0.09, 0.95, 0.09, 0x2a2d30);
      }
      p.plain.face([[-COURT.w / 2 - 0.3, 0.08, 0], [COURT.w / 2 + 0.3, 0.08, 0], [COURT.w / 2 + 0.3, 0.84, 0], [-COURT.w / 2 - 0.3, 0.84, 0]], 0x33383d, 1, undefined, true);
      p.plain.face([[-COURT.w / 2 - 0.3, 0.84, 0], [COURT.w / 2 + 0.3, 0.84, 0], [COURT.w / 2 + 0.3, 0.93, 0], [-COURT.w / 2 - 0.3, 0.93, 0]], WHITE, 1, undefined, true);
    });
  }
  const STEEL = 0xd5d8da;
  for (const [a, c] of q.fence) {
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const n = Math.round(l / 3);
    p.plain.at(a[0], p.y, a[1], Math.atan2(c[0] - a[0], c[1] - a[1]), () => {
      for (let i = 0; i <= n; i++) p.plain.box(0, 0, (i * l) / n, 0.07, 3, 0.07, STEEL);
      for (const y of [0.1, 1.5, 2.95]) p.plain.box(0, y, l / 2, 0.05, 0.05, l, STEEL);
    });
  }
  for (const [x, z] of q.masts) {
    p.plain.drum(x, p.y, z, 0.11, 0.08, 7.4, 5, STEEL);
    p.plain.box(x, p.y + 7.4, z, 1.5, 0.16, 0.5, 0xe9ebec);
    for (const s of [-0.5, 0.5]) p.glow.point(x + s, p.y + 7.35, z, LAMP);
  }
}

/** A cloth stretched flat between posts, in lanes that sag a little. */
function sail(p: Parts, ring: Ring, h: number): void {
  const [a, c, d, e] = ring;
  const at = (u: number, v: number): Pt => [0, 1].map((k) => (a[k] * (1 - u) + c[k] * u) * (1 - v) + (e[k] * (1 - u) + d[k] * u) * v) as unknown as Pt;
  const n = 8;
  for (let i = 0; i < n; i++) {
    const [v0, vm, v1] = [i / n, (i + 0.5) / n, (i + 1) / n];
    const top = (v: number, y: number): [[number, number, number], [number, number, number]] => [[at(0, v)[0], p.y + h + y, at(0, v)[1]], [at(1, v)[0], p.y + h + y, at(1, v)[1]]];
    for (const [f, g, y0, y1] of [[v0, vm, 0, -0.22], [vm, v1, -0.22, 0]] as const) {
      const [[l0, r0], [l1, r1]] = [top(f, y0), top(g, y1)];
      p.cloth.face([l1, r1, r0, l0], WHITE, y0 ? [0.9, 0.9, 1, 1] : [1, 1, 0.9, 0.9]);
    }
  }
  for (const [x, z] of ring) p.plain.box(x, p.y, z, 0.2, h + 0.1, 0.2, 0xdfe2e3);
  for (const v of [0.25, 0.75]) p.glow.point(at(0.5, v)[0], p.y + h - 0.5, at(0.5, v)[1], WARM);
}

/** The food truck that is parked up here for good. */
function truck(p: Parts, [x, z, yaw]: At): void {
  p.plain.at(x, p.y, z, yaw, () => {
    p.plain.box(0.5, 0.5, 0, 5.4, 2.4, 2.2, 0xb4262c, WHITE);
    p.plain.box(-3, 0.5, 0, 1.6, 1.7, 2.1, 0xb4262c, WHITE);
    p.plain.box(-3.15, 1.35, 0, 1.4, 0.62, 2.14, 0x27323a);
    for (const e of [-2.9, 1.9]) for (const s of [-0.95, 0.95]) p.plain.box(e, 0, s, 0.85, 0.85, 0.3, 0x1c1d1f);
    p.plain.box(0.7, 1.5, 1.02, 3, 1, 0.2, 0x3a2a20);
    p.plain.box(0.7, 1.4, 1.3, 3.1, 0.08, 0.5, 0xe5e2da);
  });
  p.cloth.at(x, p.y, z, yaw, () => {
    for (let i = 0; i < 6; i++) p.cloth.face([[-0.9 + i * 0.53, 2.35, 2.3], [-0.37 + i * 0.53, 2.35, 2.3], [-0.37 + i * 0.53, 2.75, 1.12], [-0.9 + i * 0.53, 2.75, 1.12]], i % 2 ? WHITE : 0xb4262c);
  });
  p.glow.point(x + Math.sin(yaw) * 1.4, p.y + 2.2, z + Math.cos(yaw) * 1.4, WARM);
}

const tone = (c: number, k: number): number => [16, 8, 0].reduce((s, b) => s + (Math.min(255, Math.round(((c >> b) & 255) * k)) << b), 0);

/** The slabs: four by four in the picture, each a shade of its own, with their joints. */
const slabs = (b: DistrictBuilder): THREE.CanvasTexture => picture(b, 256, 256, (g) => {
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const v = 226 + Math.round(hash(i + 3, j * 5 + 1) * 26);
    g.fillStyle = `rgb(${v},${v - 2},${v - 6})`;
    g.fillRect(i * 32, j * 32, 32, 32);
    g.fillStyle = 'rgba(92,80,62,0.42)';
    g.fillRect(i * 32, j * 32, 32, 1.4);
    g.fillRect(i * 32, j * 32, 1.4, 32);
  }
});
/** Leaves and shade, near white, for the colour under it to show. */
const foliagePicture = (b: DistrictBuilder): THREE.CanvasTexture => picture(b, 128, 128, (g) => {
  g.fillStyle = '#b4baa6';
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 620; i++) {
    const v = 150 + Math.round(hash(i, 1) * 105);
    g.fillStyle = `rgb(${v - 6},${v},${v - 26})`;
    const [x, y, r] = [hash(i, 2) * 128, hash(i, 3) * 128, 2 + hash(i, 4) * 3];
    for (const dx of [0, -128, 128]) for (const dy of [0, -128, 128]) {
      g.beginPath();
      g.ellipse(x + dx, y + dy, r, r * 0.55, hash(i, 5) * 3.14, 0, 6.283);
      g.fill();
    }
  }
});

function* build(b: DistrictBuilder, d: RoofDeck): Generator<string> {
  const { look } = d;
  const local = (r: Ring): Pt[] => r.map(([x, z]) => [x - b.frame.x, z - b.frame.z]);
  const X = (x: number) => x - b.frame.x;
  const Z = (z: number) => z - b.frame.z;
  const place = ([x, z, yaw]: At): At => [X(x), Z(z), yaw];
  const roof = d.roof;
  const y = roof + RAISED;
  const p: Parts = { y, look, stone: new Soup(8), green: new Soup(2.4), plain: new Soup(), cloth: new Soup(), leaves: new Foliage(), glow: new Glow() };
  const water = new Soup(5);

  // the paving, its edge, and the pools in it
  const outline = local(d.outline);
  const pools = d.water.map((w) => local(w.ring));
  const played = d.courts && { ...d.courts, ground: local(d.courts.ground), at: d.courts.at.map(place), fence: d.courts.fence.map(([a, c]) => local([a, c]) as [Pt, Pt]), masts: local(d.courts.masts) };
  p.stone.flat(outline, y, look.paving, played ? [...pools, played.ground] : pools);
  p.stone.wall(outline, roof, y + 0.45, look.stone, true, 0.7);
  p.stone.wall(offset(outline, -0.45), y, y + 0.45, look.stone, false);
  p.stone.band(outline, 0, -0.45, y + 0.45, look.coping);
  for (const ring of pools) {
    if (look.band) p.stone.band(ring, look.band[0], look.band[1], y + 0.05, look.band[2]);
    p.stone.band(ring, 0, 0.75, y + 0.14, look.coping);
    p.stone.wall(offset(ring, 0.75), y, y + 0.14, look.coping, true);
    p.stone.wall(ring, y - 0.2, y + 0.14, tone(look.water, 0.75), false);
    water.flat(ring, y - 0.06, look.water);
    for (const [inset, wide, color] of look.tiles ?? []) water.band(ring, -inset, -inset - wide, y - 0.03, color);
  }
  for (const [a, c, w] of d.lines ?? []) {
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    p.stone.at(X(a[0]), y + 0.05, Z(a[1]), Math.atan2(c[0] - a[0], c[1] - a[1]), () => p.stone.face([[-w / 2, 0, l], [w / 2, 0, l], [w / 2, 0, 0], [-w / 2, 0, 0]], look.band?.[2] ?? look.stone));
  }
  for (const [x, z, r] of d.spots ?? []) p.stone.drum(X(x), y, Z(z), r, r, 0.05, 18, 0xb5573c, 0xb5573c);
  yield 'paving';
  if (played) courts(p, played);
  for (const [ring, h] of d.sails ?? []) sail(p, local(ring), h);
  if (d.truck) truck(p, place(d.truck));

  // what grows
  for (const r of d.lawns ?? []) p.green.flat(local(r), y + 0.1, LAWN);
  for (const r of d.groves ?? []) {
    const g = local(r);
    p.green.flat(offset(g, -0.25), y + 0.4, 0x55703a);
    p.stone.wall(g, y, y + 0.45, look.stone, true);
    p.stone.band(g, 0, -0.25, y + 0.45, look.coping);
    // bushes under the trees, close enough to hide the ground
    const [x0, z0] = [Math.min(...g.map((q) => q[0])), Math.min(...g.map((q) => q[1]))];
    const [x1, z1] = [Math.max(...g.map((q) => q[0])), Math.max(...g.map((q) => q[1]))];
    for (let gx = x0 + 1; gx < x1; gx += 4.5) for (let gz = z0 + 1; gz < z1; gz += 4.5) {
      const [bx, bz] = [gx + (hash(gx, gz) - 0.5) * 2.8, gz + (hash(gz, gx) - 0.5) * 2.8];
      if (!inside(g, bx, bz) || toEdge(g, bx, bz) < 0.9) continue;
      const r = 1.5 + hash(bx, bz) * 1.1;
      p.green.ball(bx, y + 0.35, bz, r, tone(look.hedge, 0.8 + hash(bz, bx) * 0.45), 1.05, 7, 2, 0.32, 0.72);
    }
  }
  if (d.edge === 'hedge') {
    const e = offset(outline, -1);
    e.forEach((a, i) => p.green.hedge(a, e[(i + 1) % e.length], y, 0.9, 1.3, look.hedge));
  }
  for (const [a, c, w, h] of d.hedges ?? []) p.green.hedge([X(a[0]), Z(a[1])], [X(c[0]), Z(c[1])], y, w, h, look.hedge);
  for (const [x, z, h] of d.trees ?? []) p.leaves.broadleaf(X(x), y + 0.2, Z(z), h, x * 3 + z);
  for (const [x, z, h] of d.palms ?? []) {
    if (d.palmPot === 'round') p.stone.drum(X(x), y, Z(z), 1.5, 1.6, 0.6, 10, look.stone, EARTH);
    else p.stone.box(X(x), y, Z(z), 2.2, 0.6, 2.2, look.stone, EARTH);
    p.green.ball(X(x), y + 0.5, Z(z), 1.15, look.hedge, 1, 7, 2, 0.4, 0.55);
    p.leaves.palm(X(x), y + 0.5, Z(z), h, x + z * 3);
    p.glow.point(X(x), y + 1.2, Z(z), WARM);
  }
  for (const [x, z] of d.tubs ?? []) tub(p, [X(x), Z(z)]);
  for (const [x, z] of d.cones ?? []) p.green.drum(X(x), y, Z(z), 0.95, 0.06, 2.9, 8, look.hedge);
  for (const [x, z] of d.balls ?? []) p.green.ball(X(x), y + 0.55, Z(z), 0.62, look.hedge, 1.6, 7, 4, 0.2);
  yield 'garden';

  // what people lie on and under
  d.beds.forEach((at, i) => lounger(p, ...place(at), look.beds[i % look.beds.length]));
  for (const [x, z] of d.parasols ?? []) parasol(p, X(x), Z(z), look.parasol);
  d.cabanas?.forEach((at, i) => cabana(p, place(at), look.cabana[i % look.cabana.length]));
  for (const at of d.daybeds ?? []) daybed(p, place(at));
  for (const [x, z] of d.pads ?? []) {
    p.plain.drum(X(x), y - 0.2, Z(z), 1.85, 2, 0.5, 14, WHITE, WHITE);
    p.plain.box(X(x) + 0.7, y + 0.3, Z(z), 0.6, 0.35, 1.1, look.beds[0]);
    parasol(p, X(x), Z(z), look.parasol, 1.4, y + 0.2);
  }
  yield 'loungers';
  for (const at of d.urns ?? []) urn(p, [X(at[0]), Z(at[1])]);
  for (const at of d.arches ?? []) arch(p, place(at));
  for (const q of d.houses ?? []) house(p, { ...q, ring: local(q.ring) }, y);
  for (const q of d.rounds ?? []) round(p, { ...q, x: X(q.x), z: Z(q.z) });
  yield 'pavilions';

  const paving = lit(b, { map: slabs(b), vertexColors: true, roughness: 0.92, emissive: 0xffc890 }, 0, 0.07);
  paving.emissiveMap = paving.map;
  p.stone.mesh(b, paving, 'paving');
  p.green.mesh(b, soft(std(b, { map: foliagePicture(b), vertexColors: true, roughness: 1 })), 'hedges');
  p.plain.mesh(b, std(b, { vertexColors: true, roughness: 0.8 }), 'furniture');
  p.cloth.mesh(b, lit(b, { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, emissive: 0xffcf9a }, 0, 0.26), 'cloth');
  const trees = p.leaves.mesh(foliageMaterial(b));
  if (trees) {
    b.res.geometry(trees.geometry);
    trees.name = 'trees';
    b.root.add(trees);
  }
  yield 'meshes';
  const wet = b.res.material(waterMaterial(b.res, true, { vertexColors: true }));
  wet.emissive.setHex(0x2ab4c8);
  b.nightGlow(wet, 0.04, 0.5);
  const surface = water.mesh(b, wet, 'water', false);
  if (surface) surface.onBeforeRender = driftWater;
  for (const o of p.glow.build(b)) b.root.add(o);
  yield 'water';
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  for (const d of ROOF_DECKS) {
    if (registry.has(d.id)) continue;
    const [xs, zs] = [d.outline.map((q) => q[0]), d.outline.map((q) => q[1])];
    const bounds = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
    registry.add({ id: d.id, bounds, origin: { x: (bounds.minX + bounds.maxX) / 2, z: (bounds.minZ + bounds.maxZ) / 2 }, estimate: { vertices: 25000, geometryMB: 1.6, canvasMB: 1 }, build: (b) => build(b, d) });
  }
  return ROOF_DECKS.map((d) => d.id);
}
