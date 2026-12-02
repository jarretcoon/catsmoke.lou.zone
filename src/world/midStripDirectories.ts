import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { WorldBuilder } from './builder';
import { FrontCluster } from './frontKit';
import { glowMat, vcMat } from './interiorKit';
import { canvasTex } from './themedKit';

/*
 * Tenant directories for the south end of the Strip, where the shops are inside a mall, a plaza or a resort
 * and the street only sees the name over the door: Showcase Mall (east), The Park / Park MGM (west) and
 * New York-New York's Greenwich Village (west). Each is a lit freestanding sign like the ones the real
 * malls put at their entrances: black frame, a double-faced panel listing the tenants, a lit cap. They glow
 * after dark and carry the names the Strip is expected to have (Olive Garden, Burlington, Marshalls,
 * UA Showcase 8, Toscana, La Pizza e La Pasta, Coyote Ugly, Gallagher's, Nathan's ...).
 */

interface Dir {
  id: string;
  /** World position and the way it faces (+1: faces east, onto the Strip from the west side; -1: faces west). */
  x: number;
  z: number;
  face: 1 | -1;
  /** Panel size in metres (width along the sidewalk) and the canvas it is painted on. */
  w: number;
  cw: number;
  ch: number;
  kicker: string;
  title: string;
  sub: string;
  names: string[];
  footer: string;
  accent: string;
  top: string;
  bottom: string;
  cols: 1 | 2;
}

const DIRS: Dir[] = [
  {
    id: 'showcase',
    x: 23.4,
    z: 374.8,
    face: -1,
    w: 3.1,
    cw: 640,
    ch: 704,
    kicker: 'THE',
    title: 'SHOWCASE MALL',
    sub: 'FOOD • SHOPS • MOVIES',
    names: ['UA SHOWCASE 8', 'OLIVE GARDEN', 'BURLINGTON', 'MARSHALLS', 'OUTBACK STEAKHOUSE', 'SKECHERS', 'ADIDAS', 'AERIE', "RAISING CANE'S", 'SBARRO', 'POPEYES', 'HAPPY LEMON', "ROCK N' POTATO", 'HARD ROCK CAFE', 'BREWDOG', 'DEL TACO'],
    footer: "M&M'S WORLD • COCA-COLA STORE • ABC STORES",
    accent: '#ffb23c',
    top: '#102a5a',
    bottom: '#07142e',
    cols: 2,
  },
  {
    id: 'park',
    x: -19.4,
    z: 348,
    face: 1,
    w: 2.2,
    cw: 448,
    ch: 736,
    kicker: 'PARK MGM',
    title: 'THE PARK',
    sub: 'DINING • DRINKS • T-MOBILE ARENA',
    names: ['EATALY', 'LA PIZZA E LA PASTA', 'TOSCANA', 'LA LA NOODLE', 'THE CRACK SHACK', 'BEERHAUS', 'MONEYLINE BAR', 'TWIST', 'PINKBERRY', 'STARBUCKS'],
    footer: 'PARK MGM • LAS VEGAS',
    accent: '#e8c070',
    top: '#1a1e24',
    bottom: '#0b0d10',
    cols: 1,
  },
  {
    id: 'nyny',
    x: -19.4,
    z: 407.6,
    face: 1,
    w: 2.2,
    cw: 448,
    ch: 736,
    kicker: 'NEW YORK-NEW YORK',
    title: 'GREENWICH VILLAGE',
    sub: 'ON THE CASINO LEVEL',
    names: ['COYOTE UGLY', "GALLAGHER'S STEAKHOUSE", "GREENBERG'S DELI", '48TH & CREPE', 'GONZALEZ Y GONZALEZ', "NATHAN'S FAMOUS", 'SWATCH', 'STUPIDIOTIC', 'STARBUCKS'],
    footer: "HERSHEY'S • SHAKE SHACK • LUKE'S LOBSTER",
    accent: '#ff7a3c',
    top: '#2a1410',
    bottom: '#120808',
    cols: 1,
  },
];

function paint(d: Dir): (ctx: CanvasRenderingContext2D, w: number, h: number) => void {
  return (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, d.top);
    g.addColorStop(1, d.bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const serif = 'Georgia, "Times New Roman", serif';
    const sans = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle = d.accent;
    ctx.font = `600 26px ${sans}`;
    ctx.fillText(d.kicker, w / 2, 62, w - 70);
    ctx.fillStyle = '#f4efe4';
    let ts = 62;
    ctx.font = `700 ${ts}px ${serif}`;
    while (ctx.measureText(d.title).width > w - 80 && ts > 24) {
      ts -= 2;
      ctx.font = `700 ${ts}px ${serif}`;
    }
    ctx.fillText(d.title, w / 2, 122, w - 60);
    ctx.fillStyle = d.accent;
    ctx.fillRect(w * 0.16, 164, w * 0.68, 3);
    ctx.fillStyle = '#aab4c2';
    ctx.font = `500 20px ${sans}`;
    ctx.fillText(d.sub, w / 2, 198, w - 70);
    const top = 240;
    const bottom = h - 86;
    const perCol = Math.ceil(d.names.length / d.cols);
    const step = (bottom - top) / perCol;
    const colW = (w - 70) / d.cols;
    for (let c = 0; c < d.cols; c++) {
      const cx = 35 + colW * (c + 0.5);
      for (let i = 0; i < perCol; i++) {
        const name = d.names[c * perCol + i];
        if (!name) continue;
        let fs = d.cols === 2 ? 34 : 40;
        ctx.font = `500 ${fs}px ${serif}`;
        while (ctx.measureText(name).width > colW - 24 && fs > 14) {
          fs -= 1;
          ctx.font = `500 ${fs}px ${serif}`;
        }
        ctx.fillStyle = '#f2ece0';
        ctx.fillText(name, cx, top + step * (i + 0.5), colW - 20);
        if (i < perCol - 1) {
          ctx.fillStyle = 'rgba(255,255,255,0.18)';
          ctx.fillRect(cx - colW * 0.28, top + step * (i + 1) - 1, colW * 0.56, 2);
        }
      }
    }
    ctx.fillStyle = '#7e8896';
    ctx.font = `500 17px ${sans}`;
    ctx.fillText(d.footer, w / 2, h - 50, w - 60);
  };
}

export function buildMidStripDirectories(b: WorldBuilder): void {
  const steel = vcMat(0.45, 0.5);
  const black = vcMat(0.7);
  for (const d of DIRS) {
    const H = (d.w * d.ch) / d.cw;
    const c = new FrontCluster(d.x, d.z, 120);
    const k = c.k;
    k.at(d.x, 0, d.z, d.face > 0 ? Math.PI / 2 : -Math.PI / 2, () => {
      k.box(steel, 0x2a2e36, 0, 0.18, 0, d.w + 0.5, 0.36, 0.7); // plinth
      k.box(black, 0x111317, 0, 0.36 + H / 2 + 0.06, 0, d.w + 0.18, H + 0.12, 0.3); // frame
      k.box(glowMat(), 0xffe6b0, 0, H + 0.5, 0, d.w + 0.18, 0.05, 0.3); // lit cap
    });
    c.flush(b);
    // the double-faced panel: one lit material per sign
    const map = canvasTex(d.cw, d.ch, paint(d));
    const m = b.nightGlow(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.5 }), 0.22, 1.0);
    const faces: THREE.BufferGeometry[] = [];
    for (const s of [1, -1]) {
      const g = new THREE.PlaneGeometry(d.w, H);
      g.translate(0, 0, 0.155);
      g.rotateY(s > 0 ? 0 : Math.PI);
      g.rotateY(d.face > 0 ? Math.PI / 2 : -Math.PI / 2);
      g.translate(d.x, 0.42 + H / 2, d.z);
      faces.push(g);
    }
    const mesh = new THREE.Mesh(mergeGeometries(faces, false)!, m);
    b.add(mesh);
    b.collider(d.x - 0.4, d.x + 0.4, d.z - d.w / 2 - 0.25, d.z + d.w / 2 + 0.25, 0, H + 0.5, true);
  }
}
