// The painted pictures of Virgin Hotels Las Vegas (heroVirgin.district.ts): the cream podium, the curved tower's two faces, the blue glass of the slabs with
// their white dashes, banded sandstone, quilted gold, the red wall over the doors and the white block lattice. Each is painted by day and by night.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { FLOORS } from './heroVirginPlan.ts';
import { once } from './hallKit.ts';
import { lit, picture, std } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { SANS, fill, type } from './placeKit.ts';

/** Two pictures of the same thing, by day and by night. */
const pair = (b: DistrictBuilder, w: number, h: number, paint: (g: Ctx, dark: boolean) => void, repeat = true): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } => {
  const [map, emissiveMap] = [false, true].map((d) => picture(b, w, h, (g) => paint(g, d), repeat));
  return { map, emissiveMap };
};

/** A picture's own run of numbers, the same on every visit. */
const run = (seed: number) => {
  let s = seed;
  return (): number => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};

/** The podium's plaster: cream, a thin coping, joints; at night lamps in the ground wash it from below. Twelve metres by its height. */
export const plaster = (b: DistrictBuilder) => once(b, 'virgin plaster', () => lit(b, { ...pair(b, 512, 384, (g, dark) => {
  fill(g, dark ? '#3c342c' : '#e6decd', 0, 0, 512, 384);
  if (dark) for (const x of [128, 384]) {
    const pool = g.createRadialGradient(x, 384, 10, x, 384, 300);
    pool.addColorStop(0, 'rgba(255,214,150,0.95)');
    pool.addColorStop(0.5, 'rgba(255,206,140,0.38)');
    pool.addColorStop(1, 'rgba(255,200,130,0)');
    g.fillStyle = pool;
    g.fillRect(0, 0, 512, 384);
  }
  fill(g, dark ? '#544a3c' : '#f1eadb', 0, 0, 512, 14);
  fill(g, dark ? '#241f1a' : '#b9ae9a', 0, 14, 512, 3);
  for (const y of [130, 250]) fill(g, dark ? 'rgba(0,0,0,0.28)' : 'rgba(150,138,116,0.45)', 0, y, 512, 2);
  for (const x of [0, 256]) fill(g, dark ? 'rgba(0,0,0,0.28)' : 'rgba(150,138,116,0.45)', x, 14, 2, 370);
  fill(g, dark ? 'rgba(60,44,26,0.5)' : '#cfc3ac', 0, 366, 512, 18);
}), roughness: 0.92 }, 0, 0.8));

/** The podium on the garden side: a glazed arcade below, a white terrace band above. Twelve metres by the podium's height. */
export const arcade = (b: DistrictBuilder) => once(b, 'virgin arcade', () => lit(b, { ...pair(b, 512, 384, (g, dark) => {
  fill(g, dark ? '#4c4540' : '#efebe3', 0, 0, 512, 384);
  fill(g, dark ? '#2a2623' : '#c9c3b7', 0, 60, 512, 4);
  for (let i = 0; i < 4; i++) {
    const x = i * 128 + 12;
    fill(g, dark ? '#e8b878' : '#39474d', x, 78, 104, 92);
    fill(g, dark ? '#ffd9a0' : '#2c383d', x, 214, 104, 170);
    for (const k of [0, 1, 2, 3]) fill(g, dark ? '#4a3a28' : '#8c8a84', x + k * 34, 78, 3, 306);
    if (dark) fill(g, 'rgba(60,30,10,0.45)', x + 8 + ((i * 31) % 40), 270, 44, 114);
    fill(g, dark ? '#3a3430' : '#e2ddd3', x, 170, 104, 44);
  }
  fill(g, dark ? '#fff0d0' : '#dcd6ca', 0, 206, 512, 4);
}), roughness: 0.6 }, 0, 0.75));

/** The curved tower's face to the drive: eight rooms by five floors, a square window to each; floodlit rose at night. */
export const driveRooms = (b: DistrictBuilder) => {
  const r = run(4411);
  const on = Array.from({ length: 40 }, () => r());
  return lit(b, { ...pair(b, 1024, 512, (g, dark) => {
    const [cw, ch] = [128, 512 / 5];
    fill(g, dark ? '#b04a78' : '#ece5d6', 0, 0, 1024, 512);
    for (let j = 0; j < 5; j++) {
      if (dark) {
        const s = g.createLinearGradient(0, j * ch, 0, (j + 1) * ch);
        s.addColorStop(0, 'rgba(60,10,50,0.35)');
        s.addColorStop(1, 'rgba(255,170,205,0.35)');
        g.fillStyle = s;
        g.fillRect(0, j * ch, 1024, ch);
      }
      fill(g, dark ? '#d987ad' : '#f7f2e6', 0, (j + 1) * ch - 9, 1024, 5);
      fill(g, dark ? '#5e2444' : '#c6bca8', 0, (j + 1) * ch - 4, 1024, 4);
      for (let i = 0; i < 8; i++) {
        const x = i * cw + 40;
        const y = j * ch + 25;
        fill(g, dark ? '#c86a95' : '#d8cfbd', x - 4, y - 4, 56, 54);
        const lamp = on[j * 8 + i];
        fill(g, dark ? (lamp < 0.17 ? '#ffe0a8' : '#1b1420') : lamp < 0.4 ? '#4b555c' : '#39434a', x, y, 48, 46);
        if (!dark && lamp > 0.6) fill(g, 'rgba(222,214,198,0.55)', x, y, 48, 18 + lamp * 20);
        fill(g, dark ? '#7a3658' : '#b9b1a2', x + 22, y, 4, 46);
      }
    }
  }), roughness: 0.85 }, 0, 0.78);
};
/** Metres one picture of the drive's face covers. */
export const DRIVE_TILE = [8 * 4.35, 5 * FLOORS.rise] as const;

/** What lies behind the balconies on the pool side: two glass doors to a room, a lamp here and there. Eight rooms by five floors. */
export const poolRooms = (b: DistrictBuilder) => {
  const r = run(907);
  const on = Array.from({ length: 40 }, () => r());
  return lit(b, { ...pair(b, 1024, 512, (g, dark) => {
    const [cw, ch] = [128, 512 / 5];
    fill(g, dark ? '#6a58a8' : '#cfc9bd', 0, 0, 1024, 512);
    for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) {
      const x = i * cw + 22;
      const lamp = on[j * 8 + i];
      fill(g, dark ? (lamp < 0.2 ? '#ffdc9c' : '#171426') : ['#33404a', '#3d4b55', '#2b363f'][(i + j * 2) % 3], x, j * ch + 14, 84, ch - 14);
      if (!dark && lamp > 0.55) fill(g, 'rgba(225,220,208,0.7)', x, j * ch + 14, 30 + lamp * 14, ch - 14);
      fill(g, dark ? '#8a78c8' : '#e9e5dc', x + 40, j * ch + 14, 4, ch - 14);
      fill(g, dark ? '#9484d0' : '#e3ded3', i * cw - 3, j * ch, 6, ch);
    }
  }), roughness: 0.6 }, 0, 0.62);
};
export const POOL_TILE = [8 * 4.35, 5 * FLOORS.rise] as const;

/** The balconies themselves: white, lit violet from under each floor after dark. */
export const balcony = (b: DistrictBuilder) => once(b, 'virgin balcony', () => lit(b, { color: 0xf4f1ea, emissive: 0xb79cff, roughness: 0.8 }, 0, 0.62));

/** Blue glass, thirty-two metres by seven floors: thin floor lines, panes, and white dashes of all lengths strewn over it. */
export const blueGlass = (b: DistrictBuilder) => {
  const r = run(26111);
  const dashes = Array.from({ length: 26 }, () => [Math.floor(r() * 7), r(), 0.08 + r() * r() * 0.5]);
  const lamps = Array.from({ length: 112 }, () => r());
  return lit(b, { ...pair(b, 1024, 768, (g, dark) => {
    const [w, h, fh] = [1024, 768, 768 / 7];
    fill(g, dark ? '#0b1a3c' : '#1f3f60', 0, 0, w, h);
    for (let i = 0; i < 32; i++) for (let j = 0; j < 7; j++) {
      const t = ((i * 37 + j * 61) % 17) / 17;
      fill(g, dark ? `rgba(40,90,190,${(0.12 + t * 0.2).toFixed(2)})` : `rgba(${t > 0.5 ? '120,170,215' : '8,26,52'},${(0.05 + Math.abs(t - 0.5) * 0.26).toFixed(3)})`, i * 32, j * fh, 32, fh);
    }
    if (dark) for (let i = 0; i < 16; i++) for (let j = 0; j < 7; j++) if (lamps[j * 16 + i] < 0.07) fill(g, '#ffdca0', i * 64 + 6, j * fh + 20, 52, fh - 34);
    for (let i = 0; i <= 32; i++) fill(g, dark ? 'rgba(4,8,20,0.7)' : 'rgba(10,26,46,0.55)', i * 32 - 1, 0, 2, h);
    for (let j = 0; j < 7; j++) {
      fill(g, dark ? 'rgba(4,8,20,0.8)' : 'rgba(10,26,46,0.75)', 0, j * fh, w, 5);
      fill(g, dark ? 'rgba(70,120,210,0.35)' : 'rgba(150,190,220,0.4)', 0, j * fh + fh * 0.62, w, 2);
    }
    for (const [j, u, l] of dashes) for (const wrap of [0, -w]) fill(g, dark ? '#7d93c4' : '#eef2f3', u * w + wrap, j * fh - 3, l * w, 10);
  }), roughness: 0.14, metalness: 0.55 }, 0.03, 0.8);
};
export const GLASS_TILE = [32, 24.5] as const;

/** Rammed desert, eight metres by eight: bands of tan, rust and cream that wander a little. */
export const sandstone = (b: DistrictBuilder) => once(b, 'virgin stone', () => lit(b, { ...pair(b, 512, 512, (g, dark) => {
  const r = run(77);
  const tones = dark ? ['#b07038', '#c08548', '#a5652f', '#cc9556', '#b87840'] : ['#d8a266', '#dfae74', '#cd9152', '#e6bd88', '#d39a5e', '#c78a4c', '#dba76c'];
  fill(g, tones[0], 0, 0, 512, 512);
  let y = 0;
  let k = 0;
  while (y < 512) {
    const tall = 4 + r() * 17;
    const [a, c, d] = [r() * 6, r() * 7, 1 + Math.floor(r() * 2)];
    g.fillStyle = tones[k++ % tones.length];
    g.beginPath();
    g.moveTo(0, 520);
    for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + Math.sin((x / 512) * Math.PI * 2 * d + a) * 4 + Math.sin((x / 512) * Math.PI * 2 * 3 + c) * 2);
    g.lineTo(512, 520);
    g.fill();
    y += tall;
  }
  for (let i = 0; i < 1600; i++) fill(g, i % 2 ? 'rgba(255,240,214,0.10)' : 'rgba(90,50,20,0.10)', r() * 512, r() * 512, 2 + r() * 9, 1.4);
}), roughness: 0.95 }, 0, 0.55));

/** Quilted gold, eight metres by eight: cushions a metre wide, each catching the light its own way. The far end of the sheet glows with the lamps under it. */
export const gold = (b: DistrictBuilder) => once(b, 'virgin gold', () => {
  const map = picture(b, 512, 512, (g) => {
    const r = run(5150);
    fill(g, '#c4923f', 0, 0, 512, 512);
    // the sheet's own long waves, then the cushions
    for (let i = 0; i < 26; i++) {
      const [x, y, w, h] = [r() * 512, r() * 512, 60 + r() * 130, 16 + r() * 34];
      g.fillStyle = i % 2 ? 'rgba(255,226,150,0.20)' : 'rgba(104,62,16,0.20)';
      for (const dx of [0, -512, 512]) for (const dy of [0, -512, 512]) {
        g.beginPath();
        g.ellipse(x + dx, y + dy, w, h, 0.7, 0, Math.PI * 2);
        g.fill();
      }
    }
    const n = 8;
    const s = 512 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const [x, y] = [i * s, j * s];
      const puff = g.createLinearGradient(x, y, x + s, y + s);
      const t = r();
      puff.addColorStop(0, `rgba(255,232,170,${(0.12 + t * 0.4).toFixed(2)})`);
      puff.addColorStop(0.45, 'rgba(255,220,140,0.05)');
      puff.addColorStop(1, `rgba(86,48,8,${(0.2 + (1 - t) * 0.26).toFixed(2)})`);
      g.fillStyle = puff;
      g.fillRect(x, y, s, s);
      fill(g, 'rgba(84,50,12,0.5)', x, y, s, 2);
      fill(g, 'rgba(84,50,12,0.5)', x, y, 2, s);
      fill(g, 'rgba(255,238,190,0.4)', x + 2, y + 2, s - 2, 1.4);
    }
  });
  return lit(b, { map, emissiveMap: map, roughness: 0.34, metalness: 0.35 }, 0.2, 0.62);
});

/** Glazed red tiles, four metres by four. */
export const redTiles = (b: DistrictBuilder) => once(b, 'virgin red', () => lit(b, { ...pair(b, 256, 256, (g, dark) => {
  const r = run(31);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
    const t = r();
    fill(g, dark ? (t > 0.8 ? '#ff4a3c' : t > 0.4 ? '#c41e1c' : '#8e1214') : t > 0.85 ? '#f0605a' : t > 0.45 ? '#c2221f' : '#a51618', i * 16, j * 16, 15, 15);
  }
}), roughness: 0.3 }, 0, 0.7));

/** White blocks with dark gaps between them, four metres by four: the lattice pillar. */
export const lattice = (b: DistrictBuilder) => once(b, 'virgin lattice', () => lit(b, { ...pair(b, 256, 256, (g, dark) => {
  const r = run(1999);
  fill(g, dark ? '#c9c0ae' : '#f3f1ec', 0, 0, 256, 256);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    const [x, y] = [i * 32 + (j % 2 ? 16 : 0), j * 32];
    fill(g, dark ? 'rgba(80,70,50,0.35)' : 'rgba(150,146,136,0.5)', x, y, 31, 1.5);
    fill(g, dark ? 'rgba(80,70,50,0.35)' : 'rgba(150,146,136,0.5)', x, y, 1.5, 31);
    if (r() < 0.62) fill(g, dark ? '#2a241a' : '#4a4843', x + 6 + r() * 7, y + 8 + r() * 5, 8 + r() * 7, 7 + r() * 6);
  }
}), roughness: 0.85 }, 0, 0.6));

/** The glass either side of the doors, and the shut leaves (`doors`): the lobby behind it. Three metres by the doorway's height. */
export function lobbyPane(b: DistrictBuilder, doors: boolean): THREE.MeshStandardMaterial {
  return once(b, doors ? 'virgin doors' : 'virgin panes', () => lit(b, { ...pair(b, 256, 256, (g, dark) => {
    const s = g.createLinearGradient(0, 0, 0, 256);
    s.addColorStop(0, dark ? '#ffd79a' : '#4a4f50');
    s.addColorStop(1, dark ? '#a5673a' : '#2b2f31');
    g.fillStyle = s;
    g.fillRect(0, 0, 256, 256);
    // the coffered wood of the lobby and somebody at the desk
    for (let i = 0; i < 5; i++) fill(g, dark ? '#fff2d0' : '#8a7c66', 18 + i * 48, 26 + (i % 2) * 12, 26, 9);
    fill(g, dark ? '#5a3018' : '#3a2e26', 0, 176, 256, 80);
    fill(g, dark ? '#2a1a12' : '#1c1a19', 92, 120, 22, 60);
    if (!dark) for (let i = 0; i < 3; i++) {
      g.fillStyle = 'rgba(190,214,224,0.16)';
      g.beginPath();
      g.moveTo(i * 90, 256);
      g.lineTo(i * 90 + 100, 0);
      g.lineTo(i * 90 + 140, 0);
      g.lineTo(i * 90 + 40, 256);
      g.fill();
    }
    const bar = '#2a2018';
    for (const x of doors ? [0, 124, 246] : [0, 82, 166, 250]) fill(g, bar, x, 0, doors ? 10 : 6, 256);
    for (const y of [0, 246]) fill(g, bar, 0, y, 256, 10);
    if (doors) {
      for (const x of [108, 142]) fill(g, '#d8b060', x, 110, 5, 70);
      fill(g, '#c2221f', 58, 100, 46, 16);
      type(g, 'PULL', 81, 108, 40, 12, { font: SANS });
    }
  }, true), roughness: 0.25, metalness: 0.1 }, 0.08, 0.72));
}

/** The gardens' floor: sand-coloured stone laid crazy, four metres by four. It lies on the lawn, so it needs no depth trick. */
export const flags = (b: DistrictBuilder) => once(b, 'virgin flags', () => {
  const map = picture(b, 512, 512, (g) => {
    const r = run(8080);
    fill(g, '#a8977d', 0, 0, 512, 512);
    const n = 7;
    const s = 512 / n;
    const dot = Array.from({ length: n * n }, () => [r() * 0.5 - 0.25, r() * 0.5 - 0.25]);
    const at = (i: number, j: number): [number, number] => {
      const [dx, dy] = dot[((j % n + n) % n) * n + ((i % n + n) % n)];
      return [(i + dx) * s, (j + dy) * s];
    };
    for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) {
      const k = ((((j + n) % n) * 31 + ((i + n) % n) * 17) % 6);
      g.fillStyle = ['#d8c8ab', '#cdbb9b', '#e0d2b8', '#c6b493', '#d3c1a2', '#dbccb0'][k];
      const four = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const [mx, my] = [0, 1].map((c) => four.reduce((a, p) => a + p[c], 0) / 4);
      g.beginPath();
      for (const [q, p] of four.entries()) g[q ? 'lineTo' : 'moveTo'](mx + (p[0] - mx) * 0.95, my + (p[1] - my) * 0.95);
      g.fill();
    }
  });
  return std(b, { map, roughness: 0.95 });
});

/** Roofing felt the colour of the desert, with its seams. */
export const felt = (b: DistrictBuilder) => once(b, 'virgin roof', () => std(b, { map: picture(b, 128, 128, (g) => {
  fill(g, '#cbc2b0', 0, 0, 128, 128);
  fill(g, '#bfb5a1', 0, 0, 128, 3);
  fill(g, '#c3b9a6', 62, 0, 2, 128);
}), roughness: 0.96 }));

/** The line of light round a slab's roof: red on the south one, violet on the other. */
export const rim = (b: DistrictBuilder, name: string, color: number) => once(b, `virgin rim ${name}`, () => lit(b, { color, emissive: color, roughness: 0.5 }, 0.25, 2.6));
