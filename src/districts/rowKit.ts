// What Planet Hollywood, the Horseshoe, the Vanderpump and Fontainebleau share: walls that open where a road runs under them, window walls,
// signs, screens and the district's own start and finish. The shapes' geometry is rowGeo.ts; all pictures are painted here.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictInput, DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { SITE_PAVING, SITE_PAVING_Y } from '../world/buildingKit.ts';
import { thisSideOfTheStrip } from '../world/boulevardLine.ts';
import { addGroundDetail } from '../world/groundDetail.ts';
import { openAir } from '../world/openAir.ts';
import { bakeStatic } from '../world/staticBatch.ts';
import { Glow, lit, mesh, picture, std } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { HEADROOM, LANE, local, near } from './rowGeo.ts';
import type { Place, Ring } from './rowGeo.ts';
import { adopt } from './s1Welcome.ts';
import { joinPieces } from './joinPieces.ts';
import { finishLeds } from './ledBoards.ts';
import { lampGround } from '../world/groundGlow.ts';

export { clearSolid, facing, HEADROOM, LANE, local, near, post, rect, roofFloor, within } from './rowGeo.ts';
export type { Place, Ring } from './rowGeo.ts';

/**
 * Upright faces from y0 to y1 on a mapped outline, the picture repeating every `bay` by `floor` metres. A stretch with a road under it starts
 * at HEADROOM, so cars pass under the wall. `pick` chooses the material for each edge from its middle and the way it faces.
 */
export function openWalls(b: DistrictBuilder, ring: Ring, o: Place, y0: number, y1: number, m: THREE.Material | ((mx: number, mz: number, out: THREE.Vector2) => THREE.Material | null), bay: number, floor: number, roads: readonly Ring[] = []): void {
  const pts = local(ring, o);
  const batches = new Map<THREE.Material, { pos: number[]; uv: number[] }>();
  let run = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const c = pts[(i + 1) % pts.length];
    const len = a.distanceTo(c);
    if (len < 0.05) continue;
    const bays = Math.max(1, Math.round(len / bay));
    const out = new THREE.Vector2(a.y - c.y, c.x - a.x).normalize();
    const mat = typeof m === 'function' ? m((a.x + c.x) / 2 + o.x, (a.y + c.y) / 2 + o.z, out) : m;
    if (!mat) {
      run += bays;
      continue; // drawn elsewhere
    }
    let batch = batches.get(mat);
    if (!batch) batches.set(mat, (batch = { pos: [], uv: [] }));
    const cuts = y0 < HEADROOM && roads.length ? Math.max(1, Math.ceil(len / 3)) : 1;
    for (let k = 0; k < cuts; k++) {
      const p = a.clone().lerp(c, k / cuts);
      const q = a.clone().lerp(c, (k + 1) / cuts);
      const open = cuts > 1 && near((p.x + q.x) / 2 + o.x, (p.y + q.y) / 2 + o.z, roads, LANE);
      const low = open ? Math.min(HEADROOM, y1) : y0;
      if (low >= y1) continue;
      const u0 = run + (bays * k) / cuts;
      const u1 = run + (bays * (k + 1)) / cuts;
      const v0 = (low - y0) / floor;
      const v1 = (y1 - y0) / floor;
      batch.pos.push(p.x, low, p.y, q.x, low, q.y, q.x, y1, q.y, p.x, low, p.y, q.x, y1, q.y, p.x, y1, p.y);
      batch.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    }
    run += bays;
  }
  for (const [mat, batch] of batches) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(batch.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(batch.uv, 2));
    g.computeVertexNormals();
    mesh(b, g, mat);
  }
}

export interface Windows {
  /** The wall's colour by day and floodlit by night. */
  wall: string;
  night: string;
  glass: string;
  /** Lit windows at night. */
  room: string;
  /** Windows across and down one picture, and the window's share of its cell. */
  cols: number;
  rows: number;
  w: number;
  h: number;
  arch?: boolean;
  /** A line under each floor. */
  band?: string;
}

/** A window wall: `cols` by `rows` windows a picture, the same floodlit with some rooms lit at night. Use with a bay of `cols` windows. */
export function windows(b: DistrictBuilder, f: Windows, lamp: number, litShare = 0.22, metalness = 0): THREE.MeshStandardMaterial {
  const size = 512;
  const rooms = Array.from({ length: f.cols * f.rows }, () => b.rand() < litShare);
  const paint = (g: Ctx, dark: boolean) => {
    g.fillStyle = dark ? f.night : f.wall;
    g.fillRect(0, 0, size, size);
    const cw = size / f.cols;
    const ch = size / f.rows;
    for (let j = 0; j < f.rows; j++) {
      if (f.band) {
        g.fillStyle = dark ? 'rgba(0,0,0,0.3)' : f.band;
        g.fillRect(0, (j + 1) * ch - 6, size, 6);
      }
      for (let i = 0; i < f.cols; i++) {
        const w = cw * f.w;
        const h = ch * f.h;
        const x = i * cw + (cw - w) / 2;
        const y = j * ch + (ch - h) / 2;
        g.fillStyle = dark ? (rooms[j * f.cols + i] ? f.room : '#141417') : f.glass;
        if (f.arch) {
          g.fillRect(x, y + w / 2, w, h - w / 2);
          g.beginPath();
          g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
          g.fill();
        } else g.fillRect(x, y, w, h);
      }
    }
  };
  const map = picture(b, size, size, (g) => paint(g, false));
  const glow = picture(b, size, size, (g) => paint(g, true));
  map.repeat.set(1, 1 / f.rows);
  glow.repeat.set(1, 1 / f.rows);
  return lit(b, { map, emissiveMap: glow, roughness: metalness ? 0.2 : 0.85, metalness }, 0, lamp);
}

/**
 * A street-level shop front, 12 m of it a picture: three bays between piers, a fascia over each, glass with what stands inside, and the middle
 * bay a pair of doors. By night the rooms are lit warm but dim enough that everything in them still reads. Use with a bay of 12 and a floor of
 * the wall's height (4 to 7 m).
 */
export function shopfront(b: DistrictBuilder, f: { pier: string; night: string; fascia: readonly [string, string, string] }, lamp = 0.8): THREE.MeshStandardMaterial {
  const w = 1024;
  const h = 512;
  const paint = (g: Ctx, dark: boolean) => {
    g.fillStyle = dark ? f.night : f.pier;
    g.fillRect(0, 0, w, h);
    const bay = w / 3;
    for (let i = 0; i < 3; i++) {
      const x0 = i * bay + 20;
      const gw = bay - 40;
      // the fascia with a row of little lamps under it
      g.fillStyle = f.fascia[i];
      g.fillRect(x0 - 6, 34, gw + 12, 78);
      g.fillStyle = dark ? '#ffe3ad' : '#e9dcc0';
      for (let k = 0; k < 7; k++) g.fillRect(x0 + 14 + (k * (gw - 36)) / 6, 114, 8, 8);
      g.fillStyle = 'rgba(255,240,205,0.85)';
      g.beginPath();
      g.arc(x0 + gw / 2, 73, 20, 0, Math.PI * 2);
      g.fill();
      // the glass and the room behind it
      const top = 128;
      const foot = h - 46;
      const room = g.createLinearGradient(0, top, 0, foot);
      room.addColorStop(0, dark ? '#b98a4e' : '#5d738a');
      room.addColorStop(1, dark ? '#5c3d22' : '#2a3442');
      g.fillStyle = room;
      g.fillRect(x0, top, gw, foot - top);
      const shade = dark ? '#2a1a10' : '#1c222c';
      if (i === 0) {
        // two figures dressed in the window, on a low stage
        g.fillStyle = shade;
        g.fillRect(x0 + 10, foot - 22, gw - 20, 22);
        const lift = dark ? 1 : 0.82; // (behind the glass by day everything is a shade darker)
        const tone = (c: readonly [number, number, number], k = 1): string => `rgb(${c.map((v) => Math.round(Math.min(255, v * lift * k))).join(',')})`;
        for (const [cx, tall, dress, legs] of [
          [x0 + gw * 0.2, 1, [196, 44, 74], null],
          [x0 + gw * 0.5, 0.95, [232, 222, 200], [58, 74, 104]],
          [x0 + gw * 0.8, 0.98, [38, 122, 128], null],
        ] as const) {
          const u = 1.16 * tall; // a head is 26 of these high
          const f = foot - 22;
          const at = (dx: number, y: number): [number, number] => [cx + dx * u, f - y * u];
          const poly = (fill: string, pts: readonly (readonly [number, number])[]): void => {
            g.fillStyle = fill;
            g.beginPath();
            pts.forEach(([dx, y], k) => (k ? g.lineTo(...at(dx, y)) : g.moveTo(...at(dx, y))));
            g.fill();
          };
          // the lamp over it
          const beam = g.createRadialGradient(cx, f - 120 * u, 10, cx, f - 110 * u, 120 * u);
          beam.addColorStop(0, dark ? 'rgba(255,226,170,0.5)' : 'rgba(235,240,250,0.28)');
          beam.addColorStop(1, 'rgba(255,226,170,0)');
          g.fillStyle = beam;
          g.fillRect(cx - gw * 0.16, top, gw * 0.32, f - top);
          const body = tone([236, 226, 212]);
          // legs, arms (one on the hip), neck and head of white
          for (const s of [-1, 1]) poly(legs ? tone(legs, s > 0 ? 0.86 : 1) : body, legs ? [[s * 1, 84], [s * 15, 84], [s * 11, 4], [s * 4, 4]] : [[s * 3, 50], [s * 10, 50], [s * 8, 4], [s * 4, 4]]);
          for (const s of [-1, 1]) poly('#1a1614', [[s * 3, 5], [s * 10, 5], [s * 13, 0], [s * 3, 0]]);
          poly(body, [[15, 134], [20, 132], [24, 92], [22, 74], [18, 74], [19, 94]]);
          poly(body, [[-15, 134], [-20, 132], [-30, 108], [-14, 92], [-12, 96], [-23, 109]]);
          poly(body, [[-4, 150], [4, 150], [5, 134], [-5, 134]]);
          g.beginPath();
          g.ellipse(...at(0, 160), 9 * u, 12.5 * u, 0, 0, Math.PI * 2);
          g.fill();
          if (legs) {
            // an open jacket over a shirt
            poly(tone(dress), [[-19, 136], [-6, 141], [6, 141], [19, 136], [15, 108], [17, 78], [-17, 78], [-15, 108]]);
            poly(tone([120, 34, 40]), [[-19, 136], [-6, 141], [-4, 100], [-7, 72], [-20, 72], [-16, 108]]);
            poly(tone([120, 34, 40], 0.8), [[19, 136], [6, 141], [4, 100], [7, 72], [20, 72], [16, 108]]);
          } else {
            // a dress, darker on the side away from the lamp, with a belt
            poly(tone(dress), [[-15, 137], [-8, 139], [0, 130], [8, 139], [15, 137], [11, 104], [27, 44], [-27, 44], [-11, 104]]);
            poly(tone(dress, 0.72), [[6, 137], [15, 137], [11, 104], [27, 44], [10, 44], [5, 104]]);
            poly(tone(dress, 0.5), [[-11, 106], [11, 106], [12, 100], [-12, 100]]);
          }
        }
      } else if (i === 2) {
        // three shelves of goods and a table in front of them
        for (let row = 0; row < 3; row++) {
          const y = 196 + row * 62;
          g.fillStyle = dark ? '#e8c184' : '#70859a';
          g.fillRect(x0 + 14, y, gw - 28, 6);
          for (let k = 0; k < 7; k++) {
            const tall = 16 + ((k * 13 + row * 7) % 22);
            g.fillStyle = ['#7a2f3a', '#2f5a6a', '#b58a3a', '#4a3a6a'][(k + row) % 4];
            g.fillRect(x0 + 26 + (k * (gw - 60)) / 7, y - tall, 22, tall);
          }
        }
        g.fillStyle = shade;
        g.fillRect(x0 + gw * 0.2, foot - 66, gw * 0.6, 10);
        for (const u of [0.24, 0.74]) g.fillRect(x0 + gw * u, foot - 56, 8, 56);
      }
      // the sheen on the glass, then its frame and mullions
      g.fillStyle = dark ? 'rgba(255,255,255,0.05)' : 'rgba(215,232,255,0.16)';
      g.beginPath();
      g.moveTo(x0 + 30, top);
      g.lineTo(x0 + 110, top);
      g.lineTo(x0 + 30, top + 170);
      g.lineTo(x0, top + 170);
      g.lineTo(x0, top + 64);
      g.fill();
      g.fillStyle = dark ? '#140d08' : '#23252a';
      g.fillRect(x0 - 6, top - 6, gw + 12, 10);
      g.fillRect(x0 - 6, foot, gw + 12, 10);
      for (const u of [0, 1]) g.fillRect(x0 - 6 + u * (gw + 2), top, 10, foot - top);
      g.fillRect(x0, top + 52, gw, 7);
      if (i === 1) {
        // two door leaves with long handles
        for (const u of [0.18, 0.5, 0.82]) g.fillRect(x0 + gw * u - 5, top + 52, 10, foot - top - 52);
        g.fillRect(x0 + gw * 0.18, foot - 34, gw * 0.64, 20);
        g.fillStyle = dark ? '#ffe9bf' : '#d9dde2';
        for (const u of [-1, 1]) g.fillRect(x0 + gw / 2 + u * 22 - 4, 270, 8, 96);
      } else g.fillRect(x0 + gw / 2 - 3, top, 6, 52);
      // the pier's cap and the plinth under the glass
      g.fillStyle = dark ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0.22)';
      g.fillRect(i * bay, foot + 10, bay, h - foot - 10);
      g.fillRect(i * bay - 4, 20, 8, h - 20);
    }
    g.fillStyle = dark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.3)';
    g.fillRect(0, 12, w, 10);
  };
  const map = picture(b, w, h, (g) => paint(g, false));
  const glow = picture(b, w, h, (g) => paint(g, true));
  return lit(b, { map, emissiveMap: glow, roughness: 0.4, metalness: 0.15 }, 0, lamp);
}

/** The underside of a ledge, so that nothing shows through it from the street. */
export function soffit(b: DistrictBuilder, pts: readonly THREE.Vector2[], y: number, m: THREE.Material): void {
  const g = new THREE.ShapeGeometry(new THREE.Shape([...pts]));
  g.rotateX(Math.PI / 2);
  mesh(b, g, m, 0, y, 0).castShadow = false;
}

/** A flat picture standing in the world: its middle, size and the way it faces (radians about y, 0 = south). */
export function panel(b: DistrictBuilder, m: THREE.Material, x: number, y: number, z: number, w: number, h: number, face: number): THREE.Mesh {
  const o = mesh(b, new THREE.PlaneGeometry(w, h), m, x, y, z);
  o.rotation.y = face;
  o.castShadow = false;
  return o;
}

export interface Lettering {
  color: string;
  /** Behind the letters; none leaves them free-standing. */
  back?: string;
  font?: string;
  spacing?: number;
  /** One letter under the other. */
  down?: boolean;
  day?: number;
  night?: number;
}

/** Sign letters as a material for a panel of `w` by `h` metres. */
export function lettering(b: DistrictBuilder, text: string, w: number, h: number, s: Lettering): THREE.MeshStandardMaterial {
  const down = !!s.down;
  const cw = down ? 128 : 1024;
  const ch = down ? 1024 : Math.max(64, Math.min(512, Math.round((1024 * h) / w)));
  const art = picture(
    b,
    cw,
    ch,
    (g) => {
      if (s.back) {
        g.fillStyle = s.back;
        g.fillRect(0, 0, cw, ch);
      }
      g.fillStyle = s.color;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const font = s.font ?? "bold 100px 'Arial Rounded MT Bold', Arial, sans-serif";
      if (down) {
        const step = ch / text.length;
        g.font = font.replace(/\d+px/, `${Math.floor(step * 0.92)}px`);
        for (let i = 0; i < text.length; i++) g.fillText(text[i], cw / 2, step * (i + 0.5), cw * 0.9);
      } else {
        let px = Math.floor(ch * 0.78);
        g.font = font.replace(/\d+px/, `${px}px`);
        if (s.spacing) (g as Ctx & { letterSpacing?: string }).letterSpacing = `${s.spacing}px`;
        const need = g.measureText(text).width;
        if (need > cw * 0.96) px = Math.floor((px * cw * 0.96) / need);
        g.font = font.replace(/\d+px/, `${px}px`);
        g.fillText(text, cw / 2, ch / 2, cw * 0.98);
      }
    },
    false,
  );
  const m = lit(b, { map: art, emissiveMap: art, roughness: 0.5, ...(s.back ? {} : { transparent: false, alphaTest: 0.45 }) }, s.day ?? 0.15, s.night ?? 1.1);
  return m;
}

/** A lit screen: colour washes with one or two lines of type, the way the Strip's show screens look from the street. */
export function screen(b: DistrictBuilder, from: string, to: string, title: string, sub = ''): THREE.MeshStandardMaterial {
  const art = picture(
    b,
    512,
    288,
    (g) => {
      const wash = g.createLinearGradient(0, 0, 512, 288);
      wash.addColorStop(0, from);
      wash.addColorStop(1, to);
      g.fillStyle = wash;
      g.fillRect(0, 0, 512, 288);
      g.fillStyle = 'rgba(255,255,255,0.14)';
      for (let i = 0; i < 9; i++) {
        g.beginPath();
        g.arc(b.rand() * 512, b.rand() * 288, 20 + b.rand() * 70, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = 'bold 68px Arial, sans-serif';
      g.fillText(title, 256, sub ? 122 : 144, 480);
      if (sub) {
        g.font = 'bold 34px Arial, sans-serif';
        g.fillText(sub, 256, 196, 460);
      }
      g.strokeStyle = '#101014';
      g.lineWidth = 14;
      g.strokeRect(0, 0, 512, 288);
    },
    false,
  );
  return lit(b, { map: art, emissiveMap: art, roughness: 0.3 }, 0.45, 1.15);
}

/** A glow line round an outline at height y, so a roof's shape still reads from half a mile. */
export function rim(glow: Glow, pts: readonly THREE.Vector2[], y: number, color: THREE.Color): void {
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const c = pts[(i + 1) % pts.length];
    glow.line(new THREE.Vector3(a.x, y, a.y), new THREE.Vector3(c.x, y, c.y), color);
  }
}

export interface Site {
  id: string;
  /** What the place is called on the screen; null: it goes by what is round it. */
  zone: string | null;
  origin: Place;
  site: { readonly x0: number; readonly x1: number; readonly z0: number; readonly z1: number };
  /** How far beyond the property it must stay loaded, so a tower shows from far off. */
  seenFrom: number;
  /** Its own loading distance (seenFrom.ts), for a low place; without one it loads from 3 miles away, as a tower does. */
  near?: DistrictInput<DistrictBuilder>['near'];
  /** The ground's colour, or a material of its own (uv 0 to 1 over the property); null lays none (a road runs through the box, and the pieces pave it). */
  paving: null | number | ((b: DistrictBuilder, under: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial);
  estimate: { vertices: number; geometryMB: number; canvasMB: number };
  /** The landmark's pieces in order; each is baked on its own so that no bake is a long step. */
  pieces: ReadonlyArray<(b: DistrictBuilder, glow: Glow) => Generator<string>>;
}

/** A property's own ground in one colour: broomed concrete, with its grain and its joints at Lou's feet. */
function slabs(b: DistrictBuilder, s: Site, color: number): void {
  const ring = thisSideOfTheStrip(s.site, s.origin);
  const g = b.res.geometry(new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x - s.origin.x, s.origin.z - z)))));
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, addGroundDetail(lampGround(b, std(b, { color, roughness: 0.95, ...SITE_PAVING })), { kind: 'paver', slab: 1.5, wear: 0.7 }));
  m.position.y = SITE_PAVING_Y;
  m.receiveShadow = true;
  m.name = 'site-paving';
  b.add(m);
}

function* raise(b: DistrictBuilder, s: Site): Generator<string> {
  const { x0, x1, z0, z1 } = s.site;
  if (s.zone !== null) b.zone(s.zone, x0 - s.origin.x, x1 - s.origin.x, z0 - s.origin.z, z1 - s.origin.z);
  if (s.paving !== null) {
    if (typeof s.paving === 'number') slabs(b, s, s.paving);
    else b.floor((x0 + x1) / 2 - s.origin.x, (z0 + z1) / 2 - s.origin.z, x1 - x0, z1 - z0, s.paving(b, SITE_PAVING), SITE_PAVING_Y);
  }
  yield 'ground';
  const glow = new Glow();
  const parts: THREE.Group[] = [];
  for (const [i, piece] of s.pieces.entries()) {
    yield* piece(b, glow);
    const g = new THREE.Group();
    if (b.root.children.length) g.add(...b.root.children); // (a piece may only fill the lists a later one draws)
    bakeStatic(g, 256, new Set(b.nightMaterials.map((n) => n.mat as THREE.Material)));
    parts.push(g);
    yield `piece ${i} baked`;
  }
  b.root.add(...parts);
  yield* joinPieces(b.root);
  // the merged meshes and the batcher's own materials go on the district's books, so unloading gives back what is its own
  const baked: THREE.Mesh[] = [];
  b.root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) baked.push(o as THREE.Mesh);
  });
  adopt(b, baked);
  const lights = glow.build(b);
  if (lights.length) b.root.add(...lights);
  yield* finishLeds(b);
}

/** One landmark as a district (the valley's are registered with their square: metro/landmarks.ts). */
export function siteRow(s: Site): DistrictInput<DistrictBuilder> {
  if (s.zone !== null) openAir.add(s.zone);
  const { x0, x1, z0, z1 } = s.site;
  return {
    id: s.id,
    bounds: { minX: x0 - s.seenFrom, maxX: x1 + s.seenFrom, minZ: z0 - s.seenFrom, maxZ: z1 + s.seenFrom },
    origin: { x: s.origin.x, z: s.origin.z },
    version: 1,
    near: s.near,
    estimate: s.estimate,
    build: (b) => raise(b, s),
  };
}

/** Registers one landmark's district. */
export async function raiseDistrict(registry: DistrictRegistry<DistrictBuilder>, s: Site): Promise<string[]> {
  if (registry.has(s.id)) return [s.id];
  const { x0, x1, z0, z1 } = s.site;
  await ensureTerrain({ minX: x0, minZ: z0, maxX: x1, maxZ: z1 });
  registry.add(siteRow(s));
  return [s.id];
}
