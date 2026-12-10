// S2 festoon lighting, the drawing half (s2StringsPlan.ts chooses the spans): a thin dark cable between two lamp posts, small round bulbs every 0.9 m that glow at night, and a dark bronze
// bell lamp hung from the middle of every second span (photo S2/town-square-las-vegas/11). No picture, no canvas: three materials, a few geometries a span.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { adopt } from './s1Welcome.ts';
import { BULB_STEP_M, CABLE_HALF_WIDTH_M, type StringSpan, stringHeight } from './s2StringsPlan.ts';

const CABLE_SEGMENTS = 14;
/** A bulb is a small diamond (an octahedron): 6 vertices, 8 triangles. */
const BULB_R = 0.065;
const BULB_DROP = 0.1;

/** The cable of one span: two crossed flat ribbons (one upright, one flat), drawn on both faces (the material is double-sided: with one face the cable was culled from most angles and the bulbs hung in the air). */
function cableGeometry(span: StringSpan): THREE.BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  const dx = span.bx - span.ax;
  const dz = span.bz - span.az;
  const len = Math.hypot(dx, dz);
  const px = -dz / len;
  const pz = dx / len;
  const w = CABLE_HALF_WIDTH_M;
  const pt = (t: number): [number, number, number] => [span.ax + dx * t, stringHeight(t), span.az + dz * t];
  for (let k = 0; k <= CABLE_SEGMENTS; k++) {
    const [x, y, z] = pt(k / CABLE_SEGMENTS);
    // upright ribbon: up and down, flat ribbon: left and right
    pos.push(x, y - w, z, x, y + w, z, x - px * w, y, z - pz * w, x + px * w, y, z + pz * w);
  }
  for (let k = 0; k < CABLE_SEGMENTS; k++) {
    const a = k * 4;
    const b = (k + 1) * 4;
    idx.push(a, a + 1, b + 1, a, b + 1, b, a + 2, a + 3, b + 3, a + 2, b + 3, b + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

/** All the bulbs of one span as one geometry. */
function bulbGeometry(span: StringSpan): THREE.BufferGeometry {
  const dx = span.bx - span.ax;
  const dz = span.bz - span.az;
  const len = Math.hypot(dx, dz);
  const n = Math.max(3, Math.round(len / BULB_STEP_M));
  const pos: number[] = [];
  const idx: number[] = [];
  for (let k = 1; k < n; k++) {
    const t = k / n;
    const x = span.ax + dx * t;
    const y = stringHeight(t) - BULB_DROP;
    const z = span.az + dz * t;
    const base = pos.length / 3;
    pos.push(x + BULB_R, y, z, x - BULB_R, y, z, x, y, z + BULB_R, x, y, z - BULB_R, x, y + BULB_R * 1.2, z, x, y - BULB_R * 1.2, z);
    // the four side faces up, the four down
    idx.push(base + 4, base + 0, base + 2, base + 4, base + 2, base + 1, base + 4, base + 1, base + 3, base + 4, base + 3, base + 0);
    idx.push(base + 5, base + 2, base + 0, base + 5, base + 1, base + 2, base + 5, base + 3, base + 1, base + 5, base + 0, base + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function plantStrings(b: DistrictBuilder, spans: readonly StringSpan[]): void {
  if (!spans.length) return;
  const mg = new Merger();
  const cable = b.res.material(new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.8, side: THREE.DoubleSide }));
  const bulb = b.res.material(new THREE.MeshStandardMaterial({ color: 0xfff2d0, emissive: 0xffd98a, emissiveIntensity: 0, roughness: 0.4 }));
  const bronze = b.res.material(new THREE.MeshStandardMaterial({ color: 0x3a2d22, roughness: 0.55, metalness: 0.5 }));
  b.nightGlow(bulb, 0, 3.0);
  for (const s of spans) {
    mg.add(cableGeometry(s), cable, false);
    mg.add(bulbGeometry(s), bulb, false);
    if (s.bell) {
      // a bell lamp from the middle: a short hanger and a bronze bell (an open cone, wide end down)
      const mx = (s.ax + s.bx) / 2;
      const mz = (s.az + s.bz) / 2;
      const my = stringHeight(0.5);
      const hang = new THREE.CylinderGeometry(0.012, 0.012, 0.3, 4, 1);
      hang.translate(mx, my - 0.15, mz);
      mg.add(hang, bronze, false);
      const bell = new THREE.ConeGeometry(0.26, 0.34, 10, 1, true);
      bell.translate(mx, my - 0.3 - 0.17, mz);
      mg.add(bell, bronze, false);
      const lamp = new THREE.SphereGeometry(0.1, 6, 4);
      lamp.translate(mx, my - 0.3 - 0.3, mz);
      mg.add(lamp, bulb, false);
    }
  }
  adopt(b, mg.flush(b));
}
