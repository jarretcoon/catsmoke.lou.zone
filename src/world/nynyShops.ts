import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { Kit, type GateBox } from './interiorKit';
import type { NY } from './nynyInterior';
import { canvasTex, fitText, lazyInterior, mapGlow, uvTo, type Px } from './themedKit';
import './nynyShopCatalogs';

/*
 * New York-New York's Greenwich Village: the eight red-brick storefronts round the walls (nynyInterior.ts paints
 * them with a generic pizza / bagel / bodega / jazz sign and an awning) are now eight named, working shops, and the
 * Village Deli counter is Greenberg's Deli. Nine tenants from the casino-level directory board on the Strip
 * (midStripDirectories.ts): Gallagher's Steakhouse, Coyote Ugly, Nathan's, 48th & Crepe, Gonzalez y Gonzalez,
 * Starbucks, Stupidiotic, Swatch and Greenberg's; each one has a lit sign over the old one and an F spot at its door.
 *
 * The brick slots are the ones nynyVillageSet's facade loop makes: 6 m wide, round the four walls, skipping the
 * entrances and the reserved stretches; every third slot (index 1, 4, 7 ...) is a brownstone with a stoop, the rest
 * are brick. Index order is north wall, east, south, west, so the same loop here gives the same slot numbers.
 */

type Slot = { i: number; wx: number; wz: number; rot: number };

/** The brick slots of the Village's facade loop (the same constants as nynyInterior.ts), in loop order. */
function brickSlots(ny: typeof NY): Slot[] {
  const ix0 = ny.x0 + 0.6;
  const ix1 = ny.x1 - 0.6;
  const iz0 = ny.z0 + 0.6;
  const iz1 = ny.z1 - 0.6;
  const [stx0, stx1] = ny.pianoStage;
  const [, dx1] = ny.deli;
  const [, , bbz0] = ny.pianoBar;
  const entrances = [
    { side: 'east', at: ny.mainDoor, w: ny.mainW },
    { side: 'east', at: ny.bridgeDoor, w: ny.bridgeW },
    { side: 'north', at: ny.northDoor, w: ny.northW },
  ];
  const reserved = [
    { side: 'west', a: ny.cashierGap[0], c: ny.cashierGap[1] },
    { side: 'south', a: stx0 - 0.5, c: stx1 + 0.5 },
    { side: 'east', a: bbz0 - 0.4, c: ny.z1 },
    { side: 'north', a: ny.x0, c: dx1 + 0.4 },
  ];
  const walls = [
    { side: 'north', fixed: iz0, lo: ix0, hi: ix1, rot: 0 },
    { side: 'east', fixed: ix1, lo: iz0, hi: iz1, rot: -Math.PI / 2 },
    { side: 'south', fixed: iz1, lo: ix0, hi: ix1, rot: Math.PI },
    { side: 'west', fixed: ix0, lo: iz0, hi: iz1, rot: Math.PI / 2 },
  ] as const;
  const out: Slot[] = [];
  let n = 0;
  for (const wl of walls) {
    const blocks = [...entrances.filter((e) => e.side === wl.side).map((e) => [e.at - e.w / 2 - 0.3, e.at + e.w / 2 + 0.3]), ...reserved.filter((r) => r.side === wl.side).map((r) => [r.a, r.c])];
    for (let u = wl.lo + 0.1; u + 6 <= wl.hi - 0.1 + 1e-6; u += 6) {
      if (blocks.some(([g0, g1]) => u < g1 && u + 6 > g0)) continue;
      const mid = u + 3;
      const horiz = wl.side === 'north' || wl.side === 'south';
      const i = n++;
      if (i % 3 !== 1) out.push({ i, wx: horiz ? mid : wl.fixed, wz: horiz ? wl.fixed : mid, rot: wl.rot });
    }
  }
  return out;
}

interface Tenant {
  name: string;
  sub: string;
  bg: string;
  fg: string;
  font: string;
  catalog: string;
  label: string;
  hint: string;
}

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Arial Black", Impact, sans-serif';

/** Slot order: brick slots in loop order (north 1, east 2, south 2, west 3). */
const TENANTS: Tenant[] = [
  { name: "GALLAGHER'S STEAKHOUSE", sub: 'SINCE 1927', bg: '#1a0f0a', fg: '#f0d9a0', font: SERIF, catalog: 'nyny-gallaghers', label: "Gallagher's Steakhouse", hint: 'dry-aged beef since 1927' },
  { name: 'COYOTE UGLY', sub: 'SALOON', bg: '#120a0a', fg: '#ff8a3c', font: SANS, catalog: 'nyny-coyote-ugly', label: 'Coyote Ugly Saloon', hint: 'cold beer, loud bar tops' },
  { name: "NATHAN'S FAMOUS", sub: 'HOT DOGS', bg: '#c8202a', fg: '#ffe04a', font: SANS, catalog: 'nyny-nathans', label: "Nathan's Famous", hint: 'a hot dog and crinkle fries' },
  { name: '48TH & CREPE', sub: 'SWEET • SAVORY', bg: '#f4e8d0', fg: '#8a1c2a', font: SERIF, catalog: 'nyny-crepe', label: '48th & Crepe', hint: 'crepes, sweet or savory' },
  { name: 'GONZALEZ Y GONZALEZ', sub: 'TEQUILA BAR', bg: '#1f5a2a', fg: '#ffe9b0', font: SANS, catalog: 'nyny-gonzalez', label: 'Gonzalez y Gonzalez', hint: 'fajitas and margaritas' },
  { name: 'STARBUCKS', sub: 'COFFEE', bg: '#00704a', fg: '#ffffff', font: SANS, catalog: 'starbucks-linq', label: 'Starbucks (New York-New York)', hint: 'cold brew (sprint)' },
  { name: 'STUPIDIOTIC', sub: 'GIFTS • GAGS', bg: '#f2c21b', fg: '#1a1a1a', font: SANS, catalog: 'nyny-stupidiotic', label: 'Stupidiotic', hint: 'funny shirts and silly gifts' },
  { name: 'SWATCH', sub: 'SWISS WATCHES', bg: '#101010', fg: '#ffffff', font: SANS, catalog: 'nyny-swatch', label: 'Swatch', hint: 'plastic and bioceramic watches' },
];

const CELL: [number, number] = [512, 64];
const COLS = 2;

/**
 * Called from nynyVillageSet. The F spots are registered at once (they are plain data); the sign planes are built
 * with the rest of the Village the first time the cat comes near (lazyInterior), in one mesh and one material.
 */
export function nynyVillageShops(b: WorldBuilder, gate: GateBox, ny: typeof NY): void {
  const slots = brickSlots(ny);
  const n = Math.min(slots.length, TENANTS.length);
  const local = (s: Slot, lx: number, lz: number): [number, number] => [s.wx + lx * Math.cos(s.rot) + lz * Math.sin(s.rot), s.wz - lx * Math.sin(s.rot) + lz * Math.cos(s.rot)];
  for (let t = 0; t < n; t++) {
    const [sx, sz] = local(slots[t], -0.6, 1.7);
    const d = TENANTS[t];
    b.shopSpots.push({ kind: 'store', catalog: d.catalog, position: new THREE.Vector3(sx, 0, sz), radius: 2.0, label: d.label, hint: d.hint });
  }
  // Greenberg's Deli at the Village Deli counter (the counter is x -84.8..-76.6 along the north wall; its sign says GREENBERG'S DELI)
  const [dx0, dx1, , dz1] = ny.deli;
  b.shopSpots.push({ kind: 'store', catalog: 'nyny-greenbergs', position: new THREE.Vector3((dx0 + dx1) / 2, 0, dz1 + 1.4), radius: 2.4, label: "Greenberg's Deli", hint: 'pastrami on rye, an egg cream' });

  lazyInterior(b, 'interior:nyny-village-shops', gate, (group) => {
    const W = CELL[0] * COLS;
    const H = CELL[1] * Math.ceil(TENANTS.length / COLS);
    const tex = canvasTex(W, H, (ctx) => {
      for (let t = 0; t < n; t++) {
        const d = TENANTS[t];
        const x = (t % COLS) * CELL[0];
        const y = Math.floor(t / COLS) * CELL[1];
        ctx.fillStyle = d.bg;
        ctx.fillRect(x, y, CELL[0], CELL[1]);
        ctx.strokeStyle = d.fg;
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 4, y + 4, CELL[0] - 8, CELL[1] - 8);
        ctx.fillStyle = d.fg;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        fitText(ctx, d.name, x + CELL[0] / 2, y + CELL[1] * 0.4, CELL[1] * 0.48, CELL[0] - 36, d.font);
        fitText(ctx, d.sub, x + CELL[0] / 2, y + CELL[1] * 0.8, CELL[1] * 0.22, CELL[0] - 60, '"Arial", sans-serif');
      }
    });
    const m = mapGlow(tex);
    const k = new Kit();
    for (let t = 0; t < n; t++) {
      const s = slots[t];
      const r: Px = [(t % COLS) * CELL[0], Math.floor(t / COLS) * CELL[1], CELL[0], CELL[1]];
      const g = new THREE.PlaneGeometry(3.5, 3.5 * (CELL[1] / CELL[0]));
      uvTo(g, r, [W, H]);
      // over the old pizza / bagel / bodega / jazz sign (local x -0.6, y 2.75, z 0.34); 0.44 m tall, between the awning's top (2.6) and the fire escape's floor (3.07)
      k.at(s.wx, 0, s.wz, s.rot, () => k.add(g, m, 0xffffff, -0.6, 2.84, 0.37, 0));
    }
    k.flush(group);
    return [];
  });
}
