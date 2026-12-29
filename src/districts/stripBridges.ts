// The footbridges over the Strip's corners, from Tropicana Avenue north to Spring Mountain Road, at their true place and height. Positions of the
// walkways, stairs, escalators and lifts are OpenStreetMap's (© OpenStreetMap contributors, ODbL; the footbridge ways and lift nodes of the 12-04
// and 12-21 downloads, in the game's frame). Where the map has a bridge end and no way down, one stair is added (said so beside it).
// The bridges stand 17 ft (5.2 m) over the road (Nevada DOT, on the 2017 refurbishment): silver-grey girders with a line of light along their foot at
// night, and tempered-glass panes about head high along the walkways (the rebuilt bridges' photographs).
//
// The stairs and the escalators' steps are walkable. What moves (the treads, the lift cabs) and the rides are streetBridges.district.ts, near each corner.
// Where they stand: stripBridgePlan.ts. Here they are drawn.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { adopt } from './s1Welcome.ts';
import { DECK_TOP, DECK_UNDER, HANDRAIL_H, PARAPET_H, RISE, TROPICANA, TROPICANA_DECKS, boundsOf, frameOf, inSpan, liftDoors, parapetRuns, slicesOf } from './stripBridgePlan.ts';
import type { BridgeSet } from './stripBridgePlan.ts';
export * from './stripBridgePlan.ts';

export function signTexture(b: DistrictBuilder, lines: readonly string[], bg: string, fg: string): THREE.Texture {
  const canvas = b.res.canvas(512, 160);
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 160);
  g.strokeStyle = fg;
  g.lineWidth = 8;
  g.strokeRect(10, 10, 492, 140);
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 52px Arial, sans-serif';
  lines.forEach((s, i) => g.fillText(s, 256, 80 + (i - (lines.length - 1) / 2) * 60));
  const t = b.res.texture(new THREE.CanvasTexture(canvas));
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** How far (x, z) is from the line of a flight between its foot and its head. */
function alongFlight(f: { from: readonly [number, number]; to: readonly [number, number] }, x: number, z: number): number {
  const dx = f.to[0] - f.from[0];
  const dz = f.to[1] - f.from[1];
  const t = Math.max(0, Math.min(1, ((x - f.from[0]) * dx + (z - f.from[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - f.from[0] - dx * t, z - f.from[1] - dz * t);
}

/** So that the check (checks/unit/bridge-clear.test.mjs) can tell the bridge from what stands in it. */
const named = (meshes: readonly THREE.Mesh[]): readonly THREE.Mesh[] => {
  for (const m of meshes) m.name = 'footbridge';
  return meshes;
};

/** Builds one corner's bridges into `b`, whose origin is (ox, oz) in world metres. */
export function plantBridges(b: DistrictBuilder, set: BridgeSet, ox: number, oz: number): void {
  const std = (o: THREE.MeshStandardMaterialParameters) => b.res.material(new THREE.MeshStandardMaterial(o));
  const concrete = set.stone ? std({ color: 0xe6ddca, roughness: 0.85, emissive: 0xffd9a8, emissiveIntensity: 0 }) : std({ color: 0xcfd1d0, roughness: 0.7, metalness: 0.1 });
  const floor = std({ color: 0x8d8579, roughness: 0.9 });
  const steel = std({ color: 0xb9bec4, roughness: 0.35, metalness: 0.7 });
  const dark = std({ color: 0x2a2c30, roughness: 0.7, metalness: 0.3 });
  const glass = std({ color: 0xaac8d6, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.3 });
  const rail = std({ color: 0x9a9ea4, roughness: 0.4, metalness: 0.6, emissive: 0xffe2b0, emissiveIntensity: 0.02 });
  const strip = std({ color: 0x8f959c, roughness: 0.4, emissive: 0xdfeaff, emissiveIntensity: 0.02 }); // the light along the girder's foot
  const skirt = std({ color: 0x8f959c, roughness: 0.4, emissive: 0xdfeaff, emissiveIntensity: 0.02 }); // and along a stair or escalator: beside him, so much softer
  const liftSign = b.res.material(new THREE.MeshStandardMaterial({ map: signTexture(b, ['ELEVATOR', 'TO THE BRIDGE'], '#123a6b', '#ffffff'), roughness: 0.6 }));
  const mg = new Merger();
  const box = (m: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0, cast = false) => mg.box(m, x - ox, y, z - oz, w, h, d, ry, cast);
  const solid = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, wall: boolean) => void b.collider(x0 - ox, x1 - ox, z0 - oz, z1 - oz, y0, y1, wall);
  /** A thin wall from (ax, az) to (bx, bz): one box if it runs along x or z, else a row of small ones. */
  const wallLine = (ax: number, az: number, bx: number, bz: number, y0: number, y1: number) => {
    if (Math.abs(bx - ax) < 0.05 || Math.abs(bz - az) < 0.05) return solid(Math.min(ax, bx) - 0.1, Math.max(ax, bx) + 0.1, Math.min(az, bz) - 0.1, Math.max(az, bz) + 0.1, y0, y1, true);
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.35);
    for (let i = 0; i <= n; i++) {
      const x = ax + ((bx - ax) * i) / n;
      const z = az + ((bz - az) * i) / n;
      solid(x - 0.18, x + 0.18, z - 0.18, z + 0.18, y0, y1, true);
    }
  };

  // walkways: the girder, its floor, and what Lou stands on
  for (const [i, d] of set.decks.entries()) {
    const { ux, uz, len } = frameOf(d);
    const cx = (d.a[0] + d.b[0]) / 2;
    const cz = (d.a[1] + d.b[1]) / 2;
    const yaw = Math.atan2(ux, uz);
    const lift = (i % 4) * 0.002; // where two walkways overlap, neither floor flickers through the other
    box(concrete, cx, (DECK_UNDER + DECK_TOP - 0.06) / 2 - lift, cz, d.w, DECK_TOP - 0.06 - DECK_UNDER, len, yaw, true);
    box(floor, cx, DECK_TOP - 0.03 - lift, cz, d.w, 0.06, len, yaw);
    for (const r of slicesOf(d)) solid(r[0], r[1], r[2], r[3], DECK_UNDER, DECK_TOP, false);
  }
  // the freeway guide signs on the west Tropicana bridge's east face, over the westbound lanes (in the 2018 photograph)
  for (const [lines, z] of set !== TROPICANA ? [] : ([
    [['I-15  NORTH  \u2193'], 1549],
    [['Tropicana Ave', 'WEST  \u2193'], 1554.4],
    [['SOUTH  I-15  \u2193'], 1559.8], // a westbound driver has south on the left
  ] as const)) {
    box(std({ map: signTexture(b, lines, '#0b6b43', '#ffffff'), roughness: 0.55 }), boundsOf(TROPICANA_DECKS[2])[1] + 0.12, 5.75, z, 0.1, 1.5, 4.8);
  }
  // parapets: a concrete kick plate, glass panes, a handrail that is lit at night, a post every 2.4 m
  for (const [ax, az, cx2, cz2] of parapetRuns(set)) {
    const len = Math.hypot(cx2 - ax, cz2 - az);
    const mx = (ax + cx2) / 2;
    const mz = (az + cz2) / 2;
    const yaw = Math.atan2(cx2 - ax, cz2 - az);
    const run = (m: THREE.Material, y: number, t: number, h: number) => box(m, mx, y, mz, t, h, len, yaw);
    const along = (n: number, at: (x: number, z: number) => void) => {
      for (let i = 0; i <= n; i++) at(ax + ((cx2 - ax) * i) / n, az + ((cz2 - az) * i) / n);
    };
    if (set.stone) {
      // a plinth, turned balusters, a broad stone rail, glass above it, a pier with a cap every few metres, cornices on the girder
      run(concrete, DECK_TOP + 0.14, 0.3, 0.28);
      run(concrete, DECK_TOP + HANDRAIL_H - 0.04, 0.3, 0.16);
      run(glass, DECK_TOP + (HANDRAIL_H + PARAPET_H) / 2, 0.04, PARAPET_H - HANDRAIL_H);
      run(steel, DECK_TOP + PARAPET_H, 0.05, 0.04);
      run(concrete, DECK_TOP - 0.04, 0.44, 0.14);
      run(concrete, DECK_UNDER + 0.14, 0.3, 0.16);
      along(Math.max(1, Math.round(len / 0.34)), (x, z) => box(concrete, x, DECK_TOP + 0.65, z, 0.13, 0.76, 0.13, yaw));
      along(Math.max(1, Math.round(len / 3.6)), (x, z) => {
        box(concrete, x, DECK_TOP + 0.66, z, 0.42, 1.32, 0.42, yaw);
        box(concrete, x, DECK_TOP + 1.38, z, 0.54, 0.12, 0.54, yaw);
      });
    } else {
      run(concrete, DECK_TOP + 0.12, 0.18, 0.24);
      run(glass, DECK_TOP + (0.24 + PARAPET_H) / 2, 0.04, PARAPET_H - 0.24);
      run(steel, DECK_TOP + PARAPET_H, 0.06, 0.05);
      run(rail, DECK_TOP + HANDRAIL_H, 0.1, 0.08);
      run(strip, DECK_UNDER + 0.14, 0.24, 0.07); // on the girder's face, under this run of glass
      along(Math.max(1, Math.round(len / 2.4)), (x, z) => box(steel, x, DECK_TOP + PARAPET_H / 2, z, 0.07, PARAPET_H, 0.07));
    }
    wallLine(ax, az, cx2, cz2, DECK_TOP, DECK_TOP + PARAPET_H);
  }
  // columns
  for (const [x, z] of set.columns) {
    box(concrete, x, DECK_UNDER / 2, z, 1.1, DECK_UNDER, 1.1, 0, true);
    box(concrete, x, DECK_UNDER - 0.2, z, 2.2, 0.4, 2.2);
    solid(x - 0.55, x + 0.55, z - 0.55, z + 0.55, 0, DECK_UNDER, true);
  }
  // stairs and escalators
  for (const f of set.flights) {
    const dx = f.to[0] - f.from[0];
    const dz = f.to[1] - f.from[1];
    const run = Math.hypot(dx, dz);
    const ux = dx / run;
    const uz = dz / run;
    const yaw = Math.atan2(ux, uz); // rotation.y that turns +z onto the flight
    const px = -uz; // across the flight
    const pz = ux;
    const axis = Math.abs(ux) > 0.999 || Math.abs(uz) > 0.999;
    const pitch = Math.atan2(DECK_TOP, run);
    const slope = Math.hypot(DECK_TOP, run);
    /** A bar parallel to the flight, `side` m across it and `up` m over its slope. */
    const slanted = (m: THREE.Material, side: number, up: number, w: number, h: number) => {
      const g = new THREE.BoxGeometry(w, h, slope);
      g.rotateX(-pitch);
      g.rotateY(yaw);
      g.translate((f.from[0] + f.to[0]) / 2 + px * side - ox, DECK_TOP / 2 + up, (f.from[1] + f.to[1]) / 2 + pz * side - oz);
      mg.add(g, m, false);
    };
    const half = f.width / 2;
    if (f.kind === 'stairs') {
      const n = 30;
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n;
        const top = (i + 1) * RISE;
        const x = f.from[0] + dx * k;
        const z = f.from[1] + dz * k;
        box(concrete, x, top - 0.09, z, f.width, 0.18, run / n + 0.04, yaw);
        // what Lou stands on: straight flights step by step, a flight at an angle as small squares down its middle and both sides
        if (axis) {
          const w = Math.abs(ux) > 0.5 ? run / n : f.width;
          const d = Math.abs(ux) > 0.5 ? f.width : run / n;
          solid(x - w / 2, x + w / 2, z - d / 2, z + d / 2, Math.max(0, top - 0.3), top, false);
        } else {
          for (const s of [-half / 2, 0, half / 2]) {
            const sx = x + px * s;
            const sz = z + pz * s;
            solid(sx - 0.4, sx + 0.4, sz - 0.4, sz + 0.4, Math.max(0, top - 0.3), top, false);
          }
        }
      }
      slanted(concrete, 0, -0.35, f.width, 0.3); // the stringer slab under the steps
      for (const s of [-half, half]) {
        slanted(glass, s, 0.62, 0.04, 0.8);
        slanted(rail, s, 1.08, 0.1, 0.08);
      }
    } else {
      // the escalator: steel steps between pale sides, glass and black handrails, a comb plate at both ends (near by, the moving treads run just over the steps)
      for (let i = 0; i < 30; i++) {
        const k = (i + 0.5) / 30;
        box(steel, f.from[0] + dx * k, (i + 1) * RISE - 0.24, f.from[1] + dz * k, f.width - 0.5, 0.08, (run / 30) * 0.9, yaw);
      }
      slanted(dark, 0, -0.34, f.width - 0.5, 0.2);
      for (const s of [-half + 0.14, half - 0.14]) {
        slanted(concrete, s, 0, 0.24, 0.7);
        slanted(glass, s, 0.7, 0.04, 0.7);
        slanted(dark, s, 1.08, 0.14, 0.09);
        slanted(skirt, s, 0.38, 0.06, 0.05); // the light under the glass
      }
      for (const [at, sgn, y] of [[f.from, -1, 0.02], [f.to, 1, DECK_TOP + 0.005]] as const) box(steel, at[0] + ux * sgn * 0.45, y, at[1] + uz * sgn * 0.45, f.width - 0.4, 0.02, 0.9, yaw);
      // what Lou stands on: a step for every 0.3 m he climbs; a flight at an angle as small squares down its middle
      for (let i = 0; i < 21; i++) {
        const k = (i + 0.5) / 21;
        const top = ((i + 1) * DECK_TOP) / 21;
        const x = f.from[0] + dx * k;
        const z = f.from[1] + dz * k;
        const w = axis ? (Math.abs(ux) > 0.5 ? run / 21 : f.width - 0.4) : 1.1;
        const d = axis ? (Math.abs(ux) > 0.5 ? f.width - 0.4 : run / 21) : 1.1;
        solid(x - w / 2, x + w / 2, z - d / 2, z + d / 2, Math.max(0, top - 0.4), top, false);
      }
    }
  }
  // the stone pylons either side of a stone bridge's stairs at street level (none between two flights that stand side by side)
  for (const f of set.stone ? set.flights : []) {
    const len = Math.hypot(f.to[0] - f.from[0], f.to[1] - f.from[1]);
    const ux = (f.to[0] - f.from[0]) / len;
    const uz = (f.to[1] - f.from[1]) / len;
    for (const side of [-1, 1]) {
      const x = f.from[0] - uz * side * (f.width / 2 + 0.34);
      const z = f.from[1] + ux * side * (f.width / 2 + 0.34);
      if (set.flights.some((o) => o !== f && Math.hypot(x - o.from[0], z - o.from[1]) < o.width / 2 + 0.6)) continue;
      box(concrete, x, 1.3, z, 0.56, 2.6, 0.56, Math.atan2(ux, uz), true);
      box(concrete, x, 2.68, z, 0.72, 0.18, 0.72, Math.atan2(ux, uz));
      solid(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, 2.7, true);
    }
  }
  // tower beside each stair head, just back from the deck (none where another flight runs alongside)
  if (set.towers) {
    const tan = std({ color: 0xbfa37c, roughness: 0.85 });
    for (const f of set.flights.filter((f) => !f.bare)) {
      const len = Math.hypot(f.to[0] - f.from[0], f.to[1] - f.from[1]);
      const ux = (f.to[0] - f.from[0]) / len;
      const uz = (f.to[1] - f.from[1]) / len;
      for (const side of [-1, 1]) {
        const x = f.to[0] - ux * 1.4 - uz * side * (f.width / 2 + 0.75);
        const z = f.to[1] - uz * 1.4 + ux * side * (f.width / 2 + 0.75);
        const beside = set.flights.some((o) => o !== f && alongFlight(o, x, z) < o.width / 2 + 0.8);
        if (beside || set.decks.some((d) => inSpan(x, z, { ...d, w: d.w + 1.6 }))) continue;
        const yaw = Math.atan2(ux, uz);
        box(tan, x, (DECK_TOP + 2.4) / 2, z, 1.2, DECK_TOP + 2.4, 1.2, yaw, true);
        box(tan, x, DECK_TOP + 2.55, z, 1.55, 0.3, 1.55, yaw);
        box(tan, x, DECK_TOP + 2.9, z, 0.9, 0.4, 0.9, yaw);
        solid(x - 0.65, x + 0.65, z - 0.65, z + 0.65, 0, DECK_TOP + 2.4, true);
      }
    }
  }
  // lift shafts: a glazed tower with doors to the street and to the walkway, and a sign over the street door
  for (const [x, z, face] of set.lifts) {
    const fx = face === '+x' ? 1 : face === '-x' ? -1 : 0;
    const fz = face === '+z' ? 1 : face === '-z' ? -1 : 0;
    const H = DECK_TOP + 2.8;
    for (const [cx, cz] of [[-1.15, -1.15], [1.15, -1.15], [1.15, 1.15], [-1.15, 1.15]]) box(concrete, x + cx, H / 2, z + cz, 0.22, H, 0.22);
    box(glass, x, H / 2, z, 2.3, H, 2.3);
    box(concrete, x, H + 0.15, z, 2.7, 0.3, 2.7, 0, true);
    const yaw = Math.atan2(fx, fz);
    for (const s of [-0.48, 0.48]) box(steel, x + fx * 1.18 + fz * s, 1.1, z + fz * 1.18 - fx * s, 0.94, 2.2, 0.06, yaw);
    const sg = new THREE.PlaneGeometry(1.5, 0.47);
    sg.rotateY(yaw);
    sg.translate(x + fx * 1.24 - ox, 2.55, z + fz * 1.24 - oz);
    mg.add(sg, liftSign, false);
    // the door on the walkway's side, and a sill from the shaft to the walkway's edge
    const { edge } = liftDoors(set, [x, z, face]);
    const [ex, ez] = Math.abs(edge[0] - x) > Math.abs(edge[1] - z) ? [Math.sign(edge[0] - x), 0] : [0, Math.sign(edge[1] - z)];
    const away = Math.atan2(ex, ez);
    for (const s of [-0.48, 0.48]) box(steel, x + ex * 1.18 + ez * s, DECK_TOP + 1.1, z + ez * 1.18 - ex * s, 0.94, 2.2, 0.06, away);
    const gap = Math.hypot(edge[0] - x, edge[1] - z) - 1.1;
    if (gap > 0.05) {
      box(steel, x + ex * (1.15 + gap / 2), DECK_TOP - 0.05, z + ez * (1.15 + gap / 2), 1.9, 0.08, gap + 0.1, away);
      const [cx, cz] = [x + ex * (1.15 + gap / 2), z + ez * (1.15 + gap / 2)];
      const [hw, hd] = ex ? [gap / 2 + 0.05, 0.95] : [0.95, gap / 2 + 0.05];
      solid(cx - hw, cx + hw, cz - hd, cz + hd, DECK_TOP - 0.4, DECK_TOP, false);
      for (const s of [-0.95, 0.95]) {
        const [rx, rz] = [cx + (ez ? s : 0), cz + (ex ? s : 0)];
        box(glass, rx, DECK_TOP + 0.6, rz, 0.05, 1.2, gap + 0.1, away);
        wallLine(rx - (ex * gap) / 2, rz - (ez * gap) / 2, rx + (ex * gap) / 2, rz + (ez * gap) / 2, DECK_TOP, DECK_TOP + PARAPET_H);
      }
    }
    solid(x - 1.2, x + 1.2, z - 1.2, z + 1.2, 0, H, true);
  }
  adopt(b, named(mg.flush(b)));
  if (set.stone) b.nightGlow(concrete, 0, 0.14); // floodlit stone
  b.nightGlow(rail, 0.02, 0.35);
  b.nightGlow(strip, 0.02, 2);
  b.nightGlow(skirt, 0.02, 0.3);
}
