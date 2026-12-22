import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { RED_ROCK, edging, falls, flat, lawnMat, ponds, seenFrom, stoneMat, type Pt } from './gardenKit';
import { Kit, glowMat, vcMat, type Person } from './interiorKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { bench, mat } from './props';
import { canvasTex } from './themedKit';
import { rng } from './textures';
import { gateOf, pottedPalm } from './walkinKit';

/*
 * The Lake of Dreams at the Wynn: the lake between the hotel and its mountain, the tall straight waterfall that is also a screen, the wooded slopes lit in
 * colours at night, and the show that runs over all of it, on a clock, after dark: a giant frog comes up over the falls and sings; later a face rises out of
 * the lake and planets drift about it. It is watched from the terrace of the Bar Parasol. World numbers for x and z; heights count from the bar's floor, which
 * lies one step above the ground (GROUND). The lake is the map's own outline (© OpenStreetMap contributors, ODbL; data/osm/NOTICE.md).
 */

export const GROUND = -0.3;
const LAKE: readonly Pt[] = [
  [474.5, -1254.2], [471.1, -1266.5], [471.1, -1277.5], [474, -1282.1], [477.6, -1282.1], [482.2, -1281.1], [485.1, -1282.1], [487.7, -1285.7], [493.1, -1292.2], [497.2, -1292.9],
  [498.4, -1297], [498.4, -1301.3], [502.5, -1303.2], [506.8, -1304], [509.9, -1303.2], [512, -1304.2], [514.1, -1305.2], [527, -1284.3], [528.1, -1282.6], [527.7, -1280.8],
  [526.9, -1277], [523.2, -1278.7], [519.1, -1276.6], [518.9, -1272.5], [520.3, -1267.2], [524, -1266.9], [526.6, -1266.2], [525.4, -1261.2], [520.6, -1262.8], [517.9, -1262.1],
  [512.1, -1244.6], [503.2, -1245.5], [497.4, -1247.9], [493.5, -1251.3], [488.2, -1251.3], [484.4, -1250.3], [479, -1247.7], [475.2, -1250.8],
];
/** The falls: a flat wall at the lake's west shore. Its middle, half its width, its top. */
const WALL = { x: 472, z: -1272.5, half: 10.5, top: 12.9 };
/** The terrace over the water, its corners rounded off toward the lake. */
const DECK = { x0: 514.6, x1: 531.4, z0: -1283, z1: -1262.9, r: 6.5 };

// ---------------------------------------------------------------- the clock

/** Seconds from one show to the next, and what is on when: the frog, then the face in the lake. */
const ROUND = 200;
const FROG = [70, 126] as const;
const FACE = [134, 194] as const;
const ease = (t: number): number => {
  const v = Math.max(0, Math.min(1, t));
  return v * v * (3 - 2 * v);
};
/** 0 when it is not on, 1 in the middle of it, over `soft` seconds. */
const during = (s: number, [from, to]: readonly [number, number], soft: number): number => ease((s - from) / soft) * ease((to - s) / soft);

/** The light on trees and water: a colour that goes slowly round between shows, and the show's own while one runs. */
const REST = [0x7a35e8, 0x3a52f0, 0xb032c8, 0x2f7ce8].map((c) => new THREE.Color(c));
function colorAt(out: THREE.Color, t: number, shift: number): THREE.Color {
  const u = (t / 17 + shift) % REST.length;
  const i = Math.floor(u);
  return out.copy(REST[i]).lerp(REST[(i + 1) % REST.length], ease((u - i) * 1.6));
}

// ---------------------------------------------------------------- what stands round the lake

/** A tree of the slopes, one unit high: ragged skirts one over the other, darker underneath. Three kinds. */
function treeGeo(kind: number): THREE.BufferGeometry {
  const r = rng(kind * 53 + 5);
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const rows = [6, 5, 7][kind];
  for (let k = 0; k < rows; k++) {
    const y0 = 0.05 + (k / rows) * 0.78;
    const y1 = y0 + 0.36 - k * 0.022;
    const wide = [0.24, 0.31, 0.2][kind] * (1 - (k / rows) ** 1.5 * 0.82);
    const n = 9;
    const base = pos.length / 3;
    pos.push((r() - 0.5) * 0.03, Math.min(1, y1), (r() - 0.5) * 0.03);
    col.push(1, 1, 1);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + k * 0.7;
      const q = wide * (i % 2 ? 0.72 : 1.08) * (0.86 + r() * 0.3);
      pos.push(Math.cos(a) * q, y0 + (i % 2 ? 0.05 : -0.02) + r() * 0.03, Math.sin(a) * q);
      const v = i % 2 ? 0.34 : 0.74 + r() * 0.2;
      col.push(v, v, v);
      idx.push(base, base + 1 + ((i + 1) % n), base + 1 + i);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** How high the mountain stands at (x, z) (heroWynn.district.ts draws it: five cones). */
const PEAKS = [[448, -1268, 30, 34], [446, -1232, 27, 27], [452, -1302, 26, 25]] as const;
const slope = (x: number, z: number): number => Math.max(0, ...PEAKS.map(([px, pz, r, h]) => h * (1 - Math.hypot(x - px, z - pz) / r)));

/** The woods: close behind and beside the falls, up the slopes, and round the north and south shores. Lit from below at night, in three groups. */
export function lakeWoods(b: WorldBuilder): void {
  const r = rng(907);
  const spots: [number, number, number, number][] = []; // x, y, z, height
  const put = (x: number, z: number, h: number, y = 0): void => void spots.push([x, y + GROUND - 0.1, z, h]);
  // the two wings beside the wall, three rows deep, higher toward the back
  for (let row = 0; row < 3; row++)
    for (let z = -1300; z <= -1246; z += 2.5) {
      if (Math.abs(z - WALL.z) < WALL.half + 0.8) continue;
      const x = 470.6 - row * 3.4 + (r() - 0.5) * 1.6;
      put(x, z + (r() - 0.5) * 1.6, 7.6 + row * 1.5 + r() * 3.4, Math.max(0, slope(x, z) - 1.5) * (row ? 1 : 0.35));
    }
  // over and behind the wall, up to the ridge
  for (let i = 0; i < 58; i++) {
    const [x, z] = [449 + r() * 17, -1304 + r() * 62];
    put(x, z, 7 + r() * 4.5, slope(x, z) - 1);
  }
  // the shores
  for (const [x, z] of [[476, -1287], [480, -1286], [484, -1287.4], [487.4, -1291], [491, -1295.6], [494.4, -1297.6], [495.4, -1302], [499, -1306], [473.6, -1290], [477.6, -1292], [482, -1293], [487, -1297], [491, -1301], [471.6, -1285.4], [472.4, -1294.4], [475.4, -1297], [479.6, -1297.6], [483.6, -1301], [472, -1301.6], [478, -1303]]) put(x, z, 7 + r() * 4);
  for (const [x, z] of [[476, -1244.8], [480.6, -1244.6], [485, -1246.8], [489.6, -1247.6], [494.4, -1246.6], [499, -1243.6], [504, -1241.4], [474, -1241], [479, -1240], [484.4, -1242], [490, -1242.6], [495.6, -1241.6], [468, -1238.4], [470.4, -1235.6], [473.4, -1237.4], [467.4, -1232.6], [471.6, -1231.4], [476, -1234], [480, -1236.4]]) put(x, z, 6.5 + r() * 4);
  const mats = [0, 1, 2].map(() => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, emissive: 0x000000 });
    m.onBeforeCompile = (s) => {
      // the lamps stand among the trunks: what sticks out of a tree is lit, what lies between is not
      s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance *= smoothstep(0.012, 0.15, vColor.g);');
    };
    m.customProgramCacheKey = () => 'lake-woods';
    return m;
  });
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const c = new THREE.Color();
  const greens = [0x4f7440, 0x3f6538, 0x5d8048, 0x476a4a];
  for (let k = 0; k < 3; k++) {
    const mine = spots.filter((_, i) => i % 3 === k);
    const me = new THREE.InstancedMesh(treeGeo(k), mats[k], mine.length);
    mine.forEach(([x, y, z, h], i) => {
      const w = h * (0.95 + r() * 0.35);
      me.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.08, r() * 6.3, (r() - 0.5) * 0.08)), new THREE.Vector3(w, h, w)));
      me.setColorAt(i, c.setHex(greens[Math.floor(r() * 4)]).multiplyScalar(0.8 + r() * 0.5));
      if (x > 472 && x < 512) b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, GROUND, 3, true);
    });
    me.computeBoundingSphere();
    b.scene.add(me);
  }
  b.every((_dt, t, night) => {
    const s = t % ROUND;
    const frog = during(s, FROG, 5);
    const face = during(s, FACE, 5);
    const on = ease((night - 0.25) / 0.5);
    mats.forEach((q2, k) => {
      colorAt(q2.emissive, t, k * 0.55);
      if (frog) q2.emissive.lerp(c.setHex([0x1a8a4a, 0x2a4ae0, 0xd83a5a][k]), frog);
      if (face) q2.emissive.lerp(c.setHex([0xd02a3a, 0x3a2ae0, 0x7a22c8][k]), face);
      q2.emissiveIntensity = on * (0.62 + 0.1 * Math.sin(t * 0.8 + k * 2));
    });
  });
}

// ---------------------------------------------------------------- the falls and their pictures

const stars = (c: CanvasRenderingContext2D, r: () => number, w: number, h: number, n: number): void => {
  for (let i = 0; i < n; i++) {
    c.fillStyle = `rgba(255,255,255,${(0.2 + r() * 0.8).toFixed(2)})`;
    c.fillRect(r() * w, r() * h, 1 + r() * 1.4, 1 + r() * 1.4);
  }
};
let nebulaMap: THREE.CanvasTexture | null = null;
const nebula = (): THREE.CanvasTexture =>
  (nebulaMap ??= canvasTex(1024, 640, (c, w, h) => {
    const r = rng(31);
    c.fillStyle = '#0c0720';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const [x, y, q] = [r() * w, h * (0.5 + (r() - 0.5) * 0.9 + Math.sin((i / 90) * 6) * 0.1), 50 + r() * 170];
      const g = c.createRadialGradient(x, y, 0, x, y, q);
      const hue = ['178,52,120', '96,58,190', '210,96,60', '52,110,170', '150,60,60'][Math.floor(r() * 5)];
      g.addColorStop(0, `rgba(${hue},0.26)`);
      g.addColorStop(1, `rgba(${hue},0)`);
      c.fillStyle = g;
      c.fillRect(x - q, y - q, q * 2, q * 2);
    }
    stars(c, r, w, h, 420);
    const ball = (x: number, y: number, q: number, a: string, z: string, bands: number): void => {
      c.save();
      c.beginPath();
      c.arc(x, y, q, 0, Math.PI * 2);
      c.clip();
      const g = c.createLinearGradient(x - q, y - q, x + q, y + q);
      g.addColorStop(0, a);
      g.addColorStop(1, z);
      c.fillStyle = g;
      c.fillRect(x - q, y - q, q * 2, q * 2);
      for (let i = 0; i < bands; i++) {
        c.fillStyle = i % 2 ? 'rgba(255,240,220,0.16)' : 'rgba(20,10,30,0.2)';
        c.fillRect(x - q, y - q + ((i + r() * 0.6) * q * 2) / bands, q * 2, (q * 0.9) / bands);
      }
      const s = c.createRadialGradient(x - q * 0.4, y - q * 0.4, q * 0.2, x, y, q * 1.15);
      s.addColorStop(0, 'rgba(0,0,0,0)');
      s.addColorStop(1, 'rgba(0,0,10,0.85)');
      c.fillStyle = s;
      c.fillRect(x - q, y - q, q * 2, q * 2);
      c.restore();
    };
    ball(w * 0.74, h * 0.4, 150, '#f2c9a0', '#5a7f9a', 9);
    ball(w * 0.27, h * 0.27, 46, '#e8e4dc', '#6a6a86', 3);
    ball(w * 0.14, h * 0.7, 26, '#e87a4a', '#5a1a20', 3);
  }));
let cityMap: THREE.CanvasTexture | null = null;
const city = (): THREE.CanvasTexture =>
  (cityMap ??= canvasTex(1024, 640, (c, w, h) => {
    const r = rng(47);
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#141a4a');
    sky.addColorStop(0.7, '#5a3a86');
    sky.addColorStop(1, '#c0688a');
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    stars(c, r, w, h * 0.5, 160);
    c.fillStyle = '#f4ecd2';
    c.beginPath();
    c.arc(w * 0.84, h * 0.2, 44, 0, Math.PI * 2);
    c.fill();
    for (const [n, tone, tall] of [[26, '#2a2458', 0.52], [20, '#15112e', 0.4]] as const)
      for (let i = 0; i < n; i++) {
        const [bw, bh] = [30 + r() * 42, h * (0.16 + r() * tall)];
        const x = (i / n) * w + r() * 14 - 12;
        c.fillStyle = tone;
        c.fillRect(x, h - bh, bw, bh);
        if (r() < 0.3) c.fillRect(x + bw / 2 - 2, h - bh - 34, 4, 34);
        for (let y = h - bh + 8; y < h - 60; y += 11) for (let q = x + 5; q < x + bw - 6; q += 9) if (r() < 0.42) {
          c.fillStyle = r() < 0.75 ? 'rgba(255,214,130,0.9)' : 'rgba(170,210,255,0.85)';
          c.fillRect(q, y, 4, 5);
        }
      }
    // a stage at the foot of it, with a string of lights over
    c.fillStyle = '#0a0818';
    c.fillRect(0, h - 56, w, 56);
    c.fillStyle = '#ffd890';
    for (let i = 0; i <= 60; i++) {
      const x = (i / 60) * w;
      c.beginPath();
      c.arc(x, h - 118 + Math.abs(Math.sin((i / 60) * Math.PI * 5)) * 36, 4, 0, Math.PI * 2);
      c.fill();
    }
  }));

export function lakeFalls(b: WorldBuilder): void {
  const { x, z, half, top } = WALL;
  const k = new Kit();
  // the wall: dark stone with a ledge at its head and piers at its ends
  k.box(vcMat(0.6), 0x4a4640, x - 0.9, (GROUND + top) / 2, z, 1.6, top - GROUND, half * 2 + 1.4);
  for (const s of [-1, 1]) k.box(vcMat(0.9), 0x38402f, x - 0.7, (GROUND + top) / 2 + 0.1, z + s * (half + 0.9), 2.2, top - GROUND + 0.2, 1.4);
  k.box(vcMat(0.4), 0x5a554c, x - 0.8, top + 0.12, z, 2, 0.24, half * 2 + 2.6);
  k.flush(b.root);
  b.collider(x - 1.8, x + 0.1, z - half - 1.6, z + half + 1.6, GROUND, top, true);
  // the cliff the mountain ends in behind it all
  const cliff = new THREE.Shape([new THREE.Vector2(1306, GROUND)]);
  for (let at = -1306; at <= -1240; at += 3) cliff.lineTo(-at, GROUND + slope(469.6, at) * 1.22 + 0.6);
  cliff.lineTo(1240, GROUND);
  const rocks = new Kit();
  rocks.add(new THREE.ShapeGeometry(cliff).rotateY(Math.PI / 2), stoneMat(), 0x9a9078, 469.55, 0, 0);
  const small = new THREE.Shape([[1239.7, GROUND], [1239.7, 9], [1235, 12.4], [1230.3, 9], [1230.3, GROUND]].map(([sx, sy]) => new THREE.Vector2(sx, sy)));
  rocks.add(new THREE.ShapeGeometry(small).rotateY(Math.PI / 2), stoneMat(), 0x9a9078, 464.7, 0, 0);
  // the shore, green down to the stones
  const land = [...LAKE.slice(LAKE.findIndex((p) => p[0] === 512.1)), ...LAKE.slice(0, LAKE.findIndex((p) => p[0] === 514.1) + 1), [514, -1307], [469.6, -1307], [469.6, -1237], [512.8, -1237]] as Pt[];
  rocks.add(flat(land, GROUND + 0.03, 2.6), lawnMat(), 0x8f9c78);
  // stones along the shore, but for the terrace's side and the falls
  edging(b, rocks, LAKE, [0x7d766a, 0x8f8676, 0x6a655c, ...RED_ROCK.slice(0, 1)], 61, [0.9, 1.9], (ex, ez) => ex > 510 || (ex < 473 && Math.abs(ez - z) < half + 1.4));
  rocks.flush(b.root);
  // its pictures, behind the water
  const plane = (map: THREE.Texture, out: number): THREE.MeshBasicMaterial => {
    const m = new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false });
    const me = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, top - GROUND), m);
    me.position.set(x + out, (GROUND + top) / 2, z);
    me.rotation.y = Math.PI / 2;
    b.scene.add(me);
    return m;
  };
  const space = plane(nebula(), 0.02);
  const town = plane(city(), 0.05);
  const water = falls(b, [{ x: x + 0.1, z, y0: GROUND + 0.16, y1: top + 0.1, w: half * 2, yaw: Math.PI / 2, out: 0.35 }]);
  const lake = ponds(b, [{ ring: LAKE, y: GROUND + 0.16 }], 0x2c5558, 0.45);
  lake.emissive.setHex(0x000000);
  const c = new THREE.Color();
  b.every((_dt, t, night) => {
    const s = t % ROUND;
    const on = ease((night - 0.25) / 0.5);
    const frog = during(s, FROG, 6);
    town.opacity = on * frog;
    space.opacity = on * (1 - frog) * (0.82 + 0.18 * during(s, FACE, 6));
    water.opacity = 1 - on * 0.62;
    colorAt(lake.emissive, t, 1.2);
    if (frog) lake.emissive.lerp(c.setHex(0x2456d8), frog);
    lake.emissiveIntensity = on * 0.42;
  });
}

// ---------------------------------------------------------------- the show

/** Things that are lit by the show and not by the sun: their shading is painted in. */
let litOwn: THREE.MeshBasicMaterial | null = null;
const own = (): THREE.MeshBasicMaterial => (litOwn ??= new THREE.MeshBasicMaterial({ vertexColors: true }));
function shaded(root: THREE.Object3D): void {
  root.traverse((o) => {
    const me = o as THREE.Mesh;
    if (!me.isMesh || me.material !== own()) return;
    const [n, c] = [me.geometry.getAttribute('normal'), me.geometry.getAttribute('color')];
    for (let i = 0; i < c.count; i++) {
      // from the front (the terrace, +x) and above
      const l = 0.32 + 0.68 * Math.max(0, n.getX(i) * 0.75 + n.getY(i) * 0.5 + 0.18);
      c.setXYZ(i, c.getX(i) * l, c.getY(i) * l, c.getZ(i) * l);
    }
  });
}
const ball = (rx: number, ry: number, rz: number, seg = 18): THREE.BufferGeometry => new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)).scale(rx, ry, rz);

export function lakeShow(b: WorldBuilder): void {
  // ---- the frog, looking to +x, its hands on the head of the wall
  const frog = new THREE.Group();
  const jaw = new THREE.Group();
  const lids = new THREE.Group();
  const [GREEN, PALE, RED, INK] = [0x3fb84a, 0xf2ecd0, 0xe0342a, 0x121018];
  const at = (g: THREE.Group, fn: (k: Kit) => void): void => {
    const k = new Kit();
    fn(k);
    k.flush(g);
    shaded(g);
  };
  at(frog, (k) => {
    const m = own();
    k.add(ball(1.9, 2.3, 2.5), m, 0x2a58c8, -1.1, 0.2, 0); // its blue coat
    k.add(ball(1.4, 2, 1.7), m, PALE, -0.45, 0.1, 0);
    k.add(ball(1.75, 1.25, 2.5), m, GREEN, -0.5, 3.5, 0);
    for (const s of [-1, 1]) {
      k.add(ball(0.8, 0.85, 0.85), m, GREEN, -0.25, 4.65, s * 1.3);
      k.add(ball(0.46, 0.62, 0.62), m, 0xf4f8ff, 0.28, 4.75, s * 1.34);
      k.add(ball(0.2, 0.4, 0.4), m, 0x2a6ae8, 0.62, 4.75, s * 1.32);
      k.add(ball(0.12, 0.22, 0.22), m, INK, 0.78, 4.75, s * 1.31);
      k.add(ball(0.09, 0.09, 0.09, 8), m, INK, 1.2, 3.95, s * 0.28);
      // arms over the edge and red hands
      k.cyl(m, 0x2a58c8, -0.1, 0.35, s * 2.4, 0.42, 0.5, 1.9, 10, 0, 0, 0.5 * -1);
      for (let f = -1; f <= 1; f++) k.add(ball(0.5, 0.24, 0.24, 10), m, RED, 0.75, -0.35, s * 2.55 + f * 0.42);
      k.add(ball(0.5, 0.36, 0.7, 12), m, RED, 0.3, -0.25, s * 2.55);
    }
    // a black hat with a band
    k.cyl(m, INK, -0.6, 5.35, 0, 1.45, 1.5, 0.12, 22);
    k.cyl(m, INK, -0.6, 5.9, 0, 0.82, 0.92, 1.05, 18);
    k.cyl(m, RED, -0.6, 5.55, 0, 0.94, 0.95, 0.24, 18);
  });
  at(jaw, (k) => {
    k.add(ball(1.6, 0.62, 2.25), own(), GREEN, 0.05, -0.28, 0);
    k.add(ball(1.5, 0.5, 2.1), own(), 0x7a1828, 0.12, -0.12, 0);
    k.add(ball(0.9, 0.2, 1, 12), own(), 0xe86a78, 0.4, 0.22, 0);
  });
  jaw.position.set(-0.45, 3.05, 0);
  frog.add(jaw);
  at(lids, (k) => {
    for (const s of [-1, 1]) k.add(ball(0.72, 0.72, 0.8), own(), 0x349a40, 0.08, 4.82, s * 1.32);
  });
  frog.add(lids);
  frog.name = 'lake-frog';
  frog.scale.setScalar(1.45);
  b.scene.add(frog);

  // ---- the face, and the planets
  const face = new THREE.Group();
  at(face, (k) => {
    const m = own();
    const SKIN = 0xb889b0;
    k.add(ball(1.45, 1.55, 1.5, 24), m, SKIN, 0, 2.15, 0);
    k.add(ball(1.22, 1.55, 1.15, 22), m, SKIN, 0.06, 0.9, 0);
    k.add(ball(1.52, 1.42, 1.58, 24), m, 0x4a58c0, -0.3, 2.65, 0); // a cap
    k.add(ball(0.42, 0.52, 0.24, 14), m, SKIN, 1.3, 1.32, 0); // nose
    k.add(ball(0.4, 0.4, 0.9, 14), m, SKIN, 1.15, 2.25, 0); // brow
    for (const s of [-1, 1]) {
      k.add(ball(0.3, 0.3, 0.46, 12), m, 0x8a6aa8, 1.22, 1.88, s * 0.66);
      k.add(ball(0.24, 0.17, 0.3, 12), m, 0xf8f8ff, 1.38, 1.86, s * 0.66);
      k.add(ball(0.12, 0.13, 0.13, 10), m, 0x2a4ac8, 1.56, 1.86, s * 0.64);
      k.add(ball(0.5, 0.5, 0.5, 12), m, 0xc890b4, 0.84, 1.15, s * 0.62); // cheeks
    }
    k.add(ball(0.26, 0.13, 0.52, 14), m, 0xc84a7a, 1.36, 0.55, 0);
    k.add(ball(0.26, 0.15, 0.44, 14), m, 0xd85a8a, 1.34, 0.36, 0);
    k.add(ball(0.5, 0.36, 0.46, 14), m, SKIN, 0.84, -0.18, 0); // chin
    k.cyl(m, 0xdac2d8, -0.1, -1.4, 0, 0.8, 1.2, 2, 18);
    // a clear helmet: only its rim is drawn
    k.add(new THREE.TorusGeometry(2.05, 0.1, 8, 40).rotateY(Math.PI / 2 - 0.25), m, 0x9fd8ff, 0.1, 1.4, 0);
    k.add(new THREE.TorusGeometry(1.5, 0.12, 8, 36).rotateX(Math.PI / 2), m, 0x9fd8ff, 0, -0.45, 0);
  });
  face.name = 'lake-face';
  b.scene.add(face);
  const planet = (r: number, colors: readonly number[]): THREE.Group => {
    const g = new THREE.Group();
    const geo = new THREE.SphereGeometry(r, 22, 16);
    const k = new Kit();
    k.add(geo, own());
    const [p, c] = [geo.getAttribute('position'), geo.getAttribute('color') as THREE.BufferAttribute];
    const q = new THREE.Color();
    for (let i = 0; i < p.count; i++) q.setHex(colors[Math.floor((p.getY(i) / r + 1.001) * 4 + Math.sin(p.getX(i) * 3) * 0.4 + 8) % colors.length]).toArray(c.array as Float32Array, i * 3);
    k.flush(g);
    shaded(g);
    b.scene.add(g);
    return g;
  };
  const planets = [planet(1.1, [0xe8b088, 0xc86a48, 0xf0d0a8]), planet(1.25, [0xf4f0e0, 0xd8d0b8, 0xb8b0a0]), planet(0.7, [0x5a9ae0, 0x2a5ab0, 0x8ac8f0])];
  // ---- a figure in a silver suit that glides over the lake
  const diver = new THREE.Group();
  at(diver, (k) => {
    const [SUIT, LINE] = [0x9ab4e0, 0x38e0ff];
    const m = own();
    k.add(ball(0.24, 0.42, 0.32, 14), m, SUIT, 0, 0.2, 0);
    k.add(ball(0.2, 0.26, 0.26, 12), m, SUIT, 0, -0.22, 0);
    k.add(ball(0.24, 0.26, 0.24, 14), m, 0xf0a040, 0, 0.92, 0);
    k.add(ball(0.16, 0.16, 0.18, 10), m, INK, 0.13, 0.93, 0);
    for (const s of [-1, 1]) {
      k.cyl(m, SUIT, 0, 0.42, s * 0.55, 0.075, 0.095, 0.62, 8, 0, s * 1.15);
      k.cyl(m, SUIT, 0.12, 0.5, s * 0.98, 0.06, 0.075, 0.5, 8, 0, s * 1.75);
      k.cyl(m, SUIT, 0.04, -0.66, s * 0.16, 0.13, 0.1, 0.75, 9, 0, s * -0.08);
      k.cyl(m, SUIT, -0.1, -1.3, s * 0.2, 0.09, 0.075, 0.7, 9, 0, 0, -0.3);
      k.box(m, LINE, 0.22, 0.2, s * 0.13, 0.03, 0.6, 0.03);
    }
  });
  b.scene.add(diver);

  const glint = 34;
  const sparks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.06, 0), glowMat(), glint);
  sparks.frustumCulled = false;
  const white = new THREE.Color(0xffe6a0);
  for (let i = 0; i < glint; i++) sparks.setColorAt(i, white);
  const geo = sparks.geometry;
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.getAttribute('position').count * 3).fill(1), 3));
  b.scene.add(sparks);
  const m4 = new THREE.Matrix4();
  b.every((_dt, t, night) => {
    const s = t % ROUND;
    const dark = night > 0.35;
    const f = dark ? during(s, FROG, 5) : 0;
    frog.visible = f > 0.01;
    if (frog.visible) {
      const u = s - FROG[0];
      frog.position.set(WALL.x - 1.5, WALL.top - 9.6 * (1 - f) + 0.1 + Math.sin(u * 2.1) * 0.08, WALL.z + Math.sin(u * 0.5) * 0.5);
      frog.rotation.set(Math.sin(u * 1.05) * 0.06, Math.sin(u * 0.37) * 0.22, 0);
      // it sings: long notes and quick ones
      const sing = ease((u - 7) / 2) * ease((49 - u) / 3);
      jaw.rotation.z = -0.5 * sing * Math.max(0, Math.sin(u * 3.2) * 0.6 + Math.sin(u * 1.3) * 0.5 + 0.15);
      const blink = u % 5.3 < 0.16 ? 1 : 0;
      lids.scale.set(1, 1, 1);
      lids.visible = blink > 0;
    }
    const q = dark ? during(s, FACE, 7) : 0;
    face.visible = q > 0.01;
    if (face.visible) {
      const u = s - FACE[0];
      face.position.set(483, GROUND - 5.2 * (1 - q) + 1.6, WALL.z + 0.5);
      face.scale.setScalar(1.25);
      face.rotation.y = Math.sin(u * 0.3) * 0.3;
      diver.position.set(500 + Math.sin(u * 0.21) * 6, 5.2 + Math.sin(u * 0.6) * 1.2 + (1 - q) * 14, WALL.z - 2 + Math.cos(u * 0.17) * 8);
      diver.rotation.set(Math.sin(u * 0.5) * 0.4, u * 0.25, Math.sin(u * 0.4) * 0.3);
    }
    diver.visible = face.visible;
    planets.forEach((p, i) => {
      // they lie on the lake all evening and drift further out while the face is up
      p.visible = dark;
      const a = t * 0.05 + i * 2.2;
      const wide = 5 + 4 * q;
      p.position.set(488 + i * 3.5 + Math.cos(a) * wide * 0.7, GROUND + [0.7, 0.85, 0.5][i] + Math.sin(t * 0.8 + i) * 0.06, WALL.z + (i - 1) * 9 + Math.sin(a) * wide * 0.5);
      p.rotation.y = t * 0.1 + i;
    });
    sparks.visible = q > 0.01 || f > 0.01;
    if (sparks.visible)
      for (let i = 0; i < glint; i++) {
        const v = ((t * 0.09 + i * 0.137) % 1 + 1) % 1;
        const a = i * 2.39996;
        const z = 0.6 + Math.sin(t * 3 + i) * 0.4;
        m4.makeScale(z, z, z).setPosition(484 + Math.cos(a + t * 0.05) * (3 + (i % 9)), GROUND + 0.3 + v * 12, WALL.z + Math.sin(a + t * 0.05) * (4 + (i % 7) * 1.5));
        sparks.setMatrixAt(i, m4);
      }
    sparks.instanceMatrix.needsUpdate = true;
  });
}

// ---------------------------------------------------------------- the bar and its terrace

/** The terrace's edge on the lake's side, from its north corner by the house round to its south one. */
const deckEdge = (inset: number): Pt[] => {
  const [x0, z0, z1, r] = [DECK.x0 + inset, DECK.z0 + inset, DECK.z1 - inset, DECK.r - inset];
  const out: Pt[] = [[DECK.x1, z0]];
  for (let i = 0; i <= 8; i++) out.push([x0 + r - Math.sin((i / 8) * (Math.PI / 2)) * r, z0 + r - Math.cos((i / 8) * (Math.PI / 2)) * r]);
  for (let i = 0; i <= 8; i++) out.push([x0 + r - Math.cos((i / 8) * (Math.PI / 2)) * r, z1 - r + Math.sin((i / 8) * (Math.PI / 2)) * r]);
  out.push([DECK.x1, z1]);
  return out;
};
/** The walk along the south shore, from the terrace's corner to the lawn at the end of it. */
export const SHORE_WALK = { from: [516.9, -1263.4], to: [511.1, -1244.4], half: 1.5 } as const;

const BAR: BarLook = { top: 0x5a1f1c, front: 0x7a3a22, trim: 0xd8a848, stool: 0x5a7a3a, glow: 0xffc070, bartender: [0xf4f0e8, 0x2a5a4a] };
const PARASOL = [0xe07a28, 0xd85a30, 0xe8a038];

export const parasolCarpet = () =>
  carpet('wynn-parasol', '#3f5a34', (c, S, wrap) => {
    const petals = ['#d8a24a', '#c4543a', '#e8c890', '#7a9a50'];
    for (let i = 0; i < 34; i++) {
      const [x, y, q] = [((i * 0.382 + 0.1) % 1) * S, ((i * 0.618 + 0.05) % 1) * S, 12 + (i % 5) * 6];
      wrap(x, y, q * 2, (px, py) => {
        c.fillStyle = petals[i % 4];
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + i;
          c.beginPath();
          c.ellipse(px + Math.cos(a) * q * 0.6, py + Math.sin(a) * q * 0.6, q * 0.5, q * 0.24, a, 0, Math.PI * 2);
          c.fill();
        }
        c.fillStyle = '#5a2a1a';
        c.beginPath();
        c.arc(px, py, q * 0.2, 0, Math.PI * 2);
        c.fill();
      });
    }
  });

/** A big hanging parasol with a lit underside and a fringe. */
function parasol(k: Kit, x: number, z: number, y: number, r: number, color: number, ceiling: number): void {
  const n = 16;
  const g = new THREE.ConeGeometry(r, r * 0.5, n, 1, true);
  const p = g.getAttribute('position');
  // scalloped: every other rib is drawn in
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0 && i % 2) p.setXYZ(i, p.getX(i) * 0.93, p.getY(i) + 0.1, p.getZ(i) * 0.93);
  g.computeVertexNormals();
  k.add(g, vcMat(0.7), color, x, y + r * 0.25, z);
  k.add(new THREE.ConeGeometry(r * 0.95, r * 0.44, n, 1, true).scale(-1, 1, 1), glowMat(), 0xb8742c, x, y + r * 0.21, z);
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    k.box(vcMat(0.6), 0xf0c060, x + Math.cos(a) * r * 0.97, y - 0.09, z + Math.sin(a) * r * 0.97, 0.03, 0.26, 0.03);
  }
  k.cyl(vcMat(0.35, 0.7), 0xd8a848, x, (y + r * 0.45 + ceiling) / 2, z, 0.02, 0.02, ceiling - y - r * 0.45, 6);
  k.add(new THREE.SphereGeometry(0.12, 8, 6), glowMat(), 0xffe6b8, x, y - 0.05, z);
}

/** The Bar Parasol, open to the lake along its whole west side (its hall is insideNorthKit's), and the terrace in front of it. */
export function lakeBar(b: WorldBuilder): void {
  const H = 7;
  const f = new Fitout(b, 'Wynn', [1024, 256]);
  f.bar(547, -1281.6, 11, 1.9, BAR, 'wynn-bar-parasol', 'Bar Parasol', 'a frog in a glass, champagne', 88);
  const groups: readonly (readonly [number, number, number])[] = [[537.4, -1269.4, 0], [537.4, -1276, 1], [544.4, -1268.6, 2], [551.4, -1268.6, 0], [558.4, -1269.2, 1], [560.6, -1276.4, 2]];
  for (const [x, z, i] of groups) {
    f.lowTable(x, z, 0x4a2416, 0xd8a848);
    f.chair(x - 1.35, z, Math.PI / 2, i === 1 ? 0x3a5a9a : 0xa8323a, 0xd8a848, i === 0);
    f.chair(x + 1.35, z, -Math.PI / 2, i === 1 ? 0x3a5a9a : 0xa8323a, 0xd8a848);
  }
  f.draw((k) => {
    for (const [i, [x, z, y, r]] of ([[537.4, -1272.7, 3.9, 1.9], [544.4, -1269.4, 4.5, 1.6], [551.4, -1269.4, 3.8, 1.8], [559.6, -1272.4, 4.3, 1.9], [543, -1277.6, 4.7, 1.5], [551, -1277.6, 4.3, 1.5]] as const).entries()) parasol(k, x, z, y, r, PARASOL[i % 3], H);
    // the back of the bar: three tall mirrors in teal frames, bottles between
    for (const s of [-1, 0, 1]) {
      k.box(vcMat(0.5), 0x1f7a68, 547 + s * 3.6, 3, -1283.44, 2.6, 4.6, 0.1);
      k.box(vcMat(0.08, 0.9), 0xb8b0a0, 547 + s * 3.6, 3, -1283.38, 2.1, 4.1, 0.04);
      k.box(glowMat(), 0xffc878, 547 + s * 3.6, 5.5, -1283.36, 2.7, 0.07, 0.06);
    }
    // gilt columns where the room opens to the lake
    for (const z of [-1283.2, -1278, -1268, -1262.7]) {
      k.cyl(vcMat(0.35), 0xf0e4c8, 531.9, H / 2, z, 0.26, 0.3, H, 14);
      k.cyl(vcMat(0.3, 0.7), 0xd8a848, 531.9, H - 0.25, z, 0.5, 0.3, 0.5, 14);
      k.cyl(vcMat(0.3, 0.7), 0xd8a848, 531.9, 0.12, z, 0.42, 0.44, 0.24, 14);
    }
  });
  for (const z of [-1283.2, -1278, -1268, -1262.7]) b.collider(531.5, 532.3, z - 0.4, z + 0.4, 0, H, true);
  for (const [x, z] of [[533.4, -1280.6], [533.4, -1265.4], [566.8, -1272.4], [566.8, -1263.2]] as const) {
    f.draw((k) => pottedPalm(k, x, z, 3, 0xe8dcc4));
    b.collider(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0, 1.8, true);
  }

  // the way in from the casino's hall is one step lower: the wall round it, and the step
  const house = mat(0xead8b4, 0.7);
  for (const [z0, z1] of [[-1284, -1282.2], [-1274, -1262]] as const) b.box(567.74, 0, (z0 + z1) / 2, 0.4, H, z1 - z0, house, true);
  b.box(567.74, 5.4, -1278.1, 0.4, H - 5.4, 8.2, house);
  b.box(567.8, GROUND, -1278.1, 0.28, 0.3, 8.2, mat(0xe8dcc4, 0.4));
  b.collider(531.4, 567.94, -1284, -1262, GROUND, 0);

  // ---- the terrace: pale stone, a rail of bronze bars, tables with a lamp on each
  const k = new Kit();
  const out = deckEdge(0);
  const slab = new THREE.Shape(out.map(([x, z]) => new THREE.Vector2(x, -z)));
  k.add(new THREE.ExtrudeGeometry(slab, { depth: 0.34, bevelEnabled: false }).rotateX(-Math.PI / 2), vcMat(0.75), 0xb5a78c, 0, -0.32, 0);
  for (let i = 0; i < 9; i++) k.box(vcMat(0.7), i % 2 ? 0xa3957a : 0x94866c, 516.6 + i * 1.7, 0.026, (DECK.z0 + DECK.z1) / 2, 0.8, 0.012, DECK.z1 - DECK.z0 - 3 - Math.max(0, 3 - i * 1.7) * 2);
  b.collider(DECK.x0 + 2, DECK.x1, DECK.z0 + 2, DECK.z1 - 2, GROUND, 0.02);
  b.collider(DECK.x0, DECK.x1, DECK.z0 + 6, DECK.z1 - 6, GROUND, 0.02);
  b.collider(DECK.x0 + 6, DECK.x1, DECK.z0, DECK.z1, GROUND, 0.02);
  const gate = (x: number, z: number): boolean => Math.hypot(x - SHORE_WALK.from[0], z - SHORE_WALK.from[1] - 0.2) < 1.5;
  const rail = deckEdge(0.14);
  for (let i = 1; i < rail.length; i++) {
    const [a, c] = [rail[i - 1], rail[i]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const n = Math.max(1, Math.round(l / 1.1));
    const yaw = Math.atan2(-(c[1] - a[1]), c[0] - a[0]);
    for (let j = 0; j < n; j++) {
      const [px, pz] = [a[0] + ((c[0] - a[0]) * (j + 0.5)) / n, a[1] + ((c[1] - a[1]) * (j + 0.5)) / n];
      if (gate(px, pz)) continue;
      for (const y of [0.25, 0.45, 0.65]) k.box(vcMat(0.4, 0.6), 0x5a4632, px, y, pz, l / n + 0.02, 0.035, 0.035, yaw);
      k.box(vcMat(0.5), 0xe8dcc4, px, 1.0, pz, l / n + 0.03, 0.07, 0.16, yaw);
      k.box(vcMat(0.4, 0.6), 0x4a3828, px, 0.5, pz, 0.06, 1, 0.06, yaw);
      const steps = Math.max(1, Math.round(l / n / 0.5));
      for (let q = 0; q < steps; q++) {
        const t = (j + (q + 0.5) / steps) / n;
        const [x, z] = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
        b.collider(x - 0.22, x + 0.22, z - 0.22, z + 0.22, GROUND, 1.15, true);
      }
    }
    if (i % 4 === 1 && !gate(...c)) {
      k.cyl(vcMat(0.35, 0.7), 0xc8a050, c[0], 1.13, c[1], 0.02, 0.04, 0.22, 7);
      k.cyl(glowMat(), 0xffdca0, c[0], 1.33, c[1], 0.07, 0.11, 0.18, 10);
    }
  }
  for (const [i, [x, z]] of ([[519, -1277.6], [518, -1272.8], [519.2, -1268], [523.4, -1279.8], [523, -1274.4], [523.2, -1268.8], [527.4, -1277], [527.6, -1269.6]] as const).entries()) {
    f.lowTable(x, z, 0xe8dcc4, 0x8a6a40);
    f.chair(x, z - 1.3, -0.5, 0xe8dcc8, 0x8a6a40, i % 3 === 1);
    f.chair(x + 1.35, z + 0.3, -Math.PI / 2, 0xd8c8a8, 0x8a6a40, i % 4 === 2);
    f.draw((q) => {
      q.cyl(vcMat(0.35, 0.7), 0xc8a050, x, 0.62, z, 0.02, 0.05, 0.26, 7);
      q.cyl(glowMat(), 0xffdca0, x, 0.8, z, 0.06, 0.12, 0.16, 10);
    });
  }
  // the walk along the shore: planks over the water, no rail on the lake's side
  const [[ax, az], [cx, cz]] = [SHORE_WALK.from, SHORE_WALK.to];
  const len = Math.hypot(cx - ax, cz - az);
  const yaw = Math.atan2(-(cz - az), cx - ax);
  const boards = Math.round(len / 0.3);
  for (let i = 0; i < boards; i++) {
    const t = (i + 0.5) / boards;
    k.box(vcMat(0.85), [0x8a6040, 0x7c5436, 0x96694a][(i * 7) % 3], ax + (cx - ax) * t, -0.04, az + (cz - az) * t, 0.28, 0.08, SHORE_WALK.half * 2, yaw);
  }
  for (let i = 0; i < 20; i++) {
    const t = (i + 0.5) / 20;
    const [x, z] = [ax + (cx - ax) * t, az + (cz - az) * t];
    b.collider(x - 1.45, x + 1.45, z - 0.6, z + 0.6, GROUND, 0);
  }
  // the house over the terrace, where the wall was opened: stucco over the bar's front and at both ends of the terrace
  for (const [x, z, w, d, y0, y1] of [[531.45, -1273, 0.3, 23, H, 17.3], [529.2, -1283.35, 4.4, 0.3, GROUND, 17.3], [529.2, -1262.55, 4.4, 0.3, GROUND, 17.3]] as const) {
    k.box(vcMat(0.85), 0xb98a66, x, (y0 + y1) / 2, z, w, y1 - y0, d);
    if (y0 < 0) b.collider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y0, y1, true);
  }
  k.box(vcMat(0.4, 0.5), 0xd8b070, 531.2, H + 0.1, -1273, 0.5, 0.45, 20.6);
  k.box(glowMat(), 0xffd08a, 530.94, H - 0.1, -1273, 0.04, 0.06, 20);
  for (let i = -4; i <= 4; i++) {
    // tall windows with a balcony over the lake
    k.box(vcMat(0.12, 0.5), 0x2a2420, 531.26, 11.6, -1273 + i * 2.3, 0.1, 5.4, 1.5);
    k.box(vcMat(0.4, 0.5), 0xd8b070, 531.22, 8.6, -1273 + i * 2.3, 0.3, 0.12, 1.8);
  }
  k.flush(b.root);

  f.draw((_k, ppl) => {
    const rot = -Math.PI / 2;
    const seen: Person[] = [[517, -1275.4], [516.8, -1270.6], [521.4, -1281.6], [525.4, -1264.2]].map(([x, z], i) => ({ x, y: 0.02, z, rot: rot + (i % 2 ? 0.2 : -0.1), shirt: [0x1c2030, 0xc83a6a, 0xe8e0d0, 0x3a6a8a][i] }));
    ppl.standing.push(...seen);
  });
  for (const [x, z] of [[517, -1275.4], [516.8, -1270.6], [521.4, -1281.6], [525.4, -1264.2]]) b.collider(x - 0.25, x + 0.25, z - 0.25, z + 0.25, 0, 1.7, true);
  f.finish('wynn-bar-parasol', gateOf(468, 569, -1306, -1240, 30, []));
  // a bench on the lawn at the end of the walk, turned to the falls
  const s = bench();
  s.position.set(507.6, GROUND, -1242.9);
  s.rotation.y = -Math.PI * 0.72;
  b.add(s);
  b.zone('Bar Parasol (Wynn Lobby)', 531.4, 568.6, -1284, -1262);
  b.zone('Lake of Dreams', 468, 531.4, -1306, -1240);
  b.light(0xffc890, 16, 22, 541, 5.4, -1273, 0.9);
  b.light(0xffc890, 14, 20, 558, 5.4, -1273, 0.9);
  b.light(0xffd8a8, 9, 15, 522, 3.4, -1273, 0);
  b.light(0x9a6aff, 26, 34, 482, 6, -1272.5, 0);
  seenFrom(b, 469, 612, -1312, -1236, 45);
}

/** What stands in the hall from the casino (old map numbers of the Wynn's row). */
export function lakeWay(b: WorldBuilder): void {
  const f = new Fitout(b, 'Wynn', [512, 256]);
  const px = f.sheet.text(500, 96, 'LAKE OF DREAMS', '#ffe9c0', '#4a1f28', 'Georgia, serif', 'BAR PARASOL  •  A SHOW EVERY FEW MINUTES AFTER DARK');
  const at = (x: number, z: number, h: number): void => {
    f.draw((k) => pottedPalm(k, x, z, h, 0xe8dcc4));
    b.collider(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0, 1.6, true);
  };
  f.draw((k, _p, sheet) => {
    // straight ahead at the end of the first leg, and over the way in at the far end
    k.box(vcMat(0.4, 0.5), 0xd8b070, 88.5, 3.4, -382.64, 5.5, 1.24, 0.06);
    sheet.quad(k, px, 88.5, 3.4, -382.69, 5.3, 1.02, Math.PI);
    k.box(vcMat(0.4, 0.5), 0xd8b070, 83.95, 4.2, -386.3, 0.06, 1.1, 4.9);
    sheet.quad(k, px, 84.01, 4.2, -386.3, 4.7, 0.9, Math.PI / 2);
    // round lanterns of silk down both halls
    for (let z = -410; z < -392; z += 5) k.add(new THREE.SphereGeometry(0.42, 14, 10), glowMat(), 0xf0a860, 88.5, 4.4, z);
    for (let x = 80; x > 54; x -= 5) k.add(new THREE.SphereGeometry(0.42, 14, 10), glowMat(), [0xf0a860, 0xe88a70][Math.round(x / 5) % 2], x, 4.4, -386.3);
  });
  for (const [x, z] of [[85.4, -411.6], [91.6, -411.6], [85.4, -396], [91.6, -396], [80, -389.4], [80, -383.2], [66, -389.4], [66, -383.2]] as const) at(x, z, 2.4);
  for (const [x, z, y] of [[91.9, -404, -Math.PI / 2], [73, -383.1, Math.PI], [59, -389.5, 0]] as const) {
    const s = bench();
    s.position.set(x, 0, z);
    s.rotation.y = y;
    b.add(s);
  }
  b.crowd.tourists.push({ pts: [[88.5, -413], [88.5, -387], [56, -386.6], [88.5, -387]], prop: 'none' });
  f.finish('wynn-lake-way', gateOf(50.8, 92.8, -422.4, -382.2, 5.4, [{ side: 'north', at: 88.5, width: 7 }, { side: 'west', at: -386.3, width: 7 }]));
}
