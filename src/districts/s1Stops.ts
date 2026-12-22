// S1 bus stops and golf flags, the building half (what to build and where is s1StopSelect.ts). The look is the RTC "Deuce" stop of Las Vegas Boulevard: a tall pole with a
// white RTC plate, and (where OpenStreetMap says shelter=yes) a dark curved-roof shelter with a glass back, a bench and a lit panel at its end, plus a wire-basket bin where
// `bin=yes`. Reference photos: catsmoke-notes\mandalay-12-08\look\references\S1\bus-stops-rtc-deuce. Every part is solid: nothing here can be walked through.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { adopt } from './s1Welcome.ts';
import { BENCH, BIN, SHELTER, tangentOf } from './s1StopSelect.ts';
import type { Pin, Stop } from './s1StopSelect.ts';

/** Solid squares along a (possibly turned) rectangle: axis-aligned colliders need a few boxes to follow a wall that is not on the compass. */
function solid(b: DistrictBuilder, s: Stop, lx: number, lz: number, halfAlong: number, halfAcross: number, top: number): void {
  const [tx, tz] = tangentOf(s);
  const side = Math.max(0.14, halfAcross * 2);
  const n = Math.max(1, Math.ceil((halfAlong * 2) / (side * 1.8)));
  for (let i = 0; i < n; i++) {
    const a = n === 1 ? 0 : -halfAlong + side / 2 + ((halfAlong * 2 - side) * i) / (n - 1);
    const px = s.x + tx * (lx + a) + s.nx * lz;
    const pz = s.z + tz * (lx + a) + s.nz * lz;
    b.collider(px - side / 2, px + side / 2, pz - side / 2, pz + side / 2, 0, top, true);
  }
}

/** A small advertising poster: a deep blue field, a warm sun disc, a red band and a white caption bar. No text (there is none to read at a bus stop's distance). */
function poster(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1b3f78';
  g.fillRect(0, 0, 128, 256);
  g.fillStyle = '#f2b632';
  g.beginPath();
  g.arc(64, 92, 46, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#d8343e';
  g.fillRect(0, 150, 128, 46);
  g.fillStyle = '#f4f1e6';
  g.fillRect(14, 208, 100, 26);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function plantStops(b: DistrictBuilder, stops: readonly Stop[]): void {
  if (!stops.length) return;
  const mg = new Merger();
  const metal = b.res.material(new THREE.MeshStandardMaterial({ color: 0x474b52, roughness: 0.55, metalness: 0.4 }));
  const roof = b.res.material(new THREE.MeshStandardMaterial({ color: 0x2f3338, roughness: 0.5, metalness: 0.3 }));
  const glass = b.res.material(new THREE.MeshStandardMaterial({ color: 0xaed1e0, roughness: 0.1, transparent: true, opacity: 0.3, depthWrite: false }));
  const seat = b.res.material(new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.7 }));
  // the lit panel carries an advertising poster (a blank white box was the look check's complaint): flat colour blocks, lit in its own colours at night
  const posterTex = poster();
  const panel = b.res.material(new THREE.MeshStandardMaterial({ color: 0xffffff, map: posterTex, roughness: 0.6, emissive: 0xffffff, emissiveMap: posterTex, emissiveIntensity: 0 }));
  const basket = b.res.material(new THREE.MeshStandardMaterial({ color: 0x55595f, roughness: 0.6, metalness: 0.5, side: THREE.DoubleSide, wireframe: false }));
  b.nightGlow(panel, 0, 0.9);
  for (const s of stops) {
    const yaw = Math.atan2(s.nx, s.nz);
    const [tx, tz] = tangentOf(s);
    // a box at local (lx, lz) of the stop: x along the road, z toward the street
    const at = (lx: number, lz: number): [number, number] => [s.x + tx * lx + s.nx * lz, s.z + tz * lx + s.nz * lz];
    const box = (m: THREE.Material, lx: number, ly: number, lz: number, w: number, h: number, d: number, cast = true): void => {
      const [x, z] = at(lx, lz);
      mg.box(m, x, ly, z, w, h, d, yaw, cast);
    };
    const sit = (lz: number): void => {
      const [x, z] = at(0, lz);
      b.seat({ kind: 'bench', x, y: 0, z, h: 0.505, yaw });
    };
    // the pole with the plate (the plate itself is a sign: s1StopSelect.stopSigns)
    box(metal, 2.2, 1.55, 0.45, 0.07, 3.1, 0.07);
    solid(b, s, 2.2, 0.45, 0.1, 0.1, 3.1);
    if (s.flags & SHELTER) {
      // centre 0.6 m behind the node; open on the street side
      const c = -0.6;
      for (const px of [-1.45, 1.45]) for (const pz of [-0.65, 0.65]) box(metal, px, 1.3, c + pz, 0.09, 2.6, 0.09);
      box(roof, 0, 2.66, c, 3.6, 0.1, 1.9);
      box(roof, 0, 2.74, c, 3.2, 0.06, 1.5); // the crown of the curved roof
      box(glass, 0, 1.25, c - 0.65, 2.8, 1.9, 0.04, false);
      box(glass, -1.45, 1.25, c, 0.04, 1.9, 1.3, false);
      box(metal, 0, 0.18, c - 0.65, 2.9, 0.36, 0.06); // the kick plate under the glass
      box(seat, 0, 0.47, c - 0.42, 2.2, 0.07, 0.45);
      for (const px of [-0.95, 0.95]) box(metal, px, 0.23, c - 0.42, 0.06, 0.46, 0.4);
      // the lit panel at the downstream end: a frame, a lit face on each side
      box(metal, 1.75, 1.0, c, 0.14, 2.0, 1.25);
      box(panel, 1.75, 1.0, c, 0.18, 1.7, 1.0, false);
      solid(b, s, 0, c - 0.65, 1.45, 0.05, 2.6); // the glass back
      solid(b, s, 1.75, c, 0.62, 0.08, 2.0); // the panel
      solid(b, s, 0, c - 0.42, 1.1, 0.22, 0.55); // the bench
      sit(c - 0.42);
      for (const px of [-1.45, 1.45]) solid(b, s, px, c + 0.65, 0.05, 0.05, 2.6);
    } else if (s.flags & BENCH) {
      box(seat, 0, 0.47, -0.5, 1.8, 0.07, 0.45);
      for (const px of [-0.7, 0.7]) box(metal, px, 0.23, -0.5, 0.06, 0.46, 0.4);
      solid(b, s, 0, -0.5, 0.9, 0.22, 0.55);
      sit(-0.5);
    }
    if (s.flags & BIN) {
      const [bx, bz] = at(s.flags & SHELTER ? 2.9 : 1.2, -0.3);
      const g = new THREE.CylinderGeometry(0.3, 0.26, 0.85, 12, 1, true);
      g.translate(bx, 0.425, bz);
      mg.add(g, basket, true);
      b.collider(bx - 0.3, bx + 0.3, bz - 0.3, bz + 0.3, 0, 0.85, true);
    }
  }
  adopt(b, mg.flush(b));
}

/** The golf flags: a white stick with a yellow pennant (the colour of the Bali Hai flags in the reference photos). Thin, but solid. */
export function plantPins(b: DistrictBuilder, pins: readonly Pin[]): void {
  if (!pins.length) return;
  const mg = new Merger();
  const stick = b.res.material(new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.6 }));
  const flag = b.res.material(new THREE.MeshStandardMaterial({ color: 0xf2d22e, roughness: 0.8, side: THREE.DoubleSide }));
  for (const p of pins) {
    mg.add(new THREE.CylinderGeometry(0.012, 0.014, 2.3, 5).translate(p.x, 1.15, p.z), stick, false);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.42, -0.1, 0, 0, -0.3, 0], 3));
    g.setIndex([0, 1, 2]);
    g.computeVertexNormals();
    g.rotateY((p.seed / 1000) * Math.PI * 2);
    g.translate(p.x, 2.25, p.z);
    mg.add(g, flag, false);
    b.collider(p.x - 0.05, p.x + 0.05, p.z - 0.05, p.z + 0.05, 0, 2.3, true);
  }
  adopt(b, mg.flush(b));
}
