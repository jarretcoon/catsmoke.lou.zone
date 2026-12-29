// The Big Apple Coaster's way in on the true-size map: from the casino's back door through a brick hall, up the stairs, and out on the platform beside the real
// track, which runs through this corner of the block ten metres up (heroNynyRide.ts). Built in the old map's numbers like the casino it joins (insides.ts, NYNY).
import * as THREE from 'three';
import { NYNY } from '../gameplay/insides.ts';
import { stairs } from '../world/buildings';
import type { WorldBuilder } from '../world/builder';
import { basic, mat, mesh, neonSign } from '../world/props';
import { NYNY_BOARD } from './heroNynyBoard.ts';

const picture = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.MeshBasicMaterial => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map });
};

/** Manhattan at dusk, lit windows and all, for the platform's long wall. */
const skyline = (): THREE.MeshBasicMaterial =>
  picture(2048, 256, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, '#141a44');
    sky.addColorStop(0.7, '#8a3a5a');
    sky.addColorStop(1, '#f09a4a');
    g.fillStyle = sky;
    g.fillRect(0, 0, 2048, 256);
    let seed = 7;
    const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let layer = 0; layer < 2; layer++) {
      for (let x = -10; x < 2048; ) {
        const w = 26 + rnd() * 52;
        const h = (layer ? 50 : 90) + rnd() * (layer ? 90 : 110);
        g.fillStyle = layer ? '#0c0f22' : '#252a4e';
        g.fillRect(x, 256 - h, w, h);
        if (rnd() > 0.72) g.fillRect(x + w / 2 - 2, 256 - h - 26, 4, 26);
        g.fillStyle = layer ? '#ffd98a' : '#c79a72';
        for (let y = 256 - h + 7; y < 250; y += 9) for (let u = x + 5; u < x + w - 5; u += 8) if (rnd() > 0.55) g.fillRect(u, y, 3, 4);
        x += w + rnd() * 6;
      }
    }
  });

/** Old brick, in the casino's street-front manner. */
const brick = (): THREE.CanvasTexture => {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c9b8a4';
  g.fillRect(0, 0, 256, 256);
  let seed = 11;
  const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let r = 0; r < 16; r++) for (let i = -1; i < 9; i++) {
    g.fillStyle = `hsl(${8 + rnd() * 8}, ${38 + rnd() * 12}%, ${26 + rnd() * 9}%)`;
    g.fillRect(i * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

export function nynyStation(b: WorldBuilder): void {
  // world numbers in, old numbers out (the casino is moved, not turned)
  const X = (x: number): number => NYNY.turn.back(x, 0)[0];
  const Z = (z: number): number => NYNY.turn.back(0, z)[1];
  const F = NYNY_BOARD.floor;
  const bricks = brick();
  const wallMat = (len: number, h: number): THREE.MeshStandardMaterial => {
    const t = bricks.clone();
    t.repeat.set(len / 2, h / 2);
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
  };
  const wall = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number): void => {
    b.box(X((x0 + x1) / 2), y0, Z((z0 + z1) / 2), x1 - x0, y1 - y0, z1 - z0, wallMat(Math.max(x1 - x0, z1 - z0), y1 - y0), true);
  };
  const dark = mat(0x17181d, 0.9);
  const steel = mat(0xb8bcc6, 0.3, 0.8);
  const yellow = mat(0xf4c21b, 0.5);
  const white = basic(0xfff0cf);
  const slab = (x0: number, x1: number, z0: number, z1: number, y: number, h: number, m: THREE.Material): void => {
    b.add(mesh(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), m), X((x0 + x1) / 2), y + h / 2, Z((z0 + z1) / 2));
  };
  const solid = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, isWall = false): void => {
    b.collider(X(x0), X(x1), Z(z0), Z(z1), y0, y1, isWall);
  };
  // a floor of black and yellow squares, like a cab's side
  const checks = (len: number, wide: number): THREE.MeshStandardMaterial => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    for (let i = 0; i < 4; i++) {
      g.fillStyle = (i + (i >> 1)) % 2 ? '#d9a81a' : '#1c1c20';
      g.fillRect((i % 2) * 32, (i >> 1) * 32, 32, 32);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(wide / 1.2, len / 1.2);
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });
  };

  // ---- the hall behind the casino's back door (x -105 to -91.4, z 1353 to 1389)
  const [hx0, hx1, hz0, hz1] = [-105, -91.4, 1353, 1388.95];
  b.floor(X((hx0 + hx1) / 2), Z((hz0 + hz1) / 2), hx1 - hx0, hz1 - hz0, mat(0x3a3430, 0.8), 0.02);
  b.floor(X(-98.2), Z((hz0 + hz1) / 2), 3.6, hz1 - hz0, checks(hz1 - hz0, 3.6), 0.03);
  wall(hx0 - 0.2, hx0, hz0, hz1, 0, 5.2);
  wall(hx1, hx1 + 0.2, hz0, hz1, 0, 5.2);
  slab(hx0, hx1, hz0, hz1, 5, 0.2, dark);
  // lit boards of the ride along both walls
  const facts = [
    ['203 FT', 'AT THE TOP OF THE LIFT'],
    ['67 MPH', 'DOWN THE FIRST DROP'],
    ['4,777 FT', 'OF TRACK ROUND THE TOWERS'],
    ['OPENED 1997', 'WITH THE HOTEL'],
  ];
  facts.forEach(([big, small], i) => {
    const west = i % 2 === 0;
    b.add(neonSign(big, '#1a0a0a', '#ffd23a', 4.6, 1.5, small, 0.08), X(west ? hx0 + 0.06 : hx1 - 0.06), 2.6, Z(1380 - (i >> 1) * 14), west ? Math.PI / 2 : -Math.PI / 2);
  });
  for (let z = 1385; z > hz0 + 2; z -= 7) {
    slab(-102, -94.4, z - 0.3, z + 0.3, 4.93, 0.06, white);
    b.light(0xffe2b0, 9, 13, X(-98.2), 4.2, Z(z), 0.8);
  }

  // ---- the stairs (z 1353 up to 1331), ten metres of them
  const [sx0, sx1, sz0] = [-102.6, -93.8, 1331];
  stairs(b, X(-98.2), Z(hz0), '-z', sx1 - sx0, F, hz0 - sz0, mat(0x5a5550, 0.85));
  wall(sx0 - 0.2, sx0, sz0, hz0, 0, 14.4);
  wall(sx1, sx1 + 0.2, sz0, hz0, 0, 14.4);
  wall(hx0 - 0.2, sx0, hz0 - 0.2, hz0, 0, 5.2);
  wall(sx1, hx1 + 0.2, hz0 - 0.2, hz0, 0, 5.2);
  wall(sx0, sx1, hz0 - 0.2, hz0, 5, 14.4);
  b.add(neonSign('BIG APPLE COASTER', '#7a0f1a', '#ffffff', 8, 1.2, 'TO THE CABS', 0.1), X(-98.2), 4.3, Z(hz0) + 0.12, 0);
  for (const x of [sx0 + 0.12, sx1 - 0.12]) {
    const len = Math.hypot(hz0 - sz0, F);
    const rail = mesh(new THREE.CylinderGeometry(0.04, 0.04, len, 6), steel, X(x), F / 2 + 1, Z((hz0 + sz0) / 2));
    rail.rotation.x = Math.atan2(hz0 - sz0, F);
    b.add(rail);
  }

  // ---- the platform hall (x -147.4 to -92, z 1307 to 1331), and the pit the track lies in
  const [px0, px1, pz0, pz1] = [-147.4, -92, 1307, sz0];
  const { edge, track } = NYNY_BOARD;
  slab(edge, px1, pz0, pz1, F - 0.5, 0.5, mat(0x4a4642, 0.85));
  solid(edge, px1, pz0, pz1, F - 1.2, F);
  slab(edge, edge + 0.5, pz0, pz1, F, 0.015, yellow);
  b.add(new THREE.Mesh(new THREE.PlaneGeometry(px1 - edge - 4, 3.2).rotateX(-Math.PI / 2), checks(3.2, px1 - edge - 4)), X((edge + px1) / 2), F + 0.012, Z(1319));
  slab(px0, edge, pz0, pz1, F - 1.3, 0.1, dark);
  solid(px0, edge, pz0, pz1, F - 2, F - 1.2);
  slab(px0, px1, pz0, pz1, 14.4, 0.2, dark);
  wall(px0 - 0.2, px0, pz0, pz1, F - 1.3, 14.4);
  wall(px1, px1 + 0.2, pz0, pz1, F, 14.4);
  // both end walls, with the track's openings hung with black strips a train pushes through
  const [tx0, tx1] = [track - 1.7, track + 1.7];
  for (const [z0, z1, gapAt] of [[pz0 - 0.2, pz0, 'north'], [pz1, pz1 + 0.2, 'south']] as const) {
    wall(px0, tx0, z0, z1, F - 1.3, 14.4);
    if (gapAt === 'north') wall(tx1, px1, z0, z1, F - 1.3, 14.4);
    else {
      wall(tx1, sx0, z0, z1, F - 1.3, 14.4);
      wall(sx1, px1, z0, z1, F - 1.3, 14.4);
    }
    wall(tx0, tx1, z0, z1, 13.2, 14.4);
    slab(tx0, tx1, z0 + 0.05, z1 - 0.05, F - 1.3, 4.5, basic(0x050507));
    solid(tx0, tx1, z0, z1, F - 1.3, 14.4, true);
    for (let x = tx0 + 0.15; x < tx1; x += 0.3) slab(x - 0.12, x + 0.12, z0 - 0.02, z1 + 0.02, F - 1.1, 4.3, mat(0x1c1d22, 0.6));
  }
  // the long wall: Manhattan at dusk between two strips of light
  const mural = new THREE.Mesh(new THREE.PlaneGeometry(44, 3.4), skyline());
  b.add(mural, X(-117.5), F + 2.2, Z(pz0) + 0.02, 0);
  for (const y of [F + 0.42, F + 3.98]) slab(-139.6, -95.4, pz0, pz0 + 0.08, y, 0.06, white);
  b.add(neonSign('BIG APPLE COASTER', '#1a0a0a', '#ffd23a', 9, 1.3, 'ONE LAP IN A YELLOW CAB', 0.1), X(-130), F + 3.3, Z(pz1) - 0.14, Math.PI);
  b.add(neonSign('54 INCHES TO RIDE', '#0b3a8a', '#ffffff', 3.4, 0.9, 'CATS SIT IN THE FIRST CAB', 0.08), X(-139.4), F + 1.9, Z(pz1) - 0.12, Math.PI);
  // a rail along the edge, open where the cabs' doors are: beside the first cab for him, and by each of the others
  for (let z = pz0; z < pz1 - 0.2; z += 2.75) {
    const [a, c] = [z + 0.55, Math.min(z + 2.2, pz1)];
    if (a > 1310 && a < 1313.5) continue;
    slab(edge + 0.55, edge + 0.61, a, c, F + 1.0, 0.06, steel);
    slab(edge + 0.55, edge + 0.61, a, c, F + 0.5, 0.05, steel);
    for (const q of [a, c]) slab(edge + 0.55, edge + 0.61, q - 0.03, q + 0.03, F, 1.06, steel);
    solid(edge + 0.5, edge + 0.66, a, c, F, F + 1.06, true);
  }
  // the queue: two lanes of rail from the stairs to the front of the train
  for (const z of [1316.4, 1321.6]) {
    slab(-134, -106, z - 0.03, z + 0.03, F + 1.0, 0.06, steel);
    for (let x = -134; x <= -106; x += 4) slab(x - 0.03, x + 0.03, z - 0.03, z + 0.03, F, 1.0, steel);
    solid(-134, -106, z - 0.08, z + 0.08, F, F + 1.06, true);
  }
  for (let x = -137; x < px1 - 3; x += 9) {
    slab(x - 0.3, x + 0.3, pz0 + 3, pz1 - 3, 14.32, 0.06, white);
    b.light(0xffe2b0, 10, 16, X(x), 13.2, Z(1319), 0.8);
  }
  b.light(0xffd23a, 9, 12, X(-141), 13, Z(1311), 0.8);
  b.zone('Big Apple Coaster Station', X(px0), X(px1), Z(pz0), Z(pz1));
  b.zone('Big Apple Coaster', X(hx0), X(hx1), Z(sz0), Z(hz1));
  b.staticMarkers.push({ x: X(-98.2), z: Z(1384), color: '#ffd23a', glyph: '⛟', size: 2.6 });
  b.crowd.tourists.push({ pts: [[X(-100), Z(1386)], [X(-100), Z(1356)]], prop: 'camera' });
}
