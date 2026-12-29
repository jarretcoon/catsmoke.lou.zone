import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * The shapes behind Lou's wardrobe (cosmetics.ts puts them on his bones). Each accessory is built from a few lathes,
 * extrusions and small solids, deformed to the real thing (a dented cowboy crown, a rolled brim, a pinched fedora, a
 * draped neckerchief), then merged into one or two meshes: what he wears costs a draw call or two, not one per part.
 * Everything is in the cat GLB's model space (+Y up, the cat faces +Z); the head's crown is at y about 0.645, z about 0.265.
 */

const V = new THREE.Vector3();

/** Paints a geometry one colour (a vertex colour), so pieces of different colours can share one mesh and one material. */
function tint(g: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    a[i * 3] = c.r;
    a[i * 3 + 1] = c.g;
    a[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

/** Moves every vertex through `fn` (it edits the vector it is given). */
function warp(g: THREE.BufferGeometry, fn: (p: THREE.Vector3) => void): THREE.BufferGeometry {
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    V.fromBufferAttribute(pos, i);
    fn(V);
    pos.setXYZ(i, V.x, V.y, V.z);
  }
  pos.needsUpdate = true;
  return g;
}

/** Welds the seam and recomputes smooth normals (after a warp the lathe's own normals no longer fit). */
function smooth(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const color = g.getAttribute('color');
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  g.deleteAttribute('color');
  const w = mergeVertices(g, 1e-5);
  w.computeVertexNormals();
  w.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(w.attributes.position.count * 2), 2));
  if (color) {
    // the colour was one value for the whole piece: put it back from the first vertex
    const n = w.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      a[i * 3] = (color as THREE.BufferAttribute).getX(0);
      a[i * 3 + 1] = (color as THREE.BufferAttribute).getY(0);
      a[i * 3 + 2] = (color as THREE.BufferAttribute).getZ(0);
    }
    w.setAttribute('color', new THREE.BufferAttribute(a, 3));
  }
  return w;
}

/** A solid of revolution round Y from [radius, height] points; `sz` stretches it front to back (a head is longer than it is wide). */
function lathe(profile: Array<[number, number]>, seg: number, sz = 1): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    seg
  );
  if (sz !== 1) g.scale(1, 1, sz);
  return g;
}

/** Same attribute set on every piece, then one geometry. */
function join(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const flat = parts.map((g) => {
    const n = g.index ? g.toNonIndexed() : g;
    if (!n.getAttribute('uv')) n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
    if (!n.getAttribute('normal')) n.computeVertexNormals();
    return n;
  });
  return mergeGeometries(flat, false)!;
}

const cloth = (extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, ...extra });

const put = (g: THREE.Group, geo: THREE.BufferGeometry, m: THREE.Material): THREE.Mesh => {
  const mesh = new THREE.Mesh(geo, m);
  g.add(mesh);
  return mesh;
};

/** Small cut stones set round a band: one mesh. */
function stones(count: number, r: number, y: number, size: number, sz = 1, from = -Math.PI, to = Math.PI): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < count; i++) {
    const a = from + ((i + 0.5) / count) * (to - from);
    const s = new THREE.OctahedronGeometry(size, 0);
    s.scale(1, 1.15, 0.8);
    s.rotateY(a);
    s.translate(Math.sin(a) * r, y, Math.cos(a) * r * sz);
    parts.push(s);
  }
  return join(parts);
}

// ---------------------------------------------------------------- hats

/** Where a hat sits: its origin is the middle of the hatband line on the crown of the head. */
const HAT_Y = 0.6;
const HAT_Z = 0.275;

const HAT_LONG = 1.1;
/** The cowboy hat's felt (dented crown, curled brim) and its band, each one piece round the origin: Lou's own (cowboyHat), and the ones for sale on a table. */
export function cowboyHatShapes(): { felt: THREE.BufferGeometry; band: THREE.BufferGeometry } {
  const SZ = HAT_LONG;
  const crown = lathe(
    [[0, 0.122], [0.026, 0.125], [0.05, 0.122], [0.07, 0.11], [0.082, 0.08], [0.088, 0.04], [0.092, 0.01], [0.114, 0.006], [0.138, 0.008], [0.158, 0.014], [0.168, 0.02], [0.168, 0.012], [0.152, 0.004], [0.128, 0.0], [0.09, -0.004]],
    40,
    SZ
  );
  warp(crown, (p) => {
    const zr = p.z / SZ;
    const r = Math.hypot(p.x, zr);
    if (r > 0.094) {
      // the brim: curled up at the sides, dipping at the front and the back
      const t = Math.min(1, (r - 0.094) / 0.074);
      const s2 = Math.sin(Math.atan2(p.x, zr)) ** 2;
      p.y += t ** 1.3 * (0.052 * s2 - 0.016 * (1 - s2));
    } else if (p.y > 0.1) {
      // the dent along the crown, and the pinch at the front
      p.y -= 0.03 * Math.max(0, 1 - (p.x / 0.046) ** 2);
      p.x *= 1 - 0.14 * Math.max(0, zr / 0.09) * ((p.y - 0.1) / 0.02);
    }
  });
  return { felt: crown, band: lathe([[0.0935, 0.012], [0.0975, 0.014], [0.0975, 0.034], [0.0935, 0.036]], 40, SZ) };
}

export function cowboyHat(body: THREE.Material, gem: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const { felt, band } = cowboyHatShapes();
  const top = join([smooth(tint(felt, 0xf2e9d2)), smooth(tint(band, 0x5b3d26))]);
  put(g, top, cloth({ roughness: 0.8 }));
  put(g, stones(22, 0.1, 0.0235, 0.0052, HAT_LONG), gem);
  g.position.set(0, HAT_Y - 0.008, HAT_Z);
  g.rotation.set(-0.06, 0, 0.05);
  return g;
}

let meshTex: THREE.CanvasTexture | null = null;
let logoTex: THREE.CanvasTexture | null = null;

function truckerTextures(): { mesh: THREE.CanvasTexture; logo: THREE.CanvasTexture } {
  meshTex ??= (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d')!;
    x.fillStyle = '#f4f4f2';
    x.fillRect(0, 0, 64, 64);
    x.fillStyle = '#b9b9b6';
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      x.beginPath();
      x.arc(i * 8 + (j % 2) * 4 + 2, j * 8 + 4, 2.1, 0, Math.PI * 2);
      x.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(5, 3);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  logoTex ??= (() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const x = c.getContext('2d')!;
    x.font = 'italic 800 70px "Arial Black", Impact, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.lineWidth = 11;
    x.strokeStyle = '#1b0b0d';
    x.strokeText('VEGAS', 128, 66);
    x.fillStyle = '#f6efe0';
    x.fillText('VEGAS', 128, 66);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  })();
  return { mesh: meshTex, logo: logoTex };
}

export function truckerHat(): THREE.Group {
  const g = new THREE.Group();
  const RX = 0.104;
  const RY = 0.092;
  const RZ = 0.112;
  const tx = truckerTextures();
  // a five-panel cap: red foam front, white mesh back
  const front = new THREE.SphereGeometry(1, 28, 12, Math.PI / 2 - 1.15, 2.3, 0, Math.PI / 2);
  front.scale(RX * 1.004, RY * 1.05, RZ * 1.004);
  const back = new THREE.SphereGeometry(1, 28, 12, Math.PI / 2 + 1.15, Math.PI * 2 - 2.3, 0, Math.PI / 2);
  back.scale(RX, RY, RZ);
  // the visor: curved down at the sides, pitched down, a darker underside
  const visor = () =>
    warp(new THREE.PlaneGeometry(1, 1, 16, 5), (p) => {
      const u = p.x * 2;
      const t = p.y + 0.5;
      const half = RX * (1.02 - 0.3 * t * t);
      p.set(u * half, -0.002 - 0.006 * t - 0.022 * u * u * (0.3 + t), RZ * 0.86 + t * 0.09 - 0.016 * t * u * u);
    });
  const top = visor();
  const under = visor().translate(0, -0.0035, 0);
  const button = new THREE.SphereGeometry(0.0085, 8, 6).translate(0, RY * 1.05, 0);
  const strap = new THREE.BoxGeometry(0.07, 0.022, 0.005).translate(0, 0.014, -RZ * 0.985);
  const red = join([smooth(tint(front, 0xd8202c)), smooth(tint(top, 0xd8202c)), smooth(tint(under, 0x8c0f19)), tint(button, 0xd8202c), tint(strap, 0xece8dc)]);
  put(g, red, cloth({ roughness: 0.7 }));
  put(g, back, new THREE.MeshStandardMaterial({ map: tx.mesh, roughness: 0.9, side: THREE.DoubleSide }));
  const logo = put(g, new THREE.PlaneGeometry(0.086, 0.043), new THREE.MeshStandardMaterial({ map: tx.logo, transparent: true, roughness: 0.7, alphaTest: 0.05 }));
  logo.position.set(0, 0.043, RZ * 0.9 + 0.001);
  logo.rotation.x = -0.34;
  g.position.set(0, HAT_Y - 0.002, HAT_Z - 0.006);
  g.rotation.set(-0.08, 0, 0.05);
  return g;
}

export function fedora(): THREE.Group {
  const g = new THREE.Group();
  const SZ = 1.1;
  const hatBody = lathe(
    [[0, 0.118], [0.028, 0.121], [0.052, 0.118], [0.072, 0.108], [0.084, 0.08], [0.091, 0.04], [0.094, 0.012], [0.125, 0.008], [0.155, 0.008], [0.176, 0.011], [0.178, 0.005], [0.155, 0.0], [0.125, 0.0], [0.092, -0.004]],
    40,
    SZ
  );
  const bandG = lathe([[0.0935, 0.012], [0.0975, 0.014], [0.0975, 0.032], [0.093, 0.034]], 40, SZ);
  const crownWarp = (p: THREE.Vector3) => {
    const zr = p.z / SZ;
    const r = Math.hypot(p.x, zr);
    if (r > 0.098) {
      // the snapped brim: down in front, up behind, a little curl at the sides
      const t = Math.min(1, (r - 0.098) / 0.082);
      const a = Math.atan2(p.x, zr);
      p.y += t ** 1.3 * (-0.024 * Math.max(0, Math.cos(a)) + 0.016 * Math.max(0, -Math.cos(a)) + 0.012 * Math.sin(a) ** 2);
    } else {
      // the centre dent, and the crown pinched in at the front
      if (p.y > 0.1) p.y -= 0.024 * Math.max(0, 1 - (p.x / 0.04) ** 2);
      p.x *= 1 - 0.26 * Math.max(0, zr / 0.09) * Math.min(1, Math.max(0, p.y) / 0.12);
    }
  };
  warp(hatBody, crownWarp);
  warp(bandG, crownWarp);
  const knot = new THREE.BoxGeometry(0.012, 0.022, 0.016).translate(0.099, 0.023, 0.02);
  put(g, join([smooth(tint(hatBody, 0x37322f)), smooth(tint(bandG, 0x15161a)), tint(knot, 0x15161a)]), cloth({ roughness: 0.92 }));
  g.position.set(0, HAT_Y, HAT_Z);
  g.rotation.set(0.02, 0, -0.07);
  return g;
}

export function topHat(velvet: number): THREE.Group {
  const g = new THREE.Group();
  const SZ = 1.1;
  const body = lathe(
    [[0, 0.188], [0.04, 0.19], [0.082, 0.188], [0.094, 0.18], [0.092, 0.16], [0.086, 0.1], [0.09, 0.05], [0.094, 0.014], [0.12, 0.01], [0.15, 0.012], [0.16, 0.02], [0.158, 0.012], [0.14, 0.002], [0.1, -0.004]],
    40,
    SZ
  );
  warp(body, (p) => {
    const zr = p.z / SZ;
    const r = Math.hypot(p.x, zr);
    if (r > 0.098) {
      // the rolled brim, up at the sides
      const t = Math.min(1, (r - 0.098) / 0.062);
      p.y += t ** 1.4 * 0.024 * Math.sin(Math.atan2(p.x, zr)) ** 2;
    }
  });
  const band = lathe([[0.0895, 0.014], [0.0955, 0.016], [0.0935, 0.052], [0.0885, 0.054]], 40, SZ);
  put(g, join([smooth(tint(body, 0x14151a)), smooth(tint(band, velvet))]), cloth({ roughness: 0.55 }));
  g.position.set(0, HAT_Y, HAT_Z);
  g.rotation.set(-0.03, 0, 0.06);
  return g;
}

// ---------------------------------------------------------------- neckwear

let paisley: THREE.CanvasTexture | null = null;

function paisleyTexture(): THREE.CanvasTexture {
  paisley ??= (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d')!;
    x.fillStyle = '#cf1f2b';
    x.fillRect(0, 0, 128, 128);
    x.fillStyle = '#f4ece0';
    // teardrops and dots, offset on alternate rows
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
      const px = i * 43 + (j % 2) * 21 + 12;
      const py = j * 43 + 14;
      x.save();
      x.translate(px, py);
      x.rotate(0.6 + (i + j) * 0.5);
      x.beginPath();
      x.moveTo(0, -9);
      x.bezierCurveTo(7, -2, 6, 7, 0, 7);
      x.bezierCurveTo(-4, 7, -5, 0, 0, -9);
      x.fill();
      x.restore();
      x.beginPath();
      x.arc(px - 14, py + 6, 1.8, 0, Math.PI * 2);
      x.arc(px + 4, py + 20, 1.8, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.arc(px + 20, py + 18, 2.4, 0, Math.PI * 2);
      x.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  })();
  return paisley;
}

/** A neckerchief: a triangle tied at the back of the neck, its point hanging on the chest, draped over the collar. */
export function bandana(): THREE.Group {
  const g = new THREE.Group();
  const NU = 40;
  const NV = 7;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const cz = 0.216;
  for (let j = 0; j <= NV; j++) {
    for (let i = 0; i <= NU; i++) {
      const th = (i / NU * 2 - 1) * Math.PI; // -pi at the back left, 0 at the front, +pi at the back right
      const v = j / NV;
      const front = Math.max(0, Math.cos(th));
      // the top edge rides up from the throat to above the shoulder line at the nape (as the collar does), so it shows from behind
      const top = 0.386 + 0.046 * Math.pow((1 - Math.cos(th)) / 2, 1.3);
      const depth = 0.014 + 0.078 * Math.pow(Math.max(0, 1 - Math.abs(th) / Math.PI), 1.2);
      const R = 0.083 + 0.014 * front + 0.017 * v * front ** 1.5 + 0.004 * Math.sin(v * Math.PI * 3 + th * 3) * v * front;
      const x = Math.sin(th) * R;
      const y = top - v * depth;
      const z = cz + Math.cos(th) * R;
      pos.push(x, y, z);
      uv.push(x * 5.5 + 0.5, y * 5.5);
    }
  }
  for (let j = 0; j < NV; j++) {
    for (let i = 0; i < NU; i++) {
      const a = j * (NU + 1) + i;
      idx.push(a, a + 1, a + NU + 1, a + 1, a + NU + 2, a + NU + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  put(g, geo, new THREE.MeshStandardMaterial({ map: paisleyTexture(), roughness: 0.85, side: THREE.DoubleSide }));
  // the knot at the back and the two tails
  const knotMat = new THREE.MeshStandardMaterial({ color: 0xcf1f2b, roughness: 0.85 });
  const knot = new THREE.SphereGeometry(0.011, 10, 8);
  knot.scale(1.4, 0.9, 1);
  knot.translate(0, 0.428, cz - 0.088);
  for (const s of [-1, 1]) {
    const tail = new THREE.ConeGeometry(0.012, 0.045, 4);
    tail.rotateX(Math.PI);
    tail.rotateZ(s * 0.35);
    tail.translate(s * 0.011, 0.402, cz - 0.088);
    put(g, tail, knotMat);
  }
  put(g, knot, knotMat);
  return g;
}

export function bowTie(velvet: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const wing = new THREE.Shape();
  wing.moveTo(0.006, 0.009);
  wing.quadraticCurveTo(0.03, 0.013, 0.057, 0.031);
  wing.lineTo(0.063, 0.027);
  wing.quadraticCurveTo(0.058, 0, 0.063, -0.027);
  wing.lineTo(0.057, -0.031);
  wing.quadraticCurveTo(0.03, -0.013, 0.006, -0.009);
  wing.closePath();
  const w = new THREE.ExtrudeGeometry(wing, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.0025, bevelSegments: 2, curveSegments: 5 });
  w.translate(0, 0, -0.006);
  // the wings sweep back a little and puff out in the middle
  warp(w, (p) => {
    p.z += -0.012 * (p.x / 0.063) ** 2 + 0.004 * Math.max(0, 1 - Math.abs(p.x - 0.03) / 0.03) * Math.sign(p.z || 1);
  });
  const left = w.clone().scale(-1, 1, 1);
  const knot = new THREE.CylinderGeometry(0.0115, 0.0115, 0.022, 12);
  knot.rotateZ(Math.PI / 2);
  knot.scale(1, 1, 0.85);
  const merged = join([w, left, knot]);
  put(g, merged, velvet);
  g.position.set(0, 0.392, 0.317);
  g.rotation.set(-0.12, 0, 0);
  return g;
}

// ---------------------------------------------------------------- eyes, neck, chest

/** Teardrop aviator lenses with a double bridge; the lenses go from dark brown at the top to light at the bottom. */
export function aviators(gold: THREE.Material, lens: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const outline = (k = 1): THREE.Vector3[] => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 28; i++) {
      const t = (i / 28) * Math.PI * 2;
      // wide at the top and rounded, narrowing to the nose-side bottom
      const top = Math.cos(t) > 0;
      const x = Math.sin(t) * 0.031 * (top ? 1 : 0.86 + 0.14 * Math.cos(t)) * k;
      const y = Math.cos(t) * (top ? 0.027 : 0.034) * k;
      pts.push(new THREE.Vector3(x, y, 0));
    }
    return pts;
  };
  const frame: THREE.BufferGeometry[] = [];
  const glass: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outline(), true), 28, 0.0026, 5, true);
    tube.rotateZ(s * 0.18);
    tube.translate(s * 0.056, 0.558, 0.377);
    frame.push(tube);
    const shape = new THREE.Shape(outline(0.96).map((p) => new THREE.Vector2(p.x, p.y)));
    const lensGeo = new THREE.ShapeGeometry(shape, 1);
    lensGeo.rotateZ(s * 0.18);
    const n = lensGeo.attributes.position.count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const k = THREE.MathUtils.clamp((lensGeo.attributes.position.getY(i) + 0.03) / 0.06, 0, 1);
      const c = new THREE.Color(0x2a1706).lerp(new THREE.Color(0x7a5424), 1 - k);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    lensGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    lensGeo.translate(s * 0.056, 0.558, 0.3775);
    glass.push(lensGeo);
    const temple = new THREE.BoxGeometry(0.0035, 0.0035, 0.11);
    temple.rotateY(s * 0.28);
    temple.translate(s * 0.106, 0.566, 0.322);
    frame.push(temple);
  }
  frame.push(new THREE.BoxGeometry(0.026, 0.003, 0.004).translate(0, 0.574, 0.381));
  frame.push(new THREE.BoxGeometry(0.022, 0.0028, 0.004).translate(0, 0.565, 0.38));
  put(g, join(frame), gold);
  const lensMat = (lens as THREE.MeshStandardMaterial).clone();
  lensMat.vertexColors = true;
  lensMat.color.set(0xffffff);
  lensMat.side = THREE.DoubleSide;
  put(g, join(glass), lensMat);
  return g;
}

/** A lei of plumeria-like blooms, all in one mesh. */
export function lei(): THREE.Group {
  const g = new THREE.Group();
  const cols = [0xff5978, 0xffd23f, 0xb874ff, 0xf6f2ea];
  const parts: THREE.BufferGeometry[] = [];
  const N = 20;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const f = new THREE.IcosahedronGeometry(0.019, 0);
    f.scale(1, 0.62, 1);
    f.rotateY(i * 0.9);
    f.translate(Math.sin(a) * 0.1, 0.4 - Math.max(0, Math.cos(a)) * 0.05, 0.22 + Math.cos(a) * 0.1);
    parts.push(tint(f, cols[i % 4]!));
    const c = new THREE.SphereGeometry(0.006, 5, 4);
    c.translate(Math.sin(a) * 0.1, 0.4 - Math.max(0, Math.cos(a)) * 0.05 + 0.011, 0.22 + Math.cos(a) * 0.1);
    parts.push(tint(c, 0xffe27a));
  }
  put(g, join(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
  return g;
}

/** Gold ring set with stones: two meshes (the ring, the stones). */
export function diamondCollar(gold: THREE.Material, diamond: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const ring = new THREE.TorusGeometry(0.089, 0.012, 8, 36);
  ring.rotateX(Math.PI / 2);
  ring.translate(0, 0.418, 0.218);
  put(g, ring, gold);
  const gems: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 11; i++) {
    const a = Math.PI * 0.15 + (i / 10) * Math.PI * 0.7;
    const s = new THREE.OctahedronGeometry(i === 5 ? 0.02 : 0.011, 0);
    s.translate(Math.cos(a) * 0.092, 0.418, 0.218 + Math.sin(a) * 0.092);
    gems.push(s);
  }
  put(g, join(gems), diamond);
  return g;
}

/** A gold chain of small links hanging under the collar, a pair of dice at the lowest point. */
export function goldChain(gold: THREE.Material, white: THREE.Material, pip: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const links: THREE.BufferGeometry[] = [];
  const N = 40;
  const at = (a: number) => {
    const front = Math.max(0, Math.cos(a));
    const R = 0.101 + 0.011 * front;
    return new THREE.Vector3(Math.sin(a) * R, 0.374 - 0.036 * front ** 2.5, 0.222 + Math.cos(a) * R);
  };
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const p = at(a);
    const tan = at(a + 0.02).sub(at(a - 0.02)).normalize();
    const link = new THREE.TorusGeometry(0.0062, 0.0017, 4, 8);
    link.scale(1.35, 1, 1);
    link.rotateX(i % 2 ? Math.PI / 2 : 0);
    // lay the link's long side along the path
    link.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), tan));
    link.translate(p.x, p.y, p.z);
    links.push(link);
  }
  put(g, join(links), gold);
  const low = at(0);
  const dice: THREE.BufferGeometry[] = [];
  const pips: THREE.BufferGeometry[] = [];
  for (const dx of [-0.0135, 0.0135]) {
    const die = new THREE.BoxGeometry(0.02, 0.02, 0.02);
    die.rotateX(0.25);
    die.rotateY(0.4 * Math.sign(dx));
    die.rotateZ(0.2);
    die.translate(low.x + dx, low.y - 0.014, low.z + 0.004);
    dice.push(die);
    const pp = new THREE.SphereGeometry(0.0034, 5, 4);
    pp.translate(low.x + dx + 0.003 * Math.sign(dx), low.y - 0.014, low.z + 0.016);
    pips.push(pp);
  }
  put(g, join(dice), white);
  put(g, join(pips), pip);
  return g;
}

// ---------------------------------------------------------------- Lou's own collar

/** A closed band swept all the way round a path. `section` is a closed outline of [out, up] points (out = away from the neck); `path(a)` is the ring's centre line at angle a (0 = the throat, π = the nape). */
function ringBand(section: Array<[number, number]>, seg: number, path: (a: number) => THREE.Vector3): THREE.BufferGeometry {
  const m = section.length;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    const c = path(a);
    const sx = Math.sin(a);
    const sz = Math.cos(a);
    for (const [o, u] of section) pos.push(c.x + sx * o, c.y + u, c.z + sz * o);
  }
  for (let i = 0; i < seg; i++) {
    const n = (i + 1) % seg;
    for (let j = 0; j < m; j++) {
      const k = (j + 1) % m;
      const a = i * m + j;
      const b = n * m + j;
      const c = n * m + k;
      const d = i * m + k;
      idx.push(a, b, c, a, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
}

/**
 * Lou's own collar, rebuilt so it goes all the way round: the model's band ran down into the fur at the nape and was seen from the front only.
 * This one rides above the shoulder line at the back, a wine-red leather band with cream stitching, brass studs, a brass buckle and the
 * strap's tail at the nape, and the throat gap left for his tag (the tag stays the model's own). Two meshes: leather and brass.
 */
export function louCollar(brass: THREE.Material, leatherHex = 0x6b0f1a): THREE.Group {
  const g = new THREE.Group();
  const CZ = 0.215;
  const R = 0.0805;
  const Y_THROAT = 0.428;
  const Y_NAPE = 0.452;
  const path = (a: number) => new THREE.Vector3(Math.sin(a) * R, (Y_THROAT + Y_NAPE) / 2 + ((Y_THROAT - Y_NAPE) / 2) * Math.cos(a), CZ + Math.cos(a) * R);
  const H = 0.0125;
  const T = 0.006;
  const b = 0.0035;
  const band = ringBand(
    [[-T + b, -H], [T - b, -H], [T, -H + b], [T, H - b], [T - b, H], [-T + b, H], [-T, H - b], [-T, -H + b]],
    56,
    path
  );
  const leather: THREE.BufferGeometry[] = [tint(band.toNonIndexed(), leatherHex)];
  const metal: THREE.BufferGeometry[] = [];
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  /** Puts a piece, built facing +Z at the origin, on the band's outer face at angle a and height offset `up`. */
  const place = (geo: THREE.BufferGeometry, a: number, up = 0, out = T): THREE.BufferGeometry => {
    const c = path(a);
    geo.rotateY(a);
    geo.translate(c.x + Math.sin(a) * out, c.y + up, c.z + Math.cos(a) * out);
    return geo;
  };
  // cream stitching along both edges: short flat dashes, none round the buckle
  for (let i = 0; i < 64; i++) {
    const a = ((i + 0.5) / 64) * Math.PI * 2;
    if (Math.abs(wrap(a - Math.PI)) < 0.5) continue;
    for (const up of [-0.0078, 0.0078]) leather.push(tint(place(new THREE.PlaneGeometry(0.0046, 0.0011), a, up, T + 0.0003), 0xe9d3a6));
  }
  // brass studs round the sides, clear of the throat and the buckle
  for (let i = 0; i < 18; i++) {
    const a = ((i + 0.5) / 18) * Math.PI * 2;
    if (Math.abs(wrap(a)) < 0.22 || Math.abs(wrap(a - Math.PI)) < 0.5) continue;
    const s = new THREE.SphereGeometry(0.0046, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2);
    s.rotateX(Math.PI / 2);
    metal.push(place(s, a, 0, T - 0.0005));
  }
  // the buckle at the nape: a rounded frame, its tongue, and the strap's tail lying along the band
  const frame = new THREE.Shape();
  const fw = 0.0165;
  const fh = 0.0135;
  frame.moveTo(-fw, -fh + 0.003);
  frame.quadraticCurveTo(-fw, -fh, -fw + 0.003, -fh);
  frame.lineTo(fw - 0.003, -fh);
  frame.quadraticCurveTo(fw, -fh, fw, -fh + 0.003);
  frame.lineTo(fw, fh - 0.003);
  frame.quadraticCurveTo(fw, fh, fw - 0.003, fh);
  frame.lineTo(-fw + 0.003, fh);
  frame.quadraticCurveTo(-fw, fh, -fw, fh - 0.003);
  frame.closePath();
  const hole = new THREE.Path();
  const hw = 0.0118;
  const hh = 0.0088;
  hole.moveTo(-hw, -hh);
  hole.lineTo(hw, -hh);
  hole.lineTo(hw, hh);
  hole.lineTo(-hw, hh);
  hole.closePath();
  frame.holes.push(hole);
  const fr = new THREE.ExtrudeGeometry(frame, { depth: 0.0025, bevelEnabled: true, bevelThickness: 0.0007, bevelSize: 0.0007, bevelSegments: 1, curveSegments: 3 });
  metal.push(place(fr, Math.PI, 0, T - 0.0004));
  const tongue = new THREE.BoxGeometry(0.0125, 0.0024, 0.0028);
  metal.push(place(tongue, Math.PI, 0.0005, T + 0.0021));
  const tail = new THREE.BoxGeometry(0.036, 0.0215, 0.0024);
  leather.push(tint(place(tail, Math.PI + 0.2, 0, T + 0.0004), leatherHex));
  const keeper = new THREE.BoxGeometry(0.0042, 0.0225, 0.0034);
  leather.push(tint(place(keeper, Math.PI + 0.085, 0, T + 0.0006), leatherHex));
  const leatherMesh = put(g, join(leather), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.05, side: THREE.DoubleSide }));
  leatherMesh.name = 'LouCollarLeather';
  const brassMesh = put(g, join(metal), brass);
  brassMesh.name = 'LouCollarBrass';
  return g;
}

/** The vet's cone: a clear plastic collar that opens towards what he looks at, with its seam of snaps, a blue band at the neck and a white rim. In the model's space, round the neck. */
export function coneOfShame(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'ConeOfShame';
  const [N, R0, R1, LONG] = [40, 0.084, 0.192, 0.165];
  const plastic = new THREE.MeshStandardMaterial({ color: 0xe6f3f8, roughness: 0.22, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
  const cone = new THREE.CylinderGeometry(R1, R0, LONG, N, 3, true);
  g.add(new THREE.Mesh(cone, plastic));
  const parts: THREE.BufferGeometry[] = [];
  const ring = (r: number, y: number, t: number, c: number): void => void parts.push(tint(new THREE.TorusGeometry(r, t, 6, N).rotateX(Math.PI / 2).translate(0, y, 0).toNonIndexed(), c));
  ring(R1, LONG / 2, 0.0034, 0xf4f8fa);
  ring(R0 + 0.001, -LONG / 2, 0.0062, 0x2f6fd0);
  ring((R0 + R1) / 2, 0, 0.0011, 0xcfe2ea);
  const lean = Math.atan2(R1 - R0, LONG);
  // the lap where the two ends are snapped together, under the chin
  for (let i = 0; i < 4; i++) {
    const v = -0.36 + i * 0.24;
    const r = (R0 + R1) / 2 + (R1 - R0) * v;
    parts.push(tint(new THREE.CylinderGeometry(0.0052, 0.0052, 0.0034, 10).rotateX(Math.PI / 2 - lean).translate(0, LONG * v, r + 0.0015).toNonIndexed(), 0xf4f8fa));
  }
  for (const s of [-1, 1]) parts.push(tint(new THREE.BoxGeometry(0.0016, Math.hypot(LONG, R1 - R0), 0.0016).rotateX(lean).translate(s * 0.012, 0, (R0 + R1) / 2 + 0.0008).toNonIndexed(), 0xcfe2ea));
  g.add(new THREE.Mesh(mergeGeometries(parts)!, solid));
  // the neck runs forward and up: the cone opens along it, round the head
  g.rotation.x = 0.4;
  g.position.set(0, 0.504, 0.25);
  return g;
}
