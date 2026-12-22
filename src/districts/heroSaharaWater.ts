// The water in the Sahara's entrance fountain: a tall broken jet in the middle, a ring of jets arching in toward it, the drops that
// fall off them and the white water where they land. The basin and the pool are the front's own (heroSaharaFront.ts).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { canvasTexture } from './heroNynyKit.ts';

const ARCS = 12;
const STEPS = 14;
const DROPS = 132;
/** Where the arching jets leave the pool and where they come down, out from the middle. */
const FROM = 4.5;
const TO = 1.9;

/** The same "random" number for the same thing, without drawing from the district's own run of numbers. */
const hash = (i: number): number => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Broken water running along a jet: bright threads and drops with gaps between, soft at the edges. Repeats along its length. */
function streaks(b: DistrictBuilder): THREE.CanvasTexture {
  const t = canvasTexture(b, 64, 256, (c) => {
    // a thin body of water, so the jet holds together
    const body = c.createLinearGradient(0, 0, 64, 0);
    body.addColorStop(0, 'rgba(255,255,255,0)');
    body.addColorStop(0.5, 'rgba(255,255,255,0.3)');
    body.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = body;
    c.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 260; i++) {
      const x = 6 + hash(i) * 52;
      const near = 1 - Math.abs(x - 32) / 30;
      const y = hash(i + 700) * 256;
      const len = 5 + hash(i + 1400) * 18;
      c.fillStyle = `rgba(255,255,255,${(near * (0.45 + 0.55 * hash(i + 2100))).toFixed(2)})`;
      // drawn again one height up, so a thread that runs off the end comes back in at the start
      for (const dy of [0, -256]) {
        c.beginPath();
        c.ellipse(x, y + dy + len / 2, 1 + hash(i + 2800) * 1.8, len / 2, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** White water on the pool: a broken ring of bubbles. */
function foam(b: DistrictBuilder): THREE.CanvasTexture {
  return canvasTexture(b, 64, 64, (c) => {
    for (let i = 0; i < 150; i++) {
      const a = hash(i + 50) * Math.PI * 2;
      const r = 30 * Math.sqrt(hash(i + 250));
      c.fillStyle = `rgba(255,255,255,${(0.25 + 0.7 * hash(i + 450) * (1 - r / 34)).toFixed(2)})`;
      c.beginPath();
      c.arc(32 + Math.cos(a) * r, 32 + Math.sin(a) * r, 0.8 + hash(i + 650) * 2.4, 0, Math.PI * 2);
      c.fill();
    }
  });
}

/** The fountain's moving water at (x, z), standing on the pool's surface at height y. */
export function saharaWater(b: DistrictBuilder, x: number, y: number, z: number): void {
  // every jet is two crossed ribbons: the arches first, then the middle one (two upright cards, three deep so it reads round)
  const ribbons = ARCS * 2 + 3;
  const verts = ribbons * (STEPS + 1) * 2;
  const pos = new Float32Array(verts * 3);
  const uv = new Float32Array(verts * 2);
  const col = new Float32Array(verts * 4);
  const index: number[] = [];
  for (let k = 0; k < ribbons; k++) {
    for (let s = 0; s <= STEPS; s++) {
      const n = k * (STEPS + 1) * 2 + s * 2;
      const t = s / STEPS;
      const middle = k >= ARCS * 2;
      // thick water at the nozzle thinning as it breaks up; the middle jet's head fades right out
      const alpha = middle ? Math.min(1, (1 - t) * 3.2) : 1 - 0.35 * t;
      for (let side = 0; side < 2; side++) {
        uv.set([side, t * (middle ? 1.6 : 2.2) + hash(k)], (n + side) * 2);
        col.set([1, 1, 1, alpha], (n + side) * 4);
      }
      if (s < STEPS) index.push(n, n + 1, n + 3, n, n + 3, n + 2);
    }
  }
  const g = b.res.geometry(new THREE.BufferGeometry());
  const attr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', attr);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  g.setIndex(index);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y + 2, z), 7);
  const map = streaks(b);
  const water = b.res.material(new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  b.add(new THREE.Mesh(g, water));

  const put = (k: number, s: number, ax: number, ay: number, az: number, dx: number, dy: number, dz: number) =>
    pos.set([ax - dx, ay - dy, az - dz, ax + dx, ay + dy, az + dz], (k * (STEPS + 1) * 2 + s * 2) * 3);
  const rise = (i: number, time: number) => 1.7 + 0.45 * Math.sin(time * 1.3 + (i % 2) * Math.PI + i * 0.25);
  const tall = (time: number) => 3.6 + 0.7 * Math.sin(time * 1.7) + 0.2 * Math.sin(time * 6.1);

  const run = (time: number) => {
    for (let i = 0; i < ARCS; i++) {
      const a = (i / ARCS) * Math.PI * 2;
      const [cx, cz] = [Math.cos(a), Math.sin(a)];
      const h = rise(i, time);
      for (let s = 0; s <= STEPS; s++) {
        const t = s / STEPS;
        const r = FROM + (TO - FROM) * t;
        const px = x + cx * r;
        const py = y + 4 * h * t * (1 - t);
        const pz = z + cz * r;
        const w = 0.06 + 0.17 * t;
        // one ribbon lies flat across the jet, the other stands in the arch's own plane
        put(i * 2, s, px, py, pz, -cz * w, 0, cx * w);
        put(i * 2 + 1, s, px, py, pz, 0, w, 0);
      }
    }
    const top = tall(time);
    for (let c = 0; c < 3; c++) {
      const a = (c / 3) * Math.PI;
      for (let s = 0; s <= STEPS; s++) {
        const t = s / STEPS;
        // narrow at the nozzle, opening into a ragged head that closes at the very top
        const w = (0.16 + 0.42 * t * t) * Math.min(1, (1 - t) * 4 + 0.25);
        put(ARCS * 2 + c, s, x, y + top * t, z, Math.cos(a) * w, 0, Math.sin(a) * w);
      }
    }
    attr.needsUpdate = true;
  };

  const bead = b.res.geometry(new THREE.OctahedronGeometry(0.05, 0));
  const wet = b.res.material(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }));
  const drops = new THREE.InstancedMesh(bead, wet, DROPS);
  drops.frustumCulled = false;
  b.add(drops);
  const m = new THREE.Matrix4();
  const fall = (time: number) => {
    const top = tall(time);
    for (let i = 0; i < DROPS; i++) {
      const t = (time * (0.7 + hash(i + 9) * 0.4) + hash(i + 3)) % 1;
      const a = hash(i + 5) * Math.PI * 2;
      let r: number;
      let h: number;
      let ox = x;
      let oz = z;
      if (i < 60) {
        // thrown off the head of the middle jet
        r = t * (0.5 + hash(i + 7) * 1.1);
        h = top * (0.82 + hash(i + 11) * 0.2) * (1 - t * t) + 0.5 * t * (1 - t);
      } else {
        // splashed up where an arching jet comes down
        const j = (i - 60) % ARCS;
        const at = (j / ARCS) * Math.PI * 2;
        ox = x + Math.cos(at) * TO;
        oz = z + Math.sin(at) * TO;
        r = t * (0.2 + hash(i + 7) * 0.4);
        h = 4 * (0.2 + hash(i + 11) * 0.35) * t * (1 - t);
      }
      const size = 0.6 + hash(i + 13) * 0.7;
      m.makeScale(size, size * 2, size).setPosition(ox + Math.cos(a) * r, y + h, oz + Math.sin(a) * r);
      drops.setMatrixAt(i, m);
    }
    drops.instanceMatrix.needsUpdate = true;
  };

  const froth = b.res.material(new THREE.MeshBasicMaterial({ map: foam(b), transparent: true, opacity: 0.9, depthWrite: false }));
  const disc = b.res.geometry(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const rings = new THREE.InstancedMesh(disc, froth, ARCS + 1);
  rings.frustumCulled = false;
  b.add(rings);
  const churn = (time: number) => {
    for (let i = 0; i <= ARCS; i++) {
      const a = (i / ARCS) * Math.PI * 2;
      const middle = i === ARCS;
      const size = (middle ? 2.6 : 0.95) * (1 + 0.14 * Math.sin(time * 7 + i * 2.1));
      m.makeRotationY(hash(i) * 6 + (middle ? time * 0.4 : Math.floor(time * 6 + i) * 1.7));
      m.scale(new THREE.Vector3(size, 1, size)).setPosition(x + (middle ? 0 : Math.cos(a) * TO), y + 0.02, z + (middle ? 0 : Math.sin(a) * TO));
      rings.setMatrixAt(i, m);
    }
    rings.instanceMatrix.needsUpdate = true;
  };

  run(0);
  fall(0);
  churn(0);
  // clear by day; after dark lit blue-violet from the nozzles under it
  const day = new THREE.Color(0xf2f9ff);
  const night = new THREE.Color(0xaebcff);
  b.every((_dt, time, dark) => {
    run(time);
    fall(time);
    churn(time);
    map.offset.y = -((time * 1.6) % 1);
    water.color.copy(day).lerp(night, dark);
    wet.color.copy(water.color);
    froth.color.copy(water.color);
  });
}
