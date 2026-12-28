// Planet Hollywood with the Miracle Mile Shops at true size, by hand, where the map puts them: the cream tower's two bent arms and lower wings
// with the gold name on the roof, the round turret at the bend, the mall that wraps the resort behind its Strip front (heroPlanetFront.ts, with Harmon Corner),
// PH Live and the parking. The mall stands open where Planet Hollywood Way runs under it. Numbers: heroPlanetPlan.ts.
// Lab entry: `?district=heroPlanet`.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { Merger, palmInto } from '../world/southKit.ts';
import { paintWall } from '../world/wallPictures.ts';
import { DOORS, isFront } from './heroPlanetBend.ts';
import { harmon, stripFront } from './heroPlanetFront.ts';
import { inset, lid, lit, mesh, picture, slab, std, walls } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import { poolDeck } from './heroPlanetPool.ts';
import { GARAGE, MALL, ORIGIN, ROADS, SITE, THEATRE, TOWER, WING_NORTH, WING_SOUTH } from './heroPlanetPlan.ts';
import { clearSolid, facing, lettering, local, near, openWalls, panel, raiseDistrict, rim, roofFloor, screen, windows } from './rowKit.ts';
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
  const shops = windows(b, { wall: '#c7ad85', night: '#8a6638', glass: '#414855', room: '#ffd9a0', cols: 3, rows: 4, w: 0.6, h: 0.55, band: 'rgba(90,70,45,0.45)' }, 0.8, 0.45);
  const roof = std(b, { color: 0x8c877d, roughness: 0.95 });
  const trim = lit(b, { color: 0xd9cdb4, emissive: 0x9a7a48, roughness: 0.8 }, 0, 0.5);
  // the Strip front is heroPlanetFront.ts's
  openWalls(b, MALL, ORIGIN, 0, 6, (mx) => (isFront(mx) ? null : shops), 12, 6, ROADS);
  openWalls(b, MALL, ORIGIN, 6, MALL_H, (mx) => (isFront(mx) ? null : shops), 8, 5);
  const top = local(MALL, ORIGIN);
  openWalls(b, MALL, ORIGIN, MALL_H, MALL_H + 1.1, trim, 8, 1.1);
  lid(b, top, MALL_H, roof);
  clearSolid(b, MALL, ORIGIN, 0, MALL_H, ROADS, 5, true, (mx, mz) => isFront(mx) && mz > 440);
  roofFloor(b, MALL, ORIGIN, MALL_H);
  yield 'planet mall';

  yield* poolDeck(b, glow, MALL_H, x, z);

  // palms along the sidewalk in front
  const mg = new Merger();
  for (let wz = 430; wz <= 640; wz += 15) {
    const wx = frontAt(wz) - 7;
    // none at 505: it stood in the way from the sidewalk to the Miracle Mile's door
    if (!Number.isFinite(wx) || near(wx, wz, ROADS, 4.5) || Math.abs(wz - 505) < 1 || Object.values(DOORS).some((d) => Math.abs(wz - d) < 7)) continue;
    const h = 9 + ((wz / 15) % 4);
    palmInto(mg, x(wx), z(wz), h, Math.round(wz), 0);
    b.collider(x(wx) - 0.3, x(wx) + 0.3, z(wz) - 0.3, z(wz) + 0.3, 0, h, true);
  }
  adopt(b, mg.flush(b));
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
  // PH Live's walls: precast panels with a rib between, darker towards the roof they stand on
  const precast = (dark: boolean) => picture(b, 128, 256, (g) => {
    g.fillStyle = dark ? '#6b5233' : '#c4b595';
    g.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = 'rgba(70,56,36,0.45)';
      g.fillRect(i * 32, 0, 2, 256);
      g.fillStyle = 'rgba(255,248,230,0.25)';
      g.fillRect(i * 32 + 2, 0, 2, 256);
    }
    g.fillStyle = 'rgba(70,56,36,0.4)';
    for (const at of [0, 128]) g.fillRect(0, at, 128, 3);
    const shade = g.createLinearGradient(0, 0, 0, 256);
    shade.addColorStop(0, 'rgba(50,40,26,0)');
    shade.addColorStop(1, 'rgba(50,40,26,0.4)');
    g.fillStyle = shade;
    g.fillRect(0, 0, 128, 256);
  });
  const stone = lit(b, { map: precast(false), emissive: 0xffffff, emissiveMap: precast(true), roughness: 0.9 }, 0, 0.55);
  const roof = std(b, { color: 0x8c877d, roughness: 0.95 });
  // the car park's decks with the cars on them (wallPictures.ts): 24 metres of wall, two decks high
  const parked = [b.res.canvas(1024, 256), b.res.canvas(512, 128)].map((c) => c.getContext('2d') as CanvasRenderingContext2D);
  paintWall('garage', parked[0], parked[1], 6.8);
  const [cars, lampsOn] = parked.map(({ canvas }) => {
    const t = b.res.texture(new THREE.CanvasTexture(canvas));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  });
  const decks = lit(b, { map: cars, emissive: 0xffffff, emissiveMap: lampsOn, roughness: 0.92 }, 0, 1.1);
  // PH Live's fly tower stands up out of the mall
  openWalls(b, THEATRE, ORIGIN, MALL_H, 31, stone, 8, 11);
  openWalls(b, THEATRE, ORIGIN, 31, 32, std(b, { color: 0xe2d6bc, roughness: 0.8, side: THREE.DoubleSide }), 8, 1);
  lid(b, local(THEATRE, ORIGIN), 31, std(b, { color: 0xb9b2a4, roughness: 0.95 }));
  openWalls(b, GARAGE, ORIGIN, 0, 30, decks, 24, 6, ROADS);
  lid(b, local(GARAGE, ORIGIN), 30, roof);
  clearSolid(b, GARAGE, ORIGIN, 0, 30, ROADS);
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
    estimate: { vertices: 120000, geometryMB: 5, canvasMB: 51 },
    pieces: [mall, stripFront, harmon, tower, back],
  });
}
