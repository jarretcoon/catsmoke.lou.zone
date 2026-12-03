import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { stairs } from './buildings';
import { mat, mesh, neonSign } from './props';

/*
 * The High Roller's own base, from the photos: the wheel hangs from a hub between two pairs of big round white
 * tubes (the A-frame), each tube footed on a concrete pier clear of the plaza, and its pods board inside a glass
 * station building at the foot of the wheel: a raised deck with the glass walls, a flat white roof with a cyan
 * edge and the "HIGH ROLLER / THE LINQ OBSERVATION WHEEL" sign over the stairs. (It used to share its ground with
 * the LINQ garage; the garage is on the Koval side now, north of the promenade, as in OSM.)
 */
export function highRollerBase(b: WorldBuilder, wx: number, zc: number, wcy: number, stationY: number): void {
  const white = mat(0xf3f5f8, 0.35, 0.3);
  const concrete = mat(0x8d9096, 0.9);
  const dark = mat(0x3a3f4a, 0.5, 0.3);

  // ---- the A-frame: two pairs of round tubes from the hub down to piers 13 m either side of the wheel's face
  const foot = 13;
  const len = Math.hypot(foot, wcy);
  const tilt = Math.atan2(foot, wcy);
  for (const sx of [-3.1, 3.1]) {
    for (const sz of [-1, 1]) {
      const leg = mesh(new THREE.CylinderGeometry(0.5, 0.78, len, 12), white, wx + sx, wcy / 2, zc + (sz * foot) / 2);
      leg.rotation.x = -sz * tilt;
      b.add(leg);
    }
  }
  const hub = mesh(new THREE.CylinderGeometry(1.5, 1.5, 7.6, 16), white, wx, wcy, zc);
  hub.rotation.z = Math.PI / 2;
  b.add(hub);
  // the spine between the two pairs of legs, from the station roof up to the hub (it's in the photos, too)
  const spineBase = 6.9;
  b.add(mesh(new THREE.CylinderGeometry(0.5, 0.6, wcy - spineBase, 12), white, wx, (wcy + spineBase) / 2, zc));
  for (const sz of [-1, 1]) b.box(wx, 0, zc + sz * foot, 9, 1.3, 3.6, concrete, true);

  // ---- the station: raised deck, glass walls, roof
  const x0 = wx - 7;
  const x1 = wx + 9;
  const dz = 4;
  b.box((x0 + x1) / 2, 0, zc, x1 - x0, stationY, dz * 2, dark);
  stairs(b, wx - 17, zc, '+x', 4, stationY, 10, dark);
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.26, roughness: 0.05, metalness: 0.3, side: THREE.DoubleSide, depthWrite: false });
  const roofY = 6.7;
  const wallH = roofY - stationY - 0.2;
  for (const sz of [-1, 1]) {
    b.add(mesh(new THREE.BoxGeometry(x1 - x0, wallH, 0.06), glass, (x0 + x1) / 2, stationY + wallH / 2, zc + sz * (dz - 0.1)));
    b.collider(x0, x1, zc + sz * dz - 0.25, zc + sz * dz + 0.25, stationY, stationY + wallH, true);
    for (let x = x0; x <= x1 + 0.01; x += 4) b.add(mesh(new THREE.BoxGeometry(0.16, wallH, 0.16), white, x, stationY + wallH / 2, zc + sz * (dz - 0.1)));
    b.add(mesh(new THREE.BoxGeometry(x1 - x0, 0.9, 0.12), white, (x0 + x1) / 2, stationY + 0.45, zc + sz * (dz - 0.1)));
  }
  b.add(mesh(new THREE.BoxGeometry(0.4, wallH, dz * 2), mat(0xc9ced6, 0.6), x1 - 0.2, stationY + wallH / 2, zc)); // the back wall
  b.collider(x1 - 0.5, x1, zc - dz, zc + dz, stationY, stationY + wallH, true);
  b.add(mesh(new THREE.BoxGeometry(x1 - x0 + 1.2, 0.4, dz * 2 + 1.0), white, (x0 + x1) / 2 - 0.4, roofY, zc, true));
  const edge = new THREE.MeshBasicMaterial({ color: 0x35e0ff });
  b.add(mesh(new THREE.BoxGeometry(0.12, 0.14, dz * 2 + 1.0), edge, x0 - 1.02, roofY - 0.1, zc));
  for (const sz of [-1, 1]) b.add(mesh(new THREE.BoxGeometry(0.4, roofY - stationY, 0.4), white, x0 + 0.4, (roofY + stationY) / 2, zc + sz * (dz - 0.3)));
  b.add(neonSign('HIGH ROLLER', '#05070d', '#35e0ff', 7.6, 1.2, 'THE LINQ OBSERVATION WHEEL', 0.1), x0 - 1.05, roofY - 1.0, zc, -Math.PI / 2);
}
