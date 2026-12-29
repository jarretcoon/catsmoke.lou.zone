// The hotel tower: ochre walls in tall bays between pale pilasters, cornices, the row of two-storey arches under the roof, lower wing ends, the
// blue-grey roof, and the cupola with its name over the round middle bay. Heights read off photos against the published 120 m roof and 155 m tip.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { inset, lid, lit, local, mesh, picture, std, walls } from './heroBellagioKit.ts';
import type { Ctx, Glow } from './heroBellagioKit.ts';
import { finishWindow, weather } from './facadePaint.ts';
import { ORIGIN, ROTUNDA, TOWER, TOWER_ROOF, WING_ENDS } from './heroBellagioPlan.ts';

const LAMP = new THREE.Color(0xffd48a);

/** 8 windows by 8 floors: a dark window in each bay with a pale pilaster between; some rooms lit at night. `arch` rounds the heads. */
export function facade(b: DistrictBuilder, wall: string, night: string, lamp: number, arch = false, share = 0.24): THREE.MeshStandardMaterial {
  const rooms: boolean[] = Array.from({ length: 64 }, () => b.rand() < share);
  const paint = (g: Ctx, dark: boolean) => {
    g.fillStyle = dark ? night : wall;
    g.fillRect(0, 0, 512, 512);
    if (!dark) weather(g, 512, 512, 0.31);
    // the pilasters, and a sill line under every floor
    g.fillStyle = dark ? 'rgba(255,225,170,0.22)' : 'rgba(255,248,225,0.6)';
    for (let i = 0; i < 8; i++) g.fillRect(i * 64, 0, 13, 512);
    g.fillStyle = dark ? 'rgba(0,0,0,0.25)' : 'rgba(110,80,50,0.25)';
    for (let j = 0; j < 8; j++) g.fillRect(0, j * 64 + 57, 512, 4);
    for (let j = 0; j < 8; j++) {
      for (let i = 0; i < 8; i++) {
        const x = i * 64 + 24;
        const y = j * 64 + 12;
        g.fillStyle = dark ? (rooms[j * 8 + i] ? '#ffe0a0' : '#241a10') : '#46474f';
        g.fillRect(x, y + (arch ? 14 : 0), 29, arch ? 30 : 42);
        if (arch) {
          g.beginPath();
          g.arc(x + 14.5, y + 15, 14.5, Math.PI, 0);
          g.fill();
        }
        finishWindow(g, dark, x, y + (arch ? 14.5 : 0), 29, arch ? 29.5 : 42, { frame: '#e9dcbc', up: arch ? 1 : 1, rail: arch ? undefined : 0.34, round: arch, sill: '#efe2c2' });
      }
    }
  };
  const map = picture(b, 512, 512, (g) => paint(g, false), true, 2);
  const glow = picture(b, 512, 512, (g) => paint(g, true));
  map.repeat.set(1 / 8, 1 / 8);
  glow.repeat.set(1 / 8, 1 / 8);
  return lit(b, { map, emissiveMap: glow, roughness: 0.85 }, 0, lamp);
}

/** One tall arched window to a bay, for the storey under the roof. */
function arches(b: DistrictBuilder): THREE.MeshStandardMaterial {
  const paint = (g: Ctx, dark: boolean) => {
    g.fillStyle = dark ? '#b08a52' : '#ddbb80';
    g.fillRect(0, 0, 128, 256);
    g.fillStyle = dark ? '#ffdc98' : '#f0e2c0';
    g.fillRect(16, 60, 96, 196);
    g.beginPath();
    g.arc(64, 62, 48, Math.PI, 0);
    g.fill();
    g.fillStyle = dark ? '#2a1d10' : '#3f404a';
    g.fillRect(28, 66, 72, 182);
    g.beginPath();
    g.arc(64, 68, 36, Math.PI, 0);
    g.fill();
    g.fillStyle = dark ? '#ffdc98' : '#e8d8b0';
    for (const y of [118, 178]) g.fillRect(28, y, 72, 8);
    g.fillRect(60, 34, 8, 214);
  };
  const map = picture(b, 128, 256, (g) => paint(g, false), true, 2);
  const glow = picture(b, 128, 256, (g) => paint(g, true));
  return lit(b, { map, emissiveMap: glow, roughness: 0.85 }, 0, 0.8);
}

/** A stone band proud of the walls, and by night a line of light along it. */
function cornice(b: DistrictBuilder, glow: Glow, pts: THREE.Vector2[], y0: number, y1: number, proud: number, stone: THREE.Material, light: boolean): void {
  const out = inset(pts, -proud);
  walls(b, out, y0, y1, stone, 4, 2);
  lid(b, out, y1, stone);
  if (!light) return;
  const lip = inset(pts, -proud - 0.25);
  for (let i = 0; i < lip.length; i++) {
    const a = lip[i];
    const c = lip[(i + 1) % lip.length];
    glow.line(new THREE.Vector3(a.x, y1 + 0.15, a.y), new THREE.Vector3(c.x, y1 + 0.15, c.y), LAMP);
  }
}

export function* buildTower(b: DistrictBuilder, glow: Glow): Generator<string> {
  const stucco = facade(b, '#dbb271', '#8d6c42', 0.85);
  const arcade = arches(b);
  const stone = lit(b, { color: 0xeee0bd, emissive: 0xc79a55, roughness: 0.85 }, 0, 0.75);
  const roof = std(b, { color: 0x8298a6, roughness: 0.55, metalness: 0.3, side: THREE.DoubleSide });
  const flat = std(b, { color: 0x77716a, roughness: 0.95 });

  const pts = local(TOWER);
  walls(b, pts, 0, 88, stucco, 3.6, 3.4);
  cornice(b, glow, pts, 30, 31.4, 0.9, stone, true);
  cornice(b, glow, pts, 88, 89.8, 1.1, stone, true);
  walls(b, pts, 89.8, 103.6, arcade, 4.6, 13.8);
  cornice(b, glow, pts, 103.6, 105, 1.0, stone, true);
  walls(b, pts, 105, 111, stucco, 3.6, 3);
  cornice(b, glow, pts, 111, 112.4, 1.1, stone, false);
  lid(b, pts, 111, flat);
  yield 'tower shaft';

  // the top floors, pulled back from the wing ends
  const upper = local(
    TOWER.map((p) => {
      const end = WING_ENDS.find((e) => e.from[0] === p[0] && e.from[1] === p[1]);
      return end ? end.to : p;
    }),
  );
  walls(b, upper, 112.4, TOWER_ROOF - 1.6, stucco, 3.6, 3);
  cornice(b, glow, upper, TOWER_ROOF - 1.6, TOWER_ROOF, 1.0, stone, true);
  const top = inset(upper, 3);
  walls(b, upper, TOWER_ROOF, TOWER_ROOF + 2.6, roof, 4, 4, top);
  lid(b, top, TOWER_ROOF + 2.6, flat);
  // the far view: lit rooms scattered over the shaft, which the haze would otherwise swallow
  const room = LAMP.clone().multiplyScalar(0.55);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const c = pts[(i + 1) % pts.length];
    const n = Math.floor(a.distanceTo(c) / 7.2);
    const out = new THREE.Vector2(a.y - c.y, c.x - a.x).normalize().multiplyScalar(0.3);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      for (let y = 10; y < 86; y += 6.8) {
        if (b.rand() < 0.4) glow.point(a.x + (c.x - a.x) * t + out.x, y, a.y + (c.y - a.y) * t + out.y, room);
      }
    }
  }
  // and a point of light over every arch
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const c = pts[(i + 1) % pts.length];
    const n = Math.floor(a.distanceTo(c) / 4.6);
    const out = new THREE.Vector2(a.y - c.y, c.x - a.x).normalize().multiplyScalar(0.3);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      glow.point(a.x + (c.x - a.x) * t + out.x, 101, a.y + (c.y - a.y) * t + out.y, LAMP);
    }
  }
  yield 'tower top';

  buildCupola(b, glow, stone, roof);
  yield 'cupola';
}

/** The drum with the name, the ring of lit arches, the dome and the finial. */
function buildCupola(b: DistrictBuilder, glow: Glow, stone: THREE.Material, roof: THREE.Material): void {
  const cx = ROTUNDA.x - ORIGIN.x;
  const cz = ROTUNDA.z - ORIGIN.z;
  const drum = (r0: number, r1: number, y0: number, y1: number, m: THREE.Material, sides = 24) =>
    mesh(b, new THREE.CylinderGeometry(r1, r0, y1 - y0, sides), m, cx, (y0 + y1) / 2, cz);
  drum(9.6, 9.6, TOWER_ROOF - 2, 130, stone);
  drum(10.4, 10.4, 130, 131.2, stone);

  // the name, on the face the lake sees
  const name = (color: string, ground: string) =>
    picture(
      b,
      512,
      128,
      (g) => {
        g.fillStyle = ground;
        g.fillRect(0, 0, 512, 128);
        g.fillStyle = color;
        g.font = 'italic 700 92px Georgia, serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('BELLAGIO', 256, 66, 490);
      },
      false,
    );
  const sign = lit(b, { map: name('#6b4712', '#efe2c0'), emissiveMap: name('#fff4cf', '#5a4222'), roughness: 0.7 }, 0.1, 1.4);
  mesh(b, new THREE.CylinderGeometry(9.75, 9.75, 4.6, 24, 1, true, Math.PI / 2 - 1.05, 2.1), sign, cx, 126.6, cz);

  // the colonnade: a lit core behind a ring of columns
  const core = lit(b, { color: 0xc9a86a, emissive: 0xffc466, roughness: 0.8 }, 0, 0.9);
  drum(6.2, 6.2, 131.2, 139.5, core);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    mesh(b, new THREE.CylinderGeometry(0.55, 0.65, 8.3, 8), stone, cx + Math.sin(a) * 8.2, 135.35, cz + Math.cos(a) * 8.2);
    glow.point(cx + Math.sin(a) * 9.8, 140.6, cz + Math.cos(a) * 9.8, LAMP);
    glow.point(cx + Math.sin(a) * 10.6, 131.4, cz + Math.cos(a) * 10.6, LAMP);
  }
  drum(9.6, 9.6, 139.5, 141.2, stone);
  mesh(b, new THREE.SphereGeometry(8.4, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), roof, cx, 141.2, cz).scale.y = 0.85;
  drum(2.2, 2.2, 147.8, 150.6, stone, 8);
  mesh(b, new THREE.ConeGeometry(2.4, 2.4, 8), roof, cx, 151.8, cz);
  mesh(b, new THREE.CylinderGeometry(0.15, 0.3, ROTUNDA.top - 153, 6), stone, cx, (153 + ROTUNDA.top) / 2, cz);
}
