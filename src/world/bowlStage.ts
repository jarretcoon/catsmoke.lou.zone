// The stage of Brooklyn Bowl's hall (brooklynBowlInterior.ts): black deck, red velvet, the drums, amps and monitors, the speaker stacks that hang at its
// sides, the truss with its lamps and their beams, and the three who play tonight.
import * as THREE from 'three';
import { bowlArt, onArt } from './bowlArt';
import { sheet, type BowlKit, type Lamp } from './bowlKit';
import { additiveMat } from './interiorKit';

/** Its four sides and its top (old map numbers). */
export const STAGE = { x0: 114.3, x1: 118.6, z0: -91.9, z1: -88.45, y: 0.72 } as const;
const CX = (STAGE.x0 + STAGE.x1) / 2;
const TRUSS_Y = 4.3;
const TRUSS_Z = -91.55;
/** Where the lamps hang on the truss, and their colours. */
const CANS = [[-1.75, 0x2a5cff], [-1.05, 0xff2a9a], [-0.35, 0x2a5cff], [0.35, 0x3a78ff], [1.05, 0xff2a9a], [1.75, 0x2a5cff]] as const;

export const STAGE_LAMPS: readonly Lamp[] = [
  { x: CX - 1.2, y: 3.6, z: -90.7, color: 0x2a50ff, power: 2.1, reach: 2.1 },
  { x: CX + 1.2, y: 3.6, z: -90.7, color: 0x3a50ff, power: 2.1, reach: 2.1 },
  { x: CX, y: 3, z: -89.9, color: 0xff2a78, power: 1.5, reach: 1.8 },
  { x: CX, y: 1.2, z: -89.6, color: 0xff6a4a, power: 0.8, reach: 1.2 },
  { x: CX, y: 3.4, z: -92.6, color: 0xffd0a0, power: 0.9, reach: 2 }, // the front light on their faces
];

/** How high the seat is under a sitting guest who stands at 0 (humanKit.ts, POSE.sit). */
export const SITS = 0.67;
export interface OnStage {
  x: number;
  y: number;
  z: number;
  rot: number;
}
/** The singer, two guitars, and the drummer on the stool. */
export const BAND: { readonly singer: OnStage; readonly guitar: OnStage; readonly bass: OnStage; readonly drums: OnStage } = {
  singer: { x: CX - 0.05, y: STAGE.y, z: -91.12, rot: Math.PI },
  guitar: { x: CX - 1.25, y: STAGE.y, z: -90.95, rot: Math.PI - 0.3 },
  bass: { x: CX + 1.25, y: STAGE.y, z: -90.85, rot: Math.PI + 0.3 },
  drums: { x: CX, y: STAGE.y + 0.24 + 0.46 - SITS, z: -89.02, rot: Math.PI },
};

/** An electric guitar across somebody's front: body, neck, head, strap over the shoulder. */
function guitar(k: BowlKit, p: OnStage, color: number, neck: number): void {
  k.at(p.x, p.y, p.z, p.rot, () => {
    k.at(0, 1.02, 0.2, 0, () => {
      const tilt = 0.42; // the neck goes up to the player's left
      const put = (g: THREE.BufferGeometry, c: number, along: number, up: number, z = 0): void =>
        k.shiny(g, c, along * Math.cos(tilt) - up * Math.sin(tilt), along * Math.sin(tilt) + up * Math.cos(tilt), z, 0, 0, tilt);
      for (const [x, r] of [[-0.12, 0.155], [0.06, 0.125]] as const) put(new THREE.CylinderGeometry(r, r, 0.045, 18).rotateX(Math.PI / 2), color, x, 0);
      put(new THREE.BoxGeometry(0.2, 0.18, 0.045), color, -0.02, 0);
      put(new THREE.BoxGeometry(0.17, 0.11, 0.05), 0xf0ece0, -0.03, -0.005);
      put(new THREE.BoxGeometry(neck, 0.045, 0.03), 0x7a4a24, 0.1 + neck / 2, 0, 0.012);
      put(new THREE.BoxGeometry(0.17, 0.075, 0.025), 0x2a1810, 0.18 + neck, 0.01, 0.012);
    });
    k.box(0x17120e, 0.02, 1.24, 0.13, 0.05, 0.62, 0.02, 0, 0, 0.55);
  });
}

function drums(k: BowlKit): void {
  const { sheet: art } = bowlArt();
  const y = STAGE.y + 0.24;
  const red = 0xb0181e;
  const hoop = 0xc8ccd4;
  k.box(0x121216, CX, STAGE.y + 0.12, -89.25, 2.2, 0.24, 1.55);
  k.box(0x3a3a42, CX, y + 0.004, -89.25, 2.16, 0.012, 1.5); // the rug
  k.at(CX, y, -89.55, 0, () => {
    const shell = (x: number, up: number, z: number, r: number, h: number, rx: number): void => {
      k.shiny(new THREE.CylinderGeometry(r, r, h, 22, 1, true), red, x, up, z, 0, rx);
      for (const s of [-1, 1]) {
        const o = s * (h / 2);
        k.shiny(new THREE.TorusGeometry(r, 0.011, 6, 22).rotateX(Math.PI / 2 + rx), hoop, x, up + o * Math.cos(rx), z + o * Math.sin(rx));
      }
      k.add(new THREE.CircleGeometry(r, 20), 0xeceae2, x, up + (h / 2) * Math.cos(rx), z + (h / 2) * Math.sin(rx), 0, rx - Math.PI / 2);
    };
    shell(0, 0.29, 0, 0.28, 0.4, Math.PI / 2);
    k.picture(art, onArt(new THREE.CircleGeometry(0.265, 24), 'drum'), 0, 0.29, -0.206, Math.PI);
    for (const s of [-1, 1]) shell(s * 0.19, 0.72, 0.02, 0.135, 0.2, 0.32);
    shell(0.52, 0.42, 0.42, 0.19, 0.38, 0);
    shell(-0.42, 0.56, 0.42, 0.165, 0.13, 0);
    const brass = (x: number, up: number, z: number, r: number, lean: number): void => {
      k.shiny(new THREE.CylinderGeometry(0.03, r, 0.022, 24), 0xd8a838, x, up, z, 0, 0, lean);
      k.cyl(0x8a8e96, x, up / 2, z, 0.009, 0.009, up, 6);
      for (let i = 0; i < 3; i++) k.cyl(0x8a8e96, x + Math.cos(i * 2.1) * 0.09, 0.08, z + Math.sin(i * 2.1) * 0.09, 0.007, 0.007, 0.24, 5, -i * 2.1, 0, 0.8);
    };
    brass(-0.62, 1.12, 0, 0.21, 0.16);
    brass(0.64, 1.2, 0.02, 0.24, -0.18);
    brass(-0.72, 0.86, 0.36, 0.15, 0);
    k.cyl(0x17171b, 0, 0.42, 0.56, 0.16, 0.16, 0.09, 14);
    k.cyl(0x8a8e96, 0, 0.2, 0.56, 0.02, 0.02, 0.4, 6);
  });
}

/** An amplifier: black cloth, a gold line, knobs. */
function amp(k: BowlKit, x: number, z: number, h: number): void {
  k.box(0x141416, x, STAGE.y + h / 2, z, 0.66, h, 0.34);
  k.box(0x2c2a28, x, STAGE.y + h * 0.4, z - 0.172, 0.6, h * 0.7, 0.01);
  k.box(0xc8a24a, x, STAGE.y + h * 0.8, z - 0.176, 0.6, 0.012, 0.01);
  k.box(0xb8b0a0, x, STAGE.y + h * 0.89, z - 0.174, 0.6, 0.07, 0.01);
  for (let i = 0; i < 7; i++) k.cyl(0x101012, x - 0.24 + i * 0.08, STAGE.y + h * 0.89, z - 0.186, 0.014, 0.014, 0.02, 8, 0, Math.PI / 2);
  k.bulb(0xff3020, x + 0.27, STAGE.y + h * 0.89, z - 0.184, 0.012);
}

/** A box truss along x: four tubes and the lacing between them. */
function truss(k: BowlKit, x0: number, x1: number, y: number, z: number): void {
  const len = x1 - x0;
  const r = 0.13;
  const steel = 0x9aa0aa;
  for (const a of [-1, 1]) for (const c of [-1, 1]) k.cyl(steel, (x0 + x1) / 2, y + a * r, z + c * r, 0.018, 0.018, len, 6, 0, 0, Math.PI / 2);
  const n = Math.round(len / 0.36);
  const step = len / n;
  const slope = Math.atan2(r * 2, step);
  const long = Math.hypot(r * 2, step);
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * step;
    const s = i % 2 ? 1 : -1;
    for (const c of [-1, 1]) k.box(steel, x, y, z + c * r, long, 0.014, 0.014, 0, 0, s * slope);
    k.box(steel, x, y - r, z, long, 0.014, 0.014, s * slope);
  }
}

/** A lamp in its can, and its beam: a thin cone of light down to the boards. */
function can(k: BowlKit, x: number, color: number): void {
  const [y, z] = [TRUSS_Y - 0.36, TRUSS_Z];
  const lean = 0.42; // toward the back of the stage
  k.cyl(0x101013, x, y, z, 0.075, 0.095, 0.26, 12, 0, -lean);
  k.box(0x101013, x, y + 0.13, z, 0.22, 0.02, 0.03);
  const len = 3.1;
  const g = new THREE.CylinderGeometry(0.08, 0.52, len, 16, 1, true);
  const c = new Float32Array(g.attributes.position.count * 3);
  const tint = new THREE.Color(color);
  for (let i = 0; i < c.length / 3; i++) if (g.attributes.position.getY(i) > 0) c.set([tint.r * 0.085, tint.g * 0.085, tint.b * 0.085], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.translate(0, -len / 2 - 0.13, 0);
  g.rotateX(-lean);
  k.glow.painted(g, additiveMat(), x, y, z);
  k.disc(color, x, y - 0.14 * Math.cos(lean), z + 0.14 * Math.sin(lean), 0.2, 0, Math.PI / 2 - lean);
  k.glow.add(new THREE.CircleGeometry(0.075, 12), k.glowing, color, x, y - 0.133 * Math.cos(lean), z + 0.133 * Math.sin(lean), 0, Math.PI / 2 - lean);
}

export function stage(k: BowlKit): void {
  const { sheet: art, boards } = bowlArt();
  const { x0, x1, z0, z1, y } = STAGE;
  const [w, d, cz] = [x1 - x0, z1 - z0, (z0 + z1) / 2];
  k.varnished(boards, sheet(w, d, [2.2, 1.1], 0.24), CX, y, cz, 0, 0x5a4636, -Math.PI / 2);
  k.box(0x0d0d10, CX, y / 2 - 0.01, z0 + 0.03, w, y - 0.02, 0.06);
  k.box(0x0d0d10, x1 - 0.03, y / 2 - 0.01, cz, 0.06, y - 0.02, d);
  for (let i = 0; i < 14; i++) k.box(0x1c1c22, x0 + 0.15 + i * (w / 14), y / 2 - 0.02, z0 - 0.006, 0.02, y - 0.08, 0.012); // the skirt's folds
  k.box(0x2c2c32, CX, y - 0.03, z0 - 0.01, w, 0.06, 0.03);
  k.lamp(0x3a7cff, CX, y - 0.075, z0 - 0.02, w, 0.018, 0.012);
  k.feet.push({ x0, x1: x1 + 0.05, z0, z1 });

  // red velvet: the drop at the back, and the swag along its top
  const velvet = (width: number, h: number, folds: number, deep: number, sag: number, hem = false): THREE.BufferGeometry => {
    const g = new THREE.PlaneGeometry(width, h, folds * 6, 8);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / width + 0.5;
      const v = 0.5 - p.getY(i) / h; // 0 at the top
      const fold = Math.sin(u * folds * Math.PI * 2 + Math.sin(u * 17) * 0.7);
      p.setZ(i, deep * fold * (0.6 + 0.4 * v));
      if (sag) p.setY(i, p.getY(i) - (hem ? 1 : v) * sag * Math.abs(Math.sin(u * 5 * Math.PI)));
    }
    g.computeVertexNormals();
    return g;
  };
  k.add(velvet(w - 0.06, 3.35, 26, 0.055, 0), 0xc01820, CX, y + 1.68, z1 - 0.2, Math.PI);
  k.add(velvet(w - 0.06, 0.42, 30, 0.035, 0.28), 0xd81c24, CX, y + 3.2, z1 - 0.32, Math.PI);
  k.add(velvet(w - 0.06, 0.07, 30, 0.035, 0.28, true), 0xf0c050, CX, y + 2.97, z1 - 0.335, Math.PI); // its gold fringe
  k.box(0x0d0d10, CX, 4.75, z1 - 0.18, w, 1.35, 0.08); // the black border over it
  k.box(0x0b0b0e, CX, 4.62, z1 - 0.25, 1.62, 0.96, 0.06);
  k.screen(art, onArt(new THREE.PlaneGeometry(1.5, 0.9), 'badge'), CX, 4.62, z1 - 0.286, Math.PI);

  drums(k);
  amp(k, CX - 1.62, -89.1, 0.95);
  amp(k, CX + 1.62, -89.1, 0.95);
  // floor monitors, three wedges that face the band
  for (const o of [-1.2, 0, 1.2]) {
    k.box(0x141417, CX + o, y + 0.13, z0 + 0.24, 0.52, 0.24, 0.28, 0, 0.6);
    k.cyl(0x2c2c32, CX + o, y + 0.235, z0 + 0.3, 0.1, 0.1, 0.02, 12, 0, 0.6);
  }
  // microphones: the singer's in front of the mouth, one for each guitar
  for (const [x, z, h] of [[BAND.singer.x, BAND.singer.z - 0.3, 1.5], [BAND.guitar.x - 0.42, BAND.guitar.z - 0.32, 1.42], [BAND.bass.x + 0.42, BAND.bass.z - 0.32, 1.42]] as const) {
    k.cyl(0x202024, x, y + 0.015, z, 0.13, 0.13, 0.03, 14);
    k.cyl(0x4a4c52, x, y + h / 2, z, 0.011, 0.011, h, 6);
    k.cyl(0x17171a, x, y + h, z + 0.05, 0.016, 0.022, 0.16, 8, 0, 1.2);
    k.shiny(new THREE.SphereGeometry(0.032, 10, 8), 0xa8acb4, x, y + h + 0.03, z + 0.13);
  }
  guitar(k, BAND.guitar, 0x1c58b8, 0.5);
  guitar(k, BAND.bass, 0xd89a2a, 0.62);

  // the stacks that hang at both sides, bent like a banana
  for (const s of [-1, 1]) {
    const x = CX + s * (w / 2 - 0.36);
    k.cyl(0x34363c, x, 4.85, z0 + 0.2, 0.012, 0.012, 1.1, 5);
    for (let i = 0; i < 6; i++) {
      const lean = 0.03 + i * 0.055;
      const [cy, zz] = [4.18 - i * 0.245, z0 + 0.2 + i * i * 0.011];
      k.box(0x121215, x, cy, zz, 0.56, 0.22, 0.32, 0, lean);
      k.box(0x4c505a, x, cy - 0.005, zz - 0.166, 0.5, 0.17, 0.012, 0, lean);
      k.box(0x0a0a0c, x, cy - 0.005, zz - 0.174, 0.13, 0.17, 0.006, 0, lean);
    }
  }
  truss(k, x0 + 0.05, x1 - 0.02, TRUSS_Y, TRUSS_Z);
  for (const x of [x0 + 0.6, x1 - 0.6]) k.cyl(0x34363c, x, 4.9, TRUSS_Z, 0.012, 0.012, 1, 5);
  for (const [o, c] of CANS) can(k, CX + o, c);

  // the screen on the side wall: what the camera at the front sees
  k.box(0x0b0b0e, x0 + 0.05, 2.75, -90.35, 0.08, 1.3, 1.72);
  k.screen(art, onArt(new THREE.PlaneGeometry(1.62, 1.2), 'pins', [0.003, 0.33]), x0 + 0.1, 2.75, -90.35, Math.PI / 2);
}
