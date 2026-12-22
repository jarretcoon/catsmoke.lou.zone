// New York-New York at street level: the run of little New York house fronts on the Boulevard, the Brooklyn Bridge walk in front of
// them, the roadside marquee, and the statue's neighbours at the Tropicana corner. Nothing here opens: every doorway is a shut,
// panelled door.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { NYNY_OSM } from './heroNynyMap.ts';
import { Pile, board, canvasTexture, glowing, rect, roof, solid, spans, words } from './heroNynyKit.ts';
import type { Pt } from './heroNynyKit.ts';
import { led } from './ledBoards.ts';
import { SERIF, show } from './ledArt.ts';

interface Front {
  z0: number;
  z1: number;
  h: number;
  wall: string;
  trim: string;
  brick?: boolean;
  cols: number;
  floors: number;
  top: 'cornice' | 'gable' | 'step' | 'arch';
  name?: string;
  shut?: string;
}

// north to south along the Boulevard
const FRONTS: Front[] = [
  { z0: 1305, z1: 1333, h: 16, wall: '#d8d4c8', trim: '#a89f8c', cols: 7, floors: 3, top: 'step', name: "TOM'S WATCH BAR" },
  { z0: 1333, z1: 1349, h: 19, wall: '#7fb3bd', trim: '#e7e2d2', brick: true, cols: 4, floors: 4, top: 'arch', name: 'NY 1936' },
  { z0: 1349, z1: 1365, h: 27, wall: '#74402f', trim: '#3f6a62', brick: true, cols: 4, floors: 6, top: 'gable' },
  { z0: 1365, z1: 1381, h: 19, wall: '#c29a5a', trim: '#eadfc4', brick: true, cols: 5, floors: 4, top: 'cornice', name: "GREENBERG'S DELI" },
  { z0: 1381, z1: 1406, h: 23, wall: '#e8e4da', trim: '#c4bdac', cols: 7, floors: 3, top: 'step', name: 'NEW YORK NEW YORK' },
  { z0: 1406, z1: 1420, h: 16, wall: '#3f5f82', trim: '#d8dee4', brick: true, cols: 4, floors: 4, top: 'cornice' },
  { z0: 1420, z1: 1439, h: 21, wall: '#9a958a', trim: '#e4dfd1', brick: true, cols: 4, floors: 4, top: 'gable', name: 'NINE FINE IRISHMEN' },
  { z0: 1439, z1: 1464, h: 25, wall: '#c79f63', trim: '#4f8a8a', cols: 3, floors: 3, top: 'step', name: 'NEW YORK NEW YORK' },
  { z0: 1464, z1: 1488, h: 26, wall: '#d6cdb8', trim: '#b5a98d', cols: 5, floors: 3, top: 'arch', name: "HERSHEY'S CHOCOLATE WORLD" },
];

/** The house's whole face: courses, windows with trim and sills, a shop floor of shut doors and dark shutters, and its name. */
function paintFront(f: Front, w: number, h: number, rand: () => number, c: CanvasRenderingContext2D, lit: CanvasRenderingContext2D): void {
  const k = c.canvas.width / w; // pixels per metre
  const W = c.canvas.width;
  const H = c.canvas.height;
  c.fillStyle = f.wall;
  c.fillRect(0, 0, W, H);
  lit.fillStyle = '#000';
  lit.fillRect(0, 0, W, H);
  if (f.brick) {
    const bw = 0.55 * k;
    const bh = 0.28 * k;
    for (let row = 0; row * bh < H; row++) {
      for (let x = (row % 2) * -bw * 0.5; x < W; x += bw) {
        c.fillStyle = rand() < 0.5 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.08)';
        c.fillRect(x + 1, row * bh + 1, bw - 2, bh - 2);
      }
    }
  } else {
    c.fillStyle = 'rgba(0,0,0,0.12)';
    for (let y = 0; y < H; y += 0.9 * k) c.fillRect(0, y, W, 1);
  }
  const shop = 4.4;
  const floorH = (h - shop - 1.6) / f.floors;
  const bay = w / f.cols;
  for (let row = 0; row < f.floors; row++) {
    const top = (1.6 + row * floorH) * k;
    c.fillStyle = f.trim;
    c.fillRect(0, top + floorH * k - 0.22 * k, W, 0.18 * k);
    for (let col = 0; col < f.cols; col++) {
      const x = (col + 0.22) * bay * k;
      const y = top + floorH * 0.18 * k;
      const ww = bay * 0.56 * k;
      const wh = floorH * 0.64 * k;
      c.fillStyle = f.trim;
      c.fillRect(x - 0.18 * k, y - 0.28 * k, ww + 0.36 * k, wh + 0.5 * k);
      c.fillStyle = '#20262f';
      c.fillRect(x, y, ww, wh);
      c.fillStyle = 'rgba(150,185,225,0.22)';
      c.fillRect(x, y, ww, wh * 0.45);
      c.fillStyle = f.trim;
      c.fillRect(x + ww / 2 - 0.05 * k, y, 0.1 * k, wh);
      c.fillRect(x, y + wh * 0.42, ww, 0.1 * k);
      if (rand() < 0.55) {
        lit.fillStyle = '#ffd590';
        lit.globalAlpha = 0.4 + rand() * 0.6;
        lit.fillRect(x, y, ww, wh);
        lit.globalAlpha = 1;
      }
    }
  }
  // the shop floor: a dark stone base, shuttered windows and shut double doors
  const base = H - shop * k;
  c.fillStyle = '#4a4038';
  c.fillRect(0, base, W, shop * k);
  for (let col = 0; col < f.cols; col++) {
    const x = (col + 0.14) * bay * k;
    const ww = bay * 0.72 * k;
    const door = col === Math.floor(f.cols / 2);
    const y = base + (door ? 1.15 : 1.25) * k;
    const wh = H - y - (door ? 0 : 0.7 * k);
    c.fillStyle = '#2a211b';
    c.fillRect(x, y, ww, wh);
    if (door) {
      c.fillStyle = '#5d3f2a';
      c.fillRect(x + 0.12 * k, y + 0.12 * k, ww - 0.24 * k, wh - 0.12 * k);
      c.strokeStyle = '#2a1c12';
      c.lineWidth = Math.max(1, 0.07 * k);
      for (const half of [0, 1]) {
        const hx = x + 0.12 * k + (half * (ww - 0.24 * k)) / 2;
        const hw = (ww - 0.24 * k) / 2;
        c.strokeRect(hx + 0.2 * k, y + 0.4 * k, hw - 0.4 * k, wh * 0.38);
        c.strokeRect(hx + 0.2 * k, y + wh * 0.56, hw - 0.4 * k, wh * 0.34);
      }
      c.fillStyle = '#d4af5a';
      c.fillRect(x + ww / 2 - 0.3 * k, y + wh * 0.52, 0.16 * k, 0.45 * k);
      c.fillRect(x + ww / 2 + 0.14 * k, y + wh * 0.52, 0.16 * k, 0.45 * k);
    } else {
      c.fillStyle = 'rgba(255,255,255,0.09)'; // a roll-down shutter
      for (let s = y + 0.15 * k; s < y + wh; s += 0.22 * k) c.fillRect(x, s, ww, 0.07 * k);
    }
  }
  if (f.name) {
    // the name's board ends under the ledge at 4.4 m, which stands out from the wall and would cover anything painted behind it
    const top = H - 4.35 * k;
    c.fillStyle = '#1c1a18';
    c.fillRect(W * 0.08, top, W * 0.84, 1 * k);
    words(c, f.name, W / 2, top + 0.52 * k, W * 0.8, 0.82 * k, 'bold #px Georgia, serif', '#f3e6c4');
    words(lit, f.name, W / 2, top + 0.52 * k, W * 0.8, 0.82 * k, 'bold #px Georgia, serif', '#fff0c8');
  }
}

/** The easternmost wall of the casino block along a stretch of the Boulevard: the fronts stand on it. */
function eastFace(z0: number, z1: number): number {
  let x = -1e9;
  for (let z = z0 + 0.5; z < z1; z += 1) for (const s of spans(NYNY_OSM['way/115661793'], z)) x = Math.max(x, s[1]);
  return x;
}

export function* buildStreet(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const trims = new Map<string, THREE.MeshStandardMaterial>();
  const trim = (hex: string) => {
    let m = trims.get(hex);
    if (!m) trims.set(hex, (m = solid(b, new THREE.Color(hex).getHex(), 0.8)));
    return m;
  };
  const slate = solid(b, 0x2f3540, 0.7);
  const gold = glowing(b, 0xd9b04a, 0xffc85a, 0.6);
  const cube = (m: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) => b.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), x, y0 + y + h / 2, z);

  // ---- the house fronts ------------------------------------------------------------------------------------------------------
  for (const f of FRONTS) {
    const w = f.z1 - f.z0;
    const x = eastFace(f.z0, f.z1) + 0.5;
    const cz = (f.z0 + f.z1) / 2;
    const px = 14;
    const cv = b.res.canvas(Math.round(w * px), Math.round(f.h * px));
    const ev = b.res.canvas(Math.round(w * px), Math.round(f.h * px));
    paintFront(f, w, f.h, b.rand, cv.getContext('2d')!, ev.getContext('2d')!);
    const tex = [cv, ev].map((canvas) => {
      const t = b.res.texture(new THREE.CanvasTexture(canvas));
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    });
    const m = b.res.material(new THREE.MeshStandardMaterial({ map: tex[0], emissiveMap: tex[1], emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.8 }));
    b.nightGlow(m, 0, 1.1);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, f.h), m);
    face.rotation.y = Math.PI / 2;
    b.add(face, x, y0 + f.h / 2, cz);
    const side = trim(f.wall);
    cube(side, x - 2, 0, f.z0 + 0.15, 3.9, f.h, 0.2);
    cube(side, x - 2, 0, f.z1 - 0.15, 3.9, f.h, 0.2);
    cube(side, x - 3.95, 0, cz, 0.2, f.h, w - 0.1);
    const t = trim(f.trim);
    cube(t, x - 1.8, f.h - 0.2, cz, 4.4, 0.5, w);
    cube(t, x + 0.2, f.h - 1.1, cz, 0.5, 0.45, w);
    cube(t, x + 0.15, 4.4, cz, 0.35, 0.3, w);
    b.collider(x - 4, x + 0.2, f.z0, f.z1, y0, y0 + f.h, true);
    if (f.top === 'gable') {
      const s = new THREE.Shape();
      s.moveTo(-w * 0.32, 0);
      s.lineTo(w * 0.32, 0);
      s.lineTo(0, w * 0.2);
      s.closePath();
      const g = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false }), t);
      g.rotation.y = Math.PI / 2;
      b.add(g, x - 0.4, y0 + f.h + 0.3, cz);
      const clock = new THREE.Mesh(new THREE.CircleGeometry(w * 0.055, 18), trim('#f4efe0'));
      clock.rotation.y = Math.PI / 2;
      b.add(clock, x + 0.24, y0 + f.h + 0.3 + w * 0.065, cz);
    } else if (f.top === 'step') {
      cube(side, x - 0.5, f.h + 0.3, cz, 1, 1.8, w * 0.66);
      cube(side, x - 0.5, f.h + 2.1, cz, 1, 1.5, w * 0.36);
      cube(t, x - 0.45, f.h + 3.6, cz, 1.2, 0.35, w * 0.4);
    } else if (f.top === 'arch') {
      const s = new THREE.Shape();
      s.moveTo(-w * 0.2, 0);
      s.absarc(0, 0, w * 0.2, Math.PI, 0, true);
      s.closePath();
      const g = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false }), side);
      g.rotation.y = Math.PI / 2;
      b.add(g, x - 0.4, y0 + f.h + 0.3, cz);
    } else {
      for (let z = f.z0 + 0.8; z < f.z1 - 0.5; z += 1.3) cube(t, x + 0.15, f.h - 1.75, z, 0.55, 0.6, 0.45);
    }
    // the columns of the white front and the gold figure over the east-corner hall
    if (f.wall === '#e8e4da' || f.name === "HERSHEY'S CHOCOLATE WORLD") {
      for (let i = 0; i <= 6; i++) {
        const z = f.z0 + 1 + ((w - 2) * i) / 6;
        b.add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 9, 10), t), x + 0.7, y0 + 8.9, z);
      }
      cube(t, x + 0.6, 13.4, cz, 1.4, 0.9, w - 0.6);
    }
    if (f.name === "HERSHEY'S CHOCOLATE WORLD") {
      b.add(new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8), gold), x - 0.3, y0 + f.h + 6.4, cz);
      b.add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.4, 3.6, 8), gold), x - 0.3, y0 + f.h + 3.7, cz);
      for (const s of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.8, 4.2), gold);
        wing.rotation.x = s * 0.5;
        b.add(wing, x - 0.3, y0 + f.h + 6, cz + s * 2.4);
      }
    }
    b.building(x - 2, cz, 4, w, '#b99a74');
  }
  yield 'fronts';

  // ---- signs on the fronts -----------------------------------------------------------------------------------------------------
  {
    const pepsi = FRONTS[2];
    const x = eastFace(pepsi.z0, pepsi.z1) + 0.85;
    board(
      b,
      13,
      7.5,
      x,
      y0 + 19.5,
      (pepsi.z0 + pepsi.z1) / 2,
      Math.PI / 2,
      24,
      (c, w, h) => {
        c.clearRect(0, 0, w, h);
        c.lineJoin = 'round';
        c.strokeStyle = '#f4f7ff';
        c.lineWidth = w * 0.035;
        const script = (px: number) => `italic bold ${px}px "Brush Script MT", "Segoe Script", cursive`;
        let size = Math.round(h * 0.56);
        c.font = script(size);
        const wide = c.measureText('Pepsi-Cola').width;
        if (wide > w * 0.86) c.font = script((size = Math.floor((size * w * 0.86) / wide)));
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.strokeText('Pepsi-Cola', w / 2, h * 0.4);
        c.fillStyle = '#d8222c';
        c.fillText('Pepsi-Cola', w / 2, h * 0.4);
        c.fillStyle = '#1d3f8f';
        c.fillRect(w * 0.12, h * 0.72, w * 0.76, h * 0.2);
        words(c, 'BIGGER BOTTLE  BETTER FLAVOR', w / 2, h * 0.82, w * 0.72, h * 0.12, 'bold #px Arial, sans-serif', '#fff');
      },
      0.88,
      true,
    );
    yield 'pepsi';
    const hx = eastFace(1464, 1488) + 1.5;
    board(b, 14, 4.4, hx, y0 + 17.6, 1476, Math.PI / 2, 20, (c, w, h) => {
      c.fillStyle = '#4a2416';
      c.fillRect(0, 0, w, h);
      words(c, "HERSHEY'S", w / 2, h * 0.36, w * 0.9, h * 0.5, 'bold #px Arial Black, sans-serif', '#f2e8da');
      words(c, 'CHOCOLATE WORLD', w / 2, h * 0.76, w * 0.9, h * 0.26, 'bold #px Arial, sans-serif', '#f2c96a');
    });
    // flags on the Irish pub
    const px = eastFace(1420, 1439) + 0.75;
    for (const [dz, kind] of [
      [-3.4, 'us'],
      [3.4, 'ie'],
    ] as const) {
      board(b, 4.6, 6.8, px, y0 + 10.5, 1429.5 + dz, Math.PI / 2, 16, (c, w, h) => {
        if (kind === 'ie') {
          for (const [i, col] of ['#169b62', '#f4f1e6', '#f77f2e'].entries()) {
            c.fillStyle = col;
            c.fillRect((i * w) / 3, 0, w / 3 + 1, h);
          }
          return;
        }
        for (let i = 0; i < 13; i++) {
          c.fillStyle = i % 2 ? '#f2f0ea' : '#b22234';
          c.fillRect((i * w) / 13, 0, w / 13 + 1, h);
        }
        c.fillStyle = '#2c3566';
        c.fillRect((w * 6) / 13, 0, (w * 7) / 13, h * 0.45);
        c.fillStyle = '#fff';
        for (let i = 0; i < 30; i++) c.fillRect((w * 6.4) / 13 + (i % 5) * w * 0.1, h * 0.03 + Math.floor(i / 5) * h * 0.07, 3, 3);
      }, 0.4);
    }
  }

  // ---- the Brooklyn Bridge walk (the map's line: x -62 at its north end to -70 at its south) ------------------------------------
  {
    const at = (z: number) => -62.2 + ((z - 1331.8) / 77.3) * -8.2;
    const stoneTex = canvasTexture(b, 128, 128, (c) => {
      c.fillStyle = '#7b6a55';
      c.fillRect(0, 0, 128, 128);
      for (let row = 0; row < 8; row++) {
        for (let x = (row % 2) * -16; x < 128; x += 32) {
          const k = 0.8 + b.rand() * 0.45;
          c.fillStyle = `rgb(${Math.round(128 * k)},${Math.round(108 * k)},${Math.round(84 * k)})`;
          c.fillRect(x + 1, row * 16 + 1, 30, 14);
        }
      }
    });
    stoneTex.wrapS = stoneTex.wrapT = THREE.RepeatWrapping;
    stoneTex.repeat.set(0.22, 0.22);
    const stone = b.res.material(new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.9, emissive: 0x6a4a24, emissiveIntensity: 0 }));
    b.nightGlow(stone, 0, 0.35);
    const iron = solid(b, 0x22252a, 0.55, 0.6);
    const planks = solid(b, 0x6b5a48, 0.9);
    const bulb = glowing(b, 0xd8cdb4, 0xffd99a, 2);
    const wire = new Pile();
    const bulbs = new Pile();
    const piers = [1347, 1394];
    const half = 5.6;
    const top = 19;
    for (const z of piers) {
      const x = at(z);
      // two pointed arches to walk through, cut from one stone wall
      const s = new THREE.Shape();
      s.moveTo(-half, 0);
      for (const cx of [-2.45, 2.45]) {
        s.lineTo(cx - 1.75, 0);
        s.lineTo(cx - 1.75, 9);
        s.quadraticCurveTo(cx - 1.75, 12.2, cx, 13.6);
        s.quadraticCurveTo(cx + 1.75, 12.2, cx + 1.75, 9);
        s.lineTo(cx + 1.75, 0);
      }
      s.lineTo(half, 0);
      s.lineTo(half, top);
      s.lineTo(-half, top);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: 2.2, bevelEnabled: false, curveSegments: 8 });
      g.translate(0, 0, -1.1);
      b.add(new THREE.Mesh(g, stone), x, y0, z);
      for (const cx of [-half, 0, half]) {
        b.add(new THREE.Mesh(new THREE.BoxGeometry(cx ? 1.3 : 1.2, top + 0.6, 2.8), stone), x + cx, y0 + (top + 0.6) / 2, z);
        b.add(new THREE.Mesh(new THREE.BoxGeometry(cx ? 1.8 : 1.5, 0.6, 3.2), stone), x + cx, y0 + top + 0.9, z);
        const w = 1.2;
        b.collider(x + cx - w / 2, x + cx + w / 2, z - 1.4, z + 1.4, y0, y0 + top, true);
      }
      for (const [face, ry] of [
        [1.45, 0],
        [-1.45, Math.PI],
      ] as const) {
        for (const cx of [-2.8, 2.8]) {
          board(b, 4.4, 3, x + cx, y0 + 16.3, z + face, ry, 30, (c, w, h) => {
            c.fillStyle = cx < 0 ? '#1d1430' : '#14120f';
            c.fillRect(0, 0, w, h);
            c.strokeStyle = '#c9a25a';
            c.lineWidth = 4;
            c.strokeRect(4, 4, w - 8, h - 8);
            words(c, cx < 0 ? 'MAD APPLE' : 'NINE FINE', w / 2, h * 0.42, w * 0.86, h * 0.32, 'bold #px Georgia, serif', '#f6e7bd');
            words(c, cx < 0 ? 'CIRQUE DU SOLEIL' : 'IRISHMEN', w / 2, h * 0.72, w * 0.86, h * 0.16, '#px Georgia, serif', '#d9d2ff');
          });
          yield 'pier sign';
        }
      }
    }
    // the deck, its iron rails, the cables and their hangers
    const sag = (z: number): number => {
      const [a, c] = piers;
      if (z < a) return THREE.MathUtils.lerp(1.2, top + 0.9, ((z - 1332) / (a - 1332)) ** 2);
      if (z > c) return THREE.MathUtils.lerp(1.2, top + 0.9, ((1409 - z) / (1409 - c)) ** 2);
      const t = (z - a) / (c - a);
      return 2.2 + (top + 0.9 - 2.2) * (2 * t - 1) ** 2;
    };
    const step = 2.2;
    for (let z = 1332; z < 1409 - 0.5; z += step) {
      const z2 = Math.min(1409, z + step);
      const zm = (z + z2) / 2;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.12, z2 - z + 0.06), planks);
      b.add(deck, at(zm), y0 + 0.07, zm);
      for (const side of [-5.6, 5.6]) {
        const a = new THREE.Vector3(at(z) + side, y0 + sag(z), z);
        const c = new THREE.Vector3(at(z2) + side, y0 + sag(z2), z2);
        wire.bar(a, c, 0.11);
        wire.bar(new THREE.Vector3(a.x, y0 + 1.1, z), new THREE.Vector3(c.x, y0 + 1.1, z2), 0.06);
        for (let i = 0; i < 4; i++) {
          const t = i / 4;
          const q = a.clone().lerp(c, t);
          bulbs.add(new THREE.SphereGeometry(0.14, 5, 4), q.x, q.y + 0.14, q.z);
          wire.bar(new THREE.Vector3(q.x, y0 + 0.1, q.z), new THREE.Vector3(q.x, y0 + 1.1, q.z), 0.035, 4);
        }
        if (piers.every((p) => Math.abs(p - z) > 1.6)) wire.bar(new THREE.Vector3(a.x, y0 + 0.1, z), a, 0.04, 4);
      }
    }
    wire.mesh(b, iron);
    bulbs.mesh(b, bulb);
    for (const z of [1360, 1378]) b.light(0xffd59a, 18, 22, at(z), y0 + 5, z, 0);

    // the harbour between the walk and the road: water and black rock
    const water = solid(b, 0x1d4a5e, 0.15, 0.4);
    const rock = solid(b, 0x3b3f44, 0.95);
    for (let z = 1334; z < 1408; z += 6) {
      b.add(new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.08, 6.02), water), at(z + 3) + 8.2, y0 + 0.06, z + 3);
      for (let i = 0; i < 3; i++) {
        const s = 0.35 + b.rand() * 0.7;
        const r = new THREE.Mesh(new THREE.DodecahedronGeometry(s), rock);
        r.rotation.set(b.rand() * 3, b.rand() * 3, 0);
        b.add(r, at(z + 3) + 8.2 + (b.rand() - 0.5) * 3.4, y0 + s * 0.4, z + b.rand() * 6);
      }
    }
  }
  yield 'bridge';

  // ---- the roadside marquee (222 ft / 68 m), north-east corner, read by traffic both ways --------------------------------------
  {
    const x = -62;
    const z = 1300;
    const bronze = solid(b, 0x3b332a, 0.45, 0.6);
    const neonGreen = glowing(b, 0x1f6b3a, 0x52ff8a, 1.6);
    const ray = glowing(b, 0xc9a24a, 0xffcf4a, 0.95, 0.1);
    for (const dx of [-7.5, 7.5]) {
      cube(bronze, x + dx, 0, z, 3.2, 40, 2.4);
      b.collider(x + dx - 1.6, x + dx + 1.6, z - 1.2, z + 1.2, y0, y0 + 40, true);
    }
    cube(bronze, x, 8, z, 18.6, 3, 1.4);
    cube(bronze, x, 14, z, 17, 26, 1.1);
    cube(bronze, x, 40, z, 19, 17, 1.6);
    cube(bronze, x - 5, 57, z, 3.4, 4, 1.4);
    cube(bronze, x - 5, 61, z, 2.2, 3.4, 1.2);
    b.add(new THREE.Mesh(new THREE.ConeGeometry(0.7, 4, 6), bronze), x - 5, y0 + 66.4, z);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.9, 24, 1, false, -Math.PI / 2, Math.PI), ray);
    disc.rotation.x = -Math.PI / 2;
    b.add(disc, x + 2.5, y0 + 57, z);
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.42, 3.2, 4), ray);
      spike.rotation.z = a - Math.PI / 2;
      b.add(spike, x + 2.5 + Math.cos(a) * 5, y0 + 57 + Math.sin(a) * 5, z);
    }
    // two screens, one over the other (the hotel's Cirque show closed in September 2026, so it is not on them)
    const upper = led(b, {
      w: 15.4, h: 11.4, px: 26, hold: 7,
      pages: [
        show({ bg: ['#0f3f8a', '#06122c'], art: 'coaster', ink: '#ff5a3c', head: ['THE BIG APPLE', 'COASTER'], move: 'flow', change: 'push' }),
        show({ bg: ['#5a2c14', '#1c0c05'], art: 'bloom', ink: '#ffcf8a', head: ["HERSHEY'S", 'CHOCOLATE WORLD'], color: '#fff0dc', move: 'sparkle', change: 'iris' }),
        show({ bg: ['#0f5a34', '#04180e'], art: 'guitar', ink: '#ffd23c', head: ['NINE FINE', 'IRISHMEN'], sub: 'LIVE MUSIC NIGHTLY', font: SERIF, move: 'rays', change: 'doors' }),
      ],
    });
    const lower = led(b, {
      w: 15.4, h: 10, px: 26, hold: 6,
      pages: [
        show({ bg: ['#7c1030', '#240410'], art: 'cocktail', head: ['THE BAR AT', 'TIMES SQUARE'], sub: 'DUELING PIANOS', move: 'bars', change: 'blinds' }),
        show({ bg: ['#123a7a', '#050f24'], art: 'crown', ink: '#7fe0c0', head: ['NEW YORK-', 'NEW YORK'], sub: 'LAS VEGAS', font: SERIF, move: 'drift', change: 'wipe' }),
      ],
    });
    for (const [dz, ry] of [
      [0.85, 0],
      [-0.85, Math.PI],
    ] as const) {
      board(
        b,
        18,
        14,
        x,
        y0 + 49,
        z + dz,
        ry,
        26,
        (c, w, h) => {
          c.fillStyle = '#17130f';
          c.fillRect(0, 0, w, h);
          for (const [line, y] of [
            ['NEW YORK', 0.29],
            ['NEW YORK', 0.71],
          ] as const)
            words(c, line, w / 2, h * y, w * 0.9, h * 0.36, 'bold #px "Times New Roman", serif', '#fbf6e6');
          c.fillStyle = '#ffd36a';
          for (let i = 0; i < w; i += 16) {
            c.fillRect(i + 5, 6, 6, 6);
            c.fillRect(i + 5, h - 12, 6, 6);
            c.fillRect(i + 5, h / 2 - 3, 6, 6);
          }
        },
        0.9,
      );
      yield 'marquee name';
      // the panels hang in front of the two legs (1.2 m each side of the middle), or the legs cover their ends
      const front = z + Math.sign(dz) * 1.27;
      upper.face(x, y0 + 32.6, front, ry);
      lower.face(x, y0 + 20.4, front, ry);
      board(b, 18.2, 2.7, x, y0 + 9.5, z + Math.sign(dz) * 1.29, ry, 20, (c, w, h) => {
        c.fillStyle = '#0c0a08';
        c.fillRect(0, 0, w, h);
        words(c, "HERSHEY'S CHOCOLATE WORLD  *  NINE FINE IRISHMEN", w / 2, h / 2, w * 0.96, h * 0.62, 'bold #px "Courier New", monospace', '#ffa21f');
      }, 0.88);
      yield 'marquee ticker';
    }
    // the tall green sign on the corner block beside it
    cube(bronze, -77.9, 13, 1310, 1.6, 22.4, 3.8);
    board(b, 3.4, 22, -77.05, y0 + 24.2, 1310, Math.PI / 2, 18, (c, w, h) => {
      c.fillStyle = '#10140f';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#4bff86';
      c.lineWidth = 5;
      c.strokeRect(3, 3, w - 6, h - 6);
      c.save();
      c.translate(w / 2, h / 2);
      c.rotate(-Math.PI / 2);
      words(c, 'SHAKE SHACK', 0, 0, h * 0.86, w * 0.62, 'bold #px Arial, sans-serif', '#f4fff6');
      c.restore();
    }, 0.88);
    cube(neonGreen, -77.9, 35.4, 1310, 1.8, 0.5, 4);
    b.building(x, z, 18, 3, '#e0b85a', 'New York-New York');
  }
  yield 'marquee';

  // ---- beside the statue: the columned war monument, and the brick immigration hall behind it -----------------------------------
  {
    const white = glowing(b, 0xd8d4c8, 0xfff2d8, 0.45);
    const dome = solid(b, 0xc9c6bb, 0.6, 0.2);
    {
      const x = -133.5; // clear of the footbridge, its lift and its escalator
      const z = 1529; // clear of Tropicana
      for (const [r, y, h] of [
        [7.2, 0, 2.2],
        [6.2, 2.2, 6],
        [6.6, 8.2, 0.8],
      ] as const)
        b.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), white), x, y0 + y + h / 2, z);
      b.add(new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 8, 20), white), x, y0 + 13, z);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        b.add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 8, 8), white), x + Math.sin(a) * 5.4, y0 + 13, z + Math.cos(a) * 5.4);
      }
      for (const [r0, r1, y, h] of [
        [6.2, 6.2, 17, 1.2],
        [4.4, 4.4, 18.2, 2.4],
        [3.2, 4.2, 20.6, 1.6],
        [2.2, 3, 22.2, 1.6],
        [0.4, 2, 23.8, 2.4],
      ] as const)
        b.add(new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 24), dome), x, y0 + y + h / 2, z);
      b.add(new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.6, 8), gold), x, y0 + 27.5, z);
      b.collider(x - 6.4, x + 6.4, z - 6.4, z + 6.4, y0, y0 + 9, true);
    }
    // the hall runs along the block's slanted corner, facing south-east
    const a: Pt = [-74, 1490.5];
    const c: Pt = [-98, 1514];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const nx = (c[1] - a[1]) / len;
    const nz = -(c[0] - a[0]) / len;
    const yaw = Math.atan2(nx, nz);
    const mx = (a[0] + c[0]) / 2 + nx * 1.2;
    const mz = (a[1] + c[1]) / 2 + nz * 1.2;
    const hall = (m: THREE.Material, along: number, y: number, out: number, w: number, h: number, d: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      mesh.rotation.y = yaw;
      b.add(mesh, mx + Math.cos(yaw) * along + nx * out, y0 + y + h / 2, mz - Math.sin(yaw) * along + nz * out);
      return mesh;
    };
    const face = board(b, len, 17, mx + nx * 1.05, y0 + 8.5, mz + nz * 1.05, yaw, 14, (g, w, h) => {
      const k = w / len;
      g.fillStyle = '#8d4a34';
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(0,0,0,0.14)';
      for (let y = 0; y < h; y += 0.32 * k) g.fillRect(0, y, w, 1);
      g.fillStyle = '#e8e0cc';
      for (let y = h - 5 * k; y < h; y += 1 * k) g.fillRect(0, y, w, 0.5 * k);
      g.fillRect(0, 0.6 * k, w, 0.7 * k);
      g.fillRect(0, 7 * k, w, 0.5 * k);
      const n = 7;
      for (let i = 0; i < n; i++) {
        const cx = ((i + 0.5) * w) / n;
        const r = (w / n) * 0.3;
        for (const [top, bottom] of [
          [2.6, 6.2],
          [9, 17],
        ] as const) {
          g.fillStyle = '#e8e0cc';
          g.beginPath();
          g.arc(cx, top * k + r, r + 0.35 * k, Math.PI, 0);
          g.rect(cx - r - 0.35 * k, top * k + r, (r + 0.35 * k) * 2, (bottom - top) * k - r);
          g.fill();
          g.fillStyle = top > 8 ? '#3d2a1c' : '#272d38';
          g.beginPath();
          g.arc(cx, top * k + r, r, Math.PI, 0);
          g.rect(cx - r, top * k + r, r * 2, (bottom - top) * k - r);
          g.fill();
          g.fillStyle = '#b9a57a';
          g.fillRect(cx - 1, top * k, 2, (bottom - top) * k);
        }
      }
    }, 0.35);
    face.position.y = y0 + 8.5;
    const brick = solid(b, 0x8d4a34, 0.85);
    const cream = solid(b, 0xe8e0cc, 0.8);
    const copper = solid(b, 0x3f7d6e, 0.6, 0.3);
    hall(cream, 0, 17, -0.5, len + 0.6, 0.8, 4);
    hall(slate, 0, 17.8, -0.8, len - 8, 2.6, 2.4);
    for (const s of [-1, 1]) {
      const at = s * (len / 2 - 2.6);
      hall(brick, at, 0, 0.5, 4.6, 23, 3);
      hall(cream, at, 23, 0.5, 5.2, 0.8, 3.6);
      const px = mx + Math.cos(yaw) * at + nx * 0.5;
      const pz = mz - Math.sin(yaw) * at + nz * 0.5;
      b.add(new THREE.Mesh(new THREE.SphereGeometry(2.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), copper), px, y0 + 23.8, pz);
      b.add(new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.2, 6), copper), px, y0 + 26.6, pz);
    }
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const x = a[0] + (c[0] - a[0]) * t + nx * 1.5;
      const z = a[1] + (c[1] - a[1]) * t + nz * 1.5;
      b.collider(x - 2, x + 2, z - 2, z + 2, y0, y0 + 16, true);
    }
  }

  // ---- the corner's paving, under the statue and along the walk ------------------------------------------------------------------
  {
    const paving = solid(b, 0x8b8178, 0.92);
    for (const r of [rect(-68, 1417, 20, 172), rect(-95, 1524, 70, 42)]) roof(b, r, y0 + 0.035, paving);
  }

  // ---- the Tropicana face of the casino block ---------------------------------------------------------------------------------
  {
    board(b, 20, 4, -180, y0 + 11.5, 1516.3, 0, 20, (c, w, h) => {
      c.fillStyle = '#221a12';
      c.fillRect(0, 0, w, h);
      words(c, 'NEW YORK-NEW YORK', w / 2, h / 2, w * 0.92, h * 0.6, 'bold #px "Times New Roman", serif', '#f6e3ac');
    });
  }
}

/** The garage's own sign faces west, toward the freeway. */
export function garageSign(b: DistrictBuilder, y0: number): void {
  board(b, 26, 14, -390.6, y0 + 13, 1430, -Math.PI / 2, 10, (c, w, h) => {
    c.fillStyle = '#101512';
    c.fillRect(0, 0, w, h);
    words(c, 'NEW YORK', w / 2, h * 0.34, w * 0.9, h * 0.3, 'bold #px "Times New Roman", serif', '#fbf6e6');
    words(c, 'NEW YORK', w / 2, h * 0.68, w * 0.9, h * 0.3, 'bold #px "Times New Roman", serif', '#fbf6e6');
  });
}
