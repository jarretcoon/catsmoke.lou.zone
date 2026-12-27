// Downtown's casinos off the Fremont Street mall to walk into (their rows are in src/gameplay/insides.ts), each from photographs of the real floor:
// El Cortez, the Downtown Grand, the California and Main Street Station. Each loads only near its own door.
import * as THREE from 'three';
import { CALIFORNIA, DOWNTOWN_GRAND, EL_CORTEZ, MAIN_STREET } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { basic, mat, mesh } from '../world/props';
import { Merger } from '../world/southKit.ts';
import { casino, panel, round, write } from './insideFremontMore.district.ts';
import type { Plan } from './insideFremontMore.district.ts';
import { CALIFORNIA_HALL, CORTEZ_HALL, GRAND_HALL, STATION_HALL } from './moreFloorPlan.ts';
import { dice, picture } from './peppermillKit.ts';

// ---------------------------------------------------------------- El Cortez: since 1941, the red wood ceiling, leaves and leopard underfoot, green neon
function jungle(): THREE.CanvasTexture {
  return picture(512, 512, (g) => {
    const R = dice(1941);
    g.fillStyle = '#c8902c';
    g.fillRect(0, 0, 512, 512);
    const all = (draw: (dx: number, dy: number) => void): void => {
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) draw(dx, dy);
    };
    for (let i = 0; i < 520; i++) {
      const [x, y, r] = [R() * 512, R() * 512, 3 + R() * 5];
      all((dx, dy) => {
        g.strokeStyle = '#3a1c0a';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(x + dx, y + dy, r, 0.6, 5);
        g.stroke();
      });
    }
    for (let i = 0; i < 46; i++) {
      const [x, y, a, long] = [R() * 512, R() * 512, R() * 7, 40 + R() * 50];
      const color = ['#1f6a2e', '#2e8a3a', '#b82a1a', '#e06a1a'][Math.floor(R() * 4)];
      all((dx, dy) => {
        g.fillStyle = color;
        for (let k = -2; k <= 2; k++) {
          g.beginPath();
          g.ellipse(x + dx + Math.cos(a + k * 0.34) * long * 0.45, y + dy + Math.sin(a + k * 0.34) * long * 0.45, long * 0.45, long * 0.075, a + k * 0.34, 0, 7);
          g.fill();
        }
      });
    }
  });
}

const CORTEZ_PLAN: Plan = { id: 'el-cortez', name: 'El Cortez', hw: 14, hd: 11, H: 5.4, side: 'west', at: -6.5, outer: -19.2, more: { hall: CORTEZ_HALL, along: 'z', games: ['blackjack', 'roulette', 'blackjack', 'blackjack', 'craps', 'blackjack'], text: 'MORE GAMES', sub: 'tables  •  slots  •  race and sports' } };

function elCortez(b: WorldBuilder): void {
  const p = CORTEZ_PLAN;
  const { hw, hd } = p;
  casino(b, p, {
    carpet: ['#c8902c', '#1f6a2e', '#b82a1a'], carpetMap: { map: jungle(), metres: 4 }, wall: 0x5a2416, ceiling: 0x3a1208, ceilingGlow: 0x2a1008, light: 0xffc078, felt: 0x176034,
    slots: { accent: '#ffb040', topper: 0xe86a20, rows: [-1, 1].map((s) => ({ x: 3, z: s * 0.36 + 2, count: 8, along: 'x' as const, facing: s > 0 ? 0 : Math.PI })) },
    tables: [
      { game: 'blackjack', x: -7, z: -6.5, label: 'El Cortez Blackjack' },
      { game: 'roulette', x: 2, z: -4, label: 'El Cortez Roulette' },
      { game: 'craps', x: 8, z: -4.5, label: 'El Cortez Craps' },
    ],
    tourists: [{ pts: round(hw, hd), prop: 'cig' }],
    interior: { ceilingY: 4.1, ceil: 0x3a1208, trim: 0x8a4a20, cove: 0xffb060, wainscot: 0x3a1608, upperWall: 0x6a2a18, columnWrap: 0x5a1c10, seat: 0x3a1a0c, columns: false, chandeliers: false, sportsbook: false, highLimit: false, bar: false, wallFixtures: [{ kind: 'bar', side: 'east', u: 2, w: 9 }], keepOut: [[-14, -8, -10, -3]] },
  }, { wall: 0x5a2416, ceiling: 0x3a1208, carpet: ['#c8902c', '#1f6a2e', '#b82a1a'], bg: '#2a0a06', fg: '#6affa0', sub: 'since 1941' });
  // the deep coffers of dark red wood
  const beam = mat(0x52180c, 0.45, 0.1);
  const lamp = basic(0xfff0d0);
  for (let x = -hw + 3.5; x < hw - 1; x += 3.5) b.box(x, 3.9, 0, 0.3, 0.22, hd * 2 - 1, beam, false);
  for (let z = -hd + 3.6; z < hd - 1; z += 3.6) b.box(0, 3.92, z, hw * 2 - 1, 0.2, 0.3, beam, false);
  const lamps = new Merger();
  for (let x = -hw + 5.25; x < hw - 1; x += 3.5) for (let z = -hd + 5.4; z < hd - 1; z += 3.6) lamps.add(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 10).translate(x, 4.08, z), lamp);
  lamps.flush(b);
  // the green neon name, and the old coin machines' promise
  panel(b, 2, 3, hd - 0.92, 8, 1.7, Math.PI, 80, (g, W, H) => {
    g.fillStyle = '#140806';
    g.fillRect(0, 0, W, H);
    g.shadowColor = '#3aff90';
    g.shadowBlur = 18;
    write(g, 'El Cortez', W / 2, H * 0.48, H * 0.66, '#8affc0', W - 40, `italic 700 ${H * 0.66}px Georgia, serif`);
    write(g, 'HOTEL  &  CASINO', W / 2, H * 0.86, H * 0.15, '#ffd870', W - 40);
  });
  panel(b, -4, 2.9, -hd + 0.92, 6, 1, 0, 90, (g, W, H) => {
    g.fillStyle = '#7a140c';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffe9a0';
    for (let x = 8; x < W; x += 20) for (const y of [8, H - 8]) g.fillRect(x, y - 3, 6, 6);
    write(g, 'COIN SLOTS  •  REAL CLINK', W / 2, H * 0.52, H * 0.4, '#fff4d0', W - 40);
  });
}

// ---------------------------------------------------------------- Downtown Grand: a warehouse made rich, black ducts, brass columns, caged crystal chandeliers
const GRAND_PLAN: Plan = { id: 'downtown-grand', name: 'Downtown Grand', hw: 15, hd: 12, H: 6.2, side: 'west', at: -7.5, outer: -19.7, more: { hall: GRAND_HALL, along: 'z', games: ['blackjack', 'roulette', 'blackjack', 'blackjack', 'craps', 'blackjack'], text: 'MORE GAMES', sub: 'tables  •  slots  •  race and sports' } };

function rust(): THREE.CanvasTexture {
  return picture(256, 256, (g) => {
    const R = dice(206);
    g.fillStyle = '#5a2a18';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = ['#8a4a22', '#3a1a12', '#b87838', '#2a2a48', '#6a3418'][Math.floor(R() * 5)];
      g.beginPath();
      g.ellipse(R() * 256, R() * 256, 2 + R() * 12, 1 + R() * 4, R() * 3, 0, 7);
      g.fill();
    }
  });
}

function downtownGrand(b: WorldBuilder): void {
  const p = GRAND_PLAN;
  const { hw, hd } = p;
  casino(b, p, {
    carpet: ['#5a2a18', '#b87838', '#2a2a48'], carpetMap: { map: rust(), metres: 3 }, wall: 0x2e2620, ceiling: 0x141214, ceilingGlow: 0x1c1418, light: 0xffd8a8, felt: 0x23303a,
    slots: { accent: '#ffa860', topper: 0xc87830, rows: [-1, 1].map((s) => ({ x: s * 0.36 - 3, z: 2, count: 7, along: 'z' as const, facing: (s * Math.PI) / 2 })) },
    tables: [
      { game: 'blackjack', x: -8, z: -7.5, label: 'Downtown Grand Blackjack' },
      { game: 'roulette', x: 5, z: -2, label: 'Downtown Grand Roulette' },
      { game: 'blackjack', x: 5, z: 4, label: 'Downtown Grand Blackjack, by the bar' },
      { game: 'craps', x: -9, z: 2, label: 'Downtown Grand Craps' },
    ],
    tourists: [{ pts: round(hw, hd), prop: 'yard-drink' }],
    interior: { ceilingY: 4.8, ceil: 0x121012, trim: 0xb8905a, cove: 0xffb870, wainscot: 0x241a14, upperWall: 0x3a302a, columnWrap: 0x5a4a30, seat: 0x9a5a28, columns: false, chandeliers: false, sportsbook: false, highLimit: false, bar: false, wallFixtures: [{ kind: 'bar', side: 'east', u: 0, w: 14 }], keepOut: [[-15, -9, -11, -4]] },
  }, { wall: 0x3a302a, ceiling: 0x141214, carpet: ['#5a2a18', '#b87838', '#2a2a48'], bg: '#141014', fg: '#f4e8d0', sub: 'hotel and casino' });
  const brass = mat(0x9a7a40, 0.3, 0.9);
  const duct = mat(0x23232a, 0.45, 0.7);
  const parts = new Merger();
  for (const z of [-6, 3]) parts.add(new THREE.CylinderGeometry(0.34, 0.34, hw * 2 - 1, 12).rotateZ(Math.PI / 2).translate(0, 5.3, z), duct);
  // brass columns ringed with rivets
  for (const [x, z] of [[-6.5, -5], [1, -7], [5.5, 7], [9, 1]]) {
    parts.add(new THREE.CylinderGeometry(0.36, 0.36, 4.8, 12).translate(x, 2.4, z), brass);
    for (let y = 0.4; y < 4.8; y += 0.55) parts.add(new THREE.TorusGeometry(0.37, 0.028, 4, 18).rotateX(Math.PI / 2).translate(x, y, z), duct);
    b.collider(x - 0.36, x + 0.36, z - 0.36, z + 0.36, 0, 4.8, true);
  }
  // the chandeliers: a wire globe with the crystal hanging inside it
  const wire = mat(0xc8c0b0, 0.25, 0.9);
  const crystal = basic(0xfff6e4);
  for (const [x, z] of [[-9, -4], [-2.5, 0], [5, 1], [-2.5, -8], [10.5, -6], [10.5, 6]]) {
    for (let k = 0; k < 4; k++) parts.add(new THREE.TorusGeometry(0.85, 0.014, 4, 28).rotateY((k * Math.PI) / 4).translate(x, 3.9, z), wire);
    parts.add(new THREE.TorusGeometry(0.85, 0.014, 4, 28).rotateX(Math.PI / 2).translate(x, 3.9, z), wire);
    for (const [r, y, n] of [[0.5, 3.85, 12], [0.3, 3.55, 8], [0.12, 3.3, 4]] as const) {
      for (let i = 0; i < n; i++) parts.add(new THREE.OctahedronGeometry(0.075).scale(1, 1.8, 1).translate(x + Math.cos((i / n) * 7) * r, y, z + Math.sin((i / n) * 7) * r), crystal);
    }
  }
  // the gilt lattice hung over the bar
  for (let z = -6.5; z <= 6.5; z += 0.9) {
    parts.add(new THREE.BoxGeometry(0.05, 0.05, 3.6).rotateY(0.6).translate(hw - 2.6, 4.45, z), brass);
    parts.add(new THREE.BoxGeometry(0.05, 0.05, 3.6).rotateY(-0.6).translate(hw - 2.6, 4.45, z), brass);
  }
  parts.flush(b);
  panel(b, -1, 3.3, hd - 0.92, 9, 1.4, Math.PI, 70, (g, W, H) => {
    g.fillStyle = '#1a1412';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = '#c8a060';
    g.lineWidth = 5;
    g.strokeRect(8, 8, W - 16, H - 16);
    write(g, 'DOWNTOWN GRAND', W / 2, H * 0.52, H * 0.48, '#f4e8d0', W - 50, `700 ${H * 0.48}px Georgia, serif`);
  });
}

// ---------------------------------------------------------------- California: hibiscus underfoot, white panelled pillars, teal felt and a plate from the islands
const CAL_PLAN: Plan = { id: 'california', name: 'California', hw: 15, hd: 12, H: 4.6, side: 'east', at: 7.5, outer: 21.2, more: { hall: CALIFORNIA_HALL, along: 'z', games: ['blackjack', 'roulette', 'craps', 'blackjack', 'blackjack', 'craps', 'roulette', 'blackjack'], text: 'MORE GAMES', sub: 'tables  •  slots  •  race and sports' } };

function hibiscus(): THREE.CanvasTexture {
  return picture(512, 512, (g) => {
    const R = dice(1975);
    g.fillStyle = '#8a7480';
    g.fillRect(0, 0, 512, 512);
    const all = (draw: (dx: number, dy: number) => void): void => {
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) draw(dx, dy);
    };
    for (let i = 0; i < 70; i++) {
      const [x, y, a] = [R() * 512, R() * 512, R() * 7];
      all((dx, dy) => {
        g.fillStyle = i % 2 ? '#2a6a5a' : '#5a8a6a';
        g.beginPath();
        g.ellipse(x + dx, y + dy, 34, 11, a, 0, 7);
        g.fill();
      });
    }
    for (let i = 0; i < 22; i++) {
      const [x, y, r] = [R() * 512, R() * 512, 24 + R() * 22];
      const color = ['#c8243a', '#e85a6a', '#f0e4dc'][i % 3];
      all((dx, dy) => {
        g.fillStyle = color;
        for (let k = 0; k < 5; k++) {
          const a = (k * Math.PI * 2) / 5 + i;
          g.beginPath();
          g.ellipse(x + dx + Math.cos(a) * r * 0.55, y + dy + Math.sin(a) * r * 0.55, r * 0.55, r * 0.4, a, 0, 7);
          g.fill();
        }
        g.strokeStyle = '#f8d040';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(x + dx, y + dy);
        g.lineTo(x + dx + r * 0.7, y + dy - r * 0.5);
        g.stroke();
      });
    }
  });
}

function california(b: WorldBuilder): void {
  const p = CAL_PLAN;
  const { hw, hd } = p;
  casino(b, p, {
    carpet: ['#8a7480', '#c8243a', '#2a6a5a'], carpetMap: { map: hibiscus(), metres: 4.2 }, wall: 0xc8c0bc, ceiling: 0xd0cac2, ceilingGlow: 0x2a261e, light: 0x9c8260, felt: 0x149a90,
    slots: { accent: '#40e0c8', topper: 0x30c8b0, rows: [-1, 1].map((s) => ({ x: -4, z: s * 0.36 + 1, count: 8, along: 'x' as const, facing: s > 0 ? 0 : Math.PI })) },
    tables: [
      { game: 'blackjack', x: 8, z: 7.5, label: 'California Blackjack' },
      { game: 'blackjack', x: 3, z: -4, label: 'California Blackjack, the island pit' },
      { game: 'roulette', x: -8, z: -5, label: 'California Roulette' },
      { game: 'craps', x: 7, z: 1, label: 'California Craps' },
    ],
    tourists: [{ pts: round(hw, hd), prop: 'bag' }],
    interior: { ceilingY: 4.3, ceil: 0xc8c2ba, trim: 0xd8d0c4, cove: 0xb8946a, wainscot: 0xb8aca8, upperWall: 0xe4dcd6, columnWrap: 0xf4f0ea, seat: 0x8a1a2a, columns: false, chandeliers: false, sportsbook: false, highLimit: false, bar: false, wallFixtures: [{ kind: 'bar', side: 'north', u: 4, w: 8 }], keepOut: [[-15, -6, 6, 12], [11, 15, 4, 11]] },
  }, { wall: 0xd4ccc6, ceiling: 0xd8d2ca, carpet: ['#8a7480', '#c8243a', '#2a6a5a'], bg: '#0e4a48', fg: '#fff0d8', sub: 'aloha downtown' });
  // the white pillars with their panels, caps and twin lamps, and the beam they carry
  const white = mat(0xf4f0ea, 0.6);
  const trim = mat(0xd8d0c4, 0.5, 0.1);
  for (const z of [-7.5, 4.8]) {
    for (const x of [-8.5, -0.5, 10.5]) {
      b.box(x, 0, z, 0.85, 4.3, 0.85, white, true);
      for (const [y, w, h] of [[0, 1.05, 0.4], [3.7, 1.02, 0.14], [3.95, 1.15, 0.35]] as const) b.box(x, y, z, w, h, w, trim, false);
      for (const s of [-1, 1]) {
        b.box(x, 0.9, z + s * 0.44, 0.5, 2.4, 0.04, trim, false);
        b.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 8), basic(0xfff2d8), x, 2.5, z + s * 0.52));
      }
    }
    b.box(1, 4.05, z, 24, 0.25, 0.5, white, false);
  }
  // the lunch counter of the islands
  b.box(-10.5, 0, hd - 2.4, 6, 1.05, 0.85, mat(0x6a2a1a, 0.5, 0.1), true);
  b.box(-10.5, 1.05, hd - 2.4, 6.2, 0.07, 1.05, mat(0xe8e4dc, 0.25, 0.2), false);
  for (let x = -12.8; x <= -8.2; x += 0.9) {
    b.add(mesh(new THREE.CylinderGeometry(0.17, 0.11, 0.13, 12), mat(0xf4f4f0, 0.3), x, 1.19, hd - 2.4));
    b.add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 12), mat(0x8a4a1a, 0.3), x, 1.25, hd - 2.4));
  }
  panel(b, -10.5, 2.9, hd - 0.92, 6.4, 1.6, Math.PI, 90, (g, W, H) => {
    g.fillStyle = '#0e4a48';
    g.fillRect(0, 0, W, H);
    write(g, 'ALOHA COUNTER', W / 2, H * 0.28, H * 0.28, '#ffd870', W - 20, `italic 700 ${H * 0.28}px Georgia, serif`);
    write(g, 'OXTAIL SOUP  •  SAIMIN  •  SPAM MUSUBI', W / 2, H * 0.68, H * 0.16, '#fff4e0', W - 20);
  });
  b.shopSpots.push({ kind: 'store', catalog: 'fse-aloha', position: new THREE.Vector3(-10.5, 0, hd - 3.7), radius: 2.4, label: 'California Aloha Counter', hint: 'oxtail soup and musubi' });
}

// ---------------------------------------------------------------- Main Street Station: Victorian, amber stained glass overhead and in brick arches, brass chandeliers
const STATION_PLAN: Plan = { id: 'main-street-station', name: 'Main Street Station', hw: 14, hd: 13, H: 7.2, side: 'east', at: 8.5, outer: 18.7, more: { hall: STATION_HALL, along: 'z', games: ['blackjack', 'roulette', 'blackjack', 'blackjack', 'craps', 'blackjack'], text: 'MORE GAMES', sub: 'tables  •  slots  •  race and sports' } };

/** An arched window of leaded glass in yellow brick: a pale lattice, a border of small colored panes, an urn of flowers and scrolls. */
function arch(g: CanvasRenderingContext2D, W: number, H: number): void {
  const R = dice(8);
  g.fillStyle = '#b88a3c';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#7a5420';
  g.lineWidth = 2;
  for (let y = 0; y < H; y += 14) for (let x = (y / 14) % 2 ? 0 : -16; x < W; x += 32) g.strokeRect(x, y, 32, 14);
  const shape = (inset: number): void => {
    g.beginPath();
    g.moveTo(W * 0.14 + inset, H * 0.96 - inset);
    g.lineTo(W * 0.14 + inset, H * 0.34);
    g.arc(W / 2, H * 0.34, W * 0.36 - inset, Math.PI, 0);
    g.lineTo(W * 0.86 - inset, H * 0.96 - inset);
    g.closePath();
  };
  shape(-9);
  g.fillStyle = '#4a2408';
  g.fill();
  shape(0);
  g.fillStyle = '#d8d0b0';
  g.fill();
  g.save();
  g.clip();
  g.strokeStyle = '#4a4438';
  g.lineWidth = 1.5;
  for (let k = -H; k < H * 2; k += 17) {
    for (const s of [1, -1]) {
      g.beginPath();
      g.moveTo(0, k);
      g.lineTo(W, k + s * W);
      g.stroke();
    }
  }
  // the border panes
  shape(0);
  g.lineWidth = 34;
  g.strokeStyle = '#c89a48';
  g.stroke();
  g.lineWidth = 18;
  g.setLineDash([13, 4]);
  g.strokeStyle = '#8a3a20';
  g.stroke();
  g.setLineDash([]);
  // the urn, its flowers and the scrolls at both sides
  const cx = W / 2;
  const leaf = (x: number, y: number, a: number, long: number, color: string): void => {
    g.fillStyle = color;
    g.strokeStyle = '#2a2010';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(x, y, long, long * 0.32, a, 0, 7);
    g.fill();
    g.stroke();
  };
  for (let n = 0; n < 34; n++) {
    const [dx, y, a] = [R() * W * 0.24, H * (0.42 + R() * 0.3), R() * 3];
    for (const s of [-1, 1]) leaf(cx + s * dx, y, s * a, 11 + (n % 3) * 3, ['#3a6a3a', '#5a8a4a', '#2a5a48'][n % 3]);
  }
  for (const [x, y, r] of [[0, 0.44, 17], [-0.13, 0.53, 13], [0.13, 0.53, 13], [-0.06, 0.61, 11], [0.06, 0.61, 11]] as const) {
    for (let k = 0; k < 7; k++) leaf(cx + x * W + Math.cos((k * Math.PI * 2) / 7) * r * 0.7, y * H + Math.sin((k * Math.PI * 2) / 7) * r * 0.7, (k * Math.PI * 2) / 7, r * 0.7, y < 0.5 ? '#a82a20' : '#d88a28');
  }
  g.strokeStyle = '#3a2a14';
  g.lineWidth = 6;
  for (const s of [-1, 1]) {
    for (const [x, y, r] of [[0.2, 0.25, 0.1], [0.19, 0.8, 0.09], [0.22, 0.68, 0.055]] as const) {
      g.beginPath();
      for (let t = 0; t <= 40; t++) {
        const a = (t / 40) * Math.PI * 3.2;
        const rr = r * W * (1 - t / 48);
        g.lineTo(cx + s * (x * W - Math.cos(a) * rr), y * H + Math.sin(a) * rr);
      }
      g.stroke();
    }
  }
  g.fillStyle = '#b8782a';
  g.beginPath();
  g.moveTo(cx - W * 0.14, H * 0.71);
  g.quadraticCurveTo(cx, H * 0.86, cx + W * 0.14, H * 0.71);
  g.fill();
  g.fillRect(cx - W * 0.03, H * 0.77, W * 0.06, H * 0.09);
  g.fillRect(cx - W * 0.1, H * 0.855, W * 0.2, H * 0.025);
  for (let k = 0; k < 9; k++) leaf(cx, H * 0.21, (k * Math.PI) / 9, 30, k % 2 ? '#f4ecd0' : '#e8c060');
  g.restore();
}

/** The lit ceiling: amber glass in gilt squares, a rosette in each. */
function lantern(g: CanvasRenderingContext2D, W: number, H: number): void {
  g.fillStyle = '#6a4210';
  g.fillRect(0, 0, W, H);
  const cols = 4;
  const wide = W / cols;
  for (let c = 0; c < cols; c++) {
    const x = c * wide;
    const glow = g.createRadialGradient(x + wide / 2, H / 2, 6, x + wide / 2, H / 2, wide * 0.6);
    glow.addColorStop(0, '#fff0b0');
    glow.addColorStop(1, '#c87c14');
    g.fillStyle = glow;
    g.fillRect(x + 10, 10, wide - 20, H - 20);
    g.strokeStyle = '#4a2a06';
    g.lineWidth = 3;
    for (let k = x + 10; k < x + wide - 10; k += 24) g.strokeRect(k, 10, 24, H - 20);
    g.strokeRect(x + 34, 34, wide - 68, H - 68);
    for (let k = 0; k < 16; k++) {
      g.fillStyle = k % 2 ? '#e8a028' : '#a85a10';
      g.beginPath();
      g.ellipse(x + wide / 2 + Math.cos((k * Math.PI) / 8) * 46, H / 2 + Math.sin((k * Math.PI) / 8) * 46, 30, 9, (k * Math.PI) / 8, 0, 7);
      g.fill();
      g.stroke();
    }
    g.fillStyle = '#fff4c8';
    g.beginPath();
    g.arc(x + wide / 2, H / 2, 22, 0, 7);
    g.fill();
    g.stroke();
  }
}

function wine(): THREE.CanvasTexture {
  return picture(256, 256, (g) => {
    g.fillStyle = '#3a0c18';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#a8823a';
    g.lineWidth = 4;
    for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256], [128, 128]]) {
      for (let k = 0; k < 8; k++) {
        g.beginPath();
        g.ellipse(x + Math.cos((k * Math.PI) / 4) * 30, y + Math.sin((k * Math.PI) / 4) * 30, 30, 11, (k * Math.PI) / 4, 0, 7);
        g.stroke();
      }
    }
    g.fillStyle = '#2a5a3a';
    for (const [x, y] of [[128, 0], [0, 128], [256, 128], [128, 256]]) {
      g.beginPath();
      g.arc(x, y, 18, 0, 7);
      g.fill();
    }
  });
}

function mainStreet(b: WorldBuilder): void {
  const p = STATION_PLAN;
  const { hw, hd } = p;
  casino(b, p, {
    carpet: ['#3a0c18', '#a8823a', '#2a5a3a'], carpetMap: { map: wine(), metres: 2.8 }, wall: 0x4a2a12, ceiling: 0x6a4418, ceilingGlow: 0x4a3010, light: 0xffc060, felt: 0x1a5a34,
    slots: { accent: '#ffc050', topper: 0xe8a030, rows: [-1, 1].map((s) => ({ x: s * 0.36 - 3, z: -1, count: 8, along: 'z' as const, facing: (s * Math.PI) / 2 })) },
    tables: [
      { game: 'blackjack', x: 7, z: 8.5, label: 'Main Street Station Blackjack' },
      { game: 'roulette', x: 5, z: -4, label: 'Main Street Station Roulette' },
      { game: 'blackjack', x: -9, z: -6, label: 'Main Street Station Blackjack, by the glass' },
      { game: 'craps', x: 5, z: 2, label: 'Main Street Station Craps' },
    ],
    tourists: [{ pts: round(hw, hd), prop: 'camera' }],
    interior: { ceilingY: 5.9, ceil: 0x5a3810, trim: 0xc89a40, cove: 0xffc860, wainscot: 0x32180a, upperWall: 0x5a3414, columnWrap: 0x3a1c0a, seat: 0x5a1220, columns: false, chandeliers: false, sportsbook: false, highLimit: false, bar: false, wallFixtures: [{ kind: 'bar', side: 'south', u: -3, w: 12 }], keepOut: [[10, 14, 5, 12]] },
  }, { wall: 0x4a2a12, ceiling: 0x6a4418, carpet: ['#3a0c18', '#a8823a', '#2a5a3a'], bg: '#2a1006', fg: '#ffcf60', sub: 'casino and brewery' });
  // the long lights of stained glass in the ceiling
  for (const z of [-6.5, 2.5]) {
    const map = picture(1024, 256, lantern, false);
    const sky = mesh(new THREE.PlaneGeometry(18, 4.6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ map, color: 0xd8d0c0 }), 0, 5.85, z);
    b.add(sky);
  }
  // the arched windows in yellow brick
  for (const x of [-8, -2.6, 2.8, 8.2]) panel(b, x, 3, -hd + 0.92, 2.8, 4.6, 0, 100, arch);
  for (const z of [-6, 0]) panel(b, -hw + 0.92, 3, z, 2.8, 4.6, Math.PI / 2, 100, arch);
  // the brass chandeliers, three tiers of candles
  const brass = mat(0xc89a34, 0.25, 0.9);
  const flame = basic(0xffe4a0);
  const parts = new Merger();
  for (const [x, z] of [[-7.5, -2], [0, -2], [7.5, -2], [-7.5, 7], [0, 7]]) {
    parts.add(new THREE.CylinderGeometry(0.04, 0.04, 1.7, 6).translate(x, 5, z), brass);
    for (const [r, y, n] of [[1.05, 4.1, 14], [0.68, 4.6, 9], [0.34, 5.05, 6]] as const) {
      parts.add(new THREE.TorusGeometry(r, 0.045, 5, 26).rotateX(Math.PI / 2).translate(x, y, z), brass);
      for (let k = 0; k < n; k++) {
        const [cx, cz] = [x + Math.cos((k / n) * Math.PI * 2) * r, z + Math.sin((k / n) * Math.PI * 2) * r];
        parts.add(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 6).translate(cx, y + 0.11, cz), brass);
        parts.add(new THREE.SphereGeometry(0.07, 6, 5).scale(1, 1.5, 1).translate(cx, y + 0.27, cz), flame);
        parts.add(new THREE.OctahedronGeometry(0.05).scale(1, 2, 1).translate(cx, y - 0.14, cz), flame);
      }
    }
    parts.add(new THREE.SphereGeometry(0.16, 10, 8).translate(x, 3.85, z), brass);
  }
  parts.flush(b);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  const budget = (thousands: number, geometryMB: number) => ({ vertices: thousands * 1000, geometryMB, canvasMB: 60 });
  return [
    ...insideDistrict(registry, EL_CORTEZ, [elCortez], budget(140, 8)),
    ...insideDistrict(registry, DOWNTOWN_GRAND, [downtownGrand], budget(160, 9)),
    ...insideDistrict(registry, CALIFORNIA, [california], budget(178, 11)),
    ...insideDistrict(registry, MAIN_STREET, [mainStreet], budget(172, 10)),
  ];
}
