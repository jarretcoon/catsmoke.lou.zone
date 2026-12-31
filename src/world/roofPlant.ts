// What stands on a flat roof, drawn: air units with louvers round them and fans on top, ducts of sheet metal, cooling towers, the head of the stairs with its
// door. One small picture for all of them ('plant' of buildingKit.ts), a box or two each. Where they stand is stripGround.ts rooftopPlant's to say.
import type { Parts } from './buildingGen.ts';
import type { Plant } from './stripGround.ts';

type Rgb = readonly [number, number, number];
/** The picture's four tiles, side by side: louvers in a frame on a dark curb; a fan under its guard; sheet metal with a seam; a door in a wall. */
const TILE = { louver: 0, fan: 1, sheet: 2, door: 3 } as const;
type Tile = keyof typeof TILE;
/** How far (of a tile) a face stays inside its tile, so that the small sizes of the picture do not mix it with the next. */
const PAD = 0.02;

/** Paints the picture into `g`, four squares of `s` pixels. */
export function paintPlant(g: CanvasRenderingContext2D, s: number): void {
  const at = (t: Tile): number => TILE[t] * s;
  const fill = (c: string, x: number, y: number, w: number, h: number): void => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  let x = at('louver');
  fill('#e9e8e4', x, 0, s, s);
  fill('#3a3a3c', x, s * 0.92, s, s * 0.08);
  for (const [u, w] of [[0.07, 0.52], [0.65, 0.28]]) {
    fill('#4a4d50', x + s * u, s * 0.12, s * w, s * 0.68);
    for (let y = 0.14; y < 0.78; y += 0.055) fill('#b9bab8', x + s * u, s * y, s * w, s * 0.026);
  }
  fill('#8b8c8c', x + s * 0.615, 0, s * 0.012, s * 0.92);
  x = at('fan');
  fill('#dddcd8', x, 0, s, s);
  g.save();
  g.translate(x + s / 2, s / 2);
  g.fillStyle = '#26282a';
  g.beginPath();
  g.arc(0, 0, s * 0.42, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#77797a';
  for (let k = 0; k < 5; k++) {
    g.rotate((Math.PI * 2) / 5);
    g.beginPath();
    g.ellipse(s * 0.21, 0, s * 0.18, s * 0.075, 0.35, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = 'rgba(205,205,200,0.75)';
  g.lineWidth = s * 0.012;
  for (const r of [0.14, 0.24, 0.34, 0.42]) {
    g.beginPath();
    g.arc(0, 0, s * r, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();
  x = at('sheet');
  fill('#e4e5e6', x, 0, s, s);
  fill('#a5a8aa', x, 0, s * 0.03, s);
  fill('#f6f6f6', x + s * 0.03, 0, s * 0.03, s);
  fill('#c4c6c8', x, s * 0.47, s, s * 0.02);
  x = at('door');
  fill('#e8e4dc', x, 0, s, s);
  fill('#6d6f6c', x + s * 0.4, s * 0.28, s * 0.2, s * 0.72);
  fill('#595b58', x + s * 0.41, s * 0.3, s * 0.18, s * 0.7);
  fill('#d8c98a', x + s * 0.56, s * 0.64, s * 0.015, s * 0.03);
}

/** One thing of `rooftopPlant`, standing at height `y0`. */
export function addPlant(parts: Parts, q: Plant, y0: number, col: Rgb): void {
  if (q.kind === 'cap') return; // (the fan on a unit, for those who draw plain boxes)
  let p = parts.get('plant');
  if (!p) parts.set('plant', (p = { pos: [], nrm: [], uv: [], col: [], idx: [] }));
  const { pos, nrm, uv, idx } = p;
  /** A face from its lower left corner as one looks at it: `along` it, and up (or back, for a lid), in `n` pieces that each show the whole tile. */
  const face = (a: Rgb, along: Rgb, up: Rgb, normal: Rgb, tile: Tile | null, n: number): void => {
    const [u0, u1] = tile ? [(TILE[tile] + PAD) / 4, (TILE[tile] + 1 - PAD) / 4] : [(TILE.sheet + 0.6) / 4, (TILE.sheet + 0.6) / 4];
    const [v0, v1] = tile ? [PAD, 1 - PAD] : [0.75, 0.75];
    for (let k = 0; k < n; k++) {
      const base = pos.length / 3;
      for (const [s, t, u, v] of [[k / n, 0, u0, v0], [(k + 1) / n, 0, u1, v0], [(k + 1) / n, 1, u1, v1], [k / n, 1, u0, v1]]) {
        pos.push(a[0] + along[0] * s + up[0] * t, a[1] + along[1] * s + up[1] * t, a[2] + along[2] * s + up[2] * t);
        nrm.push(...normal);
        uv.push(u, v);
        p!.col.push(...col);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  };
  const [x0, x1, z0, z1] = [q.x - q.w / 2, q.x + q.w / 2, q.z - q.d / 2, q.z + q.d / 2];
  const side: Tile = q.kind === 'duct' ? 'sheet' : 'louver';
  const many = (len: number): number => (q.kind === 'bulkhead' ? 1 : Math.max(1, Math.round(len / (q.kind === 'duct' ? 1.5 : 2.2))));
  const up: Rgb = [0, q.h, 0];
  // the stairs come out on the long side
  const door = (along: boolean): Tile | null => (q.kind !== 'bulkhead' ? side : along ? 'door' : null);
  face([x0, y0, z1], [q.w, 0, 0], up, [0, 0, 1], door(q.w >= q.d), many(q.w));
  face([x1, y0, z0], [-q.w, 0, 0], up, [0, 0, -1], q.kind === 'bulkhead' ? null : side, many(q.w));
  face([x1, y0, z1], [0, 0, -q.d], up, [1, 0, 0], door(q.w < q.d), many(q.d));
  face([x0, y0, z0], [0, 0, q.d], up, [-1, 0, 0], q.kind === 'bulkhead' ? null : side, many(q.d));
  const fans = q.kind === 'unit' || q.kind === 'tower';
  if (q.w >= q.d) face([x0, y0 + q.h, z1], [q.w, 0, 0], [0, 0, -q.d], [0, 1, 0], fans ? 'fan' : null, fans ? Math.max(1, Math.round(q.w / q.d)) : 1);
  else face([x1, y0 + q.h, z1], [0, 0, -q.d], [-q.w, 0, 0], [0, 1, 0], fans ? 'fan' : null, fans ? Math.max(1, Math.round(q.d / q.w)) : 1);
}
