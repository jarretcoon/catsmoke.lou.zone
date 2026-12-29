// Fontainebleau Las Vegas at true size, by hand, where the map puts it: the 737 ft curved tower of blue glass with its two thin light bands and
// lit crown, the pale angular base with the spaced letters and bowtie on the Strip and south faces, the tall LIV screen on the sidewalk, the
// wedge at the north corner and the parking behind. Walls stand open where the drives and the Loop run in. Numbers: heroFontainebleauPlan.ts.
// Lab entry: `?district=heroFontainebleau`.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { Merger, palmInto } from '../world/southKit.ts';
import { inset, lid, lit, mesh, picture, slab, std, walls } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import { facadeSheets, sheetFor } from './facadePaint.ts';
import { GARAGE, ORIGIN, PODIUM, ROADS, SITE, TOWER } from './heroFontainebleauPlan.ts';
import { clearSolid, facing, lettering, local, near, openWalls, panel, raiseDistrict, rim, shopfront, windows } from './rowKit.ts';
import type { Ring } from './rowKit.ts';
import { adopt } from './s1Welcome.ts';
import { clearing } from './laneClear.ts';
import { led } from './ledBoards.ts';
import { SERIF, show } from './ledArt.ts';

const BASE_H = 28;
export const TOWER_H = 224;
/** Where the tall screen stands on the sidewalk. */
export const PYLON = { x: 1082, z: -2576, w: 11, h: 56 } as const;

const x = (wx: number) => wx - ORIGIN.x;
const z = (wz: number) => wz - ORIGIN.z;

/** The base's long face on the Strip: it runs north-east with the Boulevard. */
const strip = () => facing(PODIUM, ORIGIN, -0.88, -0.47)[0];

function* tower(b: DistrictBuilder, glow: Glow): Generator<string> {
  const glass = windows(b, { wall: '#35629c', night: '#0d1830', glass: '#173a6e', room: '#ffd68a', cols: 8, rows: 16, w: 0.9, h: 0.84, band: 'rgba(170,200,235,0.55)' }, 0.95, 0.09, 0.3);
  const suites = windows(b, { wall: '#35629c', night: '#14223c', glass: '#173a6e', room: '#ffe2a6', cols: 8, rows: 4, w: 0.88, h: 0.8 }, 1.1, 0.62, 0.3);
  const white = lit(b, { color: 0xe8ebee, emissive: 0xcfe4ff, roughness: 0.6 }, 0, 0.85);
  const crown = lit(b, { color: 0xc9d4e0, emissive: 0x2d6cff, roughness: 0.45, metalness: 0.35 }, 0, 1);
  const roof = std(b, { color: 0x6c7078, roughness: 0.9 });
  const band = (y: number, h: number, out: number) => walls(b, inset(local(TOWER, ORIGIN), -out), y, y + h, white, 6, h);
  openWalls(b, TOWER, ORIGIN, BASE_H, 196, glass, 14, 3.5);
  openWalls(b, TOWER, ORIGIN, 196, 214, suites, 14, 3.6);
  band(78, 1.5, 0.4);
  band(194.5, 1.5, 0.4);
  yield 'fontainebleau shaft';
  band(214, 1.2, 0.8);
  openWalls(b, TOWER, ORIGIN, 215.2, TOWER_H - 1.5, crown, 6, 8);
  band(TOWER_H - 1.5, 1.5, 1);
  lid(b, local(TOWER, ORIGIN), TOWER_H - 0.4, roof);
  rim(glow, inset(local(TOWER, ORIGIN), -1.3), TOWER_H + 0.3, new THREE.Color(0x7fb0ff));
  rim(glow, inset(local(TOWER, ORIGIN), -1.1), 215, new THREE.Color(0xd8eaff));
  yield 'fontainebleau crown';
}

function* base(b: DistrictBuilder, glow: Glow): Generator<string> {
  const pale = lit(b, { color: 0xd8d5cf, emissive: 0x6a6258, roughness: 0.8 }, 0, 0.45);
  const white = lit(b, { color: 0xeef0f2, emissive: 0x8a8478, roughness: 0.6 }, 0, 0.6);
  const tan = lit(b, { color: 0xc4ab90, emissive: 0x8a6444, roughness: 0.8 }, 0, 0.5);
  const roof = std(b, { color: 0xa8a49c, roughness: 0.95 });
  const doors = shopfront(b, { pier: '#cfccc4', night: '#3a342a', fascia: ['#2a2d36', '#2a2d36', '#2a2d36'] });
  const slots = windows(b, { wall: '#d8d5cf', night: '#57514a', glass: '#3f5064', room: '#ffe2a6', cols: 6, rows: 3, w: 0.26, h: 0.66, band: 'rgba(110,102,90,0.55)' }, 0.5, 0.3);
  // glass doors and shop windows along the ground, rows of tall slot windows between ledges above
  openWalls(b, PODIUM, ORIGIN, 0, 7, doors, 12, 7, ROADS);
  openWalls(b, PODIUM, ORIGIN, 7, BASE_H, slots, 12, 7);
  openWalls(b, PODIUM, ORIGIN, BASE_H, BASE_H + 1.2, tan, 8, 1.2);
  lid(b, local(PODIUM, ORIGIN), BASE_H, roof);
  clearSolid(b, PODIUM, ORIGIN, 0, BASE_H, ROADS);
  yield 'fontainebleau base';

  // the raised angular masses on the base's roof, and the faceted wedge at the north corner of the Strip face
  const mass = (ring: [number, number][], h0: number, h1: number, m: THREE.Material) => {
    const pts = local(ring, ORIGIN);
    const top = inset(pts, 3);
    walls(b, pts, h0, h1, m, 10, 8, top);
    lid(b, top, h1, roof);
  };
  mass([[1121, -2612], [1134, -2646], [1196, -2623], [1206, -2586], [1140, -2577]], BASE_H, 40, tan);
  mass([[1215, -2465], [1262, -2465], [1262, -2395], [1190, -2395]], BASE_H, 37, pale);
  mass([[1062, -2470], [1086, -2515], [1150, -2470], [1130, -2430]], BASE_H, 34, pale);

  // the name in wide-spaced letters and the bowtie over it, on the Strip face and the south face
  const name = lettering(b, 'FONTAINEBLEAU', 96, 9, { color: '#ffffff', back: '#1c2a48', font: "100px 'Century Gothic', 'Trebuchet MS', Arial, sans-serif", spacing: 22, night: 0.66, day: 0.45 });
  const bow = lettering(b, '\u25b6\u25c0', 9, 5, { color: '#ffffff', night: 0.88, day: 0.6 });
  for (const f of [strip(), facing(PODIUM, ORIGIN, 0, 1)[0]]) {
    const wide = Math.min(96, f.len - 8);
    const at = f.mid.clone().addScaledVector(f.out, 0.5);
    const face = Math.atan2(f.out.x, f.out.y);
    panel(b, name, at.x, 17, at.y, wide, 9, face);
    panel(b, bow, at.x, 24.5, at.y, 9, 5, face);
  }
  const way = strip();
  const wide = Math.min(36, way.len - 4);
  const out = way.mid.clone().addScaledVector(way.out, 2.6);
  const turn = Math.atan2(way.out.x, way.out.y);
  const porch = mesh(b, new THREE.BoxGeometry(wide, 0.9, 5.2), white, out.x, 7.45, out.y);
  porch.rotation.y = turn;
  const lining = lit(b, { color: 0xd9c8a4, emissive: 0xffd48a, roughness: 0.7 }, 0, 0.8);
  const under = mesh(b, new THREE.PlaneGeometry(wide - 1, 4.4), lining, out.x, 6.98, out.y);
  under.rotation.set(Math.PI / 2, 0, -turn, 'YXZ');
  under.castShadow = false;
  panel(b, lettering(b, 'FONTAINEBLEAU LAS VEGAS', 22, 0.8, { color: '#2a2d36', night: 0.2, day: 0.1 }), way.mid.x + way.out.x * 5.26, 7.45, way.mid.y + way.out.y * 5.26, 22, 0.8, turn);
  yield 'fontainebleau signs';
}

function* sidewalk(b: DistrictBuilder, glow: Glow): Generator<string> {
  const f = strip();
  const face = Math.atan2(f.out.x, f.out.y);
  // the tall screen stands square to the Boulevard, read by traffic from both directions
  const turn = face + Math.PI / 2;
  const frame = std(b, { color: 0x23252c, roughness: 0.5, metalness: 0.5 });
  const px = x(PYLON.x);
  const pz = z(PYLON.z);
  const post = mesh(b, new THREE.BoxGeometry(PYLON.w, PYLON.h, 2.4), frame, px, PYLON.h / 2, pz);
  post.rotation.y = turn;
  const upper = led(b, {
    w: PYLON.w - 1, h: 27, px: 20, hold: 7,
    pages: [
      show({ bg: ['#0a2a8a', '#050a2a'], art: 'ball', ink: '#6ad8ff', head: ['LIV'], sub: 'LAS VEGAS', move: 'bars', change: 'blocks' }),
      show({ bg: ['#0f7f9a', '#0a2a4a'], art: 'pool', ink: '#0b3a30', head: ['LIV BEACH'], sub: 'DAYCLUB', move: 'water', change: 'rise' }),
      show({ bg: ['#123060', '#04081a'], art: 'singer', ink: '#a8d8ff', head: ['BLEAULIVE', 'THEATER'], move: 'rays', change: 'doors' }),
    ],
  });
  const lower = led(b, {
    w: PYLON.w - 1, h: 18, px: 20, hold: 6,
    pages: [
      show({ bg: ['#1a0a3a', '#4a1f9a'], art: 'bloom', ink: '#c8a0ff', head: ['FONTAINEBLEAU'], sub: 'LAS VEGAS', font: SERIF, move: 'flow', change: 'fade' }),
      show({ bg: ['#5a1210', '#160404'], art: 'plate', head: ['DINE'], sub: 'RESTAURANTS AND BARS', font: SERIF, move: 'drift', change: 'wipe' }),
    ],
  });
  for (const s of [0, Math.PI]) {
    const nx = Math.sin(turn + s) * 1.35;
    const nz = Math.cos(turn + s) * 1.35;
    upper.face(px + nx, PYLON.h - 15, pz + nz, turn + s);
    lower.face(px + nx, PYLON.h - 40, pz + nz, turn + s);
  }
  if (!near(PYLON.x, PYLON.z, ROADS, 3.6 + PYLON.w / 2)) b.collider(px - 4, px + 4, pz - 4, pz + 4, 0, PYLON.h, true);
  b.light(0x60a0ff, 90, 70, px - 6, 14, pz, 0);
  yield 'fontainebleau screen';

  // palms down the Strip face
  const mg = new Merger();
  for (let d = -f.len / 2 + 5; d <= f.len / 2 - 5; d += 11) {
    const p = f.mid.clone().addScaledVector(f.along, d).addScaledVector(f.out, 6);
    const wx = p.x + ORIGIN.x;
    const wz = p.y + ORIGIN.z;
    if (near(wx, wz, ROADS, 4.5) || Math.hypot(wx - PYLON.x, wz - PYLON.z) < 9) continue;
    const h = 9 + (Math.abs(Math.round(d)) % 4);
    palmInto(mg, p.x, p.y, h, Math.round(wx + wz), 0);
    b.collider(p.x - 0.3, p.x + 0.3, p.y - 0.3, p.y + 0.3, 0, h, true);
    glow.point(p.x, 1.2, p.y, new THREE.Color(0xffc870));
  }
  adopt(b, mg.flush(b));
  b.light(0xffd0a0, 70, 60, f.mid.x + f.out.x * 8, 9, f.mid.y + f.out.y * 8, 0);
  yield 'fontainebleau palms';
}

function* parking(b: DistrictBuilder): Generator<string> {
  const sheet = sheetFor(true);
  const [art, glow] = facadeSheets(b, { wall: '#cfccc4', glass: '#3a3c42', trim: '#b9b5ac', pattern: 'deck', bayW: 8, floorH: 3.1, lit: 0.5, light: '#ffe9c4' }, sheet);
  for (const t of [art, glow]) t.repeat.set(1 / sheet.cells, 1 / sheet.cells);
  const decks = lit(b, { map: art, emissiveMap: glow, roughness: 0.85 }, 0, 0.7);
  const roof = std(b, { color: 0x9a968e, roughness: 0.95 });
  // the map draws the garage inside the podium's outline, on the same three walls: its decks stand a hand before them
  const skin: Ring = inset(local(GARAGE, ORIGIN), -0.4).map((p) => [p.x + ORIGIN.x, p.y + ORIGIN.z]);
  openWalls(b, skin, ORIGIN, 0, 34, decks, 8, 3.1, ROADS);
  openWalls(b, skin, ORIGIN, 34, 35.2, roof, 8, 1.2);
  lid(b, local(GARAGE, ORIGIN), 34, roof);
  clearSolid(b, GARAGE, ORIGIN, 0, 34, ROADS);
  // the stair tower at its south-east corner
  slab(b, x(1350), x(1364), 34, 40, z(-2408), z(-2392), roof);
  yield 'fontainebleau parking';
}

/** The hero loader's entry (src/streaming/heroLoader.ts): registers the one Fontainebleau district. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  return raiseDistrict(registry, {
    id: 'hero-fontainebleau',
    zone: 'Fontainebleau',
    origin: ORIGIN,
    site: SITE,
    seenFrom: 900,
    paving: 0xaaa296,
    estimate: { vertices: 70000, geometryMB: 3, canvasMB: 16 },
    pieces: [tower, base, sidewalk, parking],
  });
}
