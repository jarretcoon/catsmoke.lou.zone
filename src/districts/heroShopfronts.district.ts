// Shops, bars and restaurants on the Boulevard in other people's walls, from the road south of the Welcome sign to Sahara Avenue: a lit window with its room behind it, two doors, a sign, an awning, a menu board by the door, and F opens the menu. Which and where: shopfrontsPlan.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/caesarsCatalogs';
import '../world/convFrontCatalogs';
import '../world/crystalsCatalogs';
import '../world/deanMartinCatalogs';
import '../world/doorOddsCatalogs';
import '../world/fashionMallCatalogs';
import '../world/flamingoCatalogs';
import '../world/frontageCatalogs';
import '../world/harmonUpstairsCatalogs';
import '../world/mandalayBeachCatalogs';
import '../world/mandalayPlaceCatalogs';
import '../world/midStripCatalogs';
import '../world/monAmiGabi';
import '../world/northBCatalogs';
import '../world/northBlockCatalogs';
import '../world/northFrontCatalogs';
import '../world/northStreetCatalogs';
import '../world/northStripCatalogs';
import '../world/realShopCatalogs';
import '../world/tiVillageCatalogs';
import '../world/vacantLotCatalogs';
import '../world/wynnFrontCatalogs';
import * as R from '../world/realScale.ts';
import { mesh, std } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import { clearing } from './laneClear.ts';
import { HEAVY, NARROW, SANS, SCRIPT, SERIF, SLAB, Sheet, fill, glass, type } from './placeKit.ts';
import type { Paint, V3 } from './placeKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';
import { STREETS, placed } from './shopfrontsPlan.ts';
import type { Front, Placed, Street } from './shopfrontsPlan.ts';

const FONT = { sans: SANS, heavy: HEAVY, slab: SLAB, script: SCRIPT, serif: SERIF, narrow: NARROW } as const;
/** Pixels a metre on the sheet, for glass and for lettering. */
const PX = 44;
const SIGN_PX = 62;
const SIGN = 1.15;

function signArt(f: Front): Paint {
  return (g, w, h, dark) => {
    fill(g, f.board, 0, 0, w, h);
    g.strokeStyle = f.ink;
    g.globalAlpha = dark ? 0.9 : 0.5;
    g.lineWidth = 2;
    g.strokeRect(5, 5, w - 10, h - 10);
    g.globalAlpha = 1;
    const font = FONT[f.font ?? 'sans'];
    if (f.sub) {
      type(g, f.sign, w / 2, h * 0.41, w * 0.9, h * 0.52, { font, color: f.ink });
      type(g, f.sub, w / 2, h * 0.79, w * 0.84, h * 0.17, { color: f.ink });
    } else type(g, f.sign, w / 2, h * 0.5, w * 0.9, h * 0.62, { font, color: f.ink });
  };
}

/** The board on its stand by the door: the name and some lines of chalk. */
function menuArt(f: Front): Paint {
  return (g: Ctx, w, h) => {
    fill(g, '#5a3a22', 0, 0, w, h);
    fill(g, '#1c211e', 4, 4, w - 8, h - 8);
    type(g, f.sign, w / 2, h * 0.14, w * 0.78, h * 0.12, { font: FONT[f.font ?? 'sans'], color: '#fff6d8' });
    for (let i = 0; i < 6; i++) {
      fill(g, ['#e8e4d8', '#f0c86a', '#e8a0a0'][i % 3], w * 0.14, h * (0.27 + i * 0.11), w * (0.34 + ((i * 7) % 4) * 0.06), 3);
      fill(g, '#e8e4d8', w * 0.76, h * (0.27 + i * 0.11), w * 0.1, 3);
    }
  };
}

const stripes = ([a, c]: readonly [string, string], n: number): Paint => (g, w, h, dark) => {
  for (let i = 0; i < n; i++) fill(g, i % 2 ? c : a, (i * w) / n, 0, w / n + 1, h);
  // the valance's shadow line, and at night the cloth is only lit from below
  fill(g, dark ? 'rgba(0,0,0,0.62)' : 'rgba(0,0,0,0.12)', 0, 0, w, h);
};

function* front(b: DistrictBuilder, glow: Glow, sheet: Sheet, s: Street, p: Placed): Generator<string> {
  const { front: f, at, along, out } = p;
  const tall = f.tall ?? 3.2;
  const half = f.w / 2;
  const y0 = R.y(at[0] + out[0] * 1.5, at[1] + out[1] * 1.5) - b.frame.y;
  /** `u` metres to the right of the middle, `d` metres out from the wall. */
  const P = (u: number, y: number, d: number): V3 => [at[0] + along[0] * u + out[0] * d - s.origin.x, y0 + y, at[1] + along[1] * u + out[1] * d - s.origin.z];
  const turn = Math.atan2(-along[1], along[0]);
  const box = (u0: number, u1: number, ya: number, yb: number, d0: number, d1: number, m: THREE.Material) => {
    const [x, y, z] = P((u0 + u1) / 2, (ya + yb) / 2, (d0 + d1) / 2);
    const o = mesh(b, new THREE.BoxGeometry(u1 - u0, yb - ya, d1 - d0), m, x, y, z);
    o.rotation.y = turn;
    return o;
  };
  const face = (c: ReturnType<Sheet['cell']>, u0: number, u1: number, ya: number, yb: number, d: number) => sheet.quad(c, P(u0, yb, d), P(u1, yb, d), P(u1, ya, d), P(u0, ya, d));

  /** F along the front, from its door to the far pier. */
  const open = (from: number, to: number) => {
    const [[sx, , sz], [ex, , ez]] = [P(from, 0, 1.5), P(to, 0, 1.5)];
    b.shopSpots.push({ kind: 'store', position: b.toWorld(sx, y0, sz), end: b.toWorld(ex, y0, ez), radius: 2.2, label: f.label, hint: f.hint, catalog: f.catalog });
  };

  const wall = std(b, { color: new THREE.Color(f.wall), roughness: 0.75 });
  const pier = 0.32;
  // the front stands a foot off the building's own wall: two piers, a sill, the head over the glass
  box(-half, -half + pier, 0, tall + 0.1, 0, 0.42, wall);
  box(half - pier, half, 0, tall + 0.1, 0, 0.42, wall);
  box(-half, half, tall, tall + SIGN + 0.3, 0, 0.36, wall);
  box(-half - 0.06, half + 0.06, tall + SIGN + 0.28, tall + SIGN + 0.42, 0, 0.56, wall);
  const inner = f.w - pier * 2;
  const door = inner > 12 ? 0.5 : 0.3;
  face(sheet.cell(inner * PX, tall * PX, glass({ goods: f.goods, metres: inner, tall, door, frame: '#1c1c20', ...(f.paint ? { paint: f.paint } : {}), ...(f.room ? { room: f.room } : {}) })), -half + pier, half - pier, 0.02, tall, 0.2);
  face(sheet.cell((f.w - 0.3) * SIGN_PX, SIGN * SIGN_PX, signArt(f)), -half + 0.15, half - 0.15, tall + 0.12, tall + 0.12 + SIGN, 0.39);
  const ink = new THREE.Color(f.ink);
  const line = (u0: number, ya: number, u1: number, yb: number) => glow.line(new THREE.Vector3(...P(u0, ya, 0.44)), new THREE.Vector3(...P(u1, yb, 0.44)), ink);
  line(-half, tall + 0.05, half, tall + 0.05);
  line(-half, tall + SIGN + 0.24, half, tall + SIGN + 0.24);
  if (f.awning) {
    // a sloping cloth over the glass, both sides of it drawn, with its valance
    const cloth = sheet.cell(Math.min(400, inner * 40), 40, stripes(f.awning, Math.max(5, Math.round(inner / 0.55) | 1)));
    const [ya, yb, d] = [tall - 0.05, tall - 0.62, 1.35];
    sheet.quad(cloth, P(-half, ya, 0.4), P(half, ya, 0.4), P(half, yb, d), P(-half, yb, d));
    sheet.quad(cloth, P(half, ya - 0.02, 0.4), P(-half, ya - 0.02, 0.4), P(-half, yb - 0.02, d), P(half, yb - 0.02, d));
    face(cloth, -half, half, yb - 0.24, yb, d);
  }
  // the menu on its stand, on the side away from the door
  const mu = half - 0.75;
  box(mu - 0.32, mu + 0.32, 0, 1.18, 0.72, 0.8, std(b, { color: 0x3a2618, roughness: 0.8 }));
  face(sheet.cell(64, 110, menuArt(f)), mu - 0.3, mu + 0.3, 0.06, 1.16, 0.82);
  // Lou stops at the glass; a wall that runs askew to the map is a row of short solids
  const n = Math.abs(along[0]) < 0.06 || Math.abs(along[1]) < 0.06 ? 1 : Math.ceil(f.w);
  for (let i = 0; i < n; i++) {
    const [u0, u1] = [-half + (f.w * i) / n, -half + (f.w * (i + 1)) / n];
    const pts = [P(u0, 0, 0), P(u1, 0, 0), P(u0, 0, 0.3), P(u1, 0, 0.3)];
    b.collider(Math.min(...pts.map((q) => q[0])), Math.max(...pts.map((q) => q[0])), Math.min(...pts.map((q) => q[2])), Math.max(...pts.map((q) => q[2])), y0, y0 + tall + 1, true);
  }
  const du = -half + pier + inner * door;
  open(du, du > 0 ? -half + 1.2 : half - 1.6);
  yield f.catalog;
}

function piece(s: Street) {
  return function* fronts(b: DistrictBuilder, glow: Glow): Generator<string> {
    const sheet = new Sheet(b, 2048, true);
    for (const w of s.walls) for (const p of placed(w)) yield* front(b, glow, sheet, s, p);
    yield* sheet.build(0.1, 0.72, { roughness: 0.5 });
  };
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  const ids: string[] = [];
  for (const s of STREETS) {
    ids.push(...(await raiseDistrict(registry, { id: s.id, zone: s.zone, origin: s.origin, site: s.site, seenFrom: 260, near: LOW_NEAR, paving: null, estimate: { vertices: 6000, geometryMB: 0.5, canvasMB: 18 }, pieces: [piece(s)] })));
  }
  return ids;
}
