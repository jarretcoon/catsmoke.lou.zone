import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CarryKind } from '../carryKinds.ts';

/**
 * The little things Lou holds up after a purchase (carryProps.ts): each one is a single geometry with vertex colours, standing on y = 0 and
 * centred on x = z = 0, so each costs one draw call while it is shown and none the rest of the time. Sizes are in Lou's units and a little
 * larger than life, like his burger, so they read from the game camera. Shapes follow the real products: a tall 24 oz can with a ring pull,
 * a ribbed water bottle with a sport cap, a slim energy can, a pint with its head, a paper coffee cup with a sleeve and a lid, a highball with
 * a straw, a slice and a paper umbrella, a puffy chip bag with crimped ends, a thick-based shot glass of milk, and a neon BIC with its hood.
 */
type Parts = THREE.BufferGeometry[];

const paint = (g: THREE.BufferGeometry, hex: number, parts: Parts) => {
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    a[i * 3] = c.r;
    a[i * 3 + 1] = c.g;
    a[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  const ni = g.index ? g.toNonIndexed() : g;
  if (!ni.getAttribute('uv')) ni.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(ni.attributes.position.count * 2), 2));
  parts.push(ni);
};
/** A body of revolution from (radius, height) points. */
const lathe = (pts: Array<[number, number]>, seg = 16) =>
  new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)),
    seg
  );
/** A band round a body: an open tube from y0 to y1 at radius r (the label, a sleeve, a stripe). */
const band = (r0: number, r1: number, y0: number, y1: number, seg = 16) => new THREE.CylinderGeometry(r1, r0, y1 - y0, seg, 1, true).translate(0, (y0 + y1) / 2, 0);
/** A flat disc at height y. */
const disc = (r: number, y: number, seg = 16) => new THREE.CircleGeometry(r, seg).rotateX(-Math.PI / 2).translate(0, y, 0);

function beerCan(p: Parts): void {
  // a 24 oz tallboy: a gold can with a black label band and a cream stripe either side, a seamed top with a ring pull
  paint(lathe([[0, 0], [0.044, 0], [0.05, 0.014], [0.052, 0.04], [0.052, 0.262], [0.05, 0.274], [0.043, 0.285], [0.041, 0.292], [0.0415, 0.298], [0.038, 0.298], [0.038, 0.292], [0, 0.292]], 18), 0xd9ac3c, p);
  paint(new THREE.TorusGeometry(0.0405, 0.0028, 5, 18).rotateX(-Math.PI / 2).translate(0, 0.2975, 0), 0xe4e7eb, p);
  paint(band(0.0525, 0.0525, 0.06, 0.22, 18), 0x1a1a1f, p);
  paint(band(0.0528, 0.0528, 0.19, 0.2, 18), 0xf1e3b8, p);
  paint(band(0.0528, 0.0528, 0.08, 0.09, 18), 0xf1e3b8, p);
  // a gold star on the label, facing the camera
  paint(new THREE.CircleGeometry(0.02, 5).translate(0, 0.14, 0.0534), 0xd9ac3c, p);
  // the ring pull
  paint(new THREE.TorusGeometry(0.011, 0.0028, 4, 10).rotateX(-Math.PI / 2).translate(0.012, 0.2955, 0), 0xdadde1, p);
  paint(new THREE.BoxGeometry(0.016, 0.0016, 0.022).translate(0.004, 0.2935, 0), 0xd0d3d8, p);
}
function sodaCan(p: Parts): void {
  paint(lathe([[0, 0], [0.04, 0], [0.045, 0.012], [0.046, 0.03], [0.046, 0.17], [0.044, 0.18], [0.037, 0.19], [0.035, 0.195], [0, 0.195]], 18), 0xc8202a, p);
  paint(band(0.0465, 0.0465, 0.075, 0.12, 18), 0xf6f1e8, p);
  paint(new THREE.TorusGeometry(0.01, 0.0026, 4, 10).rotateX(-Math.PI / 2).translate(0.01, 0.196, 0), 0xdadde1, p);
}
function energyCan(p: Parts): void {
  // slim and black with a neon-green bolt
  paint(lathe([[0, 0], [0.034, 0], [0.038, 0.012], [0.038, 0.03], [0.038, 0.24], [0.036, 0.25], [0.03, 0.258], [0.029, 0.262], [0, 0.262]], 16), 0x14151a, p);
  paint(band(0.0385, 0.0385, 0.06, 0.2, 16), 0x1d2027, p);
  const bolt = new THREE.Shape();
  bolt.moveTo(0.012, 0.19);
  bolt.lineTo(-0.012, 0.115);
  bolt.lineTo(0.002, 0.115);
  bolt.lineTo(-0.012, 0.045);
  bolt.lineTo(0.016, 0.128);
  bolt.lineTo(0.002, 0.128);
  bolt.closePath();
  paint(new THREE.ShapeGeometry(bolt).translate(0, 0, 0.0392), 0x86e01f, p);
  paint(new THREE.TorusGeometry(0.009, 0.0024, 4, 10).rotateX(-Math.PI / 2).translate(0.008, 0.263, 0), 0xc5c9ce, p);
}
function waterBottle(p: Parts): void {
  // a ribbed PET bottle: pale blue, a paper label, a sport cap
  paint(lathe([[0, 0], [0.036, 0], [0.043, 0.012], [0.045, 0.03], [0.044, 0.045], [0.045, 0.06], [0.044, 0.075], [0.045, 0.09], [0.045, 0.14], [0.04, 0.172], [0.028, 0.2], [0.023, 0.212], [0.023, 0.232], [0.027, 0.238], [0, 0.238]], 18), 0xb9def0, p);
  paint(band(0.0458, 0.0458, 0.093, 0.14, 18), 0x2b7fc4, p);
  paint(band(0.0461, 0.0461, 0.108, 0.125, 18), 0xe9f4fb, p);
  paint(lathe([[0, 0.236], [0.025, 0.236], [0.026, 0.25], [0.02, 0.256], [0.012, 0.262], [0, 0.262]], 12), 0x2b7fc4, p);
}
function pint(p: Parts): void {
  // a straight-sided pint with a creamy head
  paint(lathe([[0, 0], [0.036, 0], [0.038, 0.012], [0.05, 0.15], [0.052, 0.168], [0, 0.168]], 18), 0xe0a024, p);
  paint(lathe([[0, 0.147], [0.0505, 0.147], [0.0525, 0.17], [0.0522, 0.186], [0.044, 0.198], [0.02, 0.203], [0, 0.204]], 18), 0xfdf3d7, p);
  paint(band(0.0378, 0.0498, 0.0, 0.16, 18), 0xefd9a0, p); // the glass catching the light
  paint(lathe([[0, 0], [0.04, 0], [0.04, 0.012], [0, 0.012]], 14), 0xcfe6ea, p);
}
function coffeeCup(p: Parts): void {
  // a paper cup tapering to the base, a corrugated sleeve and a lid with a sip hole
  paint(lathe([[0, 0], [0.036, 0], [0.04, 0.004], [0.052, 0.17], [0, 0.17]], 18), 0xf5f1e8, p);
  paint(band(0.0439, 0.0486, 0.05, 0.115, 18), 0x9a6a3e, p);
  paint(lathe([[0, 0.168], [0.058, 0.168], [0.058, 0.178], [0.05, 0.182], [0.03, 0.188], [0.022, 0.196], [0.012, 0.2], [0, 0.2]], 18), 0x2a2a2e, p);
  paint(new THREE.TorusGeometry(0.011, 0.0035, 4, 8).rotateX(-Math.PI / 2).translate(0.025, 0.19, 0), 0x16161a, p);
}
function cocktail(p: Parts): void {
  // a highball of something orange with a striped straw, an orange slice on the rim and a paper umbrella
  paint(lathe([[0, 0], [0.04, 0], [0.043, 0.01], [0.049, 0.19], [0, 0.19]], 18), 0xff9a3d, p);
  paint(band(0.0432, 0.0492, 0.01, 0.19, 18), 0xffc07a, p);
  paint(lathe([[0, 0.186], [0.0492, 0.186], [0.05, 0.2], [0.0486, 0.2], [0, 0.192]], 18), 0xe7f5f8, p);
  const straw = new THREE.CylinderGeometry(0.0055, 0.0055, 0.15, 6).rotateZ(-0.22).translate(0.024, 0.2, 0);
  paint(straw, 0xe83a6a, p);
  const slice = new THREE.CylinderGeometry(0.03, 0.03, 0.007, 14).rotateX(Math.PI / 2).translate(-0.048, 0.178, 0);
  paint(slice, 0xffa31a, p);
  paint(new THREE.CylinderGeometry(0.0235, 0.0235, 0.0075, 14).rotateX(Math.PI / 2).translate(-0.048, 0.178, 0.0004), 0xffd37a, p);
  paint(new THREE.CylinderGeometry(0.0016, 0.0016, 0.09, 4).translate(-0.01, 0.235, -0.01), 0xd9c9a6, p);
  paint(new THREE.ConeGeometry(0.032, 0.022, 10, 1, true).translate(-0.01, 0.285, -0.01), 0xf06aa8, p);
}
function chipBag(p: Parts): void {
  // a puffy foil bag, red and orange: two bulging sheets that close in a crimped seam at the top and the bottom
  const HW = 0.082;
  const HH = 0.125;
  const sheet = (sign: number, hex: number) => {
    const g = new THREE.PlaneGeometry(HW * 2, HH * 2, 14, 18);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) / HW;
      const y = pos.getY(i) / HH;
      const bulge = 0.042 * Math.pow(Math.max(0, 1 - x * x), 0.6) * Math.pow(Math.max(0, 1 - y * y), 0.55);
      pos.setZ(i, sign * bulge);
    }
    if (sign < 0) g.rotateY(Math.PI);
    g.computeVertexNormals();
    paint(g.translate(0, HH + 0.012, 0), hex, p);
  };
  sheet(1, 0xe34a17);
  sheet(-1, 0xc83e12);
  const lab = new THREE.CircleGeometry(0.052, 14);
  lab.scale(1, 1.15, 1).translate(0, HH + 0.012 + 0.01, 0.0415);
  paint(lab, 0xffd23a, p);
  const flame = new THREE.Shape();
  flame.moveTo(0, 0.06);
  flame.quadraticCurveTo(0.036, 0.02, 0.02, -0.012);
  flame.quadraticCurveTo(0.008, -0.034, 0, -0.018);
  flame.quadraticCurveTo(-0.008, -0.034, -0.02, -0.012);
  flame.quadraticCurveTo(-0.036, 0.02, 0, 0.06);
  paint(new THREE.ShapeGeometry(flame).translate(0, HH + 0.012 + 0.006, 0.0425), 0xc4220f, p);
  for (const y of [0.012, HH * 2 + 0.012]) {
    const crimp = new THREE.BoxGeometry(HW * 2, 0.022, 0.01, 18, 1, 1);
    const pos = crimp.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) + 0.0035 * Math.sin(pos.getX(i) * 230));
    crimp.computeVertexNormals();
    crimp.translate(0, y, 0);
    paint(crimp, 0xb83a12, p);
  }
}
function shotGlass(p: Parts): void {
  // a thick-based shot glass with a gold rim and an inch of milk
  paint(lathe([[0, 0], [0.025, 0], [0.026, 0.004], [0.034, 0.08], [0, 0.08]], 16), 0xdcecf0, p);
  paint(lathe([[0, 0.024], [0.0262, 0.024], [0.0325, 0.066], [0, 0.066]], 16), 0xfdfdfb, p);
  paint(lathe([[0.0328, 0.072], [0.0345, 0.072], [0.0345, 0.081], [0.0328, 0.081]], 16), 0xd9a93a, p);
}
function lighter(p: Parts): void {
  // a BIC: a neon body with a printed label, a steel hood with the wheel and the flame guard
  paint(new THREE.BoxGeometry(0.036, 0.1, 0.013, 1, 1, 1).translate(0, 0.05, 0), 0xff2e93, p);
  paint(new THREE.BoxGeometry(0.037, 0.034, 0.0138).translate(0, 0.117, 0), 0xb9bdc4, p);
  paint(new THREE.BoxGeometry(0.0255, 0.026, 0.0145).translate(0, 0.139, 0), 0x8a8e96, p);
  paint(new THREE.CylinderGeometry(0.009, 0.009, 0.016, 10).rotateX(Math.PI / 2).translate(0, 0.112, 0), 0x45484f, p);
  paint(new THREE.BoxGeometry(0.026, 0.026, 0.0004).translate(0, 0.055, 0.0068), 0xf3f0e6, p);
  paint(new THREE.BoxGeometry(0.02, 0.006, 0.0004).translate(0, 0.055, 0.0073), 0x1d1d24, p);
}

const BUILD: Record<CarryKind, (p: Parts) => void> = { beerCan, sodaCan, energyCan, waterBottle, pint, coffeeCup, cocktail, chipBag, shotGlass, lighter };
/** The tip of the lighter's flame sits here (above the hood). */
export const LIGHTER_FLAME_Y = 0.152;

export function carryGeometry(kind: CarryKind): THREE.BufferGeometry {
  const parts: Parts = [];
  BUILD[kind](parts);
  for (const g of parts) if (!g.getAttribute('normal')) g.computeVertexNormals();
  return mergeGeometries(parts, false)!;
}
