// The Flamingo at true size, by hand, on the map's outlines (`?district=heroFlamingo`; the strip district brings it along with the north). White
// towers banded with blue glass, the row of dark window boxes under the roof, the script name, the flamingo emblem on the corner, and on
// the Strip the bronze front with its white scalloped edge and the great feather marquee.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { footprintBoxes, hash32, rng } from '../world/buildingGen.ts';
import { Merger, palmInto } from '../world/southKit.ts';
import type { AreaChunk } from './s1Frontage.ts';
import { adopt } from './s1Welcome.ts';
import { BACK_ID, CASINO_ID, CASINO_M, FLOORS, FRONT_ID, FRONT_M, LINK_ID, TOWER_ID, TOWER_M } from './heroFlamingoFacts.ts';
import { collector, edges, mat, onOutline, picture, roof, sign, tube, wall, type Ctx, type Edge, type Pt, deck, flatRoof } from './mandalayHeroKit.ts';
import { lanes } from './laneClear.ts';

const ID = 'hero-flamingo';
const SITE = { x0: -6, x1: 216, z0: -280, z1: -58 } as const;
/** Half a mile: how far off the district is already asked for. */
const SEEN_FROM = 800;
const ORIGIN = { x: (SITE.x0 + SITE.x1) / 2, z: (SITE.z0 + SITE.z1) / 2 };
const AREAS = import.meta.glob('../../data/osm/areas/strip/e+00_n+02.json', { import: 'default' }) as Record<string, () => Promise<AreaChunk>>;

/** The tower's picture is 8 bays of 4 m by 16 floors. */
const TILE_W = 32;
const FLOOR_M = TOWER_M / FLOORS;
/** Plain cream above the windows, where the name stands, and at each end of a long face. */
const PARAPET_M = 7;
const MARGIN_M = 3.5;

/** Script lettering standing on nothing, glowing after dark. */
function script(b: DistrictBuilder, text: string, x: number, y: number, z: number, n: Pt, w: number, h: number, day: string, night: string, glow = 1.1): void {
  const paint = (color: string) => (g: Ctx) => {
    g.clearRect(0, 0, 512, 160);
    g.font = 'italic bold 118px "Brush Script MT", "Segoe Script", cursive';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 12;
    g.lineJoin = 'round';
    g.strokeStyle = color;
    const k = Math.min(1, 480 / g.measureText(text).width);
    g.setTransform(k, 0, 0, 1, 256 * (1 - k), 0);
    g.strokeText(text, 256, 82);
    g.fillStyle = '#ffffff';
    g.fillText(text, 256, 82);
    g.setTransform(1, 0, 0, 1, 0, 0);
  };
  const m = mat(b, { map: picture(b, 512, 160, paint(day)), emissiveMap: picture(b, 512, 160, paint(night)), emissive: 0xffffff, alphaTest: 0.3, roughness: 0.6 }, glow, true);
  const mesh = new THREE.Mesh(b.res.geometry(new THREE.PlaneGeometry(w, h)), m);
  mesh.position.set(x + n[0] * 0.5, y, z + n[1] * 0.5);
  mesh.rotation.y = Math.atan2(n[0], n[1]);
  b.add(mesh);
}

/** One petal of the marquee: a tapering blade that rises from the hub and curls outwards. */
function petal(angle: number, length: number, width: number, curl: number): THREE.BufferGeometry {
  const STEPS = 8;
  const pos: number[] = [];
  const uv: number[] = [];
  const at = (i: number, side: number): [number, number, number] => {
    const t = i / STEPS;
    // local: x along the wall, y up, z out of the wall
    const lean = angle + curl * t * t;
    const half = (width / 2) * Math.sin(Math.PI * Math.min(0.96, 0.12 + t * 0.86));
    const cx = Math.sin(lean) * length * t;
    const cy = Math.cos(lean) * length * t;
    const bulge = Math.sin(Math.PI * t) * width * 0.35;
    return [cx + Math.cos(lean) * half * side, cy - Math.sin(lean) * half * side, side === 0 ? bulge : 0];
  };
  for (let i = 0; i < STEPS; i++) {
    for (const side of [-1, 1]) {
      // the blade's edge and midrib at this step and the next; u runs edge to midrib, v up the blade
      const quad = [at(i, side), at(i, 0), at(i + 1, 0), at(i + 1, side)];
      for (const k of side < 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
        pos.push(...quad[k]);
        uv.push(k === 1 || k === 2 ? 1 : 0, (k === 2 || k === 3 ? i + 1 : i) / STEPS);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function* buildFlamingo(b: DistrictBuilder, rings: ReadonlyMap<string, Pt[]>): Generator<string, void, void> {
  b.zone('Flamingo', SITE.x0 - ORIGIN.x, SITE.x1 - ORIGIN.x, SITE.z0 - ORIGIN.z, SITE.z1 - ORIGIN.z);
  const local = (id: string): Pt[] => rings.get(id)!.map(([x, z]) => [x - ORIGIN.x, z - ORIGIN.z]);
  const c = collector();

  // ---- the glass: each window picks its own shade of the sky it mirrors
  const glassPaint = (night: boolean) => (g: Ctx) => {
    const r = rng(hash32('flamingo-glass'));
    const day = ['#3f5c8c', '#4a6a9a', '#5a7cac', '#6c8fbc', '#82a4cc', '#9dbbd8']; // blue glass
    g.fillStyle = night ? '#5a4652' : '#e4e1da';
    g.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 16; row++) {
      for (let col = 0; col < 8; col++) {
        const shade = day[Math.floor(r() * day.length)];
        g.fillStyle = night ? (hash32(`flamingo-room:${row}:${col}`) % 100 < 16 ? '#ffd9a0' : '#140a1c') : shade;
        g.fillRect(col * 64 + 4, row * 32 + 9, 56, 21);
        g.fillStyle = night ? '#000000' : 'rgba(255,255,255,0.35)';
        g.fillRect(col * 64 + 31, row * 32 + 9, 2, 21);
      }
    }
  };
  const glass = mat(b, { map: picture(b, 512, 512, glassPaint(false)), emissiveMap: picture(b, 512, 512, glassPaint(true)), emissive: 0xffffff, roughness: 0.3, metalness: 0.2 }, 0.9, true);
  const cream = mat(b, { color: 0xe6e3dc, roughness: 0.85, emissive: 0x9a5a78 }, 0.3, true); // the white tower, washed pink at night
  const flat = deck(b, 0x9c8f78, true);
  const box = mat(b, { color: 0x3a5880, roughness: 0.2, metalness: 0.5, emissive: 0x14243a }, 0.6, true);
  const bronze = mat(b, { color: 0xa98a62, roughness: 0.55, metalness: 0.25, emissive: 0x9a5a24 }, 0.45);
  const pink = mat(b, { color: 0xe8609c, roughness: 0.6, emissive: 0xff4f9a }, 0.9);
  const lip = mat(b, { color: 0xece7dc, roughness: 0.7, emissive: 0xff4f9a }, 0.55);

  // ---- the towers
  const top = TOWER_M - PARAPET_M;
  for (const id of [TOWER_ID, BACK_ID, LINK_ID]) {
    const ring = local(id);
    for (const e of edges(ring)) {
      const along = (d: number): Pt => [e.p[0] + ((e.q[0] - e.p[0]) * d) / e.len, e.p[1] + ((e.q[1] - e.p[1]) * d) / e.len];
      const windows = e.len > 14;
      if (!windows) {
        c.put(wall(e.p, e.q, 0, TOWER_M, e.n, 0, 1, 0, 1), cream);
        continue;
      }
      const span = e.len - 2 * MARGIN_M;
      c.put(wall(e.p, along(MARGIN_M), 0, TOWER_M, e.n, 0, 1, 0, 1), cream);
      c.put(wall(along(e.len - MARGIN_M), e.q, 0, TOWER_M, e.n, 0, 1, 0, 1), cream);
      c.put(wall(along(MARGIN_M), along(e.len - MARGIN_M), 0, top, e.n, 0, span / TILE_W, 0, top / (FLOOR_M * 16)), glass);
      c.put(wall(along(MARGIN_M), along(e.len - MARGIN_M), top, TOWER_M, e.n, 0, 1, 0, 1), cream);
      // the row of window boxes standing proud under the parapet
      const count = Math.floor(span / 5.6);
      const pitch = span / count;
      const out = (p: Pt): Pt => [p[0] + e.n[0] * 0.9, p[1] + e.n[1] * 0.9];
      for (let i = 0; i < count; i++) {
        const a = along(MARGIN_M + pitch * i + 0.45);
        const z = along(MARGIN_M + pitch * (i + 1) - 0.45);
        const y0 = top - 5;
        c.put(wall(out(a), out(z), y0, top, e.n, 0, 1, 0, 1), box);
        for (const [from, to] of [[a, out(a)], [z, out(z)]] as [Pt, Pt][]) {
          const dir: Pt = [(z[0] - a[0]) / (pitch - 0.9), (z[1] - a[1]) / (pitch - 0.9)];
          c.put(wall(from, to, y0, top, from === a ? [-dir[0], -dir[1]] : dir, 0, 1, 0, 1), cream);
        }
        c.put(roof([a, z, out(z), out(a)], top), cream);
      }
    }
    flatRoof(b, c, ring, TOWER_M, flat);
    for (const [x0, x1, z0, z1] of footprintBoxes({ o: ring, h: [] }, 3, 1)) b.collider(x0, x1, z0, z1, 0, TOWER_M, true);
    yield `flamingo ${id}`;
  }

  // ---- the front building and the casino block, leaving out any wall that runs along one already standing
  const standing: Pt[][] = [local(TOWER_ID), local(BACK_ID), local(LINK_ID)];
  for (const [id, height] of [[FRONT_ID, FRONT_M], [CASINO_ID, CASINO_M]] as const) {
    const ring = local(id);
    for (const e of edges(ring)) {
      const mx = (e.p[0] + e.q[0]) / 2;
      const mz = (e.p[1] + e.q[1]) / 2;
      if (standing.some((s) => onOutline(mx, mz, s))) continue;
      c.put(wall(e.p, e.q, 0, height, e.n, 0, 1, 0, 1), bronze);
      // the scalloped white edge along the top, lit pink at night
      const n = Math.max(1, Math.round(e.len / 3));
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const r = e.len / n / 2;
        const scallop = new THREE.CircleGeometry(r, 8, 0, Math.PI);
        scallop.rotateY(Math.atan2(e.n[0], e.n[1]));
        scallop.translate(e.p[0] + (e.q[0] - e.p[0]) * t + e.n[0] * 0.12, height - r * 0.35, e.p[1] + (e.q[1] - e.p[1]) * t + e.n[1] * 0.12);
        c.put(scallop, lip, false);
      }
    }
    flatRoof(b, c, ring, height + (id === FRONT_ID ? 0.05 : 0), flat);
    standing.push(ring);
    for (const [x0, x1, z0, z1] of footprintBoxes({ o: ring, h: [] }, 3, 1)) b.collider(x0, x1, z0, z1, 0, height, true);
    yield `flamingo ${id}`;
  }

  // ---- the Strip front: the lit windows and murals along the sidewalk
  const muralPaint = (g: Ctx) => {
    const grad = g.createLinearGradient(0, 0, 0, 96);
    grad.addColorStop(0, '#9fc4dc');
    grad.addColorStop(1, '#4a6890');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 96);
    g.strokeStyle = '#ff77b0';
    g.fillStyle = '#ff77b0';
    g.lineWidth = 5;
    for (let x = 40; x < 512; x += 86) {
      // a flamingo: body, neck, head and one leg
      g.beginPath();
      g.ellipse(x, 56, 18, 11, 0, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(x + 14, 52);
      g.bezierCurveTo(x + 36, 30, x + 8, 30, x + 24, 16);
      g.stroke();
      g.beginPath();
      g.arc(x + 26, 16, 5, 0, Math.PI * 2);
      g.fill();
      g.fillRect(x - 2, 64, 3, 30);
    }
    g.fillStyle = '#f4e3a8';
    for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 5, 96);
  };
  const murals = picture(b, 512, 96, muralPaint);
  const mural = mat(b, { map: murals, emissiveMap: murals, emissive: 0xffffff, roughness: 0.5 }, 0.8);
  const front = [...edges(local(FRONT_ID)), ...edges(local(CASINO_ID))].filter((e) => e.n[0] < -0.7 && e.len > 12 && Math.max(e.p[0], e.q[0]) + ORIGIN.x < 12);
  for (const e of front) {
    const out = (p: Pt): Pt => [p[0] + e.n[0] * 0.2, p[1] + e.n[1] * 0.2];
    c.put(wall(out(e.p), out(e.q), 8, 13.5, e.n, 0, e.len / 29, 0, 1), mural, false);
    c.put(wall(out(e.p), out(e.q), 0.4, 4.6, e.n, 0, e.len / 29, 0.15, 0.6), mural, false);
    c.put(wall(out(e.p), out(e.q), 5.4, 6.2, e.n, 0, 1, 0, 1), pink, false);
  }

  // ---- the feather marquees stand off the outermost long walls: the great one north of the middle, a smaller fan south of it
  const stand = (e: Edge): Pt => [Math.min(e.p[0], e.q[0]) - 1.2, (e.p[1] + e.q[1]) / 2];
  const outer = front.filter((e) => e.len > 30).sort((a, z) => Math.min(a.p[0], a.q[0]) - Math.min(z.p[0], z.q[0]));
  const great = outer.find((e) => stand(e)[1] + ORIGIN.z < -200)!;
  const small = outer.find((e) => stand(e)[1] + ORIGIN.z > -200)!;
  const stripes = (inner: string, outer: string) => (g: Ctx) => {
    g.fillStyle = inner;
    g.fillRect(0, 0, 64, 128);
    g.fillStyle = outer;
    g.fillRect(0, 0, 14, 128);
    g.fillStyle = '#fff2c0';
    for (let y = 4; y < 128; y += 9) {
      g.fillRect(3, y, 5, 4);
      g.fillRect(20, y, 44, 2);
    }
  };
  const feather = (inner: string, outer: string) => {
    const t = picture(b, 64, 128, stripes(inner, outer));
    return mat(b, { map: t, emissiveMap: t, emissive: 0xffffff, roughness: 0.6, side: THREE.DoubleSide }, 0.42, true);
  };
  const red = feather('#e23a6a', '#f4ead8');
  const orange = feather('#f0a23c', '#ec5c8c');
  const marquee = (e: Edge, scale: number): Pt => {
    const [hubX, hubZ] = stand(e);
    const turn = Math.atan2(e.n[0], e.n[1]);
    const place = (g: THREE.BufferGeometry, y: number, lift: number): THREE.BufferGeometry => {
      g.scale(scale, scale, scale);
      g.translate(0, y, lift);
      g.rotateY(turn);
      g.translate(hubX, 0, hubZ);
      return g;
    };
    // back fan, then the bulb of petals in front of it
    [-1.5, -1.1, -0.72, -0.36, 0, 0.36, 0.72, 1.1, 1.5].forEach((a, i) => {
      c.put(place(petal(a, 22 - Math.abs(a) * 3, 6.8, a * 0.35), 7, 0), i % 2 ? orange : red);
    });
    [-0.55, -0.28, 0, 0.28, 0.55].forEach((a, i) => {
      c.put(place(petal(a, 18, 5.6, -a * 1.5), 8, 1.2), i % 2 ? red : orange);
    });
    return [hubX, hubZ];
  };
  const [hubX, hubZ] = marquee(great, 1);
  const [lowX, lowZ] = marquee(small, 0.6);
  script(b, 'Flamingo', hubX - 2.6, 7.6, hubZ, great.n, 20, 6.2, '#c81e5a', '#ff4f9a', 0.5);
  yield 'flamingo marquee';

  // ---- the name on the tower, and the emblem on its south-west corner
  const face = edges(local(TOWER_ID)).filter((e) => e.n[0] < -0.7).sort((a, z) => z.len - a.len);
  const west: Pt = face[0].n;
  const faceX = Math.min(face[0].p[0], face[0].q[0]);
  const southZ = -86.3 - ORIGIN.z;
  const midZ = (face[0].p[1] + face[0].q[1]) / 2;
  script(b, 'Flamingo', faceX - 0.9, TOWER_M - 3.4, midZ, west, 26, 8.2, '#d0306e', '#ff2a4a');
  const emblemPaint = (g: Ctx) => {
    g.clearRect(0, 0, 128, 256);
    const plume = ['#f4ead8', '#f0a23c', '#e8609c'];
    for (let i = -5; i <= 5; i++) {
      g.strokeStyle = plume[Math.abs(i) % 3];
      g.lineWidth = 11;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(64, 210);
      g.quadraticCurveTo(64 + i * 15, 130, 64 + i * 11, 20 + Math.abs(i) * 17);
      g.stroke();
    }
    g.strokeStyle = '#d81f66';
    g.fillStyle = '#d81f66';
    g.lineWidth = 9;
    g.beginPath();
    g.ellipse(64, 150, 24, 16, -0.3, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(80, 144);
    g.bezierCurveTo(108, 108, 58, 100, 78, 74);
    g.stroke();
    g.fillRect(60, 162, 5, 58);
    g.fillStyle = '#30c8c0';
    for (let i = -3; i <= 3; i++) g.fillRect(62 + i * 12, 226 - (3 - Math.abs(i)) * 6, 6, 30);
  };
  const badge = picture(b, 128, 256, emblemPaint);
  const emblem = mat(b, { map: badge, emissiveMap: badge, emissive: 0xffffff, alphaTest: 0.3, roughness: 0.6 }, 1.1, true);
  c.put(wall([faceX - 1.2, southZ - 9], [faceX - 1.2, southZ + 1], 62, 82, west, 0, 1, 0, 1), emblem, false);
  // the run of bulbs down the corner below it
  const bulb = mat(b, { color: 0xfff0c8, emissive: 0xffc060 }, 1.5, true);
  for (const dz of [-3.2, -1]) c.put(tube(new THREE.Vector3(faceX - 0.4, 14, southZ + dz), new THREE.Vector3(faceX - 0.4, 62, southZ + dz), 0.18, 0.18, 4), bulb, false);
  c.done(b);
  yield 'flamingo signs';

  // ---- palms along the sidewalk
  const palms = new Merger();
  for (let z = -266; z <= -68; z += 11) {
    // none in front of the marquees' hearts
    if (Math.abs(z - ORIGIN.z - hubZ) < 12 || Math.abs(z - ORIGIN.z - lowZ) < 7) continue;
    const seed = hash32(`flamingo-palm:${z}`) % 1000;
    const h = 9 + (seed % 5);
    const x = -1.6 - ORIGIN.x;
    palmInto(palms, x, z - ORIGIN.z, h, seed, 0);
    b.collider(x - 0.3, x + 0.3, z - ORIGIN.z - 0.3, z - ORIGIN.z + 0.3, 0, h, true);
  }
  adopt(b, palms.flush(b));
  b.light(0xff5f9a, 10, 45, hubX - 9, 4, hubZ, 0.1);
  b.light(0xff5f9a, 7, 30, lowX - 7, 4, lowZ, 0.1);
  b.light(0xffc070, 30, 35, hubX - 3, 6, (hubZ + lowZ) / 2, 0.1);
}

/** The hero loader's entry (src/streaming/heroLoader.ts): registers the one district. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  if (registry.has(ID)) return [ID];
  const chunks = await Promise.all(Object.values(AREAS).map((load) => load()));
  const wanted = new Set([TOWER_ID, BACK_ID, LINK_ID, FRONT_ID, CASINO_ID]);
  const rings = new Map<string, Pt[]>();
  for (const c of chunks) for (const a of c.areas) if (wanted.has(a.id)) rings.set(a.id, a.polys[0].o as Pt[]);
  const clear = await lanes();
  await ensureTerrain({ minX: SITE.x0, minZ: SITE.z0, maxX: SITE.x1, maxZ: SITE.z1 });
  // two callers (the hero loader and the strip district) may have got here together
  if (registry.has(ID)) return [ID];
  registry.add({
    id: ID,
    bounds: { minX: SITE.x0 - SEEN_FROM, maxX: SITE.x1 + SEEN_FROM, minZ: SITE.z0 - SEEN_FROM, maxZ: SITE.z1 + SEEN_FROM },
    origin: { x: ORIGIN.x, z: ORIGIN.z },
    version: 1,
    estimate: { vertices: 30000, geometryMB: 1.2, canvasMB: 3 },
    build: function* (b) {
      yield* buildFlamingo(b, rings);
      yield* clear.keepClear(b);
    },
  });
  return [ID];
}
