// What Paris shows the Strip: the casino's Paris-street front, the Louvre with its grey mansard, the Opera house with its green dome, the Arc de
// Triomphe at two-thirds size and the Montgolfier balloon sign.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { inset, lid, lit, local, mesh, picture, slab, solid, std, walls } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import { stoneFacade } from './heroParisHotel.ts';
import { ARC, BALLOON, LOUVRE, ORIGIN, OPERA, PAVILION, PODIUM, PODIUM_HEIGHT } from './heroParisPlan.ts';
import type { Ring } from './heroParisPlan.ts';

const rect = (r: { x0: number; x1: number; z0: number; z1: number }): Ring => [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]];

export function* buildFront(b: DistrictBuilder, glow: Glow): Generator<string> {
  const street = stoneFacade(b, '#ddc79c', '#b08a50', 0.7, true);
  const stone = lit(b, { color: 0xe4d2ab, emissive: 0xb8894a, roughness: 0.85 }, 0, 0.55);
  const slate = std(b, { color: 0x6c7480, roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide });
  const flat = std(b, { color: 0x8a8274, roughness: 0.95 });
  const copper = lit(b, { color: 0x93a795, emissive: 0x3c6a58, roughness: 0.5, metalness: 0.3 }, 0, 0.5);
  const gilt = std(b, { color: 0xd8a63a, roughness: 0.35, metalness: 0.8 });
  const lamp = new THREE.Color(0xffd48a);
  const lx = (wx: number) => wx - ORIGIN.x;
  const lz = (wz: number) => wz - ORIGIN.z;

  // ---- the casino's base: a street front of arches, a cornice and a flat roof
  const base = local(PODIUM);
  walls(b, base, 0, PODIUM_HEIGHT, street, 4.2, 4.3);
  const cornice = inset(base, -0.6);
  walls(b, cornice, PODIUM_HEIGHT, PODIUM_HEIGHT + 1, stone, 4, 1);
  lid(b, cornice, PODIUM_HEIGHT + 1, flat);
  solid(b, base, 0, PODIUM_HEIGHT);
  yield 'paris base';

  // ---- the Louvre: two wings under grey mansards and a taller pavilion in the middle
  const block = (r: { x0: number; x1: number; z0: number; z1: number }, h: number, roofH: number, roofInset: number) => {
    const pts = local(rect(r));
    walls(b, pts, 0, h, street, 4.2, 4.4);
    const out = inset(pts, -0.5);
    walls(b, out, h, h + 0.9, stone, 4, 1);
    lid(b, out, h + 0.9, stone);
    const top = inset(pts, roofInset);
    walls(b, pts, h + 0.9, h + 0.9 + roofH, slate, 4, 8, top);
    lid(b, top, h + 0.9 + roofH, flat);
    solid(b, pts, 0, h, 4);
    for (const p of top) glow.point(p.x, h + roofH + 1.4, p.y, lamp);
  };
  block(LOUVRE, 18, 6, 3);
  block({ x0: LOUVRE.x0 - 1.5, x1: LOUVRE.x0 + 13, z0: 222, z1: 238 }, 25, 10, 4.5);
  mesh(b, new THREE.SphereGeometry(1.3, 10, 8), gilt, lx(LOUVRE.x0 + 5), 37.5, lz(230));
  yield 'louvre';

  // ---- the Opera house: a colonnade over the street arches, a pediment and the green dome
  const opera = local(rect(OPERA));
  walls(b, opera, 0, 16, street, 4.2, 5.4);
  lid(b, opera, 16, stone);
  solid(b, opera, 0, 16, 4);
  for (let z = OPERA.z0 + 3; z <= OPERA.z1 - 3; z += 3.6) {
    mesh(b, new THREE.CylinderGeometry(0.55, 0.65, 8, 10), stone, lx(OPERA.x0 - 0.7), 10, lz(z));
  }
  const mid = (OPERA.z0 + OPERA.z1) / 2;
  slab(b, lx(OPERA.x0 - 1.4), lx(OPERA.x0 + 1), 14, 15.6, lz(OPERA.z0), lz(OPERA.z1), stone);
  slab(b, lx(OPERA.x0 - 1.4), lx(OPERA.x0 + 1), 5, 6, lz(OPERA.z0), lz(OPERA.z1), stone);
  const gable = new THREE.Shape([new THREE.Vector2(-13, 0), new THREE.Vector2(13, 0), new THREE.Vector2(0, 5)]);
  const pediment = mesh(b, new THREE.ExtrudeGeometry(gable, { depth: 2, bevelEnabled: false }), stone, lx(OPERA.x0 - 1), 15.6, lz(mid));
  pediment.rotation.y = Math.PI / 2;
  mesh(b, new THREE.CylinderGeometry(9, 9.5, 4, 24), stone, lx(OPERA.x0 + 10), 18, lz(mid));
  mesh(b, new THREE.SphereGeometry(8.8, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), copper, lx(OPERA.x0 + 10), 20, lz(mid));
  mesh(b, new THREE.CylinderGeometry(1.4, 1.8, 3.4, 12), stone, lx(OPERA.x0 + 10), 30, lz(mid));
  mesh(b, new THREE.SphereGeometry(0.9, 10, 8), gilt, lx(OPERA.x0 + 10), 32.4, lz(mid));
  // the green bronze figures on the front corners
  for (const z of [OPERA.z0 + 2, mid, OPERA.z1 - 2]) {
    mesh(b, new THREE.ConeGeometry(1.1, 3.6, 8), copper, lx(OPERA.x0), z === mid ? 22 : 18, lz(z));
    mesh(b, new THREE.SphereGeometry(0.55, 8, 6), copper, lx(OPERA.x0), z === mid ? 24.2 : 20.2, lz(z));
  }
  // the rounded south pavilion and its silver dome
  const silver = std(b, { color: 0xc9ced2, roughness: 0.35, metalness: 0.55 });
  const px = lx(PAVILION.x);
  const pz = lz(PAVILION.z);
  mesh(b, new THREE.CylinderGeometry(PAVILION.radius, PAVILION.radius, 19, 24), stone, px, 9.5, pz);
  mesh(b, new THREE.CylinderGeometry(PAVILION.radius + 0.7, PAVILION.radius + 0.7, 1.2, 24), stone, px, 19.4, pz);
  mesh(b, new THREE.SphereGeometry(5.4, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), silver, px, 20, pz);
  mesh(b, new THREE.SphereGeometry(0.7, 8, 6), gilt, px, 26, pz);
  yield 'opera';

  buildArc(b, stone, glow);
  yield 'arc';
  yield* buildBalloon(b, stone, gilt, glow);

  // ---- the porte-cochere's curved canopy (way/1436542141) on its columns
  const canopy = local([[69, 346], [58, 340], [69, 327], [80, 320], [93, 316], [107, 317], [119, 322], [129, 329], [137, 339], [142, 357], [129, 358], [122, 341], [110, 337], [95, 334], [82, 333], [73, 341]]);
  walls(b, canopy, 7, 8.4, stone, 4, 1.4);
  lid(b, canopy, 8.4, flat);
  const under = new THREE.ShapeGeometry(new THREE.Shape(canopy.map((p) => new THREE.Vector2(p.x, p.y))));
  under.rotateX(Math.PI / 2);
  mesh(b, under, stone, 0, 7, 0);
  for (const [x, z] of [[65, 342], [72, 330], [84, 322], [101, 321], [117, 327], [129, 337], [136, 353]]) {
    mesh(b, new THREE.CylinderGeometry(0.6, 0.75, 7, 12), stone, lx(x), 3.5, lz(z));
    b.collider(lx(x) - 0.7, lx(x) + 0.7, lz(z) - 0.7, lz(z) + 0.7, 0, 7, true);
    glow.point(lx(x), 6.6, lz(z), lamp);
  }
}

/** The Arc: two piers, the great arch through them, the frieze and the attic, its faces west (to the Strip) and east. */
function buildArc(b: DistrictBuilder, stone: THREE.Material, glow: Glow): void {
  const carved = picture(b, 512, 128, (g) => {
    g.fillStyle = '#e0cda4';
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = 'rgba(110,85,50,0.5)';
    for (let i = 0; i < 32; i++) {
      g.fillRect(i * 16 + 3, 20, 9, 60);
      g.beginPath();
      g.arc(i * 16 + 7.5, 18, 5, 0, Math.PI * 2);
      g.fill();
    }
    g.fillRect(0, 92, 512, 7);
  });
  const frieze = lit(b, { map: carved, emissiveMap: carved, roughness: 0.85 }, 0, 0.6);
  const x = (ARC.x0 + ARC.x1) / 2 - ORIGIN.x;
  const z = (ARC.z0 + ARC.z1) / 2 - ORIGIN.z;
  const deep = ARC.x1 - ARC.x0;
  const wide = ARC.z1 - ARC.z0;
  // the face with its arch, drawn once and pushed through the depth: across is z, up is y
  const half = wide / 2;
  const span = wide * 0.163;
  const spring = 14;
  const face = new THREE.Shape();
  face.moveTo(-half, 0);
  face.lineTo(-span, 0);
  face.lineTo(-span, spring);
  face.absarc(0, spring, span, Math.PI, 0, true);
  face.lineTo(span, 0);
  face.lineTo(half, 0);
  face.lineTo(half, 23);
  face.lineTo(-half, 23);
  const body = mesh(b, new THREE.ExtrudeGeometry(face, { depth: deep, bevelEnabled: false, curveSegments: 20 }), stone, x - deep / 2, 0, z);
  body.rotation.y = Math.PI / 2;
  const band = (y0: number, y1: number, out: number, m: THREE.Material) => mesh(b, new THREE.BoxGeometry(deep + out * 2, y1 - y0, wide + out * 2), m, x, (y0 + y1) / 2, z);
  band(23, 26.5, 0.15, frieze);
  band(26.5, 27.6, 1, stone);
  band(27.6, 31.6, 0, stone);
  band(31.6, ARC.height, 0.7, stone);
  // the sculpted groups on the piers, both faces
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      mesh(b, new THREE.BoxGeometry(0.7, 8, 4.6), frieze, x + sx * (deep / 2 + 0.3), 9, z + sz * (half - 4.3));
      glow.point(x + sx * (deep / 2 + 1), 1, z + sz * (half - 4.3), new THREE.Color(0xffd48a));
    }
  }
  for (const s of [-1, 1]) {
    const zc = z + s * (span + half) * 0.5;
    b.collider(x - deep / 2, x + deep / 2, zc - (half - span) / 2, zc + (half - span) / 2, 0, 23, true);
  }
}

/** The balloon's skin: blue with gold bands, scrolls and a medallion, and the name in red script on the side facing each way. */
function balloonSkin(g: Ctx): void {
  g.fillStyle = '#1c3f9e';
  g.fillRect(0, 0, 1024, 512);
  g.fillStyle = '#e3b64c';
  for (const [y, h] of [[0, 34], [96, 14], [318, 22], [352, 10], [478, 34]]) g.fillRect(0, y, 1024, h);
  g.fillStyle = '#b3202c';
  g.fillRect(0, 326, 1024, 26);
  g.strokeStyle = '#e3b64c';
  g.lineWidth = 7;
  for (let i = 0; i < 16; i++) {
    g.beginPath();
    g.arc(i * 64 + 32, 110, 30, 0, Math.PI);
    g.stroke();
    g.beginPath();
    g.moveTo(i * 64 + 32, 360);
    g.lineTo(i * 64 + 58, 476);
    g.moveTo(i * 64 + 32, 360);
    g.lineTo(i * 64 + 6, 476);
    g.stroke();
  }
  // the lathe's seam is at u = 0, so the two readable sides sit at a quarter and three quarters
  for (const x of [256, 768]) {
    g.fillStyle = '#e3b64c';
    g.beginPath();
    g.arc(x === 256 ? 512 : 0, 214, 56, 0, Math.PI * 2);
    g.arc(x === 256 ? 512 : 1024, 214, 56, 0, Math.PI * 2);
    g.fill();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = "italic bold 118px 'Brush Script MT', 'Segoe Script', Georgia, serif";
    g.lineWidth = 12;
    g.strokeStyle = '#f7ecd0';
    g.strokeText('Paris', x, 218);
    g.fillStyle = '#d3202e';
    g.fillText('Paris', x, 218);
  }
}

function* buildBalloon(b: DistrictBuilder, stone: THREE.Material, gilt: THREE.Material, glow: Glow): Generator<string> {
  const x = BALLOON.x - ORIGIN.x;
  const z = BALLOON.z - ORIGIN.z;
  const r = BALLOON.radius;
  const art = picture(b, 1024, 512, balloonSkin, false);
  const skin = lit(b, { map: art, emissiveMap: art, roughness: 0.45 }, 0.1, 0.95);
  const centre = BALLOON.height - r - 1;
  // a balloon: round above, drawn in to a neck below
  const profile = [[0.22, -1.45], [0.34, -1.3], [0.62, -1], [0.88, -0.6], [1, -0.05], [0.98, 0.3], [0.86, 0.6], [0.62, 0.84], [0.32, 0.97], [0.01, 1]].map(([px, py]) => new THREE.Vector2(px * r, py * r));
  const ball = mesh(b, new THREE.LatheGeometry(profile, 40), skin, x, centre, z);
  // a quarter round puts the name towards the Strip and back
  ball.rotation.y = Math.PI;
  mesh(b, new THREE.SphereGeometry(0.8, 10, 8), gilt, x, centre + r + 0.6, z);
  const foot = centre - r * 1.45;
  mesh(b, new THREE.CylinderGeometry(r * 0.3, r * 0.2, 2.4, 20), gilt, x, foot - 0.8, z);
  yield 'balloon';

  const board = picture(b, 512, 384, (g) => {
    g.fillStyle = '#0f1430';
    g.fillRect(0, 0, 512, 384);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#e3b64c';
    g.font = 'bold 62px Georgia, serif';
    g.fillText('PARIS', 256, 78, 460);
    g.font = 'bold 36px Georgia, serif';
    g.fillText('LAS VEGAS', 256, 134, 460);
    g.fillStyle = '#c21f30';
    g.fillRect(36, 176, 440, 160);
    g.fillStyle = '#ffffff';
    g.font = 'bold 40px Arial, sans-serif';
    g.fillText('EIFFEL TOWER', 256, 222, 420);
    g.fillText('VIEWING DECK', 256, 286, 420);
  }, false);
  const screen = lit(b, { map: board, emissiveMap: board, roughness: 0.4 }, 0.35, 1.1);
  const frame = std(b, { color: 0x6a2b2c, roughness: 0.6 });
  const low = 11;
  const high = foot - 2;
  slab(b, x - 1.3, x + 1.3, low, high, z - 7.4, z + 7.4, frame);
  for (const s of [-1, 1]) {
    const face = mesh(b, new THREE.PlaneGeometry(14, high - low - 0.8), screen, x + s * 1.36, (low + high) / 2, z);
    face.rotation.y = (s * Math.PI) / 2;
  }
  mesh(b, new THREE.CylinderGeometry(2, 2.7, low, 16), stone, x, low / 2, z);
  b.collider(x - 2.6, x + 2.6, z - 2.6, z + 2.6, 0, low, true);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    glow.point(x + Math.cos(a) * r * 1.02, centre - 1, z + Math.sin(a) * r * 1.02, new THREE.Color(0xffc24a));
  }
}
