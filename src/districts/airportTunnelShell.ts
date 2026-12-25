// What is drawn of the Airport Connector's bores (world/airportTunnel.ts has where they run and what is solid): beige tiled walls with a
// brown band and a dark upper wall, a ribbed ceiling with its lamps, the low walls round the open ramps and the wall with its sign over each
// mouth. Lit of its own, so it is the same by day and by night under the roof; the road in it comes from the map, like any other.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { signMeshes } from '../world/buildingKit.ts';
import { Merger } from '../world/southKit.ts';
import { BORES, CEILING_Y, PARAPET_Y, SKEW_M, WALL_Z, WIDE_Z, middle, reach, roadY, seesInside, stations, tunnel, tunnelSolids } from '../world/airportTunnel.ts';
import type { Bore } from '../world/airportTunnel.ts';
import { SUNK_Z } from '../world/tunnelLevels.ts';
import { adopt } from './s1Welcome.ts';
import type { Pt } from './airportPlan.ts';

type Vec = readonly [number, number, number];
type Sign = Parameters<typeof signMeshes>[0][number];

/** A four-cornered face (corners in order round it), turned so that it faces the way `n` points. */
function quad(mg: Merger, m: THREE.Material, c: readonly [Vec, Vec, Vec, Vec], n: Vec): void {
  const [a, b, , d] = c;
  const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]]];
  const facing = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(c.flat(), 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([n, n, n, n].flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex(facing >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
  mg.add(g, m);
}

/** A band along a bore between two of its sides: `a` and `b` give the offset east of the middle and the height at z. */
function band(mg: Merger, m: THREE.Material, o: Pt, bore: Bore, zs: readonly number[], a: (z: number) => [number, number], b: (z: number) => [number, number], n: Vec): void {
  for (let i = 0; i + 1 < zs.length; i++) {
    const at = (s: (z: number) => [number, number], z: number): Vec => {
      // (a hair inside the stretch, so a change of width at its end belongs to the right side of it)
      const [off, y] = s(Math.min(zs[i + 1] - 0.01, Math.max(zs[i] + 0.01, z)));
      return [middle(bore, z).x + off - o[0], y, z - o[1]];
    };
    quad(mg, m, [at(a, zs[i]), at(b, zs[i]), at(b, zs[i + 1]), at(a, zs[i + 1])], n);
  }
}

function materials(b: DistrictBuilder) {
  const lit = (color: number, emissive: number, roughness = 0.9): THREE.Material => b.res.material(new THREE.MeshStandardMaterial({ color, emissive, roughness }));
  const bulb = (color: number): THREE.Material => b.res.material(new THREE.MeshBasicMaterial({ color }));
  return {
    tile: lit(0x9c8a63, 0x5c5036, 0.7),
    wash: lit(0xb8a676, 0x857450, 0.7),
    band: lit(0x5e4128, 0x24180e),
    upper: lit(0x222326, 0x0a0a0c, 1),
    ledge: lit(0x8d8b84, 0x2c2b28),
    ceiling: lit(0x1d1e22, 0x08080a, 1),
    rib: lit(0x34363c, 0x101114, 1),
    bed: lit(0x262625, 0x0c0c0c, 1),
    stone: lit(0xb9b2a3, 0x000000, 0.95),
    cap: lit(0xd3cfc4, 0x000000, 0.9),
    lamp: bulb(0xfff0cc),
    teal: bulb(0x5fe3e0),
  };
}

export function buildTunnel(b: DistrictBuilder, o: Pt): void {
  const mats = materials(b);
  const mg = new Merger();
  const signs: Sign[] = [];
  // (what is under the roof, apart: seesInside says when it is drawn)
  const under = new Merger();
  const underSigns: Sign[] = [];
  // and a dark face in each mouth for when it is not, so a mouth is never a hole into the sky
  const dark = new Merger();
  const [top, north, south, end] = SUNK_Z;
  const sides = [-1, 1] as const;
  for (const [n, bore] of BORES.entries()) {
    const r = (z: number): number => reach(bore, z);
    // a side of the bore `off` metres east of the middle, `up` over the road there
    const on = (off: number, up: number, z: number): [number, number] => [off, roadY(bore, off, z) + up];
    // the bed under the road, ramps and all, so no seam shows the world under it
    for (const [to, a, c] of [[mg, top - SKEW_M, north], [under, north, south], [mg, south, end + SKEW_M]] as const) band(to, mats.bed, o, bore, stations(bore, a, c, () => 8), (z) => on(-r(z), -0.2, z), (z) => on(r(z), -0.2, z), [0, 1, 0]);

    // under the roof
    const zs = stations(bore, north, south, () => 24);
    for (const side of sides) {
      const inward: Vec = [-side, 0, 0];
      const wall = (m: THREE.Material, off: number, y0: number, y1: number): void => band(under, m, o, bore, zs, (z) => on(side * (r(z) - off), y0, z), (z) => on(side * (r(z) - off), y1, z), inward);
      wall(mats.ledge, 0.22, -0.1, 0.35);
      band(under, mats.ledge, o, bore, zs, (z) => on(side * (r(z) - 0.22), 0.35, z), (z) => on(side * r(z), 0.35, z), [0, 1, 0]);
      wall(mats.tile, 0, 0.35, 3);
      wall(mats.band, 0, 3, 3.18);
      band(under, mats.upper, o, bore, zs, (z) => on(side * r(z), 3.18, z), (z) => [side * r(z), CEILING_Y], inward);
      // the lamps' light down the tiles, one patch to a lamp
      for (let z = north + 6; z < south - 6; z += 9) {
        const x = (at: number): number => middle(bore, at).x + side * (r(at) - 0.015) - o[0];
        const y = (at: number, up: number): number => roadY(bore, side * r(at), at) + up;
        quad(under, mats.wash, [[x(z - 1.7), y(z - 1.7, 0.36), z - 1.7 - o[1]], [x(z + 1.7), y(z + 1.7, 0.36), z + 1.7 - o[1]], [x(z + 0.6), y(z + 0.6, 2.98), z + 0.6 - o[1]], [x(z - 0.6), y(z - 0.6, 2.98), z - 0.6 - o[1]]], inward);
      }
    }
    band(under, mats.ceiling, o, bore, zs, (z) => [-r(z), CEILING_Y], (z) => [r(z), CEILING_Y], [0, -1, 0]);
    for (let z = north + 6; z < south - 4; z += 9) {
      const { x, slope } = middle(bore, z);
      const yaw = Math.atan(slope);
      const w = r(z);
      under.box(mats.rib, x - o[0], CEILING_Y - 0.07, z + 4.5 - o[1], w * 2 - 0.1, 0.14, 0.3);
      for (const side of sides) under.box(mats.lamp, x + side * (w - 0.8) - o[0], CEILING_Y - 0.04, z - o[1], 0.26, 0.08, 5, yaw);
    }
    for (let z = north + 19; z < south - 8; z += 27) under.box(mats.teal, middle(bore, z).x - o[0], CEILING_Y - 0.14, z - o[1], 0.5, 0.12, 0.2);

    // the open ramps: a wall each side, up to a parapet over the ground
    for (const [a, c] of [[WALL_Z[0], north], [south, WALL_Z[1]]] as const) {
      const run = stations(bore, a, c, () => 6);
      for (const side of sides) {
        const inward: Vec = [-side, 0, 0];
        band(mg, mats.stone, o, bore, run, (z) => on(side * r(z), -0.2, z), (z) => [side * r(z), PARAPET_Y], inward);
        band(mg, mats.cap, o, bore, run, (z) => [side * r(z), PARAPET_Y], (z) => [side * (r(z) + 0.6), PARAPET_Y], [0, 1, 0]);
        band(mg, mats.stone, o, bore, run, (z) => [side * (r(z) + 0.6), -0.12], (z) => [side * (r(z) + 0.6), PARAPET_Y], [side, 0, 0]);
        for (const [z, face] of [[a, -1], [c, 1]] as const) {
          const x = (d: number): number => middle(bore, z).x + side * (r(z + (face < 0 ? 0.01 : -0.01)) + d) - o[0];
          quad(mg, mats.stone, [[x(0), -0.12, z - o[1]], [x(0.6), -0.12, z - o[1]], [x(0.6), PARAPET_Y, z - o[1]], [x(0), PARAPET_Y, z - o[1]]], [0, 0, face]);
        }
      }
    }

    // the wall over each mouth, with its sign to whoever comes up to it
    for (const [z, out] of [[north, -1], [south, 1]] as const) {
      const x = middle(bore, z).x - o[0];
      const w = reach(bore, z - 0.01) + 0.6;
      mg.box(mats.stone, x, (CEILING_Y + 1.4) / 2, z - o[1], w * 2, 1.4 - CEILING_Y, 0.6);
      mg.box(mats.cap, x, 1.46, z - o[1], w * 2 + 0.2, 0.12, 0.75);
      // northbound (bore 0) is gone into at the south end, southbound at the north
      const entry = (n === 0) === (out > 0);
      const [deep, wide, zi] = [roadY(bore, 0, z) - 0.4, reach(bore, z - out * 0.3), z - out * 0.3 - o[1]];
      quad(dark, mats.upper, [[x - wide, deep, zi], [x + wide, deep, zi], [x + wide, CEILING_Y, zi], [x - wide, CEILING_Y, zi]], [0, 0, out]);
      signs.push({ art: `text:14603a:ffffff:${entry ? `AIRPORT CONNECTOR ${n === 0 ? 'NORTH' : 'SOUTH'}` : 'AIRPORT CONNECTOR'}`, x, y: 0.5, z: z + out * 0.32 - o[1], nx: 0, nz: out, w: Math.min(10, w * 2 - 1.5), h: 1.15, sides: 1, glow: 0.45 });
    }
    // a lane sign hung over the road inside, to whoever is on his way through
    const toward = n === 0 ? 1 : -1;
    for (const z of n === 0 ? [4640, 4150] : [4150, 4640]) {
      const x = middle(bore, z).x - o[0];
      under.box(mats.upper, x, CEILING_Y - 0.33, z - o[1], 5.4, 0.62, 0.12);
      underSigns.push({ art: 'text:0b0c0d:ffb52e:HEADLIGHTS ON · KEEP IN LANE', x, y: CEILING_Y - 0.33, z: z + toward * 0.075 - o[1], nx: 0, nz: toward, w: 5.2, h: 0.55, sides: 1, glow: 1 });
    }
  }
  // the step where the northbound bore narrows to three lanes
  const nb = BORES[0];
  const x = middle(nb, WIDE_Z).x - o[0];
  const [inner, outer] = [reach(nb, WIDE_Z + 0.01), reach(nb, WIDE_Z - 0.01)];
  const step = roadY(nb, 0, WIDE_Z) - 0.4;
  for (const side of sides) quad(under, mats.stone, [[x + side * inner, step, WIDE_Z - o[1]], [x + side * outer, step, WIDE_Z - o[1]], [x + side * outer, CEILING_Y, WIDE_Z - o[1]], [x + side * inner, CEILING_Y, WIDE_Z - o[1]]], [0, 0, -1]);

  adopt(b, mg.flush(b));
  const inside = b.add(new THREE.Group());
  const hung = under.flush(b);
  adopt(b, hung);
  if (hung.length) inside.add(...hung);
  const shut = b.add(new THREE.Group());
  const faces = dark.flush(b);
  adopt(b, faces);
  if (faces.length) shut.add(...faces);
  shut.visible = false;
  for (const [list, to] of [[signs, null], [underSigns, inside]] as const) {
    const made = signMeshes(list, b.res);
    for (const m of made.meshes) (to ? to.add(m) : b.add(m));
    for (const { material, glow } of made.glowing) b.nightGlow(material, 0, glow);
  }
  // a mesh with nothing to it, drawn every frame by whatever camera there is, the flight's too: it shows or hides the inside for the next one
  const eye = b.add(new THREE.Mesh(b.res.geometry(new THREE.PlaneGeometry(0, 0)), mats.lamp));
  eye.frustumCulled = false;
  eye.onBeforeRender = (_r, _s, camera) => {
    const at = camera.matrixWorld.elements;
    inside.visible = seesInside(at[12], at[13], at[14]);
    shut.visible = !inside.visible;
  };
  for (const s of tunnelSolids()) b.collider(s.minX - o[0], s.maxX - o[0], s.minZ - o[1], s.maxZ - o[1], s.minY, s.topY, s.isWall);
  tunnel.open++;
  b.res.onDispose(() => {
    tunnel.open--;
  });
}

/** Where the tunnel is, for the district that holds it. */
export const TUNNEL_BOX = { x0: 2340, x1: 2675, z0: SUNK_Z[0], z1: SUNK_Z[3] } as const;
export const TUNNEL_NEAR = { loadM: 900, keepM: 1100 } as const;
