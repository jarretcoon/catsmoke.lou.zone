// Planet Hollywood with the Miracle Mile Shops at true size, by hand, where the map puts them: the cream tower's two bent arms and lower wings
// with the gold name on the roof, the round turret at the bend, the mall that wraps the resort behind its perforated Strip front and screens,
// PH Live, the parking and Harmon Corner. The mall stands open where Planet Hollywood Way runs under it. Numbers: heroPlanetPlan.ts.
// Lab entry: `?district=heroPlanet`.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { Merger, palmInto } from '../world/southKit.ts';
import { inset, lid, lit, mesh, picture, slab, std, walls } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import { CORNER, GARAGE, MALL, ORIGIN, ROADS, SITE, THEATRE, TOWER, WING_NORTH, WING_SOUTH } from './heroPlanetPlan.ts';
import { clearSolid, facing, lettering, local, near, openWalls, panel, raiseDistrict, rim, roofFloor, shopfront, windows } from './rowKit.ts';
import { adopt } from './s1Welcome.ts';
import { clearing } from './laneClear.ts';
import { led } from './ledBoards.ts';
import { show } from './ledArt.ts';
import type { LedPage } from './ledBoards.ts';

const MALL_H = 20;
const TOWER_H = 122;
const WING_H = 80;

const x = (wx: number) => wx - ORIGIN.x;
const z = (wz: number) => wz - ORIGIN.z;

/** Where the mall's Strip front stands at a given z: the westmost crossing of its outline. */
function frontAt(wz: number): number {
  let best = Infinity;
  for (let i = 0, j = MALL.length - 1; i < MALL.length; j = i++) {
    const [ax, az] = MALL[j];
    const [cx, cz] = MALL[i];
    if (az > wz !== cz > wz) best = Math.min(best, ax + ((wz - az) / (cz - az)) * (cx - ax));
  }
  return best;
}

function* mall(b: DistrictBuilder, glow: Glow): Generator<string> {
  // the Strip front's skin: grey panels punched with rows of round holes that glow blue at night
  const holes = (dark: boolean) =>
    picture(b, 256, 256, (g) => {
      g.fillStyle = dark ? '#0d1020' : '#989ba2';
      g.fillRect(0, 0, 256, 256);
      for (let j = 0; j < 8; j++) {
        for (let i = 0; i < 8; i++) {
          g.fillStyle = dark ? ((i + j) % 5 === 0 ? '#8fb0ff' : j % 2 ? '#2c4fa8' : '#4a368f') : '#c3c6cc';
          g.beginPath();
          g.arc(i * 32 + 16 + (j % 2) * 8, j * 32 + 16, 11, 0, Math.PI * 2);
          g.fill();
        }
      }
    });
  const skin = lit(b, { map: holes(false), emissiveMap: holes(true), roughness: 0.5, metalness: 0.25 }, 0.05, 0.9);
  const shops = windows(b, { wall: '#c7ad85', night: '#8a6638', glass: '#414855', room: '#ffd9a0', cols: 3, rows: 4, w: 0.6, h: 0.55, band: 'rgba(90,70,45,0.45)' }, 0.8, 0.45);
  const roof = std(b, { color: 0x8c877d, roughness: 0.95 });
  const trim = lit(b, { color: 0xd9cdb4, emissive: 0x9a7a48, roughness: 0.8 }, 0, 0.5);
  // shopfronts along the sidewalk, the perforated skin above them
  const storefront = shopfront(b, { pier: '#8a8074', night: '#2c2420', fascia: ['#3b1a6e', '#14141a', '#0c4a8f'] });
  openWalls(b, MALL, ORIGIN, 0, 6, (mx) => (mx < 75 ? storefront : shops), 12, 6, ROADS);
  openWalls(b, MALL, ORIGIN, 6, MALL_H, (mx) => (mx < 75 ? skin : shops), 8, 5);
  const top = local(MALL, ORIGIN);
  openWalls(b, MALL, ORIGIN, MALL_H, MALL_H + 1.1, trim, 8, 1.1);
  lid(b, top, MALL_H, roof);
  clearSolid(b, MALL, ORIGIN, 0, MALL_H, ROADS);
  roofFloor(b, MALL, ORIGIN, MALL_H);
  yield 'planet mall';

  // the two pools and their cabanas on the mall's roof
  const water = std(b, { color: 0x2ea6c9, roughness: 0.15, metalness: 0.2 });
  const cloth = std(b, { color: 0xf1ede4, roughness: 0.9 });
  for (const [x0, x1, z0, z1] of [[36, 60, 482, 500], [36, 60, 570, 588]]) {
    slab(b, x(x0), x(x1), MALL_H + 0.05, MALL_H + 0.3, z(z0), z(z1), water);
    b.waterZones.push({ name: 'Planet Hollywood rooftop pool', minX: x0, maxX: x1, minZ: z0, maxZ: z1, y: MALL_H + 0.3 });
    for (let wx = x0; wx <= x1; wx += 8) slab(b, x(wx), x(wx + 3), MALL_H, MALL_H + 3, z(z1 + 2), z(z1 + 5), cloth);
  }

  // the screens on the Strip front, each just proud of the wall where it hangs
  const vTheater = show({ bg: ['#5a2490', '#1b0830'], art: 'curtain', ink: '#c8304e', head: ['V THEATER'], sub: 'SHOWS NIGHTLY', move: 'rays', change: 'doors' });
  const mile = show({ bg: ['#0c5a8f', '#06203c'], art: 'fashion', ink: '#ff5f9a', head: ['MIRACLE', 'MILE SHOPS'], sub: 'SHOP AND DINE', move: 'flow', change: 'push' });
  const live = show({ bg: ['#a02414', '#2a0806'], art: 'guitar', ink: '#ffb23c', head: ['PH LIVE'], sub: 'PLANET HOLLYWOOD', move: 'bars', change: 'blinds' });
  const cabo = show({ bg: ['#12404a', '#0a1016'], art: 'cocktail', head: ['CABO WABO'], sub: 'CANTINA', color: '#ffd23c', move: 'water', change: 'wipe' });
  const shows: [number, LedPage[]][] = [
    [446, [vTheater, mile]],
    [532, [mile, live, vTheater]],
    [610, [live, mile]],
    [642, [cabo, mile]],
  ];
  for (const [i, [wz, pages]] of shows.entries()) {
    // proud of the furthest the wall reaches anywhere behind it, so no bulge cuts into the letters
    const wx = Math.min(...Array.from({ length: 18 }, (_, i) => frontAt(wz - 8.5 + i))) - 0.7;
    led(b, { w: 17, h: 9.5, px: 22, hold: i % 2 ? 6 : 7, pages }).face(x(wx), 12.5, z(wz), -Math.PI / 2);
  }
  // the white drum with the red M at the mall's door
  const white = lit(b, { color: 0xf2f0ea, emissive: 0x8a8070, roughness: 0.6 }, 0, 0.7);
  const dz = 500;
  const dx = frontAt(dz) - 3;
  mesh(b, new THREE.CylinderGeometry(5, 5, 24, 20), white, x(dx), 12, z(dz));
  const red = lettering(b, 'M', 6, 7, { color: '#c8102e', font: 'bold 100px Arial, sans-serif' });
  const name = lettering(b, 'MIRACLE MILE SHOPS', 9, 1.6, { color: '#c8102e', back: '#f7f5ef' });
  panel(b, red, x(dx - 5.15), 18, z(dz), 6, 7, -Math.PI / 2);
  panel(b, name, x(dx - 5.15), 12.5, z(dz), 9, 1.6, -Math.PI / 2);
  b.collider(x(dx) - 4, x(dx) + 4, z(dz) - 4, z(dz) + 4, 0, 24, true);
  yield 'planet screens';

  // palms along the sidewalk in front
  const mg = new Merger();
  for (let wz = 430; wz <= 640; wz += 15) {
    const wx = frontAt(wz) - 7;
    if (!Number.isFinite(wx) || near(wx, wz, ROADS, 4.5) || Math.abs(wz - dz) < 9) continue;
    const h = 9 + ((wz / 15) % 4);
    palmInto(mg, x(wx), z(wz), h, Math.round(wz), 0);
    b.collider(x(wx) - 0.3, x(wx) + 0.3, z(wz) - 0.3, z(wz) + 0.3, 0, h, true);
  }
  adopt(b, mg.flush(b));
  const front = new THREE.Color(0x7aa8ff);
  for (let wz = 420; wz < 640; wz += 12) glow.line(new THREE.Vector3(x(frontAt(wz) - 0.5), MALL_H + 1.2, z(wz)), new THREE.Vector3(x(frontAt(wz + 12) - 0.5), MALL_H + 1.2, z(wz + 12)), front);
  b.light(0x9ab8ff, 70, 60, x(-4), 10, z(520), 0);
  b.light(0xffc890, 60, 50, x(2), 9, z(610), 0);
}

function* tower(b: DistrictBuilder, glow: Glow): Generator<string> {
  const cream = windows(b, { wall: '#e3d3ae', night: '#b9873c', glass: '#3a4252', room: '#ffe2aa', cols: 4, rows: 8, w: 0.36, h: 0.84 }, 0.95);
  const arches = windows(b, { wall: '#e8d9b6', night: '#d3a24e', glass: '#3a4252', room: '#ffe9bd', cols: 3, rows: 1, w: 0.5, h: 0.75, arch: true }, 1.1, 0.7);
  const stone = lit(b, { color: 0xe6d8b6, emissive: 0xc09244, roughness: 0.85 }, 0, 0.65);
  const roof = std(b, { color: 0x77736a, roughness: 0.95 });
  const gold = new THREE.Color(0xffd27a);

  const cornice = (ring: typeof TOWER, y: number, out: number, h: number) => {
    const pts = inset(local(ring, ORIGIN), -out);
    walls(b, pts, y, y + h, stone, 4, 2);
    lid(b, pts, y + h, stone);
  };
  openWalls(b, TOWER, ORIGIN, MALL_H, TOWER_H - 16, cream, 12, 3.1);
  openWalls(b, TOWER, ORIGIN, TOWER_H - 16, TOWER_H - 9, arches, 9, 7);
  openWalls(b, TOWER, ORIGIN, TOWER_H - 9, TOWER_H - 1.5, cream, 12, 3.1);
  cornice(TOWER, TOWER_H - 16.8, 0.7, 0.8);
  cornice(TOWER, TOWER_H - 1.5, 1, 1.5);
  lid(b, local(TOWER, ORIGIN), TOWER_H - 1.4, roof);
  rim(glow, inset(local(TOWER, ORIGIN), -1.2), TOWER_H + 0.2, gold);
  yield 'planet tower';

  for (const wing of [WING_SOUTH, WING_NORTH]) {
    openWalls(b, wing, ORIGIN, MALL_H, WING_H - 8, cream, 12, 3.1);
    openWalls(b, wing, ORIGIN, WING_H - 8, WING_H - 1.2, arches, 9, 6.8);
    cornice(wing, WING_H - 1.2, 0.8, 1.2);
    lid(b, local(wing, ORIGIN), WING_H - 0.9, roof);
    rim(glow, inset(local(wing, ORIGIN), -1), WING_H + 0.2, gold);
  }
  yield 'planet wings';

  // the round turret where the arms meet: small arched windows and a shallow dome
  const bend = TOWER.reduce((a, c) => (c[0] < a[0] ? c : a));
  const round = windows(b, { wall: '#e6d6b2', night: '#c4913f', glass: '#3a4252', room: '#ffe2aa', cols: 12, rows: 8, w: 0.45, h: 0.62, arch: true }, 1);
  const drum = new THREE.CylinderGeometry(8.5, 8.5, 52, 28, 1, true);
  const uv = drum.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * 13);
  const bx = x(bend[0] + 1.5);
  const bz = z(bend[1]);
  mesh(b, drum, round, bx, MALL_H + 26, bz);
  mesh(b, new THREE.CylinderGeometry(9.4, 9.4, 1.4, 28), stone, bx, MALL_H + 52.7, bz);
  mesh(b, new THREE.SphereGeometry(8, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), stone, bx, MALL_H + 53.4, bz).scale.y = 0.45;

  // the name in gold on the two faces that look at the Strip, the round "ph" on the north one, and a tall show banner under each
  // the two longest faces that look at the Strip, the north one first
  const faces = facing(TOWER, ORIGIN, -1, 0)
    .slice(0, 2)
    .sort((a, c) => a.mid.y - c.mid.y);
  const words: [string, number][] = [['planet', 30], ['hollywood', 40]];
  const badge = lit(
    b,
    (() => {
      const art = picture(b, 256, 256, (g) => {
        g.strokeStyle = '#e8b040';
        g.lineWidth = 16;
        g.beginPath();
        g.arc(128, 128, 112, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = '#f2c35a';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = "bold 130px 'Arial Rounded MT Bold', Arial, sans-serif";
        g.fillText('ph', 128, 122);
      }, false);
      return { map: art, emissiveMap: art, alphaTest: 0.45, roughness: 0.4 };
    })(),
    0.2,
    1.2,
  );
  const banners = [
    show({ bg: ['#1b2a6b', '#5a1a78'], art: 'singer', ink: '#ff9ad8', head: ['PH LIVE'], sub: 'CONCERTS', move: 'rays', change: 'rise' }),
    show({ bg: ['#7a1410', '#1c0504'], art: 'ball', ink: '#ffb23c', head: ['PLANET', 'HOLLYWOOD'], move: 'sparkle', change: 'blocks' }),
  ];
  faces.forEach((f, i) => {
    const [word, w] = words[i] ?? words[0];
    const face = Math.atan2(f.out.x, f.out.y);
    const wide = Math.min(w, f.len - 2);
    const at = (along: number, proud: number) => f.mid.clone().addScaledVector(f.along, along).addScaledVector(f.out, proud);
    const p = at(0, 1.4);
    panel(b, lettering(b, word, wide, 11, { color: '#c98e1f', night: 1.5, day: 0.2 }), p.x, TOWER_H + 5, p.y, wide, 11, face);
    const q = at(0, 0.45);
    const across = Math.min(14, f.len - 4);
    led(b, { w: across, h: 30, px: 12, hold: 8, pages: [banners[i % 2], banners[(i + 1) % 2]] }).face(q.x, 62, q.y, face);
    if (i === 0) {
      const r = at(-f.len * 0.34, 0.5);
      panel(b, badge, r.x, TOWER_H - 24, r.y, 9, 9, face);
    }
  });
  yield 'planet names';
}

function* back(b: DistrictBuilder, glow: Glow): Generator<string> {
  const stone = lit(b, { color: 0xc9bb9c, emissive: 0x7a5c34, roughness: 0.9 }, 0, 0.4);
  const roof = std(b, { color: 0x8c877d, roughness: 0.95 });
  const decks = windows(b, { wall: '#bdb4a3', night: '#4a4436', glass: '#262624', room: '#8f8a70', cols: 1, rows: 1, w: 1, h: 0.45 }, 0.8, 1);
  const shops = windows(b, { wall: '#3d3f46', night: '#262834', glass: '#54606e', room: '#ffe0aa', cols: 4, rows: 3, w: 0.8, h: 0.6 }, 1, 0.6);
  // PH Live's fly tower stands up out of the mall
  openWalls(b, THEATRE, ORIGIN, MALL_H, 31, stone, 8, 5);
  lid(b, local(THEATRE, ORIGIN), 31, roof);
  openWalls(b, GARAGE, ORIGIN, 0, 30, decks, 8, 3, ROADS);
  lid(b, local(GARAGE, ORIGIN), 30, roof);
  clearSolid(b, GARAGE, ORIGIN, 0, 30, ROADS);
  const corner = shopfront(b, { pier: '#4a4c54', night: '#22242c', fascia: ['#0b5d42', '#8c1c13', '#1b2a6b'] });
  openWalls(b, CORNER, ORIGIN, 0, 5, corner, 12, 5, ROADS);
  openWalls(b, CORNER, ORIGIN, 5, 14, shops, 14, 4.5, ROADS);
  lid(b, local(CORNER, ORIGIN), 14, roof);
  clearSolid(b, CORNER, ORIGIN, 0, 14, ROADS);
  led(b, {
    w: 20, h: 8, px: 22, hold: 7,
    pages: [
      show({ bg: ['#0b5a3e', '#04201a'], art: 'fashion', ink: '#7ff0b0', head: ['HARMON', 'CORNER'], sub: 'ON THE STRIP', move: 'flow', change: 'wipe' }),
      show({ bg: ['#8c1c4a', '#240612'], art: 'plate', head: ['EAT WITH', 'A VIEW'], sub: 'LEVEL 2 AND 3', move: 'drift', change: 'blocks' }),
    ],
  }).face(x(Math.min(...CORNER.map((p) => p[0])) - 0.6), 9, z(686), -Math.PI / 2);
  rim(glow, local(GARAGE, ORIGIN), 30.3, new THREE.Color(0xb8a070));
  yield 'planet back';
}

/** The hero loader's entry (src/streaming/heroLoader.ts): registers the one Planet Hollywood district. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  return raiseDistrict(registry, {
    id: 'hero-planet',
    zone: 'Planet Hollywood',
    origin: ORIGIN,
    site: SITE,
    seenFrom: 400,
    paving: 0xa89e8c,
    estimate: { vertices: 120000, geometryMB: 5, canvasMB: 32.5 },
    pieces: [mall, tower, back],
  });
}
