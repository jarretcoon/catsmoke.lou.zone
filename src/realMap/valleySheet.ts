// The map of the whole valley, for the big map's last page and for a phone zoomed far out. Its ground is the picture the desert floor wears from the air (public/valley.png, painted
// by scripts/metro-picture.mjs) in the map's own colours: the picture is a list of what lies where and a table of colours, and only the table is changed. Over it the freeways
// (data/street/freeways.json, scripts/freeways.mjs) and the names a driver looks for. Fetched when a map first goes that far out (mapDrawing.ts).
import freeways from '../../data/street/freeways.json' with { type: 'json' };
import { TOWNS } from './towns.ts';
import { PICTURE } from './valleyPicture.ts';

/** What a point of the picture can be, in the order of its table (LOOKS in scripts/metro-picture.mjs), as the map paints it. */
export const LEGEND: readonly (readonly [what: string, colour: number])[] = [
  ['sand', 0x17140f], ['yard', 0x2b261e], ['scrub', 0x1d1a13], ['grass', 0x34492b], ['golf', 0x3a5230], ['water', 0x2d5f7d], ['lot', 0x353026], ['works', 0x353026],
  ['flat', 0x6a5f4e], ['flat2', 0x625847], ['tileA', 0x4b4336], ['tileB', 0x463f33], ['tileC', 0x4e4638], ['tileD', 0x484034],
  ['street', 0x4a4335], ['avenue', 0x9b9079], ['freeway', 0xb9ad94], ['rail', 0x3c362b],
];

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
/** A picture with a table of colours, with another table in it; what let light through (the table's alpha) is solid. */
export function repaint(png: Uint8Array, colours: readonly number[]): Uint8Array {
  const out = png.slice();
  const view = new DataView(out.buffer, out.byteOffset, out.byteLength);
  for (let at = 8; at + 12 <= out.length; ) {
    const long = view.getUint32(at), from = at + 8, end = from + long;
    const type = String.fromCharCode(...out.subarray(at + 4, from));
    if (type === 'PLTE') {
      if (long !== colours.length * 3) throw new Error(`the picture has ${long / 3} colours, not ${colours.length}`);
      colours.forEach((c, i) => out.set([c >> 16, (c >> 8) & 255, c & 255], from + i * 3));
    } else if (type === 'tRNS') out.fill(255, from, end);
    if (type === 'PLTE' || type === 'tRNS') {
      let c = 0xffffffff;
      for (let i = at + 4; i < end; i++) c = CRC[(c ^ out[i]) & 255] ^ (c >>> 8);
      view.setUint32(end, (c ^ 0xffffffff) >>> 0);
    }
    if (type === 'IDAT') break; // (both tables stand before what they colour)
    at = end + 4;
  }
  return out;
}

export interface ValleyName {
  x: number;
  z: number;
  label: string;
  kind: 'town' | 'place' | 'road';
}
/** The freeways' numbers, each at a few points of its road. */
const ROADS: readonly (readonly [string, ...(readonly [number, number])[]])[] = [
  ['I-15', [-751, 13482], [-240, -3200], [1473, -6446], [5169, -12671], [15589, -19727]],
  ['US-95', [-5700, -6500], [-9573, -19590], [-6662, -13103]],
  ['I-11', [8097, -67], [12940, 6164], [16413, 11293]],
  ['215', [4844, 10103], [11348, 9468], [-5025, 5315], [-12558, -427], [-13754, -12391], [-2620, -17788], [9765, -18408]],
  ['160', [-6387, 10250]],
];
const PLACES: readonly (readonly [string, number, number])[] = [
  ['Downtown', 2520, -6180], ['The Strip', 0, 700], ['Harry Reid Airport', 2100, 3900], ['South Point', -164, 11491], ['Red Rock Casino', -14472, -4685], ['Green Valley Ranch', 7540, 10414],
  ['The Orleans', -2600, 1431], ['Summerlin Pkwy', -11200, -7700], ['Premium Outlets South', 280, 6656],
  ['Boulder Station', 7905, -1978], ['Sam’s Town', 9893, 266], ['Silverton', -982, 8193], ['Gold Coast', -1787, -151],
];
export const NAMES: readonly ValleyName[] = [
  ...ROADS.flatMap(([label, ...at]) => at.map(([x, z]): ValleyName => ({ x, z, label, kind: 'road' }))),
  ...PLACES.map(([label, x, z]): ValleyName => ({ x, z, label, kind: 'place' })),
  ...TOWNS.filter(([name]) => name !== 'Red Rock' && name !== 'Paradise').map(([label, x, z]): ValleyName => ({ x, z, label, kind: 'town' })),
];

export interface ValleyMap {
  /** The ground, and with `roads` the freeways over it. The context's transform is world metres; `k` is pixels per metre. */
  paint(g: CanvasRenderingContext2D, k: number, roads: boolean): void;
  names: readonly ValleyName[];
}
/** The picture is kept at this many points a side: 77 feet each, two to a point of the biggest screen. */
const POINTS = 2048;

export async function loadValley(): Promise<ValleyMap> {
  const res = await fetch('/valley.png');
  if (!res.ok) throw new Error(`valley.png: ${res.status}`);
  const png = repaint(new Uint8Array(await res.arrayBuffer()), LEGEND.map((l) => l[1]));
  const ground = await createImageBitmap(new Blob([png as Uint8Array<ArrayBuffer>], { type: 'image/png' }), { resizeWidth: POINTS, resizeHeight: POINTS, resizeQuality: 'high' });
  const lines = [0, 1].map((rank) => {
    const path = new Path2D();
    for (const [r, p] of freeways.lines as [number, number[]][]) if (r === rank) {
      path.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) path.lineTo(p[i], p[i + 1]);
    }
    return path;
  });
  return {
    names: NAMES,
    paint(g, k, roads) {
      const smooth = g.imageSmoothingQuality;
      g.imageSmoothingQuality = 'high';
      g.drawImage(ground, PICTURE.minX, PICTURE.minZ, PICTURE.size, PICTURE.size);
      g.imageSmoothingQuality = smooth;
      if (!roads) return;
      for (const [colour, wide] of [['#0d0b08', 2.4], ['', 0]] as const) for (const rank of [0, 1]) {
        g.strokeStyle = colour || (rank ? '#e0a94e' : '#cbb488');
        g.lineWidth = Math.max(30, (rank ? 2.6 : 1.8) / k) + wide / k;
        g.stroke(lines[rank]);
      }
    },
  };
}
