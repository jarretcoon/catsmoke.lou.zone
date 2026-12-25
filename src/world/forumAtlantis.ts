import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { basic, mat } from './props';
import { signAtlas } from './grandTextures';
import { gated, gold, Kit, marbleWhite, quad, statue, texMat } from './grandInteriors';

/**
 * The Forum Shops' Atlantis: the 50,000-gallon saltwater aquarium in the middle of the Roman street, between
 * the Fountain of the Gods and the Trevi-style wall fountain. A glass drum (6 m across, 4.4 m tall) of lit
 * blue water on a sandstone base, with a sunken Atlantean temple, coral, a school of fish, tangs, a shark and a
 * ray circling inside; four marble sea-gods on pedestals around it, and a blue glow on the travertine floor.
 * Built with the same gate as the rest of the Forum, so the street pays nothing for it.
 * Street x −77…−61, aquarium centre (−69, −137).
 */

const AX = -69;
const AZ = -137;
const TANK_R = 3.0;
const TANK_Y0 = 1.0;
const TANK_H = 4.4;

/** A small reef fish (body, tail, dorsal fin) of length `len`, pointing along +x, centred on the origin. */
export function fishParts(len: number): THREE.BufferGeometry[] {
  const body = new THREE.SphereGeometry(1, 8, 6).scale(len * 0.5, len * 0.2, len * 0.1);
  const tail = new THREE.ConeGeometry(len * 0.17, len * 0.3, 4).scale(1, 1, 0.25).rotateZ(-Math.PI / 2).translate(-len * 0.58, 0, 0);
  const fin = new THREE.ConeGeometry(len * 0.1, len * 0.22, 4).scale(1, 1, 0.25).translate(-len * 0.05, len * 0.24, 0);
  return [body, tail, fin];
}

export function placed(g: THREE.BufferGeometry, x: number, y: number, z: number, ry: number): THREE.BufferGeometry {
  g.rotateY(ry);
  g.translate(x, y, z);
  return g;
}

export function buildForumAtlantis(b: WorldBuilder): void {
  const g = new THREE.Group();
  const k = new Kit();
  const stoneM = mat(0xf2ece0, 0.6);
  const sandstone = mat(0xcbb98f, 0.75);
  const gilt = gold();
  const marble = marbleWhite();
  const glowCyan = basic(0x7fe9ff);

  // ---- Base: a step, a sandstone drum, the gilt rim ----
  k.cyl(stoneM, AX, 0, AZ, 4.25, 4.45, 0.3, 36);
  k.cyl(sandstone, AX, 0.3, AZ, 3.75, 3.85, TANK_Y0 - 0.3, 36);
  k.at(gilt, new THREE.TorusGeometry(TANK_R + 0.35, 0.09, 5, 40).rotateX(Math.PI / 2), AX, TANK_Y0 + 0.02, AZ);
  k.at(gilt, new THREE.TorusGeometry(TANK_R + 0.35, 0.09, 5, 40).rotateX(Math.PI / 2), AX, TANK_Y0 - 0.55, AZ);
  // Flat podiums on the north and south faces carry the name plates
  const sheet = signAtlas(['THE FALL OF ATLANTIS', '50,000 GALLON AQUARIUM'], 'forum-atlantis', 'Georgia, "Times New Roman", serif');
  const plateM = texMat('forum-atlantis-plate', () => new THREE.MeshBasicMaterial({ map: sheet.tex }));
  for (const s of [-1, 1]) {
    k.box(stoneM, AX, 0.55, AZ + s * 4.08, 3.8, 0.9, 0.76); // (out past the step's edge, which hid the lower plate)
    k.box(gilt, AX, 1.05, AZ + s * 4.08, 3.9, 0.08, 0.86);
    k.at(plateM, quad(3.2, 0.4, 0, 1 - 1 / sheet.rows, 1, 1), AX, 0.7, AZ + s * 4.47, s > 0 ? 0 : Math.PI);
    k.at(plateM, quad(3.2, 0.4, 0, 0, 1, 1 / sheet.rows), AX, 0.28, AZ + s * 4.47, s > 0 ? 0 : Math.PI);
  }

  // ---- The tank: glass drum, lit water, a cap of lights over the rim ----
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fe4ff, transparent: true, opacity: 0.2, roughness: 0.04, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const water = new THREE.MeshBasicMaterial({ color: 0x1473ad, transparent: true, opacity: 0.34, depthWrite: false });
  const waterTop = new THREE.MeshBasicMaterial({ color: 0x8cf0ff, transparent: true, opacity: 0.6, depthWrite: false });
  const tankMid = TANK_Y0 + TANK_H / 2;
  const glassMesh = new THREE.Mesh(new THREE.CylinderGeometry(TANK_R, TANK_R, TANK_H, 40, 1, true), glass);
  glassMesh.position.set(AX, tankMid, AZ);
  glassMesh.renderOrder = 3;
  g.add(glassMesh);
  const waterMesh = new THREE.Mesh(new THREE.CylinderGeometry(TANK_R - 0.04, TANK_R - 0.04, TANK_H - 0.1, 40), water);
  waterMesh.position.set(AX, tankMid, AZ);
  waterMesh.renderOrder = 2;
  g.add(waterMesh);
  const topDisc = new THREE.Mesh(new THREE.CircleGeometry(TANK_R - 0.04, 40).rotateX(-Math.PI / 2), waterTop);
  topDisc.position.set(AX, TANK_Y0 + TANK_H - 0.1, AZ);
  g.add(topDisc);
  k.at(stoneM, new THREE.TorusGeometry(TANK_R + 0.12, 0.16, 6, 40).rotateX(Math.PI / 2), AX, TANK_Y0 + TANK_H + 0.05, AZ);
  k.at(glowCyan, new THREE.TorusGeometry(TANK_R - 0.05, 0.05, 4, 40).rotateX(Math.PI / 2), AX, TANK_Y0 + TANK_H - 0.12, AZ);
  k.at(sandstone, new THREE.CylinderGeometry(TANK_R + 0.1, TANK_R + 0.1, 0.12, 40), AX, TANK_Y0 + 0.04, AZ);

  // ---- Sunken Atlantean temple at the bottom: broken columns, a leaning lintel, a gilt trident ----
  const sand = mat(0xe0d2a6, 0.9);
  k.at(sand, new THREE.CylinderGeometry(TANK_R - 0.06, TANK_R - 0.06, 0.2, 36), AX, TANK_Y0 + 0.18, AZ);
  const ruinCol = (dx: number, dz: number, h: number, lean = 0) => {
    k.at(marble, new THREE.CylinderGeometry(0.26, 0.3, h, 10), AX + dx, TANK_Y0 + 0.28 + h / 2, AZ + dz, 0, 0, lean);
    k.box(marble, AX + dx, TANK_Y0 + 0.3, AZ + dz, 0.8, 0.14, 0.8);
  };
  ruinCol(-0.9, 0.2, 2.6);
  ruinCol(0.8, -0.2, 2.1, 0.04);
  ruinCol(0.1, 1.0, 1.1);
  ruinCol(-0.2, -1.0, 0.7);
  k.at(marble, new THREE.BoxGeometry(2.3, 0.28, 0.5), AX - 0.05, TANK_Y0 + 2.78, AZ, 0.06, 0, 0.12);
  k.at(marble, new THREE.CylinderGeometry(0.26, 0.3, 1.6, 10), AX + 1.3, TANK_Y0 + 0.45, AZ + 0.9, 0.9, 0, Math.PI / 2 - 0.08); // a fallen column
  k.at(gilt, new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6), AX + 0.2, TANK_Y0 + 1.0, AZ - 0.6);
  for (const o of [-0.16, 0, 0.16]) k.at(gilt, new THREE.ConeGeometry(0.05, 0.3, 5), AX + 0.2 + o, TANK_Y0 + 1.9, AZ - 0.6);

  // ---- Coral and rock round the edge ----
  const coralCols = [0xe2653a, 0xe35d8f, 0xf0b33c, 0x8a4fc4, 0x3fb59a, 0xd9503f].map((c) => mat(c, 0.6));
  const rock = mat(0x6b6e73, 0.9);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.3;
    const r = 1.9 + (i % 3) * 0.3;
    const cx = AX + Math.cos(a) * r;
    const cz = AZ + Math.sin(a) * r;
    const by = TANK_Y0 + 0.28;
    k.at(rock, new THREE.IcosahedronGeometry(0.34 + (i % 4) * 0.08, 0), cx, by + 0.2, cz);
    const cm = coralCols[i % coralCols.length];
    if (i % 3 === 0) {
      k.at(cm, new THREE.CylinderGeometry(0.03, 0.05, 0.9 + (i % 2) * 0.4, 5), cx, by + 0.8, cz);
      k.at(cm, new THREE.CylinderGeometry(0.03, 0.05, 0.7, 5), cx + 0.15, by + 0.7, cz + 0.05, 0, 0, -0.5);
      k.at(cm, new THREE.CylinderGeometry(0.03, 0.05, 0.6, 5), cx - 0.14, by + 0.65, cz - 0.1, 0, 0, 0.55);
    } else if (i % 3 === 1) {
      k.at(cm, new THREE.CircleGeometry(0.55, 8), cx, by + 0.75, cz, -a + Math.PI / 2);
      k.at(cm, new THREE.CylinderGeometry(0.04, 0.06, 0.5, 5), cx, by + 0.4, cz);
    } else {
      k.at(cm, new THREE.SphereGeometry(0.36, 8, 6).scale(1, 0.75, 1), cx, by + 0.45, cz);
    }
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.9;
    const kelp = mat(0x2f8a3c, 0.8);
    k.at(kelp, new THREE.ConeGeometry(0.07, 1.4 + (i % 3) * 0.5, 4), AX + Math.cos(a) * 2.5, TANK_Y0 + 0.9 + (i % 3) * 0.25, AZ + Math.sin(a) * 2.5, 0, 0, (i % 2 ? 0.1 : -0.1));
  }

  // ---- Marble sea-gods round the base: Atlas, Gadrius, Alia and Plutus ----
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const sx = AX + Math.cos(a) * 5.0;
    const sz = AZ + Math.sin(a) * 5.0;
    statue(k, marble, sx, 1.55, sz, 2.3, Math.atan2(Math.cos(a), Math.sin(a)), i % 2, stoneM);
    b.collider(sx - 0.7, sx + 0.7, sz - 0.7, sz + 0.7, 0, 1.6, true);
  }

  // ---- A blue pool of light on the travertine ----
  const glowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d')!;
    const grd = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    grd.addColorStop(0, 'rgba(120,230,255,0.75)');
    grd.addColorStop(0.55, 'rgba(70,170,230,0.35)');
    grd.addColorStop(1, 'rgba(40,120,220,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const poolGlow = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 });
  const glowDisc = new THREE.Mesh(new THREE.PlaneGeometry(15, 15).rotateX(-Math.PI / 2), poolGlow);
  glowDisc.position.set(AX, 0.06, AZ);
  g.add(glowDisc);
  k.flush(g);

  // ---- Fish: each school is a merged mesh on a pivot at the tank centre, turned a little each frame ----
  const school = (n: number, len: number, bodyC: number, finC: number, r0: number, r1: number, y0: number, y1: number, dir: 1 | -1, seed: number) => {
    const sk = new Kit();
    const bodyM = mat(bodyC, 0.5);
    const finM = mat(finC, 0.5);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + seed + Math.sin(i * 2.1) * 0.25;
      const r = r0 + (r1 - r0) * ((i * 0.618 + seed) % 1);
      const y = y0 + (y1 - y0) * ((i * 0.37 + seed * 0.5) % 1);
      const ry = -a - (dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      const [body, tail, fin] = fishParts(len * (0.85 + ((i * 7) % 5) * 0.06));
      sk.add(placed(body, Math.cos(a) * r, y, Math.sin(a) * r, ry), bodyM);
      sk.add(placed(tail, Math.cos(a) * r, y, Math.sin(a) * r, ry), finM);
      sk.add(placed(fin, Math.cos(a) * r, y, Math.sin(a) * r, ry), finM);
    }
    const pivot = new THREE.Group();
    pivot.position.set(AX, 0, AZ);
    g.add(pivot);
    sk.flush(pivot);
    return pivot;
  };
  const pivots: Array<{ p: THREE.Group; w: number; bob: number; phase: number }> = [
    { p: school(11, 0.62, 0xf59a1d, 0xffd24a, 1.7, 2.5, 2.0, 5.0, 1, 0.2), w: -0.55, bob: 0.18, phase: 0 },
    { p: school(8, 0.72, 0x2a6fd8, 0xffe14a, 1.2, 2.1, 1.8, 4.6, -1, 1.3), w: 0.38, bob: 0.22, phase: 2 },
    { p: school(6, 0.85, 0xe8e3cf, 0x232323, 1.5, 2.4, 2.6, 4.0, 1, 2.1), w: -0.26, bob: 0.15, phase: 4 },
  ];
  // The shark and the ray: built along +x about their own centres, turned to head along the pivot's tangent (+z at angle 0)
  {
    const sk = new Kit();
    const grey = mat(0x808c98, 0.5);
    const belly = mat(0xdadfe4, 0.5);
    const rayM = mat(0x6a5a7a, 0.6);
    const lay = (geo: THREE.BufferGeometry, cx: number, cy: number, cz: number, m: THREE.Material, dx: number, dy: number, dz: number) => sk.add(placed(geo.translate(dx, dy, dz), cx, cy, cz, -Math.PI / 2), m);
    lay(new THREE.SphereGeometry(1, 10, 7).scale(0.95, 0.26, 0.24), 2.2, 3.7, 0, grey, 0, 0, 0);
    lay(new THREE.SphereGeometry(1, 10, 6).scale(0.8, 0.14, 0.2), 2.2, 3.7, 0, belly, 0, -0.12, 0);
    lay(new THREE.ConeGeometry(0.2, 0.55, 4).scale(1, 1, 0.25), 2.2, 3.7, 0, grey, 0.05, 0.35, 0);
    lay(new THREE.ConeGeometry(0.22, 0.7, 4).scale(1, 1, 0.25).rotateZ(-Math.PI / 2), 2.2, 3.7, 0, grey, -1.2, 0.1, 0);
    lay(new THREE.BoxGeometry(0.35, 0.03, 0.9), 2.2, 3.7, 0, grey, 0.3, -0.08, 0);
    lay(new THREE.CircleGeometry(0.75, 4).scale(1.2, 1, 1).rotateX(-Math.PI / 2), 1.6, 4.6, 0, rayM, 0, 0, 0);
    lay(new THREE.ConeGeometry(0.03, 0.9, 4).rotateZ(-Math.PI / 2), 1.6, 4.6, 0, rayM, -0.9, 0, 0);
    const pivot = new THREE.Group();
    pivot.position.set(AX, 0, AZ);
    g.add(pivot);
    sk.flush(pivot);
    pivots.push({ p: pivot, w: -0.2, bob: 0.12, phase: 1 });
  }
  gated(b, g, -90, -24, -180, -120, 4);
  b.every((_dt, t) => {
    if (!g.visible) return;
    for (const f of pivots) {
      f.p.rotation.y = f.w * t;
      f.p.position.y = Math.sin(t * 0.7 + f.phase) * f.bob;
    }
    poolGlow.opacity = 0.5 + Math.sin(t * 1.3) * 0.08;
  });

  // ---- Collision, zone, a pickup, the crowd ----
  b.collider(AX - 3.9, AX + 3.9, AZ - 4.3, AZ + 4.3, 0, TANK_Y0 + TANK_H + 0.3, true);
  b.zone('Atlantis Aquarium • Forum Shops', AX - 6, AX + 6, AZ - 6, AZ + 6);
  b.pickup(AX + 3.3, 0.45, AZ + 4.6, 3, 'Atlantis Aquarium Glass-Tapper Pack', true);
  b.staticMarkers.push({ x: AX, z: AZ, color: '#7fe9ff', glyph: '🐠', size: 2.4 });
}
