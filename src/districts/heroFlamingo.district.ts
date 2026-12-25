// The Flamingo at true size, by hand, on the map's outlines (`?district=heroFlamingo`; the strip district brings it along with the north). From photographs
// up to 2026: beige concrete towers with strips of dark glass, the row of window boxes under the roof, the script name on the two long faces and the neon
// emblem in the corner between them; on the Strip the streamlined front with its lines of neon, bulb panels and wavy rose edge, and the feather marquee.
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
import { weather } from './facadePaint.ts';
import { lanes } from './laneClear.ts';
import { category10 } from './heroCategory10.ts';
import { PLUMES, flamingoPlumes } from './heroFlamingoPlumes.ts';
import { besideCategory10 } from './heroCategory10Facts.ts';
import { hang, letterFace, placed, solidWords } from './signLetters.ts';

const ID = 'hero-flamingo';
const SITE = { x0: -6, x1: 216, z0: -280, z1: -58 } as const;
/** Half a mile: how far off the district is already asked for. */
const SEEN_FROM = 800;
const ORIGIN = { x: (SITE.x0 + SITE.x1) / 2, z: (SITE.z0 + SITE.z1) / 2 };
const AREAS = import.meta.glob('../../data/osm/areas/strip/e+00_n+02.json', { import: 'default' }) as Record<string, () => Promise<AreaChunk>>;

/** The tower's picture is 4 bays of 8 m by 16 floors. */
const TILE_W = 32;
const FLOOR_M = TOWER_M / FLOORS;
/** Plain concrete above the windows, where the name stands, and at each end of a long face; a face shorter than this has no windows at all. */
const PARAPET_M = 7;
const MARGIN_M = 3.5;
const BLIND_M = 25;
/** World: two corners of the casino's outline, and where they are drawn. The door from the Boulevard is between them. */
const RECESS: readonly (readonly [number, number, Pt])[] = [[9.7, -98.4, [8.25, -96.5]], [9.6, -113.4, [8.25, -112.4]]];
const DOOR = { x: 8.25, z: -102, w: 8, h: 4.4 };
/** The front's streamlined cornice, over the shops. */
const CORNICE_M = 8.6;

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

/** What runs along the front's walls: the cornice of three steps with its neon lines, and the wavy rose edge along the top with a red tube on it. */
function streamline(c: ReturnType<typeof collector>, e: Edge, height: number, m: Record<'rose' | 'trim' | 'red' | 'violet' | 'cyan', THREE.Material>): void {
  const at = (d: number, off: number): Pt => [e.p[0] + ((e.q[0] - e.p[0]) * d) / e.len + e.n[0] * off, e.p[1] + ((e.q[1] - e.p[1]) * d) / e.len + e.n[1] * off];
  const band = (y0: number, y1: number, off: number, what: THREE.Material) => c.put(wall(at(-off, off), at(e.len + off, off), y0, y1, e.n, 0, 1, 0, 1), what, false);
  for (const [y, off] of [[CORNICE_M, 0.3], [CORNICE_M + 0.35, 0.5], [CORNICE_M + 0.7, 0.7]] as const) {
    band(y, y + 0.35, off, m.trim);
    c.put(roof([at(-off, 0), at(e.len + off, 0), at(e.len + off, off), at(-off, off)], y + 0.35), m.trim, false);
  }
  band(CORNICE_M + 0.12, CORNICE_M + 0.22, 0.36, m.violet);
  band(CORNICE_M + 0.47, CORNICE_M + 0.57, 0.56, m.violet);
  band(CORNICE_M + 0.82, CORNICE_M + 0.92, 0.76, m.cyan);
  // the wave
  const n = Math.max(4, Math.round(e.len / 0.55));
  const waves = Math.max(1, Math.round(e.len / 3.4));
  const top = (i: number) => height + 0.15 + 0.42 * Math.sin((i / n) * waves * Math.PI * 2);
  const strip: number[] = [];
  const line: number[] = [];
  for (let i = 0; i < n; i++) {
    const [a, z] = [(e.len * i) / n, (e.len * (i + 1)) / n];
    for (const [out, off, lo, hi] of [[strip, 0.25, () => height - 1.3, top], [line, 0.32, (k: number) => top(k) - 0.13, top]] as const) {
      const [p, q] = [at(a, off), at(z, off)];
      out.push(p[0], lo(i), p[1], q[0], lo(i + 1), q[1], q[0], hi(i + 1), q[1], p[0], lo(i), p[1], q[0], hi(i + 1), q[1], p[0], hi(i), p[1]);
    }
  }
  for (const [pos, what] of [[strip, m.rose], [line, m.red]] as const) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 0 ? e.n[0] : i % 3 === 2 ? e.n[1] : 0)), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    // the same way round as wall() has it: towards the outside
    const ax = new THREE.Vector3().fromArray(pos, 3).sub(new THREE.Vector3().fromArray(pos, 0));
    const ay = new THREE.Vector3().fromArray(pos, 6).sub(new THREE.Vector3().fromArray(pos, 0));
    const facesOut = ax.cross(ay).dot(new THREE.Vector3(e.n[0], 0, e.n[1])) > 0;
    const order = Array.from({ length: pos.length / 3 }, (_, i) => i);
    if (!facesOut) for (let i = 0; i < order.length; i += 3) [order[i], order[i + 1]] = [order[i + 1], order[i]];
    g.setIndex(order);
    c.put(g, what, false);
  }
}

function* buildFlamingo(b: DistrictBuilder, rings: ReadonlyMap<string, Pt[]>): Generator<string, void, void> {
  b.zone('Flamingo', SITE.x0 - ORIGIN.x, SITE.x1 - ORIGIN.x, SITE.z0 - ORIGIN.z, SITE.z1 - ORIGIN.z);
  // the casino's floor (insideFlamingo.district.ts) reaches a metre past the recess south of the lotus: there the front stands that much farther out
  const out = (x: number, z: number): Pt => RECESS.find(([fx, fz]) => Math.hypot(fx - x, fz - z) < 0.5)?.[2] ?? [x, z];
  const local = (id: string): Pt[] => rings.get(id)!.map(([x, z]) => (id === CASINO_ID ? out(x, z) : [x, z])).map(([x, z]) => [x - ORIGIN.x, z - ORIGIN.z]);
  const c = collector();

  // ---- the glass: a room is two windows wide, its slab a line of concrete under it
  const glassPaint = (night: boolean) => (g: Ctx) => {
    const r = rng(hash32('flamingo-glass'));
    const day = ['#2f3550', '#3b4262', '#4a4c74', '#5a5688', '#343a58'];
    g.fillStyle = night ? '#7a4a6c' : '#cfc5b4';
    g.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 16; row++) {
      for (let room = 0; room < 8; room++) {
        const lamp = hash32(`flamingo-room:${row}:${room}`) % 100 < 13;
        for (const half of [0, 1]) {
          const x = room * 64 + half * 32;
          g.fillStyle = night ? (lamp ? (half ? '#ffcf92' : '#e8a868') : '#120c1a') : day[Math.floor(r() * day.length)];
          g.fillRect(x + (half ? 0 : 3), row * 32 + 8, 30, 24);
          g.fillStyle = night ? 'rgba(0,0,0,0.6)' : 'rgba(214,220,236,0.28)'; // the mullion, and the sky in the upper pane
          g.fillRect(x + (half ? 0 : 3), row * 32 + 8, half ? 2 : 30, half ? 24 : 5);
          if (night) continue;
          // the head of the opening throws its shadow, a curtain hangs in some, and the slab under it has an edge
          g.fillStyle = 'rgba(0,0,0,0.38)';
          g.fillRect(x + (half ? 0 : 3), row * 32 + 8, 30, 1.3);
          g.fillRect(x + (half ? 29.2 : 3), row * 32 + 8, 0.8, 24);
          if (hash32(`flamingo-curtain:${row}:${room}`) % 5 < 2) {
            g.fillStyle = 'rgba(236,226,208,0.3)';
            g.fillRect(x + (half ? 20 : 3), row * 32 + 9, 10, 23);
            g.fillStyle = 'rgba(0,0,0,0.1)';
            for (let i = 0; i < 5; i++) g.fillRect(x + (half ? 21 : 4) + i * 2, row * 32 + 9, 0.6, 23);
          }
          g.fillStyle = 'rgba(255,255,255,0.3)';
          g.fillRect(x, row * 32, 32, 0.8);
          g.fillStyle = 'rgba(60,40,40,0.3)';
          g.fillRect(x, row * 32 + 7.2, 32, 0.8);
        }
      }
    }
  };
  const glass = mat(b, { map: picture(b, 512, 512, glassPaint(false), 2), emissiveMap: picture(b, 512, 512, glassPaint(true)), emissive: 0xffffff, roughness: 0.25, metalness: 0.3 }, 0.9, true);
  // concrete with its joints; after dark pink floods wash it from below
  const slabs = (night: boolean) => (g: Ctx) => {
    const wash = g.createLinearGradient(0, 0, 0, 512);
    for (const [s, c] of night ? [[0, '#3a2236'], [0.45, '#8a4a7c'], [1, '#ff8ac4']] as const : [[0, '#d6ccbc'], [1, '#c9bead']] as const) wash.addColorStop(s, c);
    g.fillStyle = wash;
    g.fillRect(0, 0, 256, 512);
    if (!night) weather(g, 256, 512, 0.83, 0.7);
    g.fillStyle = night ? 'rgba(0,0,0,0.22)' : 'rgba(96,84,70,0.3)';
    for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 1.2, 512);
    for (let y = 0; y < 512; y += 37) g.fillRect(0, y, 256, 1.2);
    if (night) return;
    g.fillStyle = 'rgba(255,255,255,0.3)';
    for (let x = 0; x < 256; x += 64) g.fillRect(x + 1.2, 0, 0.7, 512);
    for (let y = 0; y < 512; y += 37) g.fillRect(0, y + 1.2, 256, 0.7);
    // the holes the forms were tied through
    g.fillStyle = 'rgba(80,68,54,0.4)';
    for (let x = 12; x < 256; x += 64) for (let y = 10; y < 512; y += 37) for (const dx of [0, 40]) g.fillRect(x + dx, y, 1.1, 1.1);
  };
  const concrete = mat(b, { map: picture(b, 256, 512, slabs(false), 2), emissiveMap: picture(b, 256, 512, slabs(true)), emissive: 0xffffff, roughness: 0.9 }, 0.5, true);
  const cream = mat(b, { color: 0xcfc5b4, roughness: 0.85, emissive: 0x6a3a5c }, 0.4, true);
  const flat = deck(b, 0x9c8f78, true);
  const boxPaint = (night: boolean) => (g: Ctx) => {
    g.fillStyle = night ? '#0e0a16' : '#2c3350';
    g.fillRect(0, 0, 128, 96);
    g.fillStyle = night ? '#2a1c34' : '#5d678a';
    for (let x = 0; x < 128; x += 32) g.fillRect(x, 0, 3, 96);
    for (let y = 0; y < 96; y += 32) g.fillRect(0, y, 128, 3);
    g.fillStyle = night ? '#ffcf92' : '#46507a';
    g.fillRect(35, 35, 29, 29);
  };
  const box = mat(b, { map: picture(b, 128, 96, boxPaint(false)), emissiveMap: picture(b, 128, 96, boxPaint(true)), emissive: 0xffffff, roughness: 0.2, metalness: 0.45 }, 0.7, true);
  // the front: 24 m of it, 18 m high. Below the cornice pilasters with a lamp each and bulb panels between them, above it plain plaster
  const frontPaint = (night: boolean) => (g: Ctx) => {
    const m = 32; // pixels a metre
    const Y = (up: number) => 576 - up * m;
    const upper = g.createLinearGradient(0, 0, 0, Y(9));
    for (const [s, c] of night ? [[0, '#7a3a4a'], [1, '#ff9a7a']] as const : [[0, '#dcc3b6'], [1, '#e2cfc0']] as const) upper.addColorStop(s, c);
    g.fillStyle = upper;
    g.fillRect(0, 0, 768, Y(9));
    const lower = g.createLinearGradient(0, Y(9), 0, 576);
    for (const [s, c] of night ? [[0, '#f0a070'], [1, '#8a4a52']] as const : [[0, '#e6dccc'], [1, '#d8ccba']] as const) lower.addColorStop(s, c);
    g.fillStyle = lower;
    g.fillRect(0, Y(9), 768, 9 * m);
    g.fillStyle = night ? 'rgba(60,16,40,0.25)' : 'rgba(150,120,104,0.25)';
    for (let x = 0; x < 768; x += 4 * m) g.fillRect(x, 0, 2, Y(9.6));
    for (const up of [12, 15]) g.fillRect(0, Y(up), 768, 2);
    for (let k = 0; k < 3; k++) {
      const x = k * 8 * m;
      // the panel of bulbs in its frame
      g.fillStyle = night ? '#5a2a30' : '#c9b9a4';
      g.fillRect(x + 1.5 * m, Y(5), 6 * m, 3.9 * m);
      g.fillStyle = night ? '#3a1a20' : '#efe8dc';
      g.fillRect(x + 1.65 * m, Y(4.85), 5.7 * m, 3.6 * m);
      for (let i = 0; i < 19; i++) for (let j = 0; j < 12; j++) {
        g.fillStyle = night ? ((i + j) % 2 ? '#ffd88a' : '#ffb85a') : (i + j) % 2 ? '#ffffff' : '#d8c9a8';
        g.beginPath();
        g.arc(x + (1.8 + i * 0.3) * m, Y(4.7 - j * 0.3), 2.6, 0, Math.PI * 2);
        g.fill();
      }
      // the pilaster with its steps and its diamond lamp
      for (const [dx, w, c] of [[0, 1.2, night ? '#c07a5a' : '#ece4d6'], [0.2, 0.8, night ? '#e09a70' : '#f4eee2'], [0.42, 0.36, night ? '#b06a50' : '#ddd2c0']] as const) {
        g.fillStyle = c;
        g.fillRect(x + dx * m, Y(8.6), w * m, 8.6 * m);
      }
      g.save();
      g.translate(x + 0.6 * m, Y(6.6));
      g.rotate(Math.PI / 4);
      g.fillStyle = night ? '#d8e4ff' : '#b8c0cc';
      g.fillRect(-9, -9, 18, 18);
      g.restore();
    }
    g.fillStyle = night ? '#3a1a24' : '#8a5a58';
    g.fillRect(0, Y(0.7), 768, 0.7 * m);
  };
  const plaster = mat(b, { map: picture(b, 768, 576, frontPaint(false)), emissiveMap: picture(b, 768, 576, frontPaint(true)), emissive: 0xffffff, roughness: 0.8 }, 0.62);
  const rose = mat(b, { color: 0xc98a86, roughness: 0.7, emissive: 0xa04a4a }, 0.5);
  const trim = mat(b, { color: 0xe9e0d2, roughness: 0.7, emissive: 0x8a5a4c }, 0.5);
  const red = mat(b, { color: 0xd8506a, roughness: 0.5, emissive: 0xff2f4a }, 1.2);
  const violet = mat(b, { color: 0x7a78d8, roughness: 0.5, emissive: 0x4a48ff }, 1.3);
  const cyan = mat(b, { color: 0x9ad0dc, roughness: 0.5, emissive: 0x4ad8f0 }, 1.1);

  // ---- the towers
  const top = TOWER_M - PARAPET_M;
  for (const id of [TOWER_ID, BACK_ID, LINK_ID]) {
    const ring = local(id);
    for (const e of edges(ring)) {
      const along = (d: number): Pt => [e.p[0] + ((e.q[0] - e.p[0]) * d) / e.len, e.p[1] + ((e.q[1] - e.p[1]) * d) / e.len];
      const windows = e.len > BLIND_M;
      if (!windows) {
        c.put(wall(e.p, e.q, 0, TOWER_M, e.n, 0, e.len / 16, 0, 1), concrete);
        continue;
      }
      const span = e.len - 2 * MARGIN_M;
      c.put(wall(e.p, along(MARGIN_M), 0, TOWER_M, e.n, 0, MARGIN_M / 16, 0, 1), concrete);
      c.put(wall(along(e.len - MARGIN_M), e.q, 0, TOWER_M, e.n, 0, MARGIN_M / 16, 0, 1), concrete);
      c.put(wall(along(MARGIN_M), along(e.len - MARGIN_M), 0, top, e.n, 0, span / TILE_W, 0, top / (FLOOR_M * 16)), glass);
      c.put(wall(along(MARGIN_M), along(e.len - MARGIN_M), top, TOWER_M, e.n, 0, span / 16, top / TOWER_M, 1), concrete);
      // the row of window boxes standing proud under the parapet, a floor and a half high
      const count = Math.floor(span / 8);
      const pitch = span / count;
      const out = (p: Pt): Pt => [p[0] + e.n[0] * 0.9, p[1] + e.n[1] * 0.9];
      for (let i = 0; i < count; i++) {
        const a = along(MARGIN_M + pitch * i + 0.45);
        const z = along(MARGIN_M + pitch * (i + 1) - 0.45);
        const y0 = top - 5.4;
        c.put(wall(out(a), out(z), y0, top, e.n, 0, 1, 0, 1), box);
        for (const [from, to] of [[a, out(a)], [z, out(z)]] as [Pt, Pt][]) {
          const dir: Pt = [(z[0] - a[0]) / (pitch - 0.9), (z[1] - a[1]) / (pitch - 0.9)];
          c.put(wall(from, to, y0, top, from === a ? [-dir[0], -dir[1]] : dir, 0, 1, 0, 1), cream);
        }
        c.put(roof([a, z, out(z), out(a)], top), cream);
      }
    }
    flatRoof(b, c, ring, TOWER_M, flat);
    for (const [x0, x1, z0, z1] of footprintBoxes({ o: ring, h: [] })) b.collider(x0, x1, z0, z1, 0, TOWER_M, true);
    yield `flamingo ${id}`;
  }

  // ---- the front building and the casino block, leaving out any wall that runs along one already standing
  const standing: Pt[][] = [local(TOWER_ID), local(BACK_ID), local(LINK_ID)];
  for (const [id, height] of [[FRONT_ID, FRONT_M], [CASINO_ID, CASINO_M]] as const) {
    const ring = local(id);
    for (const whole of edges(ring)) {
      // the north corner is Category 10's own front
      const e = besideCategory10(whole, ORIGIN);
      if (!e) continue;
      const mx = (e.p[0] + e.q[0]) / 2;
      const mz = (e.p[1] + e.q[1]) / 2;
      if (standing.some((s) => onOutline(mx, mz, s))) continue;
      c.put(wall(e.p, e.q, 0, height, e.n, 0, e.len / 24, 0, height / FRONT_M), plaster);
      streamline(c, e, height, { rose, trim, red, violet, cyan });
    }
    flatRoof(b, c, ring, height + (id === FRONT_ID ? 0.05 : 0), flat);
    standing.push(ring);
    for (const [x0, x1, z0, z1] of footprintBoxes({ o: ring, h: [] })) b.collider(x0, x1, z0, z1, 0, height, true);
    yield `flamingo ${id}`;
  }

  // ---- the Strip front: a row of neon flamingos in long windows
  const birds = (night: boolean) => (g: Ctx) => {
    const sky = g.createLinearGradient(0, 0, 0, 160);
    for (const [s, c] of night ? [[0, '#1c0a1e'], [1, '#3a0f2a']] as const : [[0, '#8fc0c8'], [0.7, '#c9dcd8'], [1, '#7a9a88']] as const) sky.addColorStop(s, c);
    g.fillStyle = sky;
    g.fillRect(0, 0, 1024, 160);
    g.lineCap = g.lineJoin = 'round';
    for (let i = 0; i < 9; i++) {
      const x = 62 + i * 113;
      const s = i % 2 ? -1 : 1;
      for (const [w, c] of night ? [[9, 'rgba(255,40,90,0.4)'], [4, i % 3 ? '#ff4a72' : '#ff8a5a']] as const : [[7, '#d8607c'], [3, '#f09aa8']] as const) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath(); // back, tail and breast
        g.moveTo(x - 34 * s, 92);
        g.quadraticCurveTo(x - 6 * s, 58, x + 20 * s, 78);
        g.quadraticCurveTo(x + 10 * s, 104, x - 34 * s, 92);
        g.stroke();
        g.beginPath(); // the neck and the bill
        g.moveTo(x + 18 * s, 78);
        g.bezierCurveTo(x + 48 * s, 56, x + 8 * s, 44, x + 26 * s, 22);
        g.quadraticCurveTo(x + 38 * s, 14, x + 42 * s, 34);
        g.stroke();
        g.beginPath(); // the legs, one drawn up
        g.moveTo(x - 4 * s, 98);
        g.lineTo(x - 4 * s, 152);
        g.moveTo(x + 4 * s, 98);
        g.lineTo(x + 18 * s, 116);
        g.lineTo(x - 2 * s, 124);
        g.stroke();
      }
    }
    g.fillStyle = night ? '#7a3a3a' : '#e9e0d2';
    for (let x = 0; x < 1024; x += 128) g.fillRect(x, 0, 6, 160);
    for (const y of [0, 154]) g.fillRect(0, y, 1024, 6);
  };
  const mural = mat(b, { map: picture(b, 1024, 160, birds(false)), emissiveMap: picture(b, 1024, 160, birds(true)), emissive: 0xffffff, roughness: 0.35 }, 0.95);
  for (const [id, height] of [[FRONT_ID, FRONT_M], [CASINO_ID, CASINO_M]] as const) {
    for (const e of edges(local(id))) {
      if (e.n[0] > -0.7 || e.len < 12 || Math.max(e.p[0], e.q[0]) + ORIGIN.x > 12 || besideCategory10(e, ORIGIN) === null) continue;
      if (id === CASINO_ID && onOutline((e.p[0] + e.q[0]) / 2, (e.p[1] + e.q[1]) / 2, local(FRONT_ID))) continue;
      const at = (d: number): Pt => [e.p[0] + ((e.q[0] - e.p[0]) * d) / e.len + e.n[0] * 0.2, e.p[1] + ((e.q[1] - e.p[1]) * d) / e.len + e.n[1] * 0.2];
      const [y0, y1] = height > 15 ? [10.6, 15.1] : [5.5, 8.1];
      c.put(wall(at(1), at(e.len - 1), y0, y1, e.n, 0, (e.len - 2) / ((y1 - y0) * 6.4), 0, 1), mural, false);
    }
  }

  // ---- the door from the Boulevard: a frame of gold bulbs, and a rose canopy with neon round it and bulbs under it
  {
    const [x, z] = [DOOR.x - ORIGIN.x, DOOR.z - ORIGIN.z];
    const bulbs = (g: Ctx) => {
      g.fillStyle = '#5a2434';
      g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
        g.fillStyle = (i + j) % 2 ? '#ffe2a8' : '#ffc470';
        g.beginPath();
        g.arc(i * 16 + 8, j * 16 + 8, 4.4, 0, Math.PI * 2);
        g.fill();
      }
    };
    const lamps = mat(b, { map: picture(b, 128, 128, bulbs), emissiveMap: picture(b, 128, 128, bulbs), emissive: 0xffffff, roughness: 0.6 }, 0.85, true);
    const west: Pt = [-1, 0];
    const [near, far, y0, y1] = [z + DOOR.w / 2 + 1.3, z - DOOR.w / 2 - 1.3, DOOR.h + 0.5, DOOR.h + 1.9];
    const deep = 3;
    for (const s of [-1, 1]) {
      const at = z + s * (DOOR.w / 2 + 0.55);
      c.put(wall([x - 0.35, at - 0.55], [x - 0.35, at + 0.55], 0, y0, west, 0, 1, 0, 4.4), lamps);
      for (const e of [-1, 1]) c.put(wall([x - 0.35, at + e * 0.55], [x, at + e * 0.55], 0, y0, [0, e], 0, 1, 0, 1), trim);
    }
    // its three sides, as one line of steps
    const round: readonly (readonly [Pt, Pt, Pt])[] = [[[x - deep, far], [x - deep, near], west], [[x, near], [x - deep, near], [0, 1]], [[x, far], [x - deep, far], [0, -1]]];
    for (const [p, q, n] of round) {
      const band = (a: number, e: number, off: number, what: THREE.Material) => c.put(wall([p[0] + n[0] * off, p[1] + n[1] * off], [q[0] + n[0] * off, q[1] + n[1] * off], a, e, n, 0, 1, 0, 1), what, false);
      band(y0, y1, 0, rose);
      band(y0 + 0.1, y0 + 0.24, 0.04, red);
      band(y1 - 0.24, y1 - 0.1, 0.04, violet);
    }
    const plate: Pt[] = [[x, far], [x, near], [x - deep, near], [x - deep, far]];
    c.put(roof(plate, y1), rose);
    const under = new THREE.PlaneGeometry(deep, near - far).rotateX(Math.PI / 2).translate(x - deep / 2, y0, z);
    const uv = under.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 7);
    c.put(under, lamps, false);
    b.collider(x - deep, x, far, near, y0, y1, true);
    for (const s of [-1, 1]) b.collider(x - 0.35, x, z + s * (DOOR.w / 2 + 0.55) - 0.55, z + s * (DOOR.w / 2 + 0.55) + 0.55, 0, y0, true);
    hang(b, placed(solidWords('CASINO', `900 #px "Arial Black", Arial, sans-serif`, 6.4, 0.86, 0.12), x - deep - 0.05, (y0 + y1) / 2, z, -Math.PI / 2), letterFace(b, { color: 0xffe9c0, glow: 0xffd890, night: 0.95, day: 0.3 }), trim);
  }

  // ---- the three neon plumes and their names
  yield* flamingoPlumes(b, ORIGIN);
  yield 'flamingo plumes';

  // ---- the name on the tower, and the emblem on its south-west corner
  const face = edges(local(TOWER_ID)).filter((e) => e.n[0] < -0.7).sort((a, z) => z.len - a.len);
  const west: Pt = face[0].n;
  const faceX = Math.min(face[0].p[0], face[0].q[0]);
  const midZ = (face[0].p[1] + face[0].q[1]) / 2;
  script(b, 'Flamingo', faceX - 0.9, TOWER_M - 3.4, midZ, west, 26, 8.2, '#d0306e', '#ff2a4a', 0.62);
  const wing = edges(local(TOWER_ID)).filter((e) => e.n[1] > 0.7).sort((a, z) => z.len - a.len)[0];
  script(b, 'Flamingo', 101 - ORIGIN.x, TOWER_M - 3.4, Math.max(wing.p[1], wing.q[1]) + 0.9, [0, 1], 24, 7.6, '#d0306e', '#ff2a4a', 0.62);
  // the blind end wall between the two faces
  const [endX, endZ] = [62.5 - ORIGIN.x, -86.3 - ORIGIN.z + 0.5];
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
  const emblem = mat(b, { map: badge, emissiveMap: badge, emissive: 0xffffff, alphaTest: 0.3, roughness: 0.6 }, 0.72, true);
  c.put(wall([endX - 5.4, endZ + 0.4], [endX + 5.4, endZ + 0.4], 60.5, 82, [0, 1], 0, 1, 0, 1), emblem, false);
  // the runs of bulbs down the wall below it
  const bulb = mat(b, { color: 0xfff0c8, emissive: 0xffc060 }, 0.9, true);
  for (const dx of [-1.9, -0.7, 0.7, 1.9]) c.put(tube(new THREE.Vector3(endX + dx, 13, endZ), new THREE.Vector3(endX + dx, 61, endZ), 0.16, 0.16, 4), bulb, false);
  c.done(b);
  yield 'flamingo signs';

  // ---- palms along the sidewalk
  const palms = new Merger();
  for (let z = -266; z <= -68; z += 11) {
    // none in front of a plume
    if (Object.values(PLUMES).some((p) => Math.abs(z - p.z) < 12)) continue;
    const seed = hash32(`flamingo-palm:${z}`) % 1000;
    const h = 9 + (seed % 5);
    // (the curb comes further in along the northern half)
    const x = (z < -160 ? -1 : -1.6) - ORIGIN.x;
    palmInto(palms, x, z - ORIGIN.z, h, seed, 0);
    b.collider(x - 0.3, x + 0.3, z - ORIGIN.z - 0.3, z - ORIGIN.z + 0.3, 0, h, true);
  }
  adopt(b, palms.flush(b));
  b.light(0xffc070, 30, 35, -2 - ORIGIN.x, 6, -168 - ORIGIN.z, 0.1);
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
    estimate: { vertices: 49000, geometryMB: 2.4, canvasMB: 22 },
    build: function* (b) {
      yield* buildFlamingo(b, rings);
      yield* category10(b, ORIGIN);
      yield* clear.keepClear(b);
    },
  });
  return [ID];
}
