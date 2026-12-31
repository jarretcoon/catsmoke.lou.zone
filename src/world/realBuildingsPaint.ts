// The paint, materials and meshes of realBuildings.ts: one atlas of facade strips (day colour and night windows) shared by every district, and the
// signs. Every picture is drawn in metres from a hash of its own position, never from Math.random.
//
// THE SKYLINE RULE. The street camera stops at 1,600 m and its fog hides nearly everything past 1 km, so a tower a mile away would not be drawn at all.
// The materials of the skyline district change two things for their own vertices only: depth past SKY_START_M is squeezed so a far tower stays inside
// the camera's range and in front of the mountains (order between towers is kept), and they haze at a fifth of the street's fog, never more than
// SKY_HAZE_MAX. No shared camera, fog or renderer setting changes.
// `?map=real` draws 7.5 miles with its own passes (realMap/farView.ts), so there the depth is left alone (a squeezed tower would be drawn in front of
// whatever stands between it and the player) and only the lighter haze is kept.
import * as THREE from 'three';
import { isRealMap } from '../realMap/places.ts';
import type { ResourceScope } from '../streaming/resources.ts';
import { hash32 } from './buildingGen.ts';
import type { Parts } from './buildingGen.ts';
import { deckTexture } from './stripGround.ts';
import { ATLAS_H, ATLAS_W, GUTTER_PX, ROW_PX, STRIPS } from './realBuildings.ts';
import type { Strip, WallSign } from './realBuildings.ts';
import { plantTexture } from './buildingKit.ts';

const REAL_MAP = typeof location !== 'undefined' && isRealMap(location.search);
export const SKY_START_M = 700;
const SKY_SPAN_M = 270;
const SKY_SOFT_M = 600;
export const SKY_HAZE_MAX = 0.55;

const rand = (s: string): number => hash32(s) / 4294967296;

type Ctx = CanvasRenderingContext2D;
type Rect = (x: number, y: number, w: number, h: number, color: string) => void;

/** `day` paints the wall, `night` only what is lit (on black). Both take metres, y up from the strip's foot. */
function paintStrip(kind: Strip, day: Rect, night: Rect): void {
  const { uM, hM } = STRIPS[kind];
  const pick = (key: string, xs: string[]): string => xs[hash32(`${kind}|${key}`) % xs.length];
  const lit = (key: string, share: number): boolean => rand(`lit|${kind}|${key}`) < share;
  /** Window bays `bay` m wide on every floor of `floor` m. */
  const bays = (bay: number, floor: number, fn: (x: number, y: number, key: string) => void): void => {
    for (let f = 0; f * floor < hM - 0.1; f++) for (let k = 0; k * bay < uM - 0.1; k++) fn(k * bay, f * floor, `${k},${f}`);
  };
  const warm = (key: string): string => pick(`w${key}`, ['#ffd9a0', '#ffc870', '#ffe8c4']);

  if (kind === 'gold') {
    day(0, 0, uM, hM, '#dcb75c');
    bays(1.6, 3.3, (x, y, key) => {
      day(x, y, 1.6, 3.3, pick(key, ['#d8b357', '#ddb95e', '#e3c167', '#e8c870']));
      day(x, y, 0.09, 3.3, '#a9883c');
      if (lit(key, 0.09)) night(x + 0.25, y + 0.9, 1.1, 1.7, '#8d6b2c');
    });
    for (let y = 0; y < hM; y += 3.3) day(0, y, uM, 0.28, '#bb9744');
  } else if (kind === 'black') {
    day(0, 0, uM, hM, '#15171d');
    bays(2, 1.65, (x, y, key) => {
      day(x, y, 2, 1.65, pick(key, ['#121419', '#15171d', '#181b23', '#1c2029']));
      day(x, y, 0.12, 1.65, '#343a48');
      day(x, y, 2, 0.12, '#343a48');
      if (lit(key, 0.012)) night(x + 0.4, y + 0.3, 1.2, 1, '#6d6a50');
    });
  } else if (kind === 'tint') {
    // banded glass in whatever colour the wall is given
    day(0, 0, uM, hM, '#d5dadd');
    bays(1.6, 3.3, (x, y, key) => {
      day(x, y, 1.6, 3.3, pick(key, ['#c3cacd', '#d3d8da', '#dde2e4', '#b9c1c5']));
      day(x, y, 0.09, 3.3, '#8a9396');
      if (lit(key, 0.13)) night(x + 0.25, y + 1, 1.1, 1.5, warm(key));
    });
    for (let y = 0; y < hM; y += 3.3) day(0, y, uM, 0.75, '#697276');
  } else if (kind === 'checker') {
    // Veer: tall panes of yellow and dark glass, out of step floor by floor
    day(0, 0, uM, hM, '#3c4248');
    bays(1.5, 3.3, (x, y, key) => {
      day(x, y, 1.5, 3.3, pick(key, ['#f0c81e', '#e3b714', '#d4ac22', '#3a4148', '#59626b', '#98a0a8']));
      day(x, y, 0.08, 3.3, '#22262b');
      if (lit(key, 0.14)) night(x + 0.2, y + 0.8, 1.1, 1.8, warm(key));
    });
    for (let y = 0; y < hM; y += 3.3) day(0, y, uM, 0.35, '#2a2e33');
  } else if (kind === 'bronze') {
    day(0, 0, uM, hM, '#3a2b1f');
    bays(1.6, 3.3, (x, y, key) => {
      day(x, y, 1.6, 3.3, pick(key, ['#33251a', '#3d2d20', '#463424', '#2e2218']));
      day(x, y, 0.1, 3.3, '#6a5336');
      day(x, y, 1.6, 0.22, '#6a5336');
      if (lit(key, 0.14)) night(x + 0.3, y + 0.8, 1, 1.8, warm(key));
    });
  } else if (kind === 'castle') {
    day(0, 0, uM, hM, '#f2efe7');
    night(0, 0, uM, hM, 'rgba(176,186,214,0.34)'); // floodlit
    bays(3.2, 3.3, (x, y, key) => {
      day(x + 1.05, y + 0.85, 1.1, 1.75, '#454e60');
      day(x + 0.95, y + 2.6, 1.3, 0.22, '#c3bba9');
      day(x + 0.95, y + 0.65, 1.3, 0.2, '#d8d2c2');
      if (lit(key, 0.32)) night(x + 1.1, y + 0.9, 1, 1.65, warm(key));
    });
  } else if (kind === 'stone') {
    day(0, 0, uM, hM, '#ece3cb');
    for (let r = 0; r * 0.825 < hM; r++) for (let k = -1; k * 1.6 < uM; k++) day(k * 1.6 + (r % 2) * 0.8, r * 0.825, 1.55, 0.78, pick(`b${k},${r}`, ['#ece3cb', '#e4dabf', '#f0e8d2', '#ddd2b6']));
    bays(6, 3.3, (x, y, key) => {
      day(x + 2.6, y + 0.9, 0.7, 1.6, '#3f3a33');
      day(x + 2.75, y + 2.5, 0.4, 0.3, '#3f3a33');
      if (lit(key, 0.2)) night(x + 2.6, y + 0.9, 0.7, 1.6, '#ffb860');
    });
  } else if (kind === 'resort') {
    day(0, 0, uM, hM, '#f1e8d4');
    bays(4, hM, (x, _y, key) => {
      day(x, 0, 0.55, hM, '#e0d4b8'); // pilaster
      day(x + 1.2, 1, 2.2, 4.6, '#d5c8a8');
      day(x + 1.4, 1.2, 1.8, 4, '#34404f');
      day(x + 1.7, 5.2, 1.2, 0.5, '#34404f');
      day(x + 2.25, 1.2, 0.1, 4.5, '#bfb294');
      if (lit(key, 0.6)) night(x + 1.45, 1.25, 1.7, 3.9, warm(key));
    });
    day(0, 6.9, uM, 0.35, '#b9ab8c');
    day(0, 7.25, uM, 0.75, '#ded2b4');
    night(0, 6.9, uM, 0.18, '#6f5a33');
  } else if (kind === 'hotel') {
    day(0, 0, uM, hM, '#eee8dc');
    bays(3.2, 3.3, (x, y, key) => {
      day(x + 0.75, y + 0.8, 1.7, 1.75, '#46566a');
      day(x + 0.75, y + 2.55, 1.7, 0.18, '#c6bdab');
      day(x, y, 3.2, 0.16, '#d6cebd');
      if (lit(key, 0.3)) night(x + 0.8, y + 0.85, 1.6, 1.65, warm(key));
    });
  } else if (kind === 'ribbon') {
    // unbroken bands of window between pale spandrels
    day(0, 0, uM, hM, '#ece6da');
    for (let y = 0; y < hM; y += 3.3) {
      day(0, y + 0.95, uM, 1.7, '#3c5066');
      day(0, y + 2.65, uM, 0.14, '#b9b1a0');
    }
    bays(1.6, 3.3, (x, y, key) => {
      day(x, y + 0.95, 0.09, 1.7, '#8d99a5');
      if (lit(key, 0.22)) night(x + 0.15, y + 1, 1.35, 1.55, warm(key));
    });
  } else if (kind === 'piers') {
    // tall piers, dark glass running up between them
    day(0, 0, uM, hM, '#efe7d8');
    for (let x = 0; x < uM; x += 2.4) {
      day(x + 0.85, 0, 1.55, hM, '#46586b');
      day(x, 0, 0.14, hM, '#fbf6ea');
      day(x + 0.7, 0, 0.15, hM, '#bdb29c');
    }
    bays(2.4, 3.3, (x, y, key) => {
      day(x + 0.85, y, 1.55, 0.8, '#8d8676');
      if (lit(key, 0.26)) night(x + 0.95, y + 0.9, 1.35, 2.2, warm(key));
    });
  } else if (kind === 'pairs') {
    // windows two by two over a balcony slab
    day(0, 0, uM, hM, '#ebe4d5');
    bays(4.8, 3.3, (x, y, key) => {
      day(x + 0.7, y + 0.5, 1.55, 2.25, '#40505f');
      day(x + 2.55, y + 0.5, 1.55, 2.25, '#4a5b6c');
      day(x + 0.5, y + 0.25, 3.8, 0.28, '#c9bfa9');
      day(x + 0.5, y + 1.35, 3.8, 0.08, '#9d9482');
      if (lit(`${key}a`, 0.24)) night(x + 0.75, y + 0.55, 1.45, 2.15, warm(key));
      if (lit(`${key}b`, 0.24)) night(x + 2.6, y + 0.55, 1.45, 2.15, warm(`${key}b`));
    });
  } else if (kind === 'garage') {
    day(0, 0, uM, hM, '#2f2d2a');
    day(0, 1.95, uM, 1.25, '#dcd8ce');
    day(0, 1.95, uM, 0.16, '#a9a59b');
    day(0, 1.55, uM, 0.4, '#1d1c1a');
    for (let x = 0; x < uM; x += 8) day(x, 0, 0.55, 1.95, '#c6c2b8');
    for (let k = 0; k * 4 < uM; k++) night(k * 4 + 1.2, 1.6, 1.4, 0.2, '#cfd6e0');
    night(0, 0, uM, 1.55, 'rgba(120,125,130,0.18)');
  } else if (kind === 'arena') {
    day(0, 0, uM, hM, '#0e0f13');
    for (let y = 0; y < hM; y += 1) day(0, y, uM, 0.45, pick(`y${y}`, ['#14161c', '#191c24', '#11131a']));
    for (let x = 0; x < uM; x += 3) day(x, 0, 0.08, hM, '#232732');
  } else {
    day(0, 0, uM, hM, '#e6e2d8');
    for (let x = 0; x < uM; x += 4) day(x, 0, 0.14, hM, '#c4c0b4');
    for (let y = 0; y < hM; y += 3.3) day(0, y, uM, 0.12, '#cbc7bb');
    day(0, 6, uM, 2.2, '#56697c');
    bays(2, hM, (x, _y, key) => {
      day(x, 6, 0.12, 2.2, '#8a96a3');
      if (lit(key, 0.4)) night(x + 0.2, 6.2, 1.7, 1.8, warm(key));
    });
  }
}

interface Atlas {
  map: THREE.CanvasTexture;
  glow: THREE.CanvasTexture;
}
let shared: Atlas | null = null;

function paintAtlas(glow: boolean): HTMLCanvasElement {
  const k = glow ? 0.5 : 1;
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_W * k;
  canvas.height = ATLAS_H * k;
  const g = canvas.getContext('2d') as Ctx;
  g.fillStyle = glow ? '#000' : '#888';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.scale(k, k);
  const none: Rect = () => {};
  for (const kind of Object.keys(STRIPS) as Strip[]) {
    const { row, uM, hM } = STRIPS[kind];
    const top = row * ROW_PX + GUTTER_PX;
    const h = ROW_PX - 2 * GUTTER_PX;
    g.save();
    g.beginPath();
    g.rect(0, top - GUTTER_PX, ATLAS_W, ROW_PX);
    g.clip();
    // the gutters first: the strip's own foot and head, so a mip level never pulls in the neighbour
    const rect: Rect = (x, y, w, rh, color) => {
      g.fillStyle = color;
      const px = (x / uM) * ATLAS_W;
      const pw = Math.max(1, (w / uM) * ATLAS_W);
      const y1 = Math.max(0, y);
      const y2 = Math.min(hM, y + rh);
      if (y2 <= y1) return;
      let py = top + h - (y2 / hM) * h;
      let ph = Math.max(1, ((y2 - y1) / hM) * h);
      if (y2 >= hM - 1e-6) {
        py -= GUTTER_PX;
        ph += GUTTER_PX;
      }
      if (y1 <= 1e-6) ph += GUTTER_PX;
      g.fillRect(px, py, pw, ph);
    };
    paintStrip(kind, glow ? none : rect, glow ? rect : none);
    g.restore();
  }
  return canvas;
}

/** The shared atlas, painted once: 8 MB of colour and 2 MB of night windows for the life of the page. */
export function atlas(res: ResourceScope): Atlas {
  if (!shared) {
    const tex = (c: HTMLCanvasElement): THREE.CanvasTexture => {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.anisotropy = 8;
      return t;
    };
    shared = { map: tex(paintAtlas(false)), glow: tex(paintAtlas(true)) };
  }
  res.shared(shared.map);
  res.shared(shared.glow);
  return shared;
}

/** Changes a material's shader: `tint` colours the glow by the vertex colour, `light` shows only the glow (no sun on it), `sky` applies the skyline rule (header). */
export function patch(m: THREE.Material, sky: boolean, tint: boolean, light = false): void {
  if (!sky && !tint && !light) return;
  m.onBeforeCompile = (s) => {
    if (light) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = totalEmissiveRadiance;\n#include <opaque_fragment>');
    if (tint) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;');
    if (sky && !REAL_MAP) {
      s.vertexShader = s.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
{
  float d = -mvPosition.z;
  if (d > ${SKY_START_M.toFixed(1)}) {
    float dd = ${SKY_START_M.toFixed(1)} + ${SKY_SPAN_M.toFixed(1)} * (1.0 - exp(-(d - ${SKY_START_M.toFixed(1)}) / ${SKY_SOFT_M.toFixed(1)}));
    vec4 q = projectionMatrix * vec4(mvPosition.xy, -dd, 1.0);
    gl_Position.z = q.z / q.w * gl_Position.w;
  }
}`,
      );
    }
    if (sky) {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <fog_fragment>',
        `#ifdef USE_FOG
  {
    float ff = min(1.0 - exp(-pow(fogDensity * 0.2 * vFogDepth, 2.0)), ${SKY_HAZE_MAX.toFixed(2)});
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, ff);
  }
#endif`,
      );
    }
  };
  m.customProgramCacheKey = () => `real-${sky ? 'sky' : 'street'}-${tint ? 'tint' : 'plain'}-${light ? 'light' : 'lit'}`;
}

export interface Glow {
  material: THREE.MeshStandardMaterial;
  glow: number;
}
export interface RealMeshes {
  meshes: THREE.Mesh[];
  /** Register each with `b.nightGlow(material, 0, glow)`. */
  glowing: Glow[];
}

/** One mesh per part key ('facade', 'glass', 'trim', 'plant', 'deck', 'flood', 'bulbs', 'screen', 'beam'). `sky` for the skyline district. */
export function realMeshes(parts: Parts, res: ResourceScope, sky: boolean): RealMeshes {
  const out: RealMeshes = { meshes: [], glowing: [] };
  for (const key of [...parts.keys()].sort()) {
    const p = parts.get(key)!;
    if (!p.idx.length) continue;
    let m: THREE.MeshStandardMaterial;
    if (key === 'facade' || key === 'glass') {
      const a = atlas(res);
      const glass = key === 'glass';
      m = new THREE.MeshStandardMaterial({ map: a.map, emissiveMap: a.glow, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: glass ? 0.3 : 0.9, metalness: glass ? 0.25 : 0 });
      patch(m, sky, false);
      out.glowing.push({ material: m, glow: 1.2 });
    } else if (key === 'bulbs') {
      m = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.5, side: THREE.DoubleSide });
      patch(m, sky, true);
      out.glowing.push({ material: m, glow: 2 });
    } else if (key === 'screen') {
      // the Sphere's lights: dark studs by day (they read as its lattice), their own colour after dark
      m = new THREE.MeshStandardMaterial({ color: 0x14161c, vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.7, envMapIntensity: 0.3, side: THREE.DoubleSide });
      patch(m, sky, true);
      out.glowing.push({ material: m, glow: 1.25 });
    } else if (key === 'flood') {
      // painted metal and stone under floodlights: its own colour, lit softly after dark
      m = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.75, side: THREE.DoubleSide });
      patch(m, sky, true);
      out.glowing.push({ material: m, glow: 0.45 });
    } else if (key === 'beam') {
      // additive black adds nothing by day; at night only its glow is added
      m = new THREE.MeshStandardMaterial({ color: 0x000000, vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0, roughness: 1, metalness: 0, envMapIntensity: 0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
      patch(m, sky, true, true);
      out.glowing.push({ material: m, glow: 0.16 });
    } else if (key === 'plant') {
      m = new THREE.MeshStandardMaterial({ map: plantTexture(res), vertexColors: true, roughness: 0.75, metalness: 0.1, side: THREE.DoubleSide });
      patch(m, sky, false);
    } else if (key === 'deck') {
      m = new THREE.MeshStandardMaterial({ map: deckTexture(res), vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
      patch(m, sky, false);
    } else {
      m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
      patch(m, sky, false);
    }
    res.material(m);
    const g = res.geometry(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p.pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.nrm), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.uv), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.col), 3));
    g.setIndex(new THREE.BufferAttribute(p.pos.length / 3 > 65535 ? new Uint32Array(p.idx) : new Uint16Array(p.idx), 1));
    const mesh = new THREE.Mesh(g, m);
    mesh.name = `real/${key}`;
    if (sky) mesh.frustumCulled = false;
    if (key !== 'beam' && !sky) mesh.castShadow = mesh.receiveShadow = true;
    out.meshes.push(mesh);
  }
  return out;
}

function paintLetters(g: Ctx, text: string, color: string, serif: boolean, W: number, H: number, vertical: boolean): void {
  g.clearRect(0, 0, W, H);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = color;
  const font = (px: number): string => `bold ${px}px ${serif ? 'Georgia, "Times New Roman", serif' : 'Arial, Helvetica, sans-serif'}`;
  if (vertical) {
    const step = H / text.length;
    g.font = font(Math.floor(Math.min(step, W) * 0.95));
    for (let i = 0; i < text.length; i++) g.fillText(text[i], W / 2, step * (i + 0.5));
    return;
  }
  g.font = font(100);
  const px = Math.min(H * 0.98, (100 * W * 0.98) / (g.measureText(text).width || 1));
  g.font = font(Math.floor(px));
  g.fillText(text, W / 2, H / 2);
}

/** One mesh per distinct lettering, following each sign's wall line; day and night colours are separate pictures. */
export function realSigns(signs: readonly WallSign[], res: ResourceScope, sky: boolean): RealMeshes {
  const out: RealMeshes = { meshes: [], glowing: [] };
  const groups = new Map<string, WallSign[]>();
  for (const s of signs) {
    const key = `${s.spec.text}|${s.spec.day}|${s.spec.night}|${Math.round((s.w / s.h) * 10)}`;
    const list = groups.get(key);
    if (list) list.push(s);
    else groups.set(key, [s]);
  }
  for (const key of [...groups.keys()].sort()) {
    const list = groups.get(key)!;
    const first = list[0];
    const vertical = first.h > first.w;
    const W = vertical ? 128 : 1024;
    const H = vertical ? 1024 : Math.min(512, Math.max(64, Math.round((1024 * first.h) / first.w)));
    const texture = (color: string): THREE.CanvasTexture => {
      const canvas = res.canvas(W, H);
      paintLetters(canvas.getContext('2d') as Ctx, first.spec.text, color, first.spec.serif, W, H, vertical);
      const t = res.texture(new THREE.CanvasTexture(canvas));
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    };
    const material = res.material(new THREE.MeshStandardMaterial({ map: texture(first.spec.day), emissiveMap: texture(first.spec.night), emissive: 0xffffff, emissiveIntensity: 0, alphaTest: 0.35, roughness: 0.7, side: THREE.DoubleSide }));
    patch(material, sky, false);
    const pos: number[] = [];
    const nrm: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (const s of list) {
      const len: number[] = [0];
      for (let i = 1; i < s.pts.length; i++) len.push(len[i - 1] + Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]));
      const total = len[len.length - 1] || 1;
      const base = pos.length / 3;
      for (let i = 0; i < s.pts.length; i++) {
        for (const [dy, v] of [[0, 0], [s.h, 1]]) {
          pos.push(s.pts[i][0], s.y + dy, s.pts[i][1]);
          nrm.push(s.nx, 0, s.nz);
          uv.push(len[i] / total, v);
        }
      }
      for (let i = 0; i + 1 < s.pts.length; i++) {
        const q = base + i * 2;
        idx.push(q, q + 2, q + 3, q, q + 3, q + 1);
      }
    }
    const g = res.geometry(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nrm), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(idx);
    const mesh = new THREE.Mesh(g, material);
    mesh.name = `real/sign/${first.spec.text}`;
    if (sky) mesh.frustumCulled = false;
    out.meshes.push(mesh);
    out.glowing.push({ material, glow: 1.6 });
  }
  return out;
}
