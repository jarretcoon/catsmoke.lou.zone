// The hotel tower: four cream wings with rows of tall windows and pilasters, a cornice, the blue mansard roof with its dormers, and a taller
// pavilion roof at each wing's end. Floodlit gold at night.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { inset, lid, lit, local, mesh, picture, std, walls } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import { finishWindow, weather } from './facadePaint.ts';
import { HOTEL, HOTEL_HEIGHT, ORIGIN, PODIUM_HEIGHT, WING_ENDS } from './heroParisPlan.ts';

/** A cream stone facade of 8 bays by 8 floors, with a pilaster every other bay; the same floodlit with some rooms lit at night. */
export function stoneFacade(b: DistrictBuilder, wall: string, night: string, lamp: number, arch = false): THREE.MeshStandardMaterial {
  const rooms: boolean[] = Array.from({ length: 64 }, () => b.rand() < 0.2);
  const paint = (g: Ctx, dark: boolean) => {
    g.fillStyle = dark ? night : wall;
    g.fillRect(0, 0, 512, 512);
    if (!dark) weather(g, 512, 512, 0.62);
    g.fillStyle = dark ? 'rgba(0,0,0,0.22)' : 'rgba(110,90,60,0.22)';
    for (let j = 0; j < 8; j++) g.fillRect(0, j * 64 + 58, 512, 5);
    g.fillStyle = dark ? 'rgba(255,240,200,0.18)' : 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 9, 512);
    for (let j = 0; j < 8; j++) {
      for (let i = 0; i < 8; i++) {
        const x = i * 64 + 22;
        const y = j * 64 + 14;
        g.fillStyle = dark ? (rooms[j * 8 + i] ? '#ffe3ae' : '#2a2016') : '#4a5160';
        g.fillRect(x, y + (arch ? 10 : 0), 22, arch ? 30 : 40);
        if (arch) {
          g.beginPath();
          g.arc(x + 11, y + 11, 11, Math.PI, 0);
          g.fill();
        }
        // French windows: two leaves, a rail, and an iron balcony before them
        const head = y + (arch ? 11 : 0);
        const foot = y + 40;
        finishWindow(g, dark, x, head, 22, foot - head, { frame: '#f2ecdc', rail: arch ? undefined : 0.24, round: arch, sill: '#efe6d0' });
        if (dark) continue;
        g.fillStyle = 'rgba(28,26,30,0.85)';
        g.fillRect(x - 2, foot - 11, 26, 1.2);
        g.fillRect(x - 2, foot - 1.4, 26, 1.2);
        for (let k = 0; k <= 10; k++) g.fillRect(x - 2 + k * 2.52, foot - 11, 0.7, 11);
      }
    }
  };
  const map = picture(b, 512, 512, (g) => paint(g, false), true, 2);
  const glow = picture(b, 512, 512, (g) => paint(g, true));
  map.repeat.set(1 / 8, 1 / 8);
  glow.repeat.set(1 / 8, 1 / 8);
  return lit(b, { map, emissiveMap: glow, roughness: 0.85 }, 0, lamp);
}

export function* buildHotel(b: DistrictBuilder, glow: Glow): Generator<string> {
  const cream = stoneFacade(b, '#ebe1c8', '#cfa650', 1.05);
  const stone = lit(b, { color: 0xede4cc, emissive: 0xc49a52, roughness: 0.85 }, 0, 0.6);
  const roof = std(b, { color: 0x5585ab, roughness: 0.45, metalness: 0.35, side: THREE.DoubleSide });
  const flat = std(b, { color: 0x6d6a62, roughness: 0.95 });
  const lamp = new THREE.Color(0xffd48a);

  const pts = local(HOTEL);
  const eaves = HOTEL_HEIGHT - 9;
  walls(b, pts, PODIUM_HEIGHT, eaves, cream, 3.4, 2.9);
  // the cornice, a little proud of the walls, and the one below the top two floors
  for (const [y0, y1] of [[eaves, eaves + 1.6], [eaves - 8, eaves - 7.1], [PODIUM_HEIGHT + 9, PODIUM_HEIGHT + 10]]) {
    const out = inset(pts, -0.7);
    walls(b, out, y0, y1, stone, 4, 2);
    lid(b, out, y1, stone);
  }
  // the mansard
  const top = inset(pts, 3.2);
  walls(b, pts, eaves + 1.6, HOTEL_HEIGHT - 1, roof, 4, 8, top);
  lid(b, top, HOTEL_HEIGHT - 1, flat);
  // the roof's edges picked out in light, so the shape still reads from half a mile
  const eaveLine = inset(pts, -1);
  const ridge = inset(pts, 3);
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    glow.line(new THREE.Vector3(eaveLine[i].x, eaves + 1.9, eaveLine[i].y), new THREE.Vector3(eaveLine[j].x, eaves + 1.9, eaveLine[j].y), lamp);
    glow.line(new THREE.Vector3(ridge[i].x, HOTEL_HEIGHT - 0.6, ridge[i].y), new THREE.Vector3(ridge[j].x, HOTEL_HEIGHT - 0.6, ridge[j].y), lamp);
  }
  yield 'hotel walls';

  // dormers along the roof's long faces, and a lit point under each for the far view
  const dormer = new THREE.BoxGeometry(1.5, 2.6, 1.4);
  const hood = new THREE.ConeGeometry(1.25, 1.2, 4);
  hood.rotateY(Math.PI / 4);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const c = pts[(i + 1) % pts.length];
    const len = a.distanceTo(c);
    if (len < 14) continue;
    const outward = new THREE.Vector2(a.y - c.y, c.x - a.x).normalize();
    const angle = -Math.atan2(c.y - a.y, c.x - a.x);
    const n = Math.floor(len / 5.5);
    for (let k = 1; k < n; k++) {
      const t = k / n;
      const px = a.x + (c.x - a.x) * t - outward.x * 0.9;
      const pz = a.y + (c.y - a.y) * t - outward.y * 0.9;
      mesh(b, dormer, stone, px, eaves + 3.4, pz).rotation.y = angle;
      mesh(b, hood, roof, px, eaves + 5.3, pz).rotation.y = angle;
      glow.point(px + outward.x * 1.6, eaves + 1.2, pz + outward.y * 1.6, lamp);
    }
    // some rooms that show from far off
    for (let k = 0; k < Math.round(len / 3.4); k++) {
      for (let y = PODIUM_HEIGHT + 14; y < eaves - 9; y += 2.9) {
        if (b.rand() > 0.05) continue;
        const t = (k + 0.5) / Math.round(len / 3.4);
        glow.point(a.x + (c.x - a.x) * t + outward.x * 0.2, y, a.y + (c.y - a.y) * t + outward.y * 0.2, lamp);
      }
    }
  }

  // the pavilion at each wing's end: a taller blue roof with a finial, between two round corner turrets
  const mid = new THREE.Vector2(199.5 - ORIGIN.x, 271 - ORIGIN.z);
  const gilt = std(b, { color: 0xd8a63a, roughness: 0.35, metalness: 0.8 });
  const cap = new THREE.CylinderGeometry(0.62, 1, 9, 4, 1);
  cap.rotateY(Math.PI / 4);
  cap.scale(9.6, 1, 9.6);
  for (const end of WING_ENDS) {
    const x = end.x - ORIGIN.x;
    const z = end.z - ORIGIN.z;
    const out = new THREE.Vector2(x, z).sub(mid).normalize();
    const angle = Math.PI / 4;
    const cx = x - out.x * 6.5;
    const cz = z - out.y * 6.5;
    mesh(b, new THREE.BoxGeometry(13.6, 9, 13.6), stone, cx, eaves + 1, cz).rotation.y = angle;
    mesh(b, cap, roof, cx, eaves + 10, cz).rotation.y = angle;
    mesh(b, new THREE.CylinderGeometry(0.12, 0.3, 5, 6), gilt, cx, eaves + 17, cz);
    glow.point(cx, eaves + 19, cz, lamp);
    for (const s of [-1, 1]) {
      const tx = x - out.y * s * 8.6 - out.x * 1.2;
      const tz = z + out.x * s * 8.6 - out.y * 1.2;
      mesh(b, new THREE.CylinderGeometry(1.7, 1.7, eaves - PODIUM_HEIGHT - 4, 12), stone, tx, (eaves + PODIUM_HEIGHT + 4) / 2, tz);
      mesh(b, new THREE.ConeGeometry(2.3, 4.5, 12), roof, tx, eaves + 6.2, tz);
    }
  }
}
