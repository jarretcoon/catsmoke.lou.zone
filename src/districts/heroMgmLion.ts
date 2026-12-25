// The gold lion on the Tropicana corner: 45 ft of bronze (13.7 m) on a 25 ft (7.6 m) stepped pedestal, sitting up on its forelegs.
// Built in its own axes (+z is where it looks) and then turned into place.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Pile, carry, solid } from './heroNynyKit.ts';

export const PEDESTAL = 7.6;
const GROWN = 1.14;

/** `ry` turns the whole lion, `look` turns its head from there. */
export function buildLion(b: DistrictBuilder, x: number, y0: number, z: number, ry: number, look: number): void {
  const gold = bronze(b, 0xc4922c);
  const deep = bronze(b, 0x9a6c1c); // every third lock, so the mane reads as hair
  const dark = solid(b, 0x3a2608, 0.5, 0.2);
  const stone = solid(b, 0xd8cdb4, 0.8);
  const black = solid(b, 0x17191c, 0.35, 0.3);

  const body = new Pile();
  const skull = new Pile(); // the head and its ruff, which turn together
  const locks = new Pile();
  const shade = new Pile();
  const Y = PEDESTAL;
  const UP = new THREE.Vector3(0, 1, 0);
  const V = (px: number, py: number, pz: number) => new THREE.Vector3(px, py + Y, pz);
  const blob = (cx: number, cy: number, cz: number, rx: number, ryy: number, rz: number, tilt = 0, pile = body) => {
    const g = new THREE.SphereGeometry(1, 20, 14);
    g.scale(rx, ryy, rz);
    pile.add(g, cx, cy + Y, cz, tilt);
  };
  /** A limb: a tapered round bar with balls at both ends. */
  const limb = (a: THREE.Vector3, c: THREE.Vector3, r0: number, r1: number) => {
    const d = c.clone().sub(a);
    const g = new THREE.CylinderGeometry(r1, r0, d.length(), 14, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    body.add(g, (a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2);
    for (const [p, r] of [[a, r0], [c, r1]] as const) body.add(new THREE.SphereGeometry(r, 12, 8), p.x, p.y, p.z);
  };

  // hindquarters on the ground, the back climbing to the shoulders, the deep chest
  blob(0, 2.5, -4.6, 2.7, 2.5, 3.2);
  limb(V(0, 2.9, -4.2), V(0, 6.2, 0.2), 2.3, 2.15);
  blob(0, 5.9, 1.0, 2.55, 3.1, 2.15, -0.12);
  for (const s of [-1, 1]) {
    // forelegs straight down to the paws
    limb(V(s * 1.55, 5.4, 1.6), V(s * 1.55, 3.0, 2.5), 1.15, 0.86);
    limb(V(s * 1.55, 3.0, 2.5), V(s * 1.55, 0.9, 3.5), 0.86, 0.7);
    blob(s * 1.55, 0.62, 4.15, 1.0, 0.66, 1.45);
    for (const t of [-0.5, 0, 0.5]) blob(s * 1.55 + t, 0.42, 5.3, 0.3, 0.38, 0.5);
    // folded hind legs along the sides
    blob(s * 2.2, 2.2, -3.9, 1.25, 2.0, 2.2, 0.35);
    limb(V(s * 2.6, 1.1, -3.4), V(s * 2.75, 0.55, -0.9), 0.85, 0.55);
    blob(s * 2.75, 0.45, -0.3, 0.68, 0.48, 1.25);
  }
  const tail = new THREE.CatmullRomCurve3([V(0.6, 1.4, -7.4), V(2.6, 0.7, -7.6), V(3.7, 0.55, -5.6), V(3.6, 0.6, -3.4), V(3.2, 0.7, -2.2)]);
  body.add(new THREE.TubeGeometry(tail, 28, 0.34, 8));
  blob(3.15, 0.75, -1.8, 0.55, 0.55, 0.9);

  // the mane: a great ruff of locks round the head, lying down and back over the chest
  const head = { x: 0, y: 10.25, z: 2.55 };
  blob(0, 9.3, 1.25, 2.75, 3.5, 2.3, 0, skull);
  const out = new THREE.Vector3();
  const flow = new THREE.Vector3();
  for (let i = 0; i < 260; i++) {
    const h = 1 - (2 * (i + 0.5)) / 260; // evenly over a ball
    const a = i * 2.39996;
    const r = Math.sqrt(1 - h * h);
    out.set(r * Math.cos(a), h, r * Math.sin(a));
    if (out.z > 0.62 && out.y > -0.28) continue; // the face
    const p = new THREE.Vector3(out.x * 2.85, out.y * 3.55, out.z * 2.35).add(V(0, 9.3, 1.25));
    // each lock lies along the surface, running down and back
    flow.set(out.x * 0.35, -1, -0.45).addScaledVector(out, out.y * 0.75).normalize();
    const len = 1.3 + b.rand() * 1.1;
    const g = new THREE.ConeGeometry(0.34 + b.rand() * 0.2, len, 6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, flow));
    (i % 3 ? skull : locks).add(g, p.x + flow.x * 0.3, p.y + flow.y * 0.3, p.z + flow.z * 0.3);
  }
  // a collar of short locks framing the face
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2;
    flow.set(Math.cos(a), Math.sin(a) - 0.35, -0.35).normalize();
    const g = new THREE.ConeGeometry(0.4, 1.5 + b.rand() * 0.6, 6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, flow));
    (i % 2 ? skull : locks).add(g, head.x + Math.cos(a) * 1.75, head.y + Y + Math.sin(a) * 2.05 - 0.1, head.z + 0.75);
  }

  // the face: broad nose, heavy brow, deep eyes, closed mouth over a chin
  blob(head.x, head.y, head.z + 0.55, 1.55, 1.9, 1.5, 0, skull);
  blob(0, 10.75, 4.0, 1.25, 0.42, 0.55, 0, skull); // brow
  const snout = new THREE.CylinderGeometry(0.55, 0.42, 1.33, 14, 1, false);
  skull.add(snout, 0, 10.21 + Y, 4.5, Math.PI - 0.744); // bridge of the nose
  for (const s of [-1, 1]) {
    blob(s * 0.52, 9.2, 4.62, 0.66, 0.55, 0.72, 0, skull); // whisker pads
    blob(s * 0.72, 10.35, 4.3, 0.24, 0.16, 0.14, 0, shade); // eyes
    blob(s * 0.72, 10.55, 4.32, 0.46, 0.16, 0.3, 0, skull); // upper lids
    blob(s * 1.55, 11.95, 2.9, 0.55, 0.62, 0.3, 0, skull); // ears
    blob(s * 1.55, 11.95, 3.16, 0.3, 0.36, 0.1, 0, shade);
  }
  blob(0, 9.68, 5.22, 0.5, 0.3, 0.24, 0, shade); // nose leather
  blob(0, 9.05, 5.1, 0.09, 0.42, 0.14, 0, shade); // the split lip
  blob(0, 8.7, 4.72, 0.72, 0.13, 0.4, 0, shade); // mouth
  blob(0, 8.33, 4.4, 0.78, 0.46, 0.72, 0, skull); // chin
  // the beard below it
  for (let i = 0; i < 14; i++) {
    const s = (i / 13) * 2 - 1;
    skull.add(new THREE.ConeGeometry(0.34, 1.6, 6), s * 1.2, 7.7 + Math.abs(s) * 0.45 + Y, 3.75 - Math.abs(s) * 0.5, Math.PI);
  }

  // pedestal: a polished black slab under the paws on two steps of pale stone
  const block = new Pile();
  block.add(new THREE.BoxGeometry(12, 2.2, 17.5), 0, 1.1, -1.2);
  block.add(new THREE.BoxGeometry(9.6, 4.2, 15.4), 0, 4.3, -1.2);
  for (const s of [-1, 1]) for (let k = -3; k <= 3; k++) block.add(new THREE.BoxGeometry(0.35, 4.2, 0.9), s * 4.95, 4.3, -1.2 + k * 2.1);
  const cap = new Pile();
  cap.add(new THREE.BoxGeometry(8.6, 1.2, 14.4), 0, 7.0, -1.2);

  const group = new THREE.Group();
  group.position.set(x, y0, z);
  group.rotation.y = ry;
  // the beast itself, grown about the top of its pedestal until it stands the published 45 ft
  const beast = new THREE.Group();
  beast.scale.setScalar(GROWN);
  beast.position.y = PEDESTAL * (1 - GROWN);
  group.add(beast);
  const at = (pile: Pile, m: THREE.Material, cast = true, into: THREE.Group = group) => {
    const before = b.root.children.length;
    pile.mesh(b, m, cast);
    for (const c of b.root.children.slice(before)) into.add(c);
  };
  at(body, gold, true, beast);
  // the head turns about the neck to look at the crossing
  const neck = new THREE.Group();
  neck.position.set(0, 0, 1.3);
  neck.rotation.y = look;
  beast.add(neck);
  for (const [pile, m, cast] of [[skull, gold, true], [locks, deep, true], [shade, dark, false]] as const) {
    const before = b.root.children.length;
    pile.mesh(b, m, cast);
    for (const c of b.root.children.slice(before)) {
      c.position.z = -1.3;
      neck.add(c);
    }
  }
  at(block, stone);
  at(cap, black);
  b.add(group);

  // solid: the pedestal, taken as a box turned to lie along the lion
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  for (let v = -9; v < 7; v += 3) {
    const px = x + (v + 0.3) * s;
    const pz = z + (v + 0.3) * c;
    b.collider(px - 4.6, px + 4.6, pz - 2.2, pz + 2.2, y0, y0 + PEDESTAL, true);
    b.collider(px - 5.8, px + 5.8, pz - 1.6, pz + 1.6, y0, y0 + 2.2); // the bottom step: he can sit on it, at the lion's feet
  }
}

/** Gold that the lamps at its feet light from below after dark. */
function bronze(b: DistrictBuilder, color: number): THREE.MeshStandardMaterial {
  const m = b.res.material(new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.32, emissive: 0xb98418, emissiveIntensity: 0.02 }));
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = `varying float vUp;\n${sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = normal.y;')}`;
    sh.fragmentShader = carry(`varying float vUp;\n${sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= clamp(0.55 - vUp * 0.9, 0.06, 1.35);')}`);
  };
  m.customProgramCacheKey = () => 'mgm-lion';
  b.nightGlow(m, 0.02, 1.25);
  return m;
}
