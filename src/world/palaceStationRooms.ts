import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { R } from './interiorAtlas';
import { Kit, blackjack, glassMat, glowMat, kitSeat, ropeLine, vcMat } from './interiorKit';
import { bottle } from './barBottles';
import { by, foot, idlers, patioTable, booth, ribbon, roomShell, screens, tv } from './loungeKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { mat } from './props';
import { looksUsable } from './usable';
import { cable, floorRect, gateOf, pottedPalm, tableLamp, type Side } from './walkinKit';
import { AMBER, BRONZE, COAL, NAME, OAK, SANS, TRAVERTINE, WALNUT, highStool, nameBoard, ribColumn, seeded, shirt, sill, sitter, slab, slatLamp, throat, tray, travertine, triangles } from './palaceStationInterior';
import { BINGO, CASINO, FOOD, HOTEL_PASSAGE, LOBBY, LOUNGE, SPORTS, TO_BINGO, TO_FOOD, TO_HOTEL, TO_LOBBY, TO_LOUNGE, TO_SPORTS, TO_WALK, WALK } from '../realMap/palaceStationFacts.ts';
import './palaceStationCatalogs';

/* The rooms round Palace Station's casino: the bingo hall, the race and sports book, the food hall, the high-limit lounge, the hotel's lobby and the long walk from it. */

/** Half as thick as the shell's own wall: how far the casino's outer face lies from its line. */
const OUT = 0.6;

/** The casino's wall as a room without a wall there sees it: a panel each side of the way through and one over it, over the gap between the two buildings. */
function party(b: WorldBuilder, side: Side, face: number, edge: number, lo: number, hi: number, mid: number, half: number, top: number, h: number, wall: number): void {
  const m = mat(wall, 0.75);
  const k = new Kit();
  const into = edge > face ? 1 : -1;
  const [a, c] = [Math.min(face, edge + into * 0.06), Math.max(face, edge + into * 0.06)];
  const seg = (u0: number, u1: number, y0: number, y1: number): void => {
    if (u1 - u0 < 0.05 || y1 - y0 < 0.05) return;
    const s = edge + into * 0.09;
    if (side === 'east' || side === 'west') {
      b.box((a + c) / 2, y0, (u0 + u1) / 2, c - a, y1 - y0, u1 - u0, m, true);
      if (!y0) k.box(vcMat(0.5), COAL, s, 0.09, (u0 + u1) / 2, 0.06, 0.18, u1 - u0);
    } else {
      b.box((u0 + u1) / 2, y0, (a + c) / 2, u1 - u0, y1 - y0, c - a, m, true);
      if (!y0) k.box(vcMat(0.5), COAL, (u0 + u1) / 2, 0.09, s, u1 - u0, 0.18, 0.06);
    }
  };
  seg(lo, mid - half, 0, h);
  seg(mid + half, hi, 0, h);
  seg(mid - half, mid + half, top, h);
  k.flush(b.root);
}

/** A straight counter with clerks behind it that answers F along its whole front: `rot` the way it looks. */
function counter(f: Fitout, x: number, z: number, rot: number, w: number, look: { front: number; top: number; line: number }, use: { catalog: string; label: string; hint: string }, clerks: number, coat: number, vest: number): void {
  const at = by(x, z, rot);
  const [ax, az] = at(-w / 2 + 0.7, 1.2);
  const [bx, bz] = at(w / 2 - 0.7, 1.2);
  f.b.shopSpots.push({ kind: 'store', catalog: use.catalog, position: new THREE.Vector3(ax, 0, az), end: new THREE.Vector3(bx, 0, bz), radius: 1.7, label: use.label, hint: use.hint });
  looksUsable('desk', ...at(0, 1.2));
  f.solid(...foot(at, -w / 2, w / 2, -0.35, 0.35), 1.12, (k, ppl) => {
    k.at(x, 0, z, rot, () => {
      k.box(vcMat(0.5), look.front, 0, 0.52, 0, w, 1.04, 0.6);
      for (let i = 0; i < Math.round(w / 0.9); i++) k.box(vcMat(0.55), WALNUT, -w / 2 + 0.45 + i * 0.9, 0.55, 0.31, 0.06, 0.9, 0.04);
      k.box(vcMat(0.2, 0.25), look.top, 0, 1.08, 0.02, w + 0.14, 0.07, 0.76);
      k.box(glowMat(), look.line, 0, 0.08, 0.32, w - 0.2, 0.04, 0.03);
      for (let i = 0; i < clerks; i++) {
        const u = -w / 2 + ((i + 0.5) * w) / clerks;
        k.box(vcMat(0.4), 0x16161a, u, 1.28, -0.1, 0.42, 0.3, 0.04);
        k.box(vcMat(0.4), 0x16161a, u, 1.13, -0.1, 0.16, 0.04, 0.14);
        k.box(glowMat(), 0x86b8e0, u, 1.28, -0.125, 0.38, 0.26, 0.01);
      }
    });
    for (let i = 0; i < clerks; i++) {
      const [px, pz] = at(-w / 2 + ((i + 0.5) * w) / clerks, -0.85);
      ppl.standing.push({ x: px, z: pz, rot, shirt: coat, vest });
    }
  });
}

/** What stands in a shop window: small trains and mugs, or packets on a shelf. */
const toys = (k: Kit, x: number, z: number, i: number): void => {
  k.box(vcMat(0.6), 0xe8dcc8, x, 0.62, z, 0.62, 0.56, 0.36);
  const c = [0x8a1420, 0x2f6f82, 0x2a4a2c, 0xc8641c][i % 4];
  k.box(vcMat(0.4), c, x + 0.14, 1.08, z, 0.2, 0.28, 0.2);
  k.box(vcMat(0.4), 0x17171b, x - 0.1, 1.02, z, 0.32, 0.17, 0.17);
  k.cyl(vcMat(0.3, 0.7), 0xd4a640, x - 0.19, 1.17, z, 0.04, 0.03, 0.14, 8);
  for (const u of [-0.18, 0, 0.18]) k.cyl(vcMat(0.4, 0.5), 0xd4a640, x + u, 0.94, z + 0.1, 0.05, 0.05, 0.02, 10, 0, Math.PI / 2);
  k.box(vcMat(0.5), 0xc8a878, x, 1.62, z - 0.06, 0.74, 0.03, 0.3);
  for (let q = 0; q < 3; q++) k.cyl(vcMat(0.35), [0xf4f0e6, c, 0x17171b][q], x - 0.22 + q * 0.22, 1.71, z - 0.04, 0.055, 0.05, 0.14, 10);
};
const packets = (k: Kit, x: number, z: number, i: number): void => {
  for (let j = 0; j < 4; j++) {
    const y = 0.5 + j * 0.52;
    k.box(vcMat(0.5), 0xe8e2d6, x, y, z - 0.04, 0.86, 0.03, 0.34);
    for (let q = 0; q < 5; q++) slab(k, 'RLTF', vcMat(0.6), [0xc8202a, 0xf2c23a, 0x2a6ae8, 0x2a9a4a, 0xf4f4f0, 0xe87a24, 0x7a2ad8][(q * 3 + j * 2 + i) % 7], x - 0.33 + q * 0.165, y + 0.15, z - 0.02, 0.13, 0.2 + ((q + j) % 3) * 0.05, 0.16);
  }
};
/** A shop with such windows: they are deep, so he cannot walk into the glass. */
function windowShop(f: Fitout, x: number, z: number, rot: number, w: number, h: number, sign: Parameters<Fitout['shop']>[6], use: { catalog: string; label: string; hint: string }, goods: typeof toys): void {
  f.shop(x, z, rot, w, h, 0x3a2a24, sign, use.catalog, use.label, use.hint, 0xffecd0, undefined, goods);
  const at = by(x, z, rot);
  for (const s of [-1, 1]) f.b.collider(...foot(at, s * 1.16, s * (w / 2), 0, 0.8), 0, 2.9, true);
}

/** A framed picture on a wall: `rot` the way it looks. */
const frame = (f: Fitout, px: readonly [number, number, number, number], x: number, y: number, z: number, rot: number, w: number, h: number, wood = BRONZE): void => f.draw((k, _p, sheet) => k.at(x, y, z, rot, () => {
  k.box(vcMat(0.5), wood, 0, 0, 0, w + 0.16, h + 0.16, 0.06);
  sheet.quad(k, [...px], 0, 0, 0.035, w, h);
}));

/** A square pot with sword leaves standing in it. */
function planter(f: Fitout, x: number, z: number, pot: number): void {
  f.solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 1, (k) => {
    k.box(vcMat(0.6), pot, x, 0.34, z, 0.72, 0.68, 0.72);
    k.box(vcMat(0.95), 0x2a1c14, x, 0.69, z, 0.62, 0.02, 0.62);
    const r = seeded(Math.abs(Math.round(x * 7 + z * 3)) + 9);
    for (let i = 0; i < 16; i++) {
      const [a, tall] = [i * 2.4, 0.7 + r() * 0.9];
      slab(k, 'FK', vcMat(0.7), i % 3 ? 0x2f6a34 : 0x7aa04a, x + Math.cos(a) * 0.18, 0.66 + tall / 2, z + Math.sin(a) * 0.18, 0.09, tall, 0.015, a, Math.sin(a) * 0.16, -Math.cos(a) * 0.16);
    }
  });
}

/** A drum of coloured felt on three wires, lit from below. */
function drum(k: Kit, x: number, y: number, z: number, r: number, tall: number, color: number, cy: number): void {
  k.cyl(vcMat(0.55), color, x, y, z, r, r, tall, 30);
  k.cyl(glowMat(), 0xfff2dc, x, y - tall / 2 - 0.005, z, r - 0.07, r - 0.07, 0.012, 30);
  for (const a of [0, 2.1, 4.2]) cable(k, x + Math.cos(a) * r * 0.7, y + tall / 2, z + Math.sin(a) * r * 0.7, cy, 0x3a3a40);
}

const back = (f: Fitout, sub: string) => f.sheet.text(380, 68, 'CASINO', '#ffe0a8', '#1f1b22', SANS, sub);

// ---------------------------------------------------------------- bingo

const bingoRug = (): THREE.MeshStandardMaterial => carpet('palace-bingo', '#7c1420', (ctx, S, wrap) => {
  const r = seeded(75);
  for (let i = 0; i < 26; i++) {
    const [x, y, a] = [r() * S, r() * S, r() * Math.PI];
    const [w, h] = [34 + r() * 46, 14 + r() * 20];
    const c = ['#1c1116', '#a8202c', '#c8963c', '#4a0c16', '#1c1116'][i % 5];
    wrap(x, y, 90, (px, py) => {
      ctx.strokeStyle = c;
      ctx.lineWidth = i % 3 ? 5 : 9;
      ctx.beginPath();
      ctx.ellipse(px, py, w, h, a, 0, Math.PI * 2);
      ctx.stroke();
      if (i % 4 === 0) {
        ctx.fillStyle = c;
        ctx.fill();
      }
    });
  }
});

/** What she has called so far tonight. */
const CALLED = [4, 7, 9, 13, 18, 22, 25, 31, 36, 38, 44, 47, 52, 58, 61, 66, 69, 72, 74];

export function buildPalaceBingo(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = BINGO;
  const name = `Palace Bingo • ${NAME} Casino`;
  roomShell(b, { name, x0, x1, z0, z1, h, openings: [{ side: 'south', at: TO_BINGO.x, width: TO_BINGO.half * 2, h: 3.7 }], floor: bingoRug(), tile: 4.4, wall: 0xb8a48c, base: 0x2a1c1c, baseH: 1.2, trim: 0x8a1420, ceiling: 0x5a4a48, cans: 4.4, can: 0xffe0b8, lamp: 0xffdcb4, power: 26 });
  throat(b, 'z', z1, CASINO.z0 + OUT, TO_BINGO.x, TO_BINGO.half, 3.7);
  const f = new Fitout(b, NAME, [1024, 512]);
  const board = f.sheet.add(700, 248, (g, w, hh) => {
    g.fillStyle = '#0a1a5a';
    g.fillRect(0, 0, w, hh);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let r = 0; r < 5; r++) {
      const y = 6 + r * 48;
      g.fillStyle = ['#c8142a', '#d88a14', '#1a8a3a', '#c8142a', '#d88a14'][r];
      g.fillRect(8, y, 60, 44);
      g.fillStyle = '#ffffff';
      g.font = `bold 34px ${SANS}`;
      g.fillText('BINGO'[r], 38, y + 24);
      for (let i = 0; i < 15; i++) {
        const n = r * 15 + i + 1;
        const on = CALLED.includes(n);
        g.fillStyle = on ? '#ffe04a' : '#14288a';
        g.fillRect(74 + i * 41.4, y, 38, 44);
        g.fillStyle = on ? '#1a1408' : '#4a62c0';
        g.font = `bold ${on ? 25 : 20}px Arial, sans-serif`;
        g.fillText(String(n), 93 + i * 41.4, y + 24);
      }
    }
  });
  const now = f.sheet.add(300, 180, (g, w, hh) => {
    g.fillStyle = '#0a0a14';
    g.fillRect(0, 0, w, hh);
    g.fillStyle = '#c8142a';
    g.beginPath();
    g.arc(76, 82, 58, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(76, 82, 40, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#14141a';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `bold 20px ${SANS}`;
    g.fillText('B', 76, 64);
    g.font = `bold 38px ${SANS}`;
    g.fillText('7', 76, 92);
    g.fillStyle = '#ffd23a';
    g.font = 'bold 20px Arial, sans-serif';
    g.fillText('NEXT NUMBER', 218, 42);
    g.fillText('IN A MOMENT', 218, 68);
    g.fillStyle = '#ffffff';
    g.font = '15px Arial, sans-serif';
    g.fillText('SHE IS WARMING UP', 218, 100);
    g.fillStyle = '#7af09a';
    g.font = 'bold 21px Arial, sans-serif';
    g.fillText('COVERALL PAYS $180', w / 2, 158, w - 20);
  });
  const band = f.sheet.add(700, 54, (g, w, hh) => {
    g.fillStyle = '#10103a';
    g.fillRect(0, 0, w, hh);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 0; i < 10; i++) {
      const n = CALLED[i * 2 % CALLED.length];
      g.fillStyle = ['#c8142a', '#d88a14', '#1a8a3a', '#2a5ad8', '#8a2ac8'][i % 5];
      g.beginPath();
      g.arc(36 + i * 70, hh / 2, 24, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.font = `bold 21px ${SANS}`;
      g.fillText(String(n), 36 + i * 70, hh / 2 + 1);
    }
  });
  const out = back(f, 'QUIET ENDS HERE');
  const title = f.sheet.text(380, 60, 'CARDS & DAUBERS', '#ffffff', '#a3161f', SANS, 'NO DAUBING THE CAT');
  const card = f.sheet.add(80, 80, (g, w0, h0) => {
    g.scale(w0 / 100, h0 / 100);
    const [w, hh] = [100, 100];
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, hh);
    g.fillStyle = '#c8142a';
    g.fillRect(0, 0, w, 18);
    g.strokeStyle = '#5a5a6a';
    for (let i = 0; i <= 5; i++) {
      g.beginPath();
      g.moveTo(i * 20, 18);
      g.lineTo(i * 20, hh);
      g.moveTo(0, 18 + i * 16.4);
      g.lineTo(w, 18 + i * 16.4);
      g.stroke();
    }
    g.fillStyle = '#7a2ad8';
    for (const [x, y] of [[1, 0], [3, 1], [2, 2], [0, 3], [4, 3], [1, 4]]) {
      g.beginPath();
      g.arc(10 + x * 20, 26 + y * 16.4, 6.5, 0, Math.PI * 2);
      g.fill();
    }
  });

  // the long white tables, red chairs down both sides
  let who = 0;
  for (const x of [-188.7, -180.9]) for (let r = 0; r < 6; r++) {
    const z = -3158.6 + r * 3.6;
    f.solid(x - 2.8, x + 2.8, z - 0.45, z + 0.45, 0.77);
    for (const s of [-1, 1]) b.collider(x - 2.6, x + 2.6, z + s * 0.76 - 0.2, z + s * 0.76 + 0.2, 0, 0.45, true);
    f.draw((k, _p, sheet) => {
      k.box(vcMat(0.35), 0xf4f2ee, x, 0.745, z, 5.6, 0.05, 0.9);
      k.box(vcMat(0.5), 0x8a1420, x, 0.745, z, 5.62, 0.03, 0.92);
      k.box(vcMat(0.4, 0.3), 0x2a2a30, x, 0.9, z, 5.2, 0.24, 0.03);
      for (const u of [-2.4, 0, 2.4]) {
        k.box(vcMat(0.4, 0.6), 0x3a3a42, x + u, 0.37, z, 0.08, 0.72, 0.08);
        k.box(vcMat(0.4, 0.6), 0x3a3a42, x + u, 0.03, z, 0.1, 0.05, 0.7);
      }
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
        const u = x - 2.2 + i * 1.1;
        const g = new THREE.PlaneGeometry(0.42, 0.34);
        g.rotateX(-Math.PI / 2);
        const uv = g.getAttribute('uv');
        for (let q = 0; q < 4; q++) uv.setXY(q, (card[0] + uv.getX(q) * card[2]) / sheet.size[0], 1 - (card[1] + (1 - uv.getY(q)) * card[3]) / sheet.size[1]);
        k.add(g, sheet.lit(), 0xffffff, u, 0.775, z + s * 0.26, s > 0 ? 0 : Math.PI);
        slab(k, 'RLTFK', vcMat(0.4), [0x7a2ad8, 0xd82a8a, 0x2a9a4a, 0x2a6ae8][(i + r) % 4], u + 0.28, 0.83, z + s * 0.2, 0.045, 0.12, 0.045);
      }
    });
    f.draw((k, ppl) => {
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
        const u = x - 2.2 + i * 1.1;
        k.at(u, 0, z + s * 0.8, s > 0 ? Math.PI : 0, () => {
          slab(k, 'RLTFK', vcMat(0.7), 0xa8182a, 0, 0.42, 0, 0.5, 0.12, 0.48);
          k.box(vcMat(0.7), 0xa8182a, 0, 0.84, -0.24, 0.5, 0.78, 0.09, 0, -0.08);
          slab(k, 'RLFK', vcMat(0.5), 0x2a1a18, 0, 0.18, 0, 0.42, 0.34, 0.4);
          kitSeat(k, 'chair', 0, 0, 0.48, 0);
        });
        if ((++who * 7) % 19 < 8) sitter(ppl, u, z + s * 0.78, s > 0 ? Math.PI : 0, who * 5, 0.02);
      }
    });
  }

  // the caller's stage: a low deck, a black desk, the machine with the balls, the board
  const [sx, sz, D] = [-184.8, z0 + 0.4, 0.34];
  f.solid(sx - 6, sx + 6, sz, sz + 3.2, D, (k) => {
    k.box(vcMat(0.6), 0x241a1c, sx, D / 2, sz + 1.6, 12, D, 3.2);
    k.box(vcMat(0.9), 0x5a1420, sx, D + 0.004, sz + 1.6, 11.8, 0.01, 3.05);
    k.box(glowMat(), 0xff5a4a, sx, D - 0.06, sz + 3.21, 11.8, 0.03, 0.02);
    // dark panels hung with chrome loops, the board between them
    for (const s of [-1, 1]) {
      k.box(vcMat(0.5), 0x17141c, sx + s * 5.4, 2.65, sz + 0.06, 1.9, 4, 0.1);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) {
        const g = new THREE.TorusGeometry(0.27, 0.02, 4, 14);
        k.add(g, vcMat(0.2, 0.9), 0xc8ccd4, sx + s * 5.4 - 0.56 + i * 0.56, 1 + j * 0.62, sz + 0.14);
      }
    }
  });
  f.draw((k, ppl, sheet) => {
    k.box(vcMat(0.4), 0x0c0c14, sx, 2.95, sz + 0.1, 8.5, 3.5, 0.16);
    k.box(vcMat(0.3, 0.7), 0xc8ccd4, sx, 4.68, sz + 0.2, 8.5, 0.05, 0.04);
    k.box(vcMat(0.3, 0.7), 0xc8ccd4, sx, 1.22, sz + 0.2, 8.5, 0.05, 0.04);
    sheet.quad(k, board, sx, 2.95, sz + 0.19, 8.2, 3.35);
    // the desk and the woman the hall is listening to
    k.box(vcMat(0.35), 0x101014, sx, D + 0.5, sz + 2.3, 3.6, 1, 0.7);
    k.box(vcMat(0.25), 0xf4f4f0, sx, D + 0.86, sz + 2.66, 3.6, 0.05, 0.02);
    k.box(vcMat(0.25), 0x1c1c22, sx, D + 1.03, sz + 2.3, 3.8, 0.06, 0.85);
    k.cyl(vcMat(0.4, 0.6), 0x2a2a30, sx - 0.2, D + 1.2, sz + 2.4, 0.012, 0.012, 0.32, 6);
    k.add(new THREE.SphereGeometry(0.04, 8, 6), vcMat(0.5), 0x101014, sx - 0.2, D + 1.38, sz + 2.36);
    k.cyl(vcMat(0.4, 0.5), 0x2a2a34, sx + 1.2, D + 1.16, sz + 2.3, 0.26, 0.3, 0.22, 14);
    k.add(new THREE.SphereGeometry(0.34, 16, 12), glassMat(), 0xffffff, sx + 1.2, D + 1.58, sz + 2.3);
    const r = seeded(7);
    for (let i = 0; i < 22; i++) {
      const [a, q] = [r() * Math.PI * 2, Math.sqrt(r()) * 0.24];
      k.add(new THREE.SphereGeometry(0.05, 7, 5), vcMat(0.4), [0xf4f4f0, 0xd8202a, 0xf2c23a, 0x2a6ae8, 0x2a9a4a][i % 5], sx + 1.2 + Math.cos(a) * q, D + 1.36 + r() * 0.34, sz + 2.3 + Math.sin(a) * q);
    }
    ppl.standing.push({ x: sx - 0.3, y: D, z: sz + 1.6, rot: 0, shirt: 0xc8142a, vest: 0x17171b }, { x: sx + 1.5, y: D, z: sz + 1.55, rot: 0.2, shirt: 0xf4f4f0, vest: 0x17171b });
  });
  b.collider(sx - 1.9, sx + 1.9, sz + 1.9, sz + 2.7, 0, 1.4, true);
  b.pickup(-190.1, 0.75, sz + 0.7, 6, 'Pack Behind the Bingo Board', true);
  // screens: one each side of the stage, bands of the last balls round the hall
  f.draw((k, _p, sheet) => {
    for (const [x, z, ry] of [[-192.4, z0 + 0.55, 0], [-174.4, z0 + 0.55, 0], [x0 + 0.5, -3148, Math.PI / 2], [x1 - 0.5, -3159.4, -Math.PI / 2], [-190.4, z1 - 0.5, Math.PI]] as const) tv(k, sheet, now, x, 3.1, z, ry === 0 ? 2.2 : 2.6, ry);
    for (const [x, z, ry] of [[x0 + 0.5, -3160.4, Math.PI / 2], [x0 + 0.5, -3140.4, Math.PI / 2], [x1 - 0.5, -3143, -Math.PI / 2], [-183.2, z1 - 0.5, Math.PI]] as const) k.at(x, 3.9, z, ry, () => {
      k.box(vcMat(0.5), 0x101014, 0, 0, 0, 9, 0.8, 0.08);
      sheet.quad(k, band, 0, 0, 0.045, 8.8, 0.68);
    });
    nameBoard(k, sheet, out, TO_BINGO.x, z1 - 0.5, Math.PI, 3.6, 3.95);
  });
  // the dark oval of the ceiling, and drums with lit undersides hung in it at every height
  f.draw((k) => {
    const g = new THREE.CircleGeometry(1, 44);
    g.rotateX(Math.PI / 2);
    g.scale(9.6, 1, 13.6);
    k.add(g, vcMat(0.9), 0x1a1418, -183.4, h - 0.06, -3151);
    ribbon(k, Array.from({ length: 16 }, (_, i) => [-183.4 + Math.cos((i / 16) * Math.PI * 2) * 9.7, -3151 + Math.sin((i / 16) * Math.PI * 2) * 13.7] as const), h - 0.1, 0xd8b078, 0xffd8a0, 0.3);
  });
  f.draw((k) => {
    for (const [i, [x, z, r, y]] of ([[-188.6, -3157, 1.25, 4.1], [-181.4, -3158.6, 0.9, 3.7], [-184.6, -3153.4, 1.5, 4.25], [-179.4, -3151.4, 1.1, 3.8], [-189.4, -3149.6, 0.95, 3.75], [-184.2, -3146.4, 1.2, 4.05], [-188.4, -3142.8, 1.3, 4.2], [-180.2, -3143.8, 1, 3.7]] as const).entries()) drum(k, x, y, z, r, 0.34, i % 2 ? 0xe8a82a : 0xc8182a, h);
  });
  // cards at the counter by the door, and something quiet to eat
  counter(f, -184.6, z1 - 2, Math.PI, 7, { front: 0x3a1a1c, top: 0x1c1c22, line: 0xff5a4a }, { catalog: 'pst-bingo', label: 'Palace Bingo Cards', hint: 'a pack, the big pack, a purple dauber' }, 3, 0xf4f4f0, 0xa3161f);
  f.draw((k, _p, sheet) => {
    k.box(vcMat(0.5), 0x3a1a1c, -184.6, 2.55, z1 - 0.46, 7, 1, 0.08);
    sheet.quad(k, title, -184.6, 2.55, z1 - 0.51, 5, 0.79, Math.PI);
    for (let i = 0; i < 12; i++) k.box(vcMat(0.6), [0xf2c23a, 0x7a2ad8, 0xd82a8a, 0x2a9a4a, 0x2a6ae8, 0xf4f4f0][i % 6], -187.4 + i * 0.5, 1.3, z1 - 0.62, 0.34, 0.24, 0.2);
    k.box(vcMat(0.5), 0x3a1a1c, -184.6, 1.14, z1 - 0.62, 6.4, 0.06, 0.4);
    ropeLine(k, -189.6, z1 - 3.7, -186.4, z1 - 3.7, 0xc8ccd4, 0xa3161f);
  });
  idlers(f, [[-183.4, z1 - 3.1, 0.1, 0x5a6a3a], [-186.6, z1 - 3.1, -0.1, 0xd86aa8], [-187.5, z1 - 3.2, 1.4, 0x3ab8c8]]);
  f.food(x1 - 0.46, -3151, -Math.PI / 2, 7, 3, 0xa3161f, { text: 'BINGO SNACKS', fg: '#ffe2a8', bg: '#2a1216', sub: 'CHEW BETWEEN NUMBERS' }, 'pst-bingosnack', 'Bingo Snack Bar (Palace Station)', 'a hot dog, nachos, a very quiet candy bar', 0xff9a6a, [0xe8a83a, 0xc8502a], { shirt: 0xf4f4f0, vest: 0xa3161f });
  // he can play from either end of the aisle: a seat, or standing on one
  b.shopSpots.push({ kind: 'store', gaming: true, catalog: 'pst-bingo', position: new THREE.Vector3(-184.8, 0, -3158), end: new THREE.Vector3(-184.8, 0, -3141), radius: 1.2, label: 'Palace Bingo', hint: 'a pack of cards for the next game' });
  f.finish('palace-bingo', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: TO_BINGO.x, width: TO_BINGO.half * 2 }]));
}

// ---------------------------------------------------------------- the race and sports book

const bookRug = (): THREE.MeshStandardMaterial => carpet('palace-book', '#1c1a20', (ctx, S) => {
  const n = 8;
  const q = S / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    ctx.fillStyle = ['#26222a', '#332a2c', '#5a2420', '#1c1a20', '#8a5a34'][(i * 3 + j * 5 + ((i * j) % 3)) % 5];
    ctx.beginPath();
    ctx.moveTo(i * q, j * q);
    ctx.lineTo((i + 1) * q, j * q);
    ctx.lineTo((i + ((j % 2) ? 1 : 0)) * q, (j + 1) * q);
    ctx.fill();
  }
});

const TEAMS = ['CATS', 'DOGS', 'RAIDERS', 'KNIGHTS', 'ACES', 'PIGEONS', 'RATS', 'LOUNGERS', 'NAPPERS', 'MICE', 'OWLS', 'KOI'] as const;
const BAR2: BarLook = { top: 0xd8d2c8, front: 0x5a3a24, trim: 0x2a2a2e, stool: 0x6a3a22, glow: 0xffb45a, bartender: [0x2a2a30, 0x5a3a24] };

export function buildPalaceSports(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = SPORTS;
  roomShell(b, { name: `Race & Sports Book • ${NAME} Casino`, x0, x1, z0, z1, h, open: ['west'], floor: bookRug(), tile: 4, wall: 0x5a4a42, base: WALNUT, baseH: 1.3, trim: 0x2a2024, ceiling: 0x17151a, cans: 4.2, can: 0xffdcae, lamp: 0xffd2a0, power: 22 });
  party(b, 'west', CASINO.x1 + OUT, x0, z0, z1, TO_SPORTS.z, TO_SPORTS.half, 3.9, h, 0x5a4a42);
  sill(b, CASINO.x1 - OUT, x0 + 0.1, TO_SPORTS.z - TO_SPORTS.half, TO_SPORTS.z + TO_SPORTS.half);
  const f = new Fitout(b, NAME, [1024, 512]);
  const px = screens(f, 5);
  const odds = [0, 1, 2].map((q) => f.sheet.add(230, 168, (g, w, hh) => {
    g.fillStyle = '#05070c';
    g.fillRect(0, 0, w, hh);
    g.fillStyle = ['#c8202a', '#1a7a3a', '#2a4ac8'][q];
    g.fillRect(0, 0, w, 20);
    g.fillStyle = '#ffffff';
    g.font = 'bold 14px Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(['PRO FOOTBALL', 'BASKETBALL', 'RACES: ALL OF THEM'][q], w / 2, 11);
    for (let i = 0; i < 9; i++) {
      const y = 30 + i * 15.6;
      g.font = 'bold 12px "Courier New", monospace';
      g.textAlign = 'left';
      g.fillStyle = i % 2 ? '#ffffff' : '#ffd23a';
      g.fillText(q === 2 ? `${i + 1} ${['LASER POINTER', 'CLOSED DOOR', 'FULL BOWL', 'BOX TOO SMALL', 'RED DOT', 'NAP TIME', 'VET DAY', 'TUNA RUN', 'THREE A.M.'][i]}` : TEAMS[(i + q * 5) % 12], 6, y);
      g.textAlign = 'right';
      g.fillStyle = i % 3 ? '#3ae86a' : '#ff4a3a';
      g.fillText(q === 2 ? `${[9, 4, 7, 12, 3, 20, 99, 6, 2][i]}-1` : `${i % 2 ? '+' : '-'}${3 + ((i * 7 + q) % 9)}`, w - 62, y);
      g.fillStyle = '#ff9a3a';
      g.fillText(q === 2 ? '' : `${41 + ((i * 11 + q * 3) % 17)}.5`, w - 8, y);
    }
  }));
  const back1 = back(f, 'WHERE THE WINNINGS GO');
  const title = f.sheet.text(500, 80, 'RACE & SPORTS BOOK', '#7af09a', '#0c0f14', SANS, 'BET HERE  •  TICKETS GO TO THE SAME PLACE');
  const social = f.sheet.text(500, 80, 'TAILGATE SOCIAL', '#ffe2b0', '#2a1a10', SANS, 'EVERY GAME, ALL AT ONCE');
  // ten sets over ten boards
  for (const part of [0, 1]) f.draw((k, _p, sheet) => {
    for (let i = part * 5; i < part * 5 + 5; i++) {
      const z = -3126.2 + i * 2.2;
      tv(k, sheet, px[(i * 3 + (i >> 2)) % 5], x1 - 0.5, 4.75, z, 2.08, -Math.PI / 2);
      k.box(vcMat(0.5), 0x101014, x1 - 0.48, 3.18, z, 0.1, 1.62, 2.14);
      sheet.quad(k, odds[i % 3], x1 - 0.54, 3.18, z, 2.06, 1.52, -Math.PI / 2);
      k.box(vcMat(0.4, 0.6), 0x3a3a42, x1 - 0.5, 3.96, z + 1.1, 0.1, 3.3, 0.05);
    }
    if (part) {
      k.box(vcMat(0.5), 0x0c0f14, x1 - 0.48, 2, -3114, 0.1, 0.72, 5);
      sheet.quad(k, title, x1 - 0.54, 2, -3114, 4.4, 0.7, -Math.PI / 2);
    }
  });
  counter(f, -85.4, -3114, -Math.PI / 2, 10, { front: 0x4a2c1c, top: 0x1c1a1e, line: 0x7af09a }, { catalog: 'pst-book', label: 'Race & Sports Book (Palace Station)', hint: 'a side, a parlay, the 7 horse' }, 5, 0xf4f4f0, 0x1a4a2a);
  // counters to sit and suffer at, red high-back stools
  let n = 0;
  for (const x of [-101, -97, -93]) for (const z of [-3115.8, -3108.8]) {
    f.solid(x - 0.32, x + 0.32, z - 2.5, z + 2.5, 1.12, (k, ppl) => {
      k.box(vcMat(0.55), WALNUT, x, 0.52, z, 0.5, 1.04, 5);
      k.box(vcMat(0.2, 0.25), 0x1c1a1e, x, 1.08, z, 0.72, 0.07, 5.1);
      k.box(vcMat(0.35, 0.7), BRONZE, x - 0.36, 0.2, z, 0.05, 0.05, 4.9);
      for (let i = 0; i < 5; i++) {
        const u = z - 2 + i;
        highStool(k, x - 0.66, u, Math.PI / 2, 0xa8182a, 0xa8182a, 0x2a1812);
        k.box(vcMat(0.8), 0xf4f0e4, x + 0.04, 1.125, u + 0.1, 0.2, 0.006, 0.28, 0.2);
        k.cyl(vcMat(0.3), 0xe0a02a, x + 0.12, 1.2, u - 0.24, 0.04, 0.034, 0.16, 8);
        if ((++n * 5) % 11 < 5) sitter(ppl, x - 0.64, u, Math.PI / 2, n * 3);
      }
    });
  }
  // the bar at the north end, under a roof of timber
  f.bar(-98.5, -3123.2, 10, 2.8, BAR2, 'pst-tailgate', 'Tailgate Social (Palace Station)', 'a pitcher, smoked wings, three small burgers', 411);
  b.shopSpots.push({ kind: 'bar', catalog: 'pst-tailgate', position: new THREE.Vector3(-102.7, 0, -3125.9), end: new THREE.Vector3(-94.3, 0, -3125.9), radius: 1.6, label: 'Tailgate Social (Palace Station)', hint: 'a pitcher, smoked wings, three small burgers' });
  f.draw((k) => {
    const wood = vcMat(0.8);
    for (const z of [-3125.4, -3121]) k.box(wood, 0x7a4f30, -98.5, 4.5, z, 13.6, 0.26, 0.2);
    for (let i = 0; i < 6; i++) {
      const x = -104.75 + i * 2.5;
      k.box(wood, 0x8a5c38, x, 4.72, -3123.2, 0.2, 0.22, 5.2);
      k.box(wood, 0x8a5c38, x, 5.36, -3123.2, 0.16, 1.2, 0.18);
      for (const s of [-1, 1]) k.box(wood, 0x6a4428, x, 5.3, -3123.2 + s * 1.2, 0.14, 0.18, 2.6, 0, s * 0.42);
    }
    for (const x of [-102.2, -98.5, -94.8]) {
      const g = new THREE.TorusGeometry(0.8, 0.05, 6, 24);
      g.rotateX(Math.PI / 2);
      k.add(g, vcMat(0.4, 0.6), 0x2a2a2e, x, 3.5, -3123.2);
      for (let i = 0; i < 8; i++) k.add(new THREE.SphereGeometry(0.09, 8, 6), glowMat(), 0xffdca4, x + Math.cos(i * 0.785) * 0.8, 3.4, -3123.2 + Math.sin(i * 0.785) * 0.8);
      for (const a of [0, 2.1, 4.2]) cable(k, x + Math.cos(a) * 0.8, 3.5, -3123.2 + Math.sin(a) * 0.8, 4.6, 0x2a2a2e);
    }
  });
  f.draw((k, _p, sheet) => {
    k.box(vcMat(0.6), 0x2a1a10, -98.5, 3.1, z0 + 0.46, 6.4, 1.1, 0.1);
    sheet.quad(k, social, -98.5, 3.1, z0 + 0.52, 6, 0.96);
    for (const [i, x] of [-106.6, -103.4, -93.6, -90.4].entries()) tv(k, sheet, px[(i + 1) % 5], x, 3.1, z0 + 0.5, 2.4, 0);
    for (const [i, x] of [-107.2, -102, -96.8, -91.6].entries()) tv(k, sheet, px[(i * 2) % 5], x, 3.2, z1 - 0.5, 2.6, Math.PI);
    nameBoard(k, sheet, back1, x0 + 0.2, TO_SPORTS.z, Math.PI / 2, 3.8, 4.4);
  });
  // a corner with sofas for whoever has already lost
  f.sofa(-107.6, -3105.8, Math.PI, 3.2, 0x6a3a22, 0x2a1a12, [-0.9]);
  f.chair(-109.9, -3107.6, Math.PI / 2, 0x6a3a22, 0x2a1a12, true);
  f.lowTable(-107.6, -3107.5, 0x2a2428, 0x8f6238);
  idlers(f, [[-87.2, -3116.2, Math.PI / 2, 0xe8a02a], [-87.1, -3111.6, Math.PI / 2, 0x2a5ad8], [-104.6, -3119.4, 2.4, 0x3ab8c8], [-103.7, -3119.6, -2.2, 0xd83a3a]]);
  f.finish('palace-sports', gateOf(x0, x1, z0, z1, h, [{ side: 'west', at: TO_SPORTS.z, width: TO_SPORTS.half * 2 }]));
}

// ---------------------------------------------------------------- the food hall

const foodTile = (): THREE.MeshStandardMaterial => carpet('palace-food', '#d8d0c4', (ctx, S) => {
  const n = 8;
  const q = S / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    ctx.fillStyle = ['#ded6ca', '#cfc6b8', '#e6dfd4', '#c4b9a8', '#8a6a4c', '#d8d0c4', '#5a4438'][(i * 5 + j * 3 + ((i * j) % 4)) % 7];
    ctx.fillRect(i * q + 1, j * q + 1, q - 2, q - 2);
  }
}, 0.6);

export function buildPalaceFood(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = FOOD;
  roomShell(b, { name: `Food Hall • ${NAME} Casino`, x0, x1, z0, z1, h, open: ['west'], floor: foodTile(), tile: 4.8, wall: 0xd2c2aa, base: OAK, baseH: 1.2, trim: BRONZE, ceiling: 0x4a4046, cans: 3.6, can: 0xffecd0, lamp: 0xffe4c0, power: 24 });
  party(b, 'west', CASINO.x1 + OUT, x0, z0, z1, TO_FOOD.z, TO_FOOD.half, 3.9, h, 0xd2c2aa);
  sill(b, CASINO.x1 - OUT, x0 + 0.1, TO_FOOD.z - TO_FOOD.half, TO_FOOD.z + TO_FOOD.half);
  const f = new Fitout(b, NAME, [1024, 512]);
  const place = `${NAME} food hall`;
  f.food(-101, z0 + 0.46, 0, 10, 4, 0xb01824, { text: 'PANDA EXPRESS', fg: '#ffffff', bg: '#c41428', sub: 'GOURMET CHINESE FOOD' }, 'pst-panda', `Panda Express (${place})`, 'orange chicken, chow mein, a fortune', 0xffe0b0, [0xe87a24, 0x8a3a1a], { shirt: 0xc41428, vest: 0x17171b });
  f.food(-89.6, z0 + 0.46, 0, 9, 4, 0x0f4632, { text: 'WINGSTOP', fg: '#f4f0e0', bg: '#0f4632', family: 'Rockwell, Georgia, serif', sub: 'THE WING EXPERTS' }, 'pst-wingstop', `Wingstop (${place})`, 'lemon pepper wings, fries, a cup of ranch', 0xffe8a0, [0xb8501c, 0xe8b83a], { shirt: 0x0f4632, vest: 0x17171b });
  f.food(-101, z1 - 0.46, Math.PI, 10, 4, 0xe8e6e0, { text: 'JOHNNY ROCKETS', fg: '#ffffff', bg: '#c8142a', family: 'Georgia, serif', sub: 'THE ORIGINAL HAMBURGER' }, 'pst-rockets', `Johnny Rockets (${place})`, 'a burger, a shake, onion rings', 0xffd0c0, [0xb8642a, 0xf0d8a0], { shirt: 0xf4f4f0, vest: 0xc8142a });
  f.food(-89.6, z1 - 0.46, Math.PI, 9, 4, 0xc8641c, { text: 'LINDO MICHOACÁN', fg: '#ffe2a0', bg: '#7a1a2a', family: 'Georgia, serif', sub: 'GOURMET MEXICAN' }, 'pst-lindo', `Lindo Michoacán (${place})`, 'carnitas, street tacos, a churro', 0xffc880, [0xc8823c, 0x5a8a3a], { shirt: 0xf4f4f0, vest: 0x7a1a2a });
  for (let i = 0; i < 6; i++) for (const [j, z] of [-3098.4, -3091.6].entries()) patioTable(f, -105 + i * 3.4, z, [0xe8e0d2, 0xc8a878][(i + j) % 2], [0xb06a34, 0x2f7f94][(i + j) % 2], 0x2a2a2e, [2, 0, 3, 1, 2, 1, 1, 2, 0, 3, 1, 2][i * 2 + j]);
  for (const [i, z] of [-3098.6, -3095, -3091.4].entries()) booth(f, x1 - 1.25, z, Math.PI / 2, 0xb05a2c, 0xe8e0d2, i !== 1);
  const back2 = back(f, 'NAPKINS ON YOUR WAY OUT');
  const eat = f.sheet.text(500, 80, 'FOOD HALL', '#ffffff', '#c8641c', SANS, 'EAT FIRST. BET LATER. EAT AGAIN.');
  f.draw((k, _p, sheet) => {
    nameBoard(k, sheet, back2, x0 + 0.2, TO_FOOD.z, Math.PI / 2, 3.8, 4.28);
    k.box(vcMat(0.6), COAL, x1 - 0.47, 2.7, TO_FOOD.z, 0.1, 1.2, 6.6);
    sheet.quad(k, eat, x1 - 0.53, 2.7, TO_FOOD.z, 6.2, 0.99, -Math.PI / 2);
    // a lane of warm drums down the middle, slats of oak between them
    for (let i = 0; i < 6; i++) drum(k, -106.5 + i * 4.2, 3.85, TO_FOOD.z, 0.72, 0.44, [0xc8641c, 0x2f7f94, 0xb01824][i % 3], h - 0.28);
    for (let i = 0; i < 24; i++) k.box(vcMat(0.7), OAK, x0 + 1.4 + i * 1.18, h - 0.16, TO_FOOD.z, 0.1, 0.26, 5.6);
  });
  for (const [x, z] of [[-109.8, -3101.8], [-109.8, -3088.2], [-83.2, -3101.8], [-83.2, -3088.2]] as const) planter(f, x, z, 0x5a4438);
  idlers(f, [[-103.2, -3101.7, Math.PI, 0x2a5ad8], [-104, -3101.5, Math.PI, 0xf2f2f2], [-91.6, -3101.7, Math.PI + 0.2, 0xe8a02a], [-98.8, -3088.4, 0.1, 0x8a3ad8], [-87.3, -3088.4, -0.1, 0x3ab8c8], [-86.4, -3088.6, 0.2, 0x5a6a3a]]);
  f.finish('palace-food', gateOf(x0, x1, z0, z1, h, [{ side: 'west', at: TO_FOOD.z, width: TO_FOOD.half * 2 }]));
}

// ---------------------------------------------------------------- the high-limit lounge

const hexRug = (): THREE.MeshStandardMaterial => carpet('palace-hex', '#17223c', (ctx, S) => {
  const r = seeded(660);
  const cols = 6;
  const w = S / cols;
  const rows = 6; // (squeezed a little so that they close on themselves)
  const hh = S / rows;
  for (let j = -1; j <= rows; j++) for (let i = -1; i <= cols; i++) {
    const [x, y] = [(i + 0.5 + (((j % 2) + 2) % 2) / 2) * w, (j + 0.5) * hh];
    ctx.strokeStyle = '#33456e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let q = 0; q < 6; q++) {
      const a = (q / 6) * Math.PI * 2 + Math.PI / 6;
      ctx[q ? 'lineTo' : 'moveTo'](x + Math.cos(a) * w * 0.56, y + Math.sin(a) * hh * 0.64);
    }
    ctx.closePath();
    ctx.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const [x, y, len, a] = [60 + r() * (S - 120), 60 + r() * (S - 120), 26 + r() * 40, 0.5 + r() * 0.7];
    ctx.strokeStyle = ['rgba(206,190,160,0.34)', 'rgba(150,132,112,0.34)', 'rgba(90,120,170,0.5)'][i % 3];
    ctx.lineWidth = 4 + r() * 11;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + 6, y + Math.sin(a) * len * 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
});

export function buildPalaceLounge(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = LOUNGE;
  const BLUE = 0x24508a;
  roomShell(b, { name: `High Limit Lounge • ${NAME} Casino`, x0, x1, z0, z1, h, open: ['north'], floor: hexRug(), tile: 3.4, wall: 0x6a452f, base: WALNUT, baseH: 1.4, trim: 0x2c1a12, ceiling: 0x6a5a56, cans: 3.4, can: 0xffe2b8, lamp: 0xffd8ae, power: 26 });
  party(b, 'north', CASINO.z1 + OUT, z0, x0, x1, TO_LOUNGE.x, TO_LOUNGE.half, 3.9, h, 0x6a452f);
  sill(b, TO_LOUNGE.x - TO_LOUNGE.half, TO_LOUNGE.x + TO_LOUNGE.half, CASINO.z1 - OUT, z0 + 0.1);
  const f = new Fitout(b, NAME, [1024, 256]);
  const px = screens(f, 2);
  const back3 = back(f, 'THE NOISY PART');
  const art = f.sheet.add(230, 130, (g, w, hh) => {
    g.fillStyle = '#efe6d4';
    g.fillRect(0, 0, w, hh);
    const r = seeded(19);
    for (let i = 0; i < 46; i++) {
      g.fillStyle = ['#17223c', '#c8202a', '#e8842a', '#17171b', '#f6efe0', '#2a4a7a'][Math.floor(r() * 6)];
      g.save();
      g.translate(r() * w, r() * hh);
      g.rotate((r() - 0.5) * 1.6);
      g.fillRect(-30 * r() - 6, -4, 24 + r() * 68, 3 + r() * 14);
      g.restore();
    }
  });
  // tables: tan leather rails, dark felt
  for (const [i, [x, z, vip]] of ([[-153.6, -3082, true], [-140.4, -3082, false], [-153.6, -3077, false], [-140.4, -3077, true]] as const).entries()) {
    b.collider(x - 1.9, x + 1.9, z - 1, z + 1, 0, 1.1);
    b.gamblingSpots.push({ id: `palace-station-lounge-${i}`, casinoName: NAME, gameType: 'blackjack', position: new THREE.Vector3(x, 0, z), label: vip ? 'High Limit Lounge Blackjack ($100 minimum)' : 'High Limit Lounge Blackjack', vipOnly: vip });
    f.draw((k, ppl) => blackjack(k, x, z, 0, { felt: 0x4a5a88, rail: 0xb98a58, wood: WALNUT, trim: BRONZE, seat: BLUE, dealerShirt: 0xf4f4f0, dealerVest: 0x17223c }, ppl, 51 + i * 8, vip ? R.limit100 : R.limit25));
  }
  // blue leather chairs by twos, a walnut stand with a striped stone top between them
  for (const [x, z, rot, a, c] of [[x0 + 1.1, -3078, Math.PI / 2, true, false], [x1 - 1.1, -3078, -Math.PI / 2, false, true], [x0 + 1.1, -3070.9, Math.PI / 2, false, false], [x1 - 1.1, -3070.9, -Math.PI / 2, true, false]] as const) {
    const at = by(x, z, rot);
    f.chair(...at(-1.15, 0), rot, BLUE, 0x6a3a22, a);
    f.chair(...at(1.15, 0), rot, BLUE, 0x6a3a22, c);
    f.solid(x - 0.34, x + 0.34, z - 0.34, z + 0.34, 0.62, (k) => {
      k.box(vcMat(0.5), WALNUT, x, 0.28, z, 0.56, 0.54, 0.56);
      for (let i = 0; i < 5; i++) k.box(vcMat(0.25), i % 2 ? 0x8a7a6c : 0xe8e0d4, x, 0.58, z - 0.27 + i * 0.135, 0.68, 0.06, 0.135);
      tableLamp(k, x, 0.61, z, 0xffdca8);
    });
  }
  // the bar: a set in the middle, lit shelves each side of it
  const [bx, W] = [TO_LOUNGE.x, 12] as const;
  const wall = z1 - 0.4;
  const cz = wall - 2.6;
  b.shopSpots.push({ kind: 'bar', catalog: 'pst-lounge', position: new THREE.Vector3(bx - W / 2 + 0.8, 0, cz - 1.5), end: new THREE.Vector3(bx + W / 2 - 0.8, 0, cz - 1.5), radius: 1.8, label: 'High Limit Lounge Bar (Palace Station)', hint: 'an old fashioned, the good cognac, warm cashews' });
  looksUsable('bar', bx, cz - 1.5);
  f.solid(bx - W / 2, bx + W / 2, cz - 0.35, cz + 0.35, 1.15, (k, ppl) => {
    k.box(vcMat(0.5), WALNUT, bx, 0.53, cz, W, 1.06, 0.6);
    for (let i = 0; i < 15; i++) k.box(vcMat(0.55), i % 2 ? 0x6a4630 : 0x54341f, bx - W / 2 + 0.4 + i * 0.8, 0.55, cz - 0.32, 0.74, 0.92, 0.04);
    k.box(vcMat(0.2, 0.2), 0xe8e0d4, bx, 1.1, cz - 0.02, W + 0.2, 0.08, 0.84);
    k.box(glowMat(), 0xffc890, bx, 1.04, cz - 0.4, W, 0.02, 0.03);
    for (let i = 0; i < 9; i++) {
      const x = bx - 4.8 + i * 1.2;
      highStool(k, x, cz - 0.72, 0, BLUE, 0x2a5a98, 0x3a2216);
      if ([1, 2, 5, 7].includes(i)) sitter(ppl, x, cz - 0.7, 0, i * 7 + 4);
      k.cyl(vcMat(0.25), 0xd8a050, x + 0.2, 1.2, cz - 0.16, 0.04, 0.034, 0.1, 8);
    }
    for (const u of [-2.6, 2.2]) ppl.standing.push({ x: bx + u, z: cz + 0.95, rot: Math.PI, shirt: 0xf4f4f0, vest: 0x17223c });
  });
  for (const s of [-1, 1]) b.collider(bx + s * (W / 2 - 0.1) - 0.1, bx + s * (W / 2 - 0.1) + 0.1, cz + 0.35, wall, 0, 1.15, true);
  f.solid(bx - W / 2, bx + W / 2, wall - 0.5, wall, 3.2, (k, _p, sheet) => {
    k.box(vcMat(0.5), WALNUT, bx, 0.5, wall - 0.25, W, 1, 0.5);
    k.box(vcMat(0.5), 0x2c1a12, bx, 1.95, wall - 0.04, W, 2.9, 0.06);
    k.box(vcMat(0.5), WALNUT, bx, 3.28, wall - 0.25, W + 0.2, 0.2, 0.54);
    for (const s of [-1, 1]) {
      const c = bx + s * 3.75;
      k.box(glowMat(), 0xffc070, c, 2.1, wall - 0.08, 4.2, 2.1, 0.02);
      for (const y of [1.06, 1.72, 2.38]) {
        k.box(vcMat(0.25, 0.3), 0x3a2418, c, y, wall - 0.26, 4.3, 0.04, 0.36);
        for (let i = 0; i < 12; i++) bottle(k, [0x8a4a1a, 0x2a5a3a, 0xd8c89a, 0xb8702a, 0x6a1a1a, 0xe8e0d0, 0x3a6a9a][(i * 3 + Math.round(y * 7)) % 7], c - 1.98 + i * 0.36, y + 0.24, wall - 0.26, 0.44);
      }
      for (const u of [-2.18, 2.18]) k.box(vcMat(0.4, 0.6), BRONZE, c + u, 2.1, wall - 0.26, 0.07, 2.2, 0.42);
    }
    tv(k, sheet, px[0], bx, 2.15, wall - 0.12, 2.5, Math.PI);
  });
  for (const s of [-1, 1]) b.collider(bx + s * (W / 2 + 0.05) - 0.05, bx + s * (W / 2 + 0.05) + 0.05, cz + 0.3, wall, 0, 1.15, true);
  f.draw((k) => {
    // two trays in the ceiling, one in the other, white light round each
    for (const [y, hw, hd, c] of [[h - 0.12, 7.6, 5.2, 0x4a3c3a], [h - 0.05, 5.6, 3.6, 0x7a6a64]] as const) for (const [dx, dz, w, d] of [[0, -hd, hw * 2, 0.4], [0, hd, hw * 2, 0.4], [-hw, 0, 0.4, hd * 2], [hw, 0, 0.4, hd * 2]] as const) {
      k.box(vcMat(0.8), c, bx + dx, y, -3078.6 + dz, w + 0.4, 0.24, d);
      k.box(glowMat(), 0xfff0d8, bx + dx * 0.965, y - 0.13, -3078.6 + dz * 0.95, Math.max(0.06, w - 0.6), 0.03, Math.max(0.06, d - 0.6));
    }
    // woven panels on the side walls
    for (const [x, s] of [[x0 + 0.42, 1], [x1 - 0.42, -1]] as const) for (const z of [-3082.2, -3073.6]) {
      k.box(vcMat(0.9), 0x5a4452, x + s * 0.02, 2.75, z, 0.05, 2.3, 3.4);
      for (let i = 0; i < 9; i++) k.box(vcMat(0.9), i % 2 ? 0x6a5262 : 0x4c3846, x + s * 0.05, 1.72 + i * 0.255, z, 0.02, 0.16, 3.3);
      for (const e of [-1.72, 1.72]) k.box(vcMat(0.35, 0.7), BRONZE, x + s * 0.04, 2.75, z + e, 0.07, 2.36, 0.05);
    }
  });
  // hexagons of mirror in bronze, joined by bars, hung on wires over the way in
  f.draw((k) => {
    const r = seeded(88);
    const spots: [number, number, number, number][] = [];
    for (let i = 0; i < 9; i++) spots.push([bx - 3.6 + i * 0.9, 3.55 + (r() - 0.5) * 0.7, -3079 + (i % 2 ? 0.7 : -0.7) + (r() - 0.5) * 0.5, 0.42 + r() * 0.3]);
    for (const [i, [x, y, z, s]] of spots.entries()) {
      const [rx, ry] = [(r() - 0.5) * 0.7, (r() - 0.5) * 1.2];
      const pane = new THREE.CircleGeometry(s, 6);
      pane.scale(1, 0.8 + r() * 0.3, 1);
      const g = new THREE.TorusGeometry(s, 0.03, 4, 6);
      k.add(g, vcMat(0.3, 0.8), BRONZE, x, y, z, ry, rx);
      k.add(pane.clone().rotateY(Math.PI), vcMat(0.05, 0.95), 0xe8dccc, x, y, z, ry, rx);
      k.add(pane, vcMat(0.05, 0.95), 0xe8dccc, x, y, z, ry, rx);
      cable(k, x, y + s * 0.8, z, h, 0x8a7a6a);
      k.add(new THREE.SphereGeometry(0.045, 6, 5), glowMat(), 0xfff0d0, x + s, y, z);
      if (i) {
        const [ax, ay, az] = spots[i - 1];
        const [dx, dy, dz] = [x - ax, y - ay, z - az];
        const len = Math.hypot(dx, dy, dz);
        const bar = new THREE.CylinderGeometry(0.018, 0.018, len, 5);
        bar.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len)));
        k.add(bar, vcMat(0.3, 0.8), BRONZE, (x + ax) / 2, (y + ay) / 2, (z + az) / 2);
      }
    }
  });
  frame(f, art, x1 - 0.5, 2.7, -3077.9, -Math.PI / 2, 2.6, 1.5);
  frame(f, px[1], x0 + 0.5, 2.7, -3077.9, Math.PI / 2, 2.6, 1.45, 0x17171b);
  f.draw((k, _p, sheet) => nameBoard(k, sheet, back3, TO_LOUNGE.x, z0 + 0.2, 0, 3.6, 4.28));
  idlers(f, [[-150.4, -3073.9, 1.2, 0x17171b], [-149.6, -3073.7, -1.9, 0xc8c0a8], [-157.4, -3084, 0.6, 0x24508a]]);
  f.finish('palace-lounge', gateOf(x0, x1, z0, z1, h, [{ side: 'north', at: TO_LOUNGE.x, width: TO_LOUNGE.half * 2 }]));
}

// ---------------------------------------------------------------- the hotel's lobby

export function buildPalaceLobby(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = LOBBY;
  roomShell(b, {
    name: `${NAME} Hotel Lobby`, x0, x1, z0, z1, h,
    openings: [{ side: 'west', at: TO_HOTEL.z, width: TO_HOTEL.half * 2, h: HOTEL_PASSAGE.h }, { side: 'east', at: TO_LOBBY.z, width: TO_LOBBY.half * 2, h: 3.4 }],
    floor: travertine(), tile: 4, wall: 0xe2d6c4, base: OAK, baseH: 1.1, trim: BRONZE, ceiling: 0xcfc4bc, cans: 3.8, can: 0xfff0d8, lamp: 0xffeacc, power: 24,
  });
  throat(b, 'x', x1, WALK.x0, TO_LOBBY.z, TO_LOBBY.half, 3.4);
  const f = new Fitout(b, NAME, [1024, 512]);
  f.desk(-234, z1 - 1.9, Math.PI, 12, { body: OAK, top: 0x2a2428, line: AMBER, back: WALNUT, shirt: 0xf4f4f0, vest: 0x2f4a5a }, { text: 'PALACE STATION', sub: 'FRONT DESK  •  CHECK IN, CHECK OUT, CHECK THE COUCH', fg: '#ffe0a8', bg: '#2a1810', family: 'Georgia, serif' });
  f.food(-236, z0 + 0.46, 0, 9, 3.8, 0x17402e, { text: 'STARBUCKS COFFEE', fg: '#ffffff', bg: '#00664a', family: 'Arial, sans-serif', sub: 'THEY WILL SPELL HIS NAME WRONG' }, 'pst-starbucks', 'Starbucks (Palace Station)', 'an espresso, a latte, whipped cream in a cup', 0xffe6c0, [0xb8783c, 0xf0dcb0], { shirt: 0x17171b, vest: 0x00664a });
  windowShop(f, x1 - 0.46, -3082, -Math.PI / 2, 8, 3.8, { text: 'STATION GIFTS', fg: '#ffe0a8', bg: '#7a1420', sub: 'TRAINS  •  DICE  •  THINGS WITH THE LOGO ON' }, { catalog: 'pst-gifts', label: 'Station Gifts (Palace Station)', hint: 'a tin locomotive, an Oyster Bar mug, a hat' }, toys);
  // a rug and two sofas face to face under the big lamp
  const [cx, cz] = [-234, -3084.6];
  f.draw((k) => {
    floorRect(k, triangles(), cx - 5, cx + 5, cz - 3, cz + 3, 0.036, 6.4);
    floorRect(k, vcMat(0.9), cx - 5.12, cx + 5.12, cz - 3.12, cz + 3.12, 0.033, 3, COAL);
  });
  f.sofa(cx - 2.9, cz, Math.PI / 2, 3, 0x2f6f82, 0x4a2c1c, [0.8]);
  f.sofa(cx + 2.9, cz, -Math.PI / 2, 3, 0x2f6f82, 0x4a2c1c, []);
  f.lowTable(cx, cz, 0x5a3a24, BRONZE);
  f.chair(cx - 0.9, cz + 2, Math.PI, 0xb8642c, 0x4a2c1c, true);
  f.chair(cx + 0.9, cz + 2, Math.PI, 0xb8642c, 0x4a2c1c);
  f.draw((k) => tray(k, cx, h, cz, 5.4, 3.4, 1.6));
  f.draw((k) => slatLamp(k, cx, h, cz, 1.75, 1.3));
  for (const x of [cx - 7, cx + 7]) {
    b.collider(x - 0.64, x + 0.64, cz - 0.64, cz + 0.64, 0, h, true);
    f.draw((k) => ribColumn(k, x, cz, h));
  }
  const back4 = f.sheet.text(500, 80, 'CASINO THIS WAY', '#ffe0a8', '#1f1b22', SANS, 'IT IS LONGER THAN IT LOOKS');
  const out = f.sheet.text(380, 60, 'DOORS', '#ffe0a8', '#1f1b22', SANS, 'BRING HIM BACK');
  const photo = f.sheet.add(300, 200, (g, w, hh) => {
    // the house in 1976, as he imagines it: a sign, a train, a cat
    const s = g.createLinearGradient(0, 0, 0, hh);
    s.addColorStop(0, '#f0a050');
    s.addColorStop(0.7, '#f8dca0');
    s.addColorStop(1, '#c89a5a');
    g.fillStyle = s;
    g.fillRect(0, 0, w, hh);
    g.fillStyle = '#8a4a2a';
    g.beginPath();
    g.moveTo(0, 140);
    for (let i = 0; i <= 12; i++) g.lineTo((i * w) / 12, 120 - ((i * 37) % 29));
    g.lineTo(w, 150);
    g.lineTo(0, 150);
    g.fill();
    g.fillStyle = '#6a4a34';
    g.fillRect(0, 150, w, 50);
    g.fillStyle = '#1c1a20';
    g.fillRect(52, 112, 120, 36);
    g.fillRect(146, 88, 40, 60);
    g.fillRect(66, 88, 14, 26);
    g.fillRect(48, 144, 146, 8);
    g.fillStyle = '#c8202a';
    for (const x of [68, 96, 124, 168]) {
      g.beginPath();
      g.arc(x, 156, 13, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,0.7)';
    for (const [x, y, r] of [[78, 72, 12], [96, 58, 17], [124, 46, 21]]) {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#2a2024';
    g.font = 'bold 17px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('SINCE 1976', 240, 186);
  });
  f.draw((k, _p, sheet) => {
    nameBoard(k, sheet, back4, x1 - 0.48, TO_LOBBY.z, -Math.PI / 2, 4.2, 4.1);
    nameBoard(k, sheet, out, x0 + 0.48, TO_HOTEL.z, Math.PI / 2, 3.2, 3.9);
    // bags on a brass cart by the desk
    for (const s of [-1, 1]) {
      k.cyl(vcMat(0.25, 0.85), 0xd4a640, -242.8 + s * 0.6, 0.95, -3077.6, 0.025, 0.025, 1.7, 8);
      k.cyl(vcMat(0.6), 0x17171b, -242.8 + s * 0.5, 0.08, -3077.6, 0.08, 0.08, 0.06, 10, 0, Math.PI / 2);
    }
    k.box(vcMat(0.25, 0.85), 0xd4a640, -242.8, 1.8, -3077.6, 1.25, 0.05, 0.05);
    k.box(vcMat(0.8), 0x7a1420, -242.8, 0.19, -3077.6, 1.3, 0.08, 0.62);
    k.box(vcMat(0.6), 0x2a4a7a, -243.1, 0.5, -3077.6, 0.5, 0.54, 0.3);
    k.box(vcMat(0.6), 0x8a5a34, -242.5, 0.42, -3077.6, 0.5, 0.38, 0.34);
    k.box(vcMat(0.6), 0x2a2a30, -242.5, 0.72, -3077.6, 0.42, 0.22, 0.3);
  });
  b.collider(-243.5, -242.1, -3077.95, -3077.25, 0, 1.2, true);
  frame(f, photo, x0 + 0.46, 2.7, -3082, Math.PI / 2, 3.3, 2.2);
  f.chair(x0 + 1.05, -3083.4, Math.PI / 2, 0xb8642c, 0x4a2c1c);
  f.chair(x0 + 1.05, -3080.6, Math.PI / 2, 0xb8642c, 0x4a2c1c, true);
  f.lowTable(x0 + 1.05, -3082, 0x5a3a24, BRONZE);
  f.draw((k) => {
    ropeLine(k, -239.6, -3079.6, -237, -3079.6, 0xd4a640, 0x7a1420);
    ropeLine(k, -231, -3079.6, -228.4, -3079.6, 0xd4a640, 0x7a1420);
  });
  for (const [x, z] of [[x0 + 1.1, z1 - 1.1], [x1 - 1.1, z1 - 1.1]] as const) f.solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 1, (k) => pottedPalm(k, x, z, 3.2, 0x4a3428));
  planter(f, x0 + 1.1, z0 + 1.1, 0x4a3428);
  planter(f, -229.8, z0 + 1.1, 0x4a3428);
  planter(f, x1 - 1.1, -3090.4, 0x4a3428);
  idlers(f, [[-236.2, -3078.3, 0.1, 0xd83a3a], [-231.6, -3078.3, -0.2, 0x5a6a3a], [-230.8, -3078.1, 0.4, 0xd86aa8], [-238.1, z0 + 2.1, Math.PI, 0xe8a02a], [-226.3, -3079.1, 1.7, 0x2a5ad8]]);
  f.finish('palace-lobby', gateOf(x0, x1, z0, z1, h, [{ side: 'west', at: TO_HOTEL.z, width: TO_HOTEL.half * 2 }, { side: 'east', at: TO_LOBBY.z, width: TO_LOBBY.half * 2 }]));
}

// ---------------------------------------------------------------- the long walk

export function buildPalaceWalk(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = WALK;
  const [n, s] = [z0 + 0.4, z1 - 0.4];
  roomShell(b, { name: `The Long Walk • ${NAME} Casino`, x0, x1, z0, z1, h, open: ['east'], openings: [{ side: 'west', at: TO_LOBBY.z, width: TO_LOBBY.half * 2, h: 3.4 }], floor: triangles(), tile: 5.6, wall: 0xd2c4b0, base: WALNUT, baseH: 1.1, trim: BRONZE, ceiling: 0xd8cec6, cans: 3.4, can: 0xffeacc, lamp: 0xffe2bc, power: 22 });
  party(b, 'east', CASINO.x0 - OUT, x1, z0, z1, TO_WALK.z, TO_WALK.half, 3.8, h, 0xd2c4b0);
  sill(b, x1 - 0.1, CASINO.x0 + OUT, TO_WALK.z - TO_WALK.half, TO_WALK.z + TO_WALK.half);
  const f = new Fitout(b, NAME, [1024, 512]);
  // an old engine under glass, brass and all, that nobody may touch
  const tx = -190.6;
  const plate = f.sheet.text(300, 90, 'ENGINE No. 9', '#2a1a10', '#d8b060', 'Georgia, serif', 'PLEASE DO NOT SLEEP IN THE TENDER. AGAIN.');
  f.solid(tx - 1.8, tx + 1.8, n, n + 0.72, 1.9, (k, _p, sheet) => {
    const z = n + 0.36;
    k.box(vcMat(0.5), WALNUT, tx, 0.36, z, 3.6, 0.72, 0.7);
    k.box(vcMat(0.8), 0x2a4a2c, tx, 0.735, z, 3.4, 0.03, 0.6);
    for (const q of [-0.09, 0.09]) k.box(vcMat(0.3, 0.8), 0xa0a6ae, tx, 0.77, z + q, 3.3, 0.025, 0.02);
    for (let i = 0; i < 22; i++) k.box(vcMat(0.8), 0x5a3a24, tx - 1.6 + i * 0.152, 0.755, z, 0.06, 0.02, 0.32);
    const lie = (m: THREE.Material, c: number, u: number, y: number, r: number, len: number): void => {
      const g = new THREE.CylinderGeometry(r, r, len, 16);
      g.rotateZ(Math.PI / 2);
      k.add(g, m, c, tx + u, y, z);
    };
    lie(vcMat(0.35, 0.4), 0x1c1c22, -0.62, 1.04, 0.13, 0.95);
    lie(vcMat(0.25, 0.85), 0xd4a640, -1.02, 1.04, 0.135, 0.05);
    lie(vcMat(0.25, 0.85), 0xd4a640, -0.5, 1.04, 0.135, 0.03);
    k.cyl(vcMat(0.35, 0.4), 0x1c1c22, tx - 0.98, 1.25, z, 0.075, 0.045, 0.22, 12);
    k.cyl(vcMat(0.25, 0.85), 0xd4a640, tx - 0.68, 1.2, z, 0.05, 0.06, 0.1, 10);
    k.cyl(vcMat(0.25, 0.85), 0xd4a640, tx - 0.42, 1.2, z, 0.05, 0.06, 0.1, 10);
    k.box(vcMat(0.5), 0x8a1420, tx, 1.08, z, 0.36, 0.42, 0.32);
    k.box(vcMat(0.5), 0x1c1c22, tx, 1.31, z, 0.44, 0.04, 0.38);
    k.box(vcMat(0.5), 0x1c1c22, tx + 0.55, 1, z, 0.6, 0.22, 0.28);
    k.box(vcMat(0.9), 0x101012, tx + 0.55, 1.12, z, 0.54, 0.04, 0.22);
    k.box(vcMat(0.5), 0x2f6f82, tx + 1.25, 1.04, z, 0.68, 0.3, 0.28);
    k.box(vcMat(0.5), 0xe8dcc4, tx + 1.25, 1.21, z, 0.72, 0.04, 0.32);
    for (let i = 0; i < 4; i++) k.box(glowMat(), 0xffdca0, tx + 1.02 + i * 0.155, 1.08, z + 0.143, 0.09, 0.1, 0.01);
    for (const [u, r] of [[-0.9, 0.06], [-0.62, 0.1], [-0.38, 0.1], [-0.14, 0.1], [0.4, 0.06], [0.7, 0.06], [1.02, 0.06], [1.48, 0.06]]) for (const q of [-0.13, 0.13]) k.cyl(vcMat(0.35, 0.6), 0x8a1420, tx + u, 0.785 + r, z + q, r, r, 0.03, 14, 0, Math.PI / 2);
    k.box(vcMat(0.25, 0.85), 0xd4a640, tx - 0.38, 0.88, z + 0.16, 0.6, 0.025, 0.015);
    k.box(glassMat(), 0xffffff, tx, 1.3, z, 3.5, 1.1, 0.64);
    for (const u of [-1.76, 1.76]) for (const q of [-0.32, 0.32]) k.box(vcMat(0.3, 0.8), BRONZE, tx + u, 1.3, z + q, 0.04, 1.14, 0.04);
    k.box(vcMat(0.3, 0.8), BRONZE, tx, 1.87, z, 3.6, 0.05, 0.7);
    k.box(glowMat(), 0xffe8c0, tx, 1.84, z, 3.3, 0.02, 0.2);
    sheet.quad(k, plate, tx, 0.42, n + 0.716, 1.3, 0.39);
  });
  // a shop halfway, posters in lit frames, benches under them
  windowShop(f, -206, s - 0.06, Math.PI, 8, 3.3, { text: 'SUNDRIES', fg: '#fff1dc', bg: '#2f6f82', sub: 'WHATEVER HE FORGOT' }, { catalog: 'pst-sundries', label: 'Sundries (Palace Station)', hint: 'smokes, jerky, a small comb' }, packets);
  const way = (t: string, sub: string) => f.sheet.text(330, 56, t, '#ffe0a8', '#1f1b22', SANS, sub);
  const hotel = way('HOTEL LOBBY', 'BEDS ARE THIS WAY');
  const ads = ([['THE OYSTER BAR', 'THE LINE IS HALF THE MEAL', '#10263a', '#ffffff', '🦪'], ['PALACE BINGO', 'BRING YOUR OWN TROLL', '#a3161f', '#ffe2a8', '🎱'], ['THE CHARCOAL ROOM', 'IT IS ALL STEAK', '#2a0f0c', '#ffb0a0', '🥩'], ['LOST CAT', 'NOT LOST. AT THE BAR.', '#f0e6d0', '#2a1a14', '🐈']] as const).map(([t, sub, bg, fg, icon]) => f.sheet.add(250, 250, (g, w, hh) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, hh);
    g.strokeStyle = fg;
    g.lineWidth = 3;
    g.strokeRect(9, 9, w - 18, hh - 18);
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '84px serif';
    g.fillText(icon, w / 2, 116);
    g.font = `bold 25px ${SANS}`;
    g.fillText(t, w / 2, 40, w - 34);
    g.font = 'bold 16px Arial, sans-serif';
    g.fillText(sub, w / 2, 206, w - 34);
  }));
  const casino = way('CASINO', 'KEEP GOING');
  for (const [i, x] of [-215.6, -211, -199.4, -195.6].entries()) frame(f, ads[i], x, 2.15, n + 0.05, 0, 1.6, 1.6);
  for (const [i, x] of [-198.8, -192.4, -186].entries()) frame(f, ads[(i + 2) % 4], x, 2.15, s - 0.05, Math.PI, 1.6, 1.6);
  for (const [x, z, rot] of [[-213.3, n + 0.42, 0], [-197.5, n + 0.42, 0], [-195.6, s - 0.42, Math.PI], [-189.2, s - 0.42, Math.PI]] as const) {
    f.solid(x - 0.85, x + 0.85, z - 0.24, z + 0.24, 0.45, (k) => {
      k.box(vcMat(0.7), 0x2f6f82, x, 0.42, z, 1.7, 0.1, 0.46);
      for (const u of [-0.7, 0.7]) k.box(vcMat(0.5), WALNUT, x + u, 0.19, z, 0.1, 0.38, 0.42);
    });
    for (const u of [-0.42, 0.42]) b.seat({ kind: 'chair', x: x + u, y: 0, z, h: 0.47, yaw: rot, furniture: true, reach: 1.4 });
  }
  f.draw((k, ppl, sheet) => {
    // the way, by a cat's height and by everyone else's
    for (const x of [-208, -188]) {
      k.box(vcMat(0.6), COAL, x, h - 0.42, (z0 + z1) / 2, 0.1, 0.62, 2.7);
      for (const [q, i] of [[1, 0], [-1, 1]] as const) sheet.quad(k, i ? casino : hotel, x + q * 0.055, h - 0.42, (z0 + z1) / 2, 2.6, 0.44, (q * Math.PI) / 2);
      for (const u of [-1.2, 1.2]) cable(k, x, h - 0.1, (z0 + z1) / 2 + u, h, 0x3a3a40);
    }
    // ribs of pale wood across the ceiling, light between every second pair
    for (let i = 0; i < 33; i++) {
      k.box(vcMat(0.7), i % 2 ? OAK : 0xb98a58, x0 + 1 + i * 1.22, h - 0.09, (z0 + z1) / 2, 0.12, 0.18, z1 - z0 - 0.9);
      if (i % 4 === 2) k.box(glowMat(), 0xffe4b8, x0 + 1.6 + i * 1.22, h - 0.02, (z0 + z1) / 2, 0.5, 0.02, 3.6);
    }
    ppl.standing.push({ x: tx + 0.4, z: n + 1.15, rot: Math.PI, shirt: 0xe8a02a }, { x: tx - 0.5, z: n + 1.2, rot: Math.PI + 0.2, shirt: 0x3ab8c8 });
    sitter(ppl, -197.92, n + 0.42, 0, 5, 0.02);
  });
  b.pickup(-187.6, 0.3, n + 0.35, 5, 'Pack Beside Engine No. 9', true);
  f.finish('palace-walk', gateOf(x0, x1, z0, z1, h, [{ side: 'west', at: TO_LOBBY.z, width: TO_LOBBY.half * 2 }, { side: 'east', at: TO_WALK.z, width: TO_WALK.half * 2 }]));
}
