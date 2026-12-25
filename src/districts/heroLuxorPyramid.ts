// The Luxor pyramid: four faces of bronze-black glass at the real slope (the corner edges climb at 39 degrees, the angle the inclinators ride), the
// panel lines, the vent slots under the top, the pale cap, closed bronze doors, the running edge lights and the beam from the tip.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { ORIGIN, PYRAMID } from './heroLuxorPlan.ts';
import { mesh, picture, std } from './heroLuxorKit.ts';

/** One picture covers this many metres of glass, in panels. */
const TILE_M = 24;
const PANELS = 8;

function glass(b: DistrictBuilder): THREE.MeshStandardMaterial {
  const map = picture(b, 512, 512, (g) => {
    const s = 512 / PANELS;
    for (let i = 0; i < PANELS; i++) {
      for (let j = 0; j < PANELS; j++) {
        const v = b.rand();
        g.fillStyle = `rgb(${Math.round(14 + v * 7)},${Math.round(15 + v * 6)},${Math.round(22 + v * 9)})`;
        g.fillRect(i * s, j * s, s, s);
      }
    }
    g.fillStyle = '#4a4336';
    for (let i = 0; i < PANELS; i++) {
      g.fillRect(i * s, 0, 2.4, 512);
      g.fillRect(0, i * s, 512, 2.4);
    }
    g.fillStyle = 'rgba(255,240,205,0.35)'; // the bronze bars catch the light along one edge
    for (let i = 0; i < PANELS; i++) {
      g.fillRect(i * s, 0, 0.6, 512);
      g.fillRect(0, i * s, 512, 0.6);
    }
  }, true, 2);
  // the hotel's rooms behind the glass: a scatter of small warm windows at night (this picture covers four tiles each way, so it does not visibly repeat)
  const rooms = picture(b, 512, 512, (g) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 32; i++) {
      for (let j = 0; j < 32; j++) {
        if (b.rand() > 0.07) continue;
        g.fillStyle = b.rand() < 0.75 ? '#b8894a' : '#8fa8d8';
        g.fillRect(i * 16 + 4, j * 16 + 5, 7, 5);
      }
    }
  });
  rooms.repeat.set(0.25, 0.25);
  const m = std(b, { map, emissive: 0xffffff, emissiveMap: rooms, roughness: 0.14, metalness: 0.72, envMapIntensity: 0.85 });
  m.emissiveIntensity = 0;
  b.nightGlow(m, 0, 0.8);
  return m;
}

/** The four faces, seen from outside, as base corners a to c (metres from the origin). */
function faces(x0: number, x1: number, z0: number, z1: number): Array<[THREE.Vector3, THREE.Vector3]> {
  const v = (x: number, z: number) => new THREE.Vector3(x, 0, z);
  return [
    [v(x1, z1), v(x1, z0)], // east
    [v(x0, z0), v(x0, z1)], // west
    [v(x0, z1), v(x1, z1)], // south
    [v(x1, z0), v(x0, z0)], // north
  ];
}

/** Builds the pyramid; returns the night edge lines, for the district to add once its meshes are batched (batching drops anything that is not a mesh). */
export function buildPyramid(b: DistrictBuilder): THREE.LineSegments {
  const x0 = PYRAMID.x0 - ORIGIN.x;
  const x1 = PYRAMID.x1 - ORIGIN.x;
  const z0 = PYRAMID.z0 - ORIGIN.z;
  const z1 = PYRAMID.z1 - ORIGIN.z;
  const H = PYRAMID.height;
  const apex = new THREE.Vector3((x0 + x1) / 2, H, (z0 + z1) / 2);
  const F = faces(x0, x1, z0, z1);

  const pos: number[] = [];
  const uv: number[] = [];
  for (const [a, c] of F) {
    const w = a.distanceTo(c);
    const slant = apex.distanceTo(a.clone().add(c).multiplyScalar(0.5));
    pos.push(a.x, a.y, a.z, c.x, c.y, c.z, apex.x, apex.y, apex.z);
    uv.push(0, 0, w / TILE_M, 0, w / 2 / TILE_M, slant / TILE_M);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  mesh(b, g, glass(b));

  // the corner trim, and the white lamps that run up it at night
  const trim = std(b, { color: 0x6b5a38, roughness: 0.35, metalness: 0.8 });
  const dashes = picture(b, 8, 128, (c) => {
    c.fillStyle = '#6f8fd8';
    c.fillRect(0, 0, 8, 128);
    c.fillStyle = '#eef6ff';
    c.fillRect(0, 0, 8, 36);
  });
  const run = std(b, { color: 0x202530, emissive: 0xffffff, emissiveMap: dashes, roughness: 0.6 });
  run.emissiveIntensity = 0;
  b.nightGlow(run, 0, 2.2);
  // lamps punch through the haze: a one-pixel line of added light on each edge, so the outline still reads from half a mile
  const far = b.res.material(new THREE.LineBasicMaterial({ color: 0xcfdcff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
  b.every((_dt, _t, night) => {
    far.opacity = 0.7 * night;
    far.visible = night > 0.02;
  });
  for (const [a] of F) {
    const dir = apex.clone().sub(a);
    const len = dir.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    const mid = a.clone().add(apex).multiplyScalar(0.5);
    const out = new THREE.Vector3(a.x - apex.x, 0, a.z - apex.z).normalize();
    for (const [w, lift, m] of [[0.9, 0.05, trim], [0.28, 0.62, run]] as const) {
      const bar = new THREE.BoxGeometry(w, len, w);
      if (m === run) {
        const u = bar.getAttribute('uv');
        for (let i = 0; i < u.count; i++) u.setY(i, (u.getY(i) * len) / 9);
      }
      const o = mesh(b, bar, m, mid.x + out.x * lift, mid.y + lift * 0.6, mid.z + out.z * lift);
      o.quaternion.copy(q);
    }
  }
  const edges = F.flatMap(([a]) => {
    const out = new THREE.Vector3(a.x - apex.x, 0, a.z - apex.z).normalize().multiplyScalar(0.95);
    return [a.clone().add(out).setY(0.6), apex.clone().add(out).setY(H + 0.6)];
  });
  const outline = new THREE.LineSegments(b.res.geometry(new THREE.BufferGeometry().setFromPoints(edges)), far);
  b.every((_dt, t) => {
    dashes.offset.y = -((t * 1.4) % 1);
  });

  // the dark vent slots across each face, four fifths of the way up
  const vent = std(b, { color: 0x030304, roughness: 0.9 });
  for (const [a, c] of F) {
    const t = 0.8;
    const l = a.clone().lerp(apex, t);
    const r = c.clone().lerp(apex, t);
    const along = r.clone().sub(l).normalize();
    const up = apex.clone().sub(a.clone().add(c).multiplyScalar(0.5)).normalize();
    const n = new THREE.Vector3().crossVectors(along, up).normalize();
    const w = l.distanceTo(r);
    const slots = 22;
    const basis = new THREE.Matrix4().makeBasis(along, up, n);
    for (let i = 1; i < slots - 1; i++) {
      const p = l.clone().lerp(r, (i + 0.5) / slots).addScaledVector(n, 0.06);
      const o = mesh(b, new THREE.BoxGeometry((w / slots) * 0.7, 1.1, 0.1), vent, p.x, p.y, p.z);
      o.quaternion.setFromRotationMatrix(basis);
    }
  }

  // the pale cap the beam comes out of
  const capH = 5;
  const half = ((x1 - x0) / 2) * (capH / H) + 0.35;
  const cap = new THREE.ConeGeometry(half * Math.SQRT2, capH, 4, 1);
  cap.rotateY(Math.PI / 4);
  mesh(b, cap, std(b, { color: 0x8c8f96, roughness: 0.3, metalness: 0.75 }), apex.x, H - capH / 2 + 0.25, apex.z);

  buildBeam(b, apex.x, H + 0.3, apex.z);
  buildDoors(b, x0, x1, z0, z1);
  buildColliders(b, x0, x1, z0, z1, H);
  return outline;
}

/** The Sky Beam: two nested open cylinders of added light, fading upward; only at night. */
function buildBeam(b: DistrictBuilder, x: number, y: number, z: number): void {
  const fade = picture(b, 4, 256, (g) => {
    const v = g.createLinearGradient(0, 256, 0, 0);
    v.addColorStop(0, 'rgba(215,232,255,1)');
    v.addColorStop(0.3, 'rgba(110,160,255,0.6)');
    v.addColorStop(1, 'rgba(70,120,255,0)');
    g.fillStyle = v;
    g.fillRect(0, 0, 4, 256);
  }, false);
  const mats: Array<[THREE.MeshBasicMaterial, number]> = [];
  for (const [r0, r1, strength] of [[1.5, 3.5, 0.55], [3.2, 9, 0.18]] as const) {
    const m = b.res.material(new THREE.MeshBasicMaterial({ map: fade, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
    const g = new THREE.CylinderGeometry(r1, r0, 620, 16, 1, true);
    const o = mesh(b, g, m, x, y + 310, z);
    o.castShadow = o.receiveShadow = false;
    o.frustumCulled = false;
    mats.push([m, strength]);
  }
  b.every((_dt, _t, night) => {
    for (const [m, s] of mats) {
      m.opacity = s * night;
      m.visible = night > 0.02;
    }
  });
}

/** Closed bronze doors in a stone portal on the north, south and west faces (the east face has the sphinx's). They do not open. */
function buildDoors(b: DistrictBuilder, x0: number, x1: number, z0: number, z1: number): void {
  const stone = std(b, { color: 0xc9b48c, roughness: 0.9 });
  const leaf = std(b, { color: 0x3a2a18, roughness: 0.45, metalness: 0.7 });
  const brass = std(b, { color: 0xc79a45, roughness: 0.3, metalness: 0.85 });
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const portal = (x: number, z: number, ry: number) => {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = ry;
    b.root.add(group);
    const part = (w: number, h: number, d: number, px: number, py: number, pz: number, m: THREE.Material) => {
      const o = new THREE.Mesh(b.res.geometry(new THREE.BoxGeometry(w, h, d)), m);
      o.position.set(px, py, pz);
      o.castShadow = o.receiveShadow = true;
      group.add(o);
    };
    // the portal stands out from the foot of the slope (local +z is outward)
    part(18, 1.4, 5, 0, 6.2, -0.5, stone);
    for (const s of [-1, 1]) part(2.2, 5.5, 5, s * 7.9, 2.75, -0.5, stone);
    part(13.6, 5.5, 0.3, 0, 2.75, 1.4, leaf);
    for (let i = -3; i <= 3; i++) part(0.14, 5.5, 0.1, i * 1.94, 2.75, 1.6, brass);
    for (let i = -3; i < 3; i++) for (const s of [-1, 1]) part(0.08, 0.9, 0.16, i * 1.94 + 0.97 + s * 0.2, 1.35, 1.65, brass);
  };
  portal(cx, z0 - 0.5, Math.PI);
  portal(cx, z1 + 0.5, 0);
  portal(x0 - 0.5, cz, -Math.PI / 2);
  b.collider(cx - 9, cx + 9, z0 - 2.6, z0, 0, 6.9, true);
  b.collider(cx - 9, cx + 9, z1, z1 + 2.6, 0, 6.9, true);
  b.collider(x0 - 2.6, x0, cz - 9, cz + 9, 0, 6.9, true);
}

/** The glass is solid: a stack of boxes that follows the slope from inside, so nothing walks through a face. */
function buildColliders(b: DistrictBuilder, x0: number, x1: number, z0: number, z1: number, H: number): void {
  const half = (x1 - x0) / 2;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const hz = (z1 - z0) / 2;
  const step = 2.4;
  for (let y = 0; y < 24; y += step) {
    const k = 1 - (y + step * 0.35) / H;
    b.collider(cx - half * k, cx + half * k, cz - hz * k, cz + hz * k, y, y + step, true);
  }
  const k = 1 - 24 / H;
  b.collider(cx - half * k, cx + half * k, cz - hz * k, cz + hz * k, 24, 30, true);
}
