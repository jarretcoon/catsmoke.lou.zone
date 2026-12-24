// S2-B signs: the wall signs of Town Square (the named places, the monuments' lettering and, since S2-D3, a fascia sign for every shop), all in shared atlases of 512 by 128 cells, four to a row,
// never one canvas per sign. The picture is drawn from the art ids alone, so the same sign is the same picture everywhere; the choosing half (which wall, how big) is s2Places.ts for the
// named places and s2TenantSigns.ts for the shops.
//
// Memory (S2-D3, the lead's budget: up to four atlases of 2048 x 1024 a district): one canvas for every 32 pictures, 2,048 wide and 128 tall for every four pictures of its page (rounded up to a
// power of two, 1,024 at most), made through the district's resource scope so prod's "release canvases after the first GPU upload" covers it like any other. A wall sign is a flush quad (no
// collider); letters-only signs are transparent around the letters (alpha test).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { paintNow } from '../streaming/plainCanvas.ts';
import type { PlacedSign } from './s2Places.ts';
import { TENANT_PREFIX, paintTenantArt } from './s2TenantArt.ts';

type Ctx = CanvasRenderingContext2D;

export const CELL_W = 512;
export const CELL_H = 128;
export const ATLAS_COLS = 4;
/** Pictures to an atlas page (a page is at most 2,048 x 1,024), and pages to a district. */
export const PAGE_CELLS = 32;
export const MAX_PAGES = 4;
/** Transparent gutter inside each cell: the mip levels of a neighbour never bleed into a sign. */
const PAD = 6;

/** The size of an atlas page for `n` pictures (at most PAGE_CELLS), in pixels. */
export function atlasSize(n: number): { w: number; h: number; cols: number; rows: number } {
  const rows = Math.max(1, Math.ceil(n / ATLAS_COLS));
  let h = CELL_H;
  while (h < rows * CELL_H) h *= 2;
  return { w: CELL_W * ATLAS_COLS, h, cols: ATLAS_COLS, rows };
}

/** The distinct art ids of a set of signs, in a fixed order (the atlas layout depends on nothing else). */
export const artsOf = (signs: readonly { art: string }[]): string[] => [...new Set(signs.map((s) => s.art))].sort();

/** The UV rectangle of cell `i`, inset by the gutter: [u0, v0, u1, v1] with v up (the canvas texture flips). */
export function cellUV(i: number, n: number): [number, number, number, number] {
  const { w, h } = atlasSize(n);
  const col = i % ATLAS_COLS;
  const row = Math.floor(i / ATLAS_COLS);
  const x0 = col * CELL_W + PAD;
  const x1 = (col + 1) * CELL_W - PAD;
  const y0 = row * CELL_H + PAD;
  const y1 = (row + 1) * CELL_H - PAD;
  return [x0 / w, 1 - y1 / h, x1 / w, 1 - y0 / h];
}

// ---------------------------------------------------------------- the pictures

const FACE = 'Arial, Helvetica, sans-serif';

/** Draws one picture into a (w x h) box at the origin of the context. Colours are the real signs' (approximate, from the reference photos in notes look/references/S2). */
export function paintArt(g: Ctx, art: string, w: number, h: number): void {
  if (art.startsWith(TENANT_PREFIX)) {
    paintTenantArt(g, art, w, h);
    return;
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const fit = (text: string, font: (px: number) => string, maxW: number, maxH: number): number => {
    g.font = font(100);
    return Math.min(maxH, (100 * maxW) / (g.measureText(text).width || 1));
  };
  const line = (text: string, x: number, y: number, maxW: number, maxH: number, color: string, weight = 'bold', face = FACE, italic = false, edge = ''): void => {
    const font = (px: number) => `${italic ? 'italic ' : ''}${weight} ${px}px ${face}`;
    const px = fit(text, font, maxW, maxH);
    g.font = font(px);
    if (edge) {
      g.lineWidth = Math.max(2, px * 0.12);
      g.strokeStyle = edge;
      g.lineJoin = 'round';
      g.strokeText(text, x, y);
    }
    g.fillStyle = color;
    g.fillText(text, x, y);
  };
  const board = (fill: string, rim: string): void => {
    g.fillStyle = fill;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = rim;
    g.lineWidth = Math.max(2, h * 0.05);
    g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth);
  };
  switch (art) {
    case 'townsquare': // the raised title of the entrance monument (S2/town-square-las-vegas/13): white serif TOWN SQUARE standing above the wall, a dark edge so it reads against the sky by day
      line('TOWN SQUARE', w / 2, h * 0.5, w * 0.96, h * 0.8, '#ffffff', 'bold', 'Georgia, "Times New Roman", serif', false, '#4d4333');
      return;
    case 'townsquarewall': // the lettering on the monument's wall face: LAS VEGAS spaced, the tagline in white sans, a tan edge so it reads on the stucco
      line('L A S   V E G A S', w / 2, h * 0.24, w * 0.5, h * 0.3, '#ffffff', 'normal', 'Georgia, serif', false, '#7a6a4a');
      line('shopping  ·  dining  ·  entertainment', w / 2, h * 0.7, w * 0.94, h * 0.34, '#ffffff', 'normal', FACE, false, '#7a6a4a');
      return;
    case 'amc': // big red rounded lowercase letters, no board (reference S2/amc-town-square-18)
      line('amc', w / 2, h * 0.47, w * 0.86, h * 1.75, '#f2503f', 'bold', '"Arial Rounded MT Bold", Arial, sans-serif');
      return;
    case 'element': { // dark-grey lowercase letters, a green leaf disc, small BY WESTIN, straight on the white wall (S2/element-las-vegas-airport)
      g.fillStyle = '#7ab800';
      g.beginPath();
      g.arc(h * 0.5, h * 0.48, h * 0.4, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(h * 0.3, h * 0.66);
      g.quadraticCurveTo(h * 0.34, h * 0.28, h * 0.7, h * 0.3);
      g.quadraticCurveTo(h * 0.66, h * 0.64, h * 0.3, h * 0.66);
      g.fill();
      line('element', w * 0.6, h * 0.42, w * 0.7, h * 1.3, '#46474a', '600');
      line('BY WESTIN', w * 0.6, h * 0.84, w * 0.34, h * 0.2, '#46474a', 'normal');
      return;
    }
    case 'popstroke': // POP in royal blue, STROKE in silver, a blue plaque under it (S2/popstroke)
      line('POP', w * 0.17, h * 0.36, w * 0.24, h * 0.66, '#2250b8', 'bold', FACE, false, '#ffffff');
      line('STROKE', w * 0.65, h * 0.36, w * 0.58, h * 0.66, '#c9ced4', 'bold', FACE, false, '#4a4f58');
      g.fillStyle = '#2250b8';
      g.fillRect(w * 0.18, h * 0.72, w * 0.64, h * 0.24);
      line('EAT. PUTT. DRINK.', w / 2, h * 0.84, w * 0.6, h * 0.2, '#ffffff');
      return;
    case 'tommy': // white script on the stone (S2/tommy-bahamas)
      line('Tommy Bahama', w / 2, h / 2, w * 0.92, h * 0.8, '#ffffff', 'normal', '"Brush Script MT", "Segoe Script", cursive', true, '#3a2a20');
      return;
    case 'raiders': // black board, silver letters (S2/raiders-preview-center: the neighbouring Raider Image sign)
      board('#111214', '#a9aeb4');
      line('RAIDERS', w / 2, h * 0.34, w * 0.8, h * 0.4, '#c8ccd2');
      line('PREVIEW CENTER', w / 2, h * 0.74, w * 0.8, h * 0.26, '#a9aeb4');
      return;
    case 'brio': { // a dark olive oval, cream serif BRIO and 'tuscan grille' (S2/brio)
      g.fillStyle = '#3b4223';
      g.beginPath();
      g.ellipse(w / 2, h / 2, w * 0.49, h * 0.48, 0, 0, Math.PI * 2);
      g.fill();
      line('BRIO', w / 2, h * 0.42, w * 0.6, h * 0.52, '#f1e6c8', 'bold', 'Georgia, "Times New Roman", serif');
      line('tuscan grille', w / 2, h * 0.76, w * 0.5, h * 0.2, '#f1e6c8', 'normal', 'Georgia, serif', true);
      return;
    }
    case 'texas': // off-white letters on a brown arched-top board, CHURRASCARIA STEAKHOUSE under them (S2/texas-de-brazil/03)
      board('#8e5f3d', '#2b1a10');
      line('TEXAS de BRAZIL', w / 2, h * 0.4, w * 0.88, h * 0.5, '#f1ece2', 'bold', 'Georgia, serif');
      line('CHURRASCARIA STEAKHOUSE', w / 2, h * 0.78, w * 0.84, h * 0.2, '#f1ece2');
      return;
    case 'wholefoods': { // dark green serif WHOLE FOODS over a green pill with white spaced MARKET (S2/whole-foods-market)
      line('WHOLE FOODS', w / 2, h * 0.37, w * 0.96, h * 0.7, '#1a6b45', 'bold', 'Georgia, "Times New Roman", serif');
      const r = h * 0.15;
      g.fillStyle = '#1a6b45';
      g.fillRect(w * 0.03 + r, h * 0.72, w * 0.94 - 2 * r, 2 * r);
      g.beginPath();
      g.arc(w * 0.03 + r, h * 0.72 + r, r, 0, Math.PI * 2);
      g.arc(w * 0.97 - r, h * 0.72 + r, r, 0, Math.PI * 2);
      g.fill();
      line('M  A  R  K  E  T', w / 2, h * 0.72 + r, w * 0.84, h * 0.17, '#ffffff', 'normal', 'Georgia, serif');
      return;
    }
    case 'ulta': // the orange wordmark
      line('ULTA BEAUTY', w / 2, h / 2, w * 0.92, h * 0.74, '#ff7417');
      return;
    case 'totalwine': { // red serif Total Wine around purple grapes, blue SPIRITS - BEER & MORE under it (S2/total-wine)
      line('Total', w * 0.235, h * 0.36, w * 0.34, h * 0.62, '#d6202f', 'bold', 'Georgia, "Times New Roman", serif');
      line('Wine', w * 0.765, h * 0.36, w * 0.34, h * 0.62, '#d6202f', 'bold', 'Georgia, "Times New Roman", serif');
      g.fillStyle = '#5b2d86';
      for (const [gx, gy] of [[0.5, 0.2], [0.465, 0.35], [0.535, 0.35], [0.5, 0.5]] as const) {
        g.beginPath();
        g.arc(w * gx, h * gy + h * 0.1, h * 0.11, 0, Math.PI * 2);
        g.fill();
      }
      line('SPIRITS · BEER & MORE', w / 2, h * 0.84, w * 0.78, h * 0.26, '#3f8fc5');
      return;
    }
    case 'brokenyolk': { // an orange-red egg with a blue wave, 'Broken Yolk Cafe' in blue rounded capitals (S2/broken-yolk-cafe)
      g.fillStyle = '#ff6a2e';
      g.beginPath();
      g.ellipse(h * 0.52, h * 0.46, h * 0.3, h * 0.38, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#2f86ff';
      g.lineWidth = Math.max(2, h * 0.08);
      g.beginPath();
      g.moveTo(h * 0.2, h * 0.84);
      g.quadraticCurveTo(h * 0.36, h * 0.7, h * 0.52, h * 0.84);
      g.quadraticCurveTo(h * 0.68, h * 0.98, h * 0.84, h * 0.84);
      g.stroke();
      line('Broken Yolk Cafe', w * 0.6, h * 0.5, w * 0.74, h * 0.6, '#2f86ff');
      return;
    }
    case 'verizon': { // white board, red lowercase verizon and a check mark
      board('#ffffff', '#d9d9d9');
      line('verizon', w * 0.46, h / 2, w * 0.7, h * 0.56, '#111111', 'bold');
      g.strokeStyle = '#cd040b';
      g.lineWidth = Math.max(3, h * 0.1);
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(w * 0.8, h * 0.44);
      g.lineTo(w * 0.855, h * 0.64);
      g.lineTo(w * 0.93, h * 0.26);
      g.stroke();
      return;
    }
    case 'sleepnumber': // navy lettering on white
      board('#ffffff', '#d9d9d9');
      line('Sleep Number', w / 2, h / 2, w * 0.86, h * 0.56, '#0b2f66');
      return;
    default: // an unknown art draws loudly: the test fails on it
      g.fillStyle = '#ff00ff';
      g.fillRect(0, 0, w, h);
  }
}

/** The jobs that paint the atlas: each art in its cell, the cell's gutter left transparent. */
export function atlasPaints(g: Ctx, arts: readonly string[]): (() => void)[] {
  return arts.map((art, i) => () => {
    const col = i % ATLAS_COLS;
    const row = Math.floor(i / ATLAS_COLS);
    g.save();
    g.beginPath();
    g.rect(col * CELL_W + PAD, row * CELL_H + PAD, CELL_W - 2 * PAD, CELL_H - 2 * PAD);
    g.clip();
    g.translate(col * CELL_W + PAD, row * CELL_H + PAD);
    paintArt(g, art, CELL_W - 2 * PAD, CELL_H - 2 * PAD);
    g.restore();
    paintNow(g);
  });
}

// ---------------------------------------------------------------- the mesh

/** One mesh of every sign's quad, front face only, with the atlas as its picture. `origin` turns world metres into district-local ones. */
export function plantSigns(b: DistrictBuilder, signs: readonly PlacedSign[], origin: { x: number; z: number }): void {
  if (!signs.length) return;
  const all = artsOf(signs);
  // a page of 32 pictures a canvas and a mesh; the pictures past MAX_PAGES pages are not drawn (the planner keeps a district under them)
  for (let page = 0; page < Math.min(MAX_PAGES, Math.ceil(all.length / PAGE_CELLS)); page++) {
    const arts = all.slice(page * PAGE_CELLS, (page + 1) * PAGE_CELLS);
    plantPage(b, signs.filter((s) => arts.includes(s.art)), arts, page, origin);
  }
}

/** One atlas page: its pictures in one canvas, its signs in one mesh. */
function plantPage(b: DistrictBuilder, signs: readonly PlacedSign[], arts: readonly string[], page: number, origin: { x: number; z: number }): void {
  const { w: AW, h: AH } = atlasSize(arts.length);
  const canvas = b.res.canvas(AW, AH);
  b.paints.push(...atlasPaints(canvas.getContext('2d') as Ctx, arts));
  const map = b.res.texture(new THREE.CanvasTexture(canvas));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const material = b.res.material(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0, alphaTest: 0.5, roughness: 0.6 }));
  const pos: number[] = [];
  const nrm: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (const s of [...signs].sort((p, q) => (p.id < q.id ? -1 : p.id > q.id ? 1 : 0))) {
    const [u0, v0, u1, v1] = cellUV(arts.indexOf(s.art), arts.length);
    // right = (nz, 0, -nx) as the viewer sees the face from outside
    const rx = s.nz;
    const rz = -s.nx;
    const cx = s.x - origin.x;
    const cz = s.z - origin.z;
    const base = pos.length / 3;
    for (const [u, v] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]] as const) {
      pos.push(cx + rx * u * s.w, s.y + v * s.h, cz + rz * u * s.w);
      nrm.push(s.nx, 0, s.nz);
      uv.push(u < 0 ? u0 : u1, v < 0.5 ? v0 : v1);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = b.res.geometry(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nrm), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  const mesh = new THREE.Mesh(g, material);
  mesh.name = page ? `s2-signs-${page}` : 's2-signs';
  b.add(mesh);
  b.nightGlow(material, 0, 1.8);
}
