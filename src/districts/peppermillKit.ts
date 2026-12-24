// What the Peppermill is made of, from photographs of the real one: the booths in royal blue, seafoam and violet, the flamingo lamps, the blossom trees, the
// ceiling of mirror strips, and the pink and blue tubes along every edge. The rooms are insidePeppermill.district.ts.
import * as THREE from 'three';
import { basic, mat } from '../world/props';
import type { Merger } from '../world/southKit';

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
type P = readonly [number, number];

/** The same numbers every time: a picture must not differ from one visit to the next. */
export function dice(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

export function picture(w: number, h: number, draw: Draw, repeat = true): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// ---------------------------------------------------------------- the pictures

/** Strips of mirror a finger wide, each at its own tilt, so that the tubes and the lamps break up in it. */
const mirrorStrips: Draw = (g, w, h) => {
  const R = dice(77);
  g.fillStyle = '#0a0a18';
  g.fillRect(0, 0, w, h);
  const seen = ['#141430', '#1b1c4a', '#0f1024', '#241a4e', '#101a3c', '#2b1c5c'];
  const hot = ['#5a2cc8', '#c02cc0', '#2c4ae0', '#3a6cf0', '#e04cc8', '#8a90c8'];
  for (let y = 0; y < h; y += 6)
    for (let x = 0; x < w; ) {
      const len = 14 + R() * 60;
      const near = Math.sin(y * 0.031 + Math.sin(x * 0.02) * 1.6) + Math.sin(x * 0.024 + 2);
      g.fillStyle = R() < 0.1 + Math.max(0, near) * 0.16 ? hot[Math.floor(R() * hot.length)] : seen[Math.floor(R() * seen.length)];
      g.globalAlpha = 0.55 + R() * 0.45;
      g.fillRect(x, y, len, 5);
      x += len;
    }
  g.globalAlpha = 1;
};

/** The carpet: blue-green on near black, with long raised waves. */
const waves: Draw = (g, w, h) => {
  const R = dice(9);
  g.fillStyle = '#0c1a34';
  g.fillRect(0, 0, w, h);
  const tones = ['#10294a', '#0f3646', '#152a5c', '#0a2030', '#1a3a5e', '#123c40'];
  for (let i = 0; i < 90; i++) {
    g.globalAlpha = 0.35;
    g.fillStyle = tones[i % tones.length];
    const [x, y] = [Math.floor(R() * 8) * 64, Math.floor(R() * 8) * 64];
    g.fillRect(x, y, 64, 64);
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 9; i++) {
    const y0 = (i * h) / 9 + 12;
    for (const [dy, color, wide] of [[3, '#050a18', 5], [0, '#2c5a86', 2.4]] as const) {
      g.strokeStyle = color;
      g.lineWidth = wide;
      for (const up of [-h, 0, h]) {
        g.beginPath();
        for (let x = 0; x <= w; x += 8) g.lineTo(x, up + y0 + dy + Math.sin((x / w) * Math.PI * 2 + i * 1.7) * 17 + Math.sin((x / w) * Math.PI * 4 + i) * 7);
        g.stroke();
      }
    }
  }
};

/** A lamp of colored glass: blue at the top, teal below, reeds, and flamingos stepping through them. The bulb shows white behind it. */
const flamingoGlass: Draw = (g, w, h) => {
  const down = g.createLinearGradient(0, 0, 0, h);
  down.addColorStop(0, '#0a22b8');
  down.addColorStop(0.34, '#1240e0');
  down.addColorStop(0.55, '#1f8ae0');
  down.addColorStop(0.8, '#18a8a4');
  down.addColorStop(1, '#0c6a86');
  g.fillStyle = down;
  g.fillRect(0, 0, w, h);
  const side = w / 4;
  for (let i = 0; i < 4; i++) {
    const x = (i + 0.5) * side;
    const bulb = g.createRadialGradient(x, h * 0.6, 4, x, h * 0.6, side * 0.42);
    bulb.addColorStop(0, 'rgba(255,255,246,1)');
    bulb.addColorStop(0.45, 'rgba(226,248,232,0.85)');
    bulb.addColorStop(1, 'rgba(120,220,220,0)');
    g.fillStyle = bulb;
    g.fillRect(x - side / 2, 0, side, h);
    // reeds
    g.lineCap = 'round';
    for (const [dx, lean, color] of [[-0.12, 0.1, '#7ab83a'], [-0.02, -0.12, '#a8c83c'], [0.1, 0.16, '#4a9a4a'], [0.36, -0.14, '#6ab04a']] as const) {
      g.strokeStyle = color;
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(x + dx * side, h);
      g.quadraticCurveTo(x + dx * side, h * 0.62, x + (dx + lean) * side, h * 0.36);
      g.stroke();
    }
    // a flamingo: one leg, a body, the neck's long bend
    const f = x + side * 0.34;
    const s = i % 2 ? -1 : 1;
    g.strokeStyle = '#f08a6a';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(f, h * 0.98);
    g.lineTo(f, h * 0.66);
    g.stroke();
    g.fillStyle = '#ff7a5a';
    g.beginPath();
    g.ellipse(f - s * 4, h * 0.6, 19, 11, -0.35 * s, 0, 7);
    g.fill();
    g.strokeStyle = '#ff9a7a';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(f + s * 10, h * 0.56);
    g.bezierCurveTo(f + s * 26, h * 0.46, f - s * 4, h * 0.36, f + s * 14, h * 0.3);
    g.stroke();
    g.fillStyle = '#2a1a1a';
    g.fillRect(f + s * 14 - 2, h * 0.29, 7, 5);
  }
  // the lead between the panes
  g.strokeStyle = 'rgba(8,10,30,0.72)';
  g.lineWidth = 2;
  for (const y of [0.08, 0.17, 0.26, 0.36]) {
    g.beginPath();
    g.moveTo(0, h * y);
    g.lineTo(w, h * y);
    g.stroke();
  }
  for (let i = 0; i < 32; i++) {
    g.beginPath();
    g.moveTo((i * w) / 32, 0);
    g.lineTo((i * w) / 32, h * 0.36);
    if (i % 2) g.quadraticCurveTo((i * w) / 32 + 14, h * 0.7, (i * w) / 32 - 6, h);
    g.stroke();
  }
};

/** A spray of blossom on its twigs. `hang`: wisteria, in long bunches. */
const blossom = (hang: boolean): Draw => (g, w, h) => {
  const R = dice(hang ? 31 : 13);
  g.clearRect(0, 0, w, h);
  const petal = hang ? ['#d8a8e8', '#b880d8', '#f0c8f0', '#9a68c8'] : ['#ffffff', '#f6e2ee', '#e8c4dc', '#fff4f8', '#d8a8cc'];
  const leaf = ['#4a7a3a', '#6a9a4a', '#35602c'];
  const flower = (x: number, y: number, r: number) => {
    g.fillStyle = petal[Math.floor(R() * petal.length)];
    for (let k = 0; k < 5; k++) {
      const a = k * 1.2566 + R();
      g.beginPath();
      g.ellipse(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.62, r * 0.42, a, 0, 7);
      g.fill();
    }
    g.fillStyle = hang ? '#fff0c0' : '#c86a9a';
    g.fillRect(x - 1, y - 1, 2.4, 2.4);
  };
  const leaves = (n: number, x0: number, y0: number, sx: number, sy: number) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = leaf[Math.floor(R() * 3)];
      g.beginPath();
      g.ellipse(x0 + (R() - 0.5) * sx, y0 + (R() - 0.5) * sy, 10, 4, R() * 6, 0, 7);
      g.fill();
    }
  };
  if (hang) {
    leaves(46, w / 2, h * 0.16, w * 0.94, h * 0.26);
    for (let i = 0; i < 7; i++) {
      const [x, long] = [((i + 0.5) * w) / 7, h * (0.5 + R() * 0.36)];
      for (let y = h * 0.14; y < h * 0.14 + long; y += 6) flower(x + (R() - 0.5) * 22 * (1 - (y - h * 0.14) / long), y, 7);
    }
  } else {
    leaves(26, w / 2, h / 2, w * 0.86, h * 0.86);
    for (let i = 0; i < 95; i++) {
      const [a, r] = [R() * 6.283, Math.sqrt(R()) * w * 0.44];
      flower(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r * 0.94, 9 + R() * 4);
    }
  }
};

/** Leaves, grasses and bright flowers for the planters behind the booths. */
const greens: Draw = (g, w, h) => {
  const R = dice(5);
  g.clearRect(0, 0, w, h);
  g.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    g.strokeStyle = ['#3f7a34', '#5a9a3e', '#2c5a2c', '#7ab04a'][i % 4];
    g.lineWidth = 3 + R() * 4;
    const x = w * (0.06 + R() * 0.88);
    g.beginPath();
    g.moveTo(x, h);
    g.quadraticCurveTo(x, h * 0.6, x + (R() - 0.5) * 80, h * (0.16 + R() * 0.5));
    g.stroke();
  }
  for (let i = 0; i < 24; i++) {
    g.fillStyle = ['#ff6a2a', '#ffb02a', '#ff4a5a', '#ffffff', '#ff8ab0'][i % 5];
    const [x, y] = [w * (0.08 + R() * 0.84), h * (0.2 + R() * 0.45)];
    for (let k = 0; k < 6; k++) {
      g.beginPath();
      g.ellipse(x + Math.cos(k) * 7, y + Math.sin(k) * 7, 7, 4, k, 0, 7);
      g.fill();
    }
  }
};

/** Velvet sewn in upright channels: one channel a tile. */
const channel: Draw = (g, w, h) => {
  const across = g.createLinearGradient(0, 0, w, 0);
  for (const [at, tone] of [[0, '#5a5560'], [0.12, '#b8b4be'], [0.5, '#ffffff'], [0.88, '#b8b4be'], [1, '#5a5560']] as const) across.addColorStop(at, tone);
  g.fillStyle = across;
  g.fillRect(0, 0, w, h);
};

const granite: Draw = (g, w, h) => {
  const R = dice(3);
  g.fillStyle = '#24242c';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1500; i++) {
    g.fillStyle = ['#3a3a46', '#16161c', '#50505e', '#2e3444'][i % 4];
    g.fillRect(R() * w, R() * h, 2, 2);
  }
};

const marble: Draw = (g, w, h) => {
  const R = dice(21);
  g.fillStyle = '#8a6a62';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) {
    g.strokeStyle = ['#c8b0a4', '#6a4a46', '#a88478', '#e0d0c6'][i % 4];
    g.globalAlpha = 0.5;
    g.lineWidth = 1 + R() * 4;
    let [x, y] = [R() * w, R() * h];
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 6; k++) g.lineTo((x += (R() - 0.3) * 44), (y += (R() - 0.5) * 36));
    g.stroke();
  }
  g.globalAlpha = 1;
};

/** White slats with the street between them. */
const slats: Draw = (g, w, h) => {
  g.clearRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) {
    g.fillStyle = '#d8dae4';
    g.fillRect(0, y, w, 7);
    g.fillStyle = '#8c90a4';
    g.fillRect(0, y + 7, w, 2);
  }
};

export interface Look {
  ceiling: THREE.Material;
  carpet: THREE.CanvasTexture;
  lamp: THREE.Material;
  blossom: THREE.Material;
  wisteria: THREE.Material;
  greens: THREE.Material;
  violet: THREE.Material;
  plush: THREE.Material;
  granite: THREE.Material;
  marble: THREE.Material;
  blinds: THREE.Material;
}

/** All the pictures, drawn once a visit. */
export function look(): Look {
  const cards = (d: Draw, glow: number) => {
    const map = picture(256, 256, d, false);
    return new THREE.MeshStandardMaterial({ map, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1, emissive: glow, emissiveMap: map });
  };
  const ceiling = picture(512, 512, mirrorStrips);
  ceiling.repeat.set(0.32, 0.32); // its uv is metres
  const sewn = picture(32, 8, channel);
  const stone = (d: Draw, rough: number, repeat: number) => {
    const map = picture(256, 256, d);
    map.repeat.set(repeat, repeat);
    return new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: 0.1 });
  };
  return {
    ceiling: new THREE.MeshBasicMaterial({ map: ceiling }),
    carpet: picture(512, 512, waves),
    lamp: new THREE.MeshBasicMaterial({ map: picture(1024, 160, flamingoGlass), side: THREE.DoubleSide }),
    blossom: cards(blossom(false), 0x5a3a62),
    wisteria: cards(blossom(true), 0x7a3052),
    greens: cards(greens, 0x3a3a30),
    violet: new THREE.MeshStandardMaterial({ map: sewn, color: 0x8a5ad8, roughness: 0.75, emissive: 0x1c0c38 }),
    plush: new THREE.MeshStandardMaterial({ map: sewn, color: 0xa88292, roughness: 0.62, emissive: 0x260a14 }),
    granite: stone(granite, 0.18, 1),
    marble: stone(marble, 0.25, 1),
    blinds: new THREE.MeshBasicMaterial({ map: picture(16, 128, slats), color: 0x9aa2c4, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
  };
}

// ---------------------------------------------------------------- the shapes

export const BLUE = () => mat(0x1c32b0, 0.75, 0, { emissive: 0x060c34 });
const TEAL = () => mat(0x189a94, 0.75, 0, { emissive: 0x04282a });
const VINYL = () => mat(0x15151c, 0.35, 0.1);
export const CHROME = () => mat(0xc8ccd6, 0.18, 0.95);
export const BLACK = () => mat(0x0c0c12, 0.3, 0.2);
export const PINK = () => basic(0xff2ab8);
export const TUBE_BLUE = () => basic(0x3a48ff);
export const RED = () => basic(0xff2a3c);

/**
 * A band round (x, z), drawn from its profile of [radius, height]: going up faces out, going down faces in, going inward faces up. `mid` is where the middle of
 * the arc looks from the center (0 is south), `half` how far it reaches either side. `sewn`: metres to a channel of velvet.
 */
export function band(m: Merger, mt: THREE.Material, x: number, z: number, profile: readonly P[], mid: number, half: number, seg: number, sewn = 0): void {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg, mid - half, half * 2);
  if (sewn) {
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const n = Math.max(1, Math.round((profile[0][0] * half * 2) / sewn));
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * n);
  }
  m.at(mt, g, x, 0, z);
}

/** The flat ends of a band. */
function ends(m: Merger, mt: THREE.Material, x: number, z: number, outline: readonly P[], mid: number, half: number): void {
  for (const s of [-1, 1]) {
    const shape = new THREE.Shape(outline.map(([r, y]) => new THREE.Vector2(r, y)));
    const g = new THREE.ShapeGeometry(shape);
    if (s < 0) {
      // turned over, so that it is seen from outside
      const at = g.index!;
      for (let i = 0; i < at.count; i += 3) {
        const k = at.getX(i);
        at.setX(i, at.getX(i + 1));
        at.setX(i + 1, k);
      }
      g.computeVertexNormals();
    }
    // the shape's x runs out from the center along the arc's end
    m.at(mt, g.rotateY(mid + s * half - Math.PI / 2), x, 0, z);
  }
}

/** Where a booth's guests sit: their angle from the way it opens. */
export const BOOTH_SEATS = [Math.PI * 0.5, Math.PI, Math.PI * 1.5] as const;
export const BOOTH_R = 0.82;

/** The round booth of the dining room, 8 ft 8 in across, open towards `open` (0 is south, a quarter turn is east), with its table. `plush`: the lounge's, lower and in one cloth. */
export function booth(m: Merger, k: Look, x: number, z: number, open: number, plush = false): void {
  const [mid, half] = [open + Math.PI, Math.PI * 0.72];
  const seg = 16;
  const top = plush ? 0.92 : 1.16;
  const at = (mt: THREE.Material, profile: readonly P[], sewn = 0) => band(m, mt, x, z, profile, mid, half, seg, sewn);
  at(BLACK(), [[1.29, 0], [1.29, 0.14]]);
  at(RED(), [[1.3, 0.1], [1.31, 0.12], [1.3, 0.14]]);
  if (plush) {
    at(k.plush, [[1.3, 0.14], [1.33, 0.8]], 0.3);
    at(k.plush, [[1.33, 0.8], [1.3, 0.9], [1.2, top], [1.09, 0.88], [1.06, 0.78], [1.1, 0.44]], 0.3);
    at(k.plush, [[1.1, 0.44], [0.62, 0.46], [0.58, 0.4], [0.58, 0.08]], 0.6);
  } else {
    at(k.violet, [[1.31, 0.14], [1.31, 0.82]], 0.27);
    at(TEAL(), [[1.31, 0.82], [1.35, 0.9], [1.32, 0.98]]);
    at(BLUE(), [[1.32, 0.98], [1.36, 1.05], [1.32, 1.13], [1.22, top], [1.12, 1.13], [1.08, 1.05], [1.11, 0.98]]);
    at(TEAL(), [[1.11, 0.98], [1.07, 0.9], [1.1, 0.82]]);
    at(k.violet, [[1.1, 0.82], [1.13, 0.46]], 0.27);
    at(VINYL(), [[1.13, 0.46], [0.63, 0.48], [0.58, 0.43], [0.58, 0.08]]);
  }
  ends(m, plush ? k.plush : BLUE(), x, z, [[1.1, 0.46], [1.31, 0.14], [1.31, 0.98], [1.22, top - 0.02], [1.11, 0.98]], mid, half);
  ends(m, VINYL(), x, z, [[0.58, 0.08], [1.31, 0.08], [1.31, 0.14], [1.13, 0.47], [0.6, 0.47]], mid, half);
  // the table: long, its corners round, one end out of the booth
  const [c, s] = [Math.sin(open), Math.cos(open)];
  const [tx, tz] = [x + c * 0.18, z + s * 0.18];
  const r = 0.36;
  const [w, d] = plush ? [0.3, 0.3] : [0.42, 0.62];
  const o = new THREE.Shape();
  o.absarc(w - r + 0.04, d - r, r, 0, Math.PI / 2, false);
  o.absarc(-w + r - 0.04, d - r, r, Math.PI / 2, Math.PI, false);
  o.absarc(-w + r - 0.04, -d + r, r, Math.PI, Math.PI * 1.5, false);
  o.absarc(w - r + 0.04, -d + r, r, Math.PI * 1.5, Math.PI * 2, false);
  const high = plush ? 0.52 : 0.74;
  const slab = new THREE.ExtrudeGeometry(o, { depth: 0.045, bevelEnabled: false, curveSegments: 5 });
  slab.rotateX(-Math.PI / 2);
  m.at(plush ? k.marble : k.granite, slab, tx, high, tz, open);
  m.at(CHROME(), new THREE.CylinderGeometry(0.035, 0.035, high, 8), tx, high / 2, tz);
  m.at(BLACK(), new THREE.CylinderGeometry(0.2, 0.22, 0.03, 14), tx, 0.045, tz);
}

/** What stands on every table: two black pepper mills, ketchup, hot sauce, and the sugar in every color. */
export function condiments(m: Merger, x: number, y: number, z: number): void {
  for (const dx of [-0.07, 0.02]) {
    m.at(BLACK(), new THREE.CylinderGeometry(0.024, 0.032, 0.17, 7), x + dx, y + 0.085, z);
    m.at(BLACK(), new THREE.SphereGeometry(0.026, 7, 5), x + dx, y + 0.19, z);
  }
  m.at(mat(0xc8181c, 0.3), new THREE.CylinderGeometry(0.02, 0.034, 0.17, 7), x + 0.11, y + 0.085, z + 0.04);
  m.at(mat(0xe8702a, 0.3), new THREE.CylinderGeometry(0.013, 0.024, 0.14, 6), x + 0.05, y + 0.07, z + 0.09);
  m.at(basic(0xe07ac8), new THREE.CylinderGeometry(0.03, 0.03, 0.1, 8), x - 0.05, y + 0.05, z + 0.09);
}

/** The lamp over a table, on its chain. */
export function lamp(m: Merger, k: Look, x: number, y: number, z: number, ceiling: number, turn = 0): void {
  // uv runs from the crown down
  const profile = [[0.05, 0.3], [0.16, 0.285], [0.27, 0.24], [0.35, 0.16], [0.395, 0.07], [0.4, 0]].map(([r, h]) => new THREE.Vector2(r, h));
  const g = new THREE.LatheGeometry(profile, 18);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  m.at(k.lamp, g, x, y, z, turn);
  m.at(BLACK(), new THREE.CylinderGeometry(0.03, 0.06, 0.05, 8), x, y + 0.32, z);
  m.box(BLACK(), x, (y + 0.34 + ceiling) / 2, z, 0.015, ceiling - y - 0.34, 0.015);
}

/** A tree out of plaster and silk: a thick trunk that bends as it climbs, and a roof of blossom spread under the ceiling. */
export function tree(m: Merger, k: Pick<Look, 'blossom' | 'wisteria'>, x: number, z: number, spread: number, top: number, seed: number, hang = false): void {
  const R = dice(seed);
  const bark = mat(0x5c5048, 0.95);
  const lean = R() * 6.283;
  const p = (r: number, y: number, a = lean) => new THREE.Vector3(x + Math.cos(a) * r, y, z + Math.sin(a) * r);
  const fork = hang ? p(0.08, 1.5) : p(0.42, 1.85);
  const trunk = hang ? [p(0, 0.3), p(0.1, 0.9), fork] : [p(0, 0.3), p(0.1, 0.8), p(0.5, 1.15), p(0.62, 1.5), fork];
  const tube = (pts: THREE.Vector3[], r0: number, r1: number, seg: number) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const g = new THREE.TubeGeometry(curve, seg, 1, 7, false);
    const at = g.attributes.position as THREE.BufferAttribute;
    const c = new THREE.Vector3();
    const v = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) {
      curve.getPointAt(i / seg, c);
      const r = r0 + (r1 - r0) * (i / seg);
      for (let j = 0; j <= 7; j++) {
        v.fromBufferAttribute(at, i * 8 + j).sub(c).multiplyScalar(r).add(c);
        at.setXYZ(i * 8 + j, v.x, v.y, v.z);
      }
    }
    m.add(g, bark);
  };
  tube(trunk, hang ? 0.13 : 0.27, hang ? 0.07 : 0.17, 9);
  const limbs = hang ? 5 : 6;
  for (let i = 0; i < limbs; i++) {
    const a = lean + (i / limbs) * 6.283 + R() * 0.6;
    const end = new THREE.Vector3(x + Math.cos(a) * spread * 0.62, top - 0.35 - R() * 0.2, z + Math.sin(a) * spread * 0.62);
    tube([fork, fork.clone().lerp(end, 0.45).add(new THREE.Vector3(0, 0.22, 0)), end], hang ? 0.055 : 0.11, 0.025, 5);
  }
  // cards of blossom: flat ones make the roof, upright ones its edge
  const n = Math.round(spread * spread * (hang ? 10 : 17));
  for (let i = 0; i < n; i++) {
    const [a, r] = [R() * 6.283, Math.sqrt(R()) * spread];
    const size = hang ? 0.8 + R() * 0.3 : 0.85 + R() * 0.45;
    const g = new THREE.PlaneGeometry(size, size);
    if (!hang && i % 2) g.rotateX(-1.2 - R() * 0.7);
    else g.rotateX((R() - 0.5) * 0.5);
    g.rotateY(R() * 6.283);
    const dome = (1 - (r / spread) ** 2) * 0.25;
    const y = hang ? top - 0.42 - R() * 0.25 : top - 0.62 - R() * 0.34 + dome;
    g.translate(x + Math.cos(a) * r, y, z + Math.sin(a) * r);
    m.add(g, hang ? k.wisteria : k.blossom);
  }
}

/** A row of leaves and flowers along a planter's top, from (x0, z0) to (x1, z1), rooted at `y`. */
export function plants(m: Merger, k: Look, x0: number, z0: number, x1: number, z1: number, y: number, size = 0.62): void {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(2, Math.round(len / 0.42));
  const along = Math.atan2(-(z1 - z0), x1 - x0);
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n;
    for (const t of [0.5, -0.7]) {
      const g = new THREE.PlaneGeometry(size, size);
      g.rotateY(along + t + (i % 3) * 0.2);
      g.translate(x0 + (x1 - x0) * f, y + size / 2 - 0.04, z0 + (z1 - z0) * f);
      m.add(g, k.greens);
    }
  }
}

/** The tubes under a ceiling's edge along a closed line of corners: blue over pink, a string of small bulbs above, and chrome under it. `inner`: the line's own inside is the high side. */
export function tubes(m: Merger, line: readonly P[], y: number, colors: readonly THREE.Material[] = [TUBE_BLUE(), PINK()], bulbs = true): void {
  line.forEach((a, i) => {
    const c = line[(i + 1) % line.length];
    const [dx, dz] = [c[0] - a[0], c[1] - a[1]];
    const len = Math.hypot(dx, dz);
    const turn = Math.atan2(-dz, dx);
    const [mx, mz] = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    colors.forEach((mt, j) => m.box(mt, mx, y + 0.17 - j * 0.13, mz, len + 0.1, 0.11, 0.1, turn));
    m.box(CHROME(), mx, y - 0.04, mz, len + 0.1, 0.03, 0.14, turn);
    if (bulbs) for (let s = 0.2; s < len; s += 0.45) m.box(basic(0xffc8ff), a[0] + (dx * s) / len, y + 0.28, a[1] + (dz * s) / len, 0.03, 0.03, 0.03, turn);
  });
}

/** A wall of sewn velvet, facing `turn` (0 is south): its channels are 0.27 m wide however long it is. */
export function channels(m: Merger, mt: THREE.Material, x: number, y: number, z: number, long: number, high: number, turn = 0): void {
  const g = new THREE.PlaneGeometry(long, high);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * Math.round(long / 0.27));
  m.at(mt, g, x, y, z, turn);
}
