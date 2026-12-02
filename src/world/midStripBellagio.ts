import type { WorldBuilder } from './builder';
import { ShopAtlas, type SignSpec } from './frontAtlas';
import { FrontCluster } from './frontKit';
import { vcMat } from './interiorKit';
import { registerSigns, shopFront, type SFront } from './midStripFront';
import './midStripCatalogs';

/*
 * Bellagio's plaza wall. Via Bellagio (viaBellagio.ts) is a long cream-stone building along the south side
 * of Bellagio Drive; its south wall (z 122, x -124..-24.4) faces the big paved plaza between the Via and
 * the Cosmopolitan and was a hundred metres of blank stone with a single door (x -50.75..-45.75). The shops
 * a visitor expects around the Bellagio's Strip corner get fronts on it: Starbucks and Van Cleef & Arpels
 * toward the Strip, Carbone Riviera with a patio, and the Gallery of Fine Art with its portico, leaving the
 * Via's south door clear.
 */

const A = new ShopAtlas('midBellagio', 2048, 1280);

const sg = (text: string, fg: string, bg: string, style: SignSpec['style'], o: Partial<SignSpec> = {}): SignSpec => ({ text, fg, bg, style, look: 'panel', w: 512, h: 128, ...o });

const WALL_Z = 122.5; // outer face of the Via's pilasters is 122.4
const south = { facing: 'south' as const, plane: WALL_Z, d: 0.5 };

const FRONTS: SFront[] = [
  { id: 'sbux', ...south, a0: -37, a1: -27.5, h: 5.6, groundH: 3.8, wall: 0x3a3430, trim: 0x00704a, sign: sg('STARBUCKS', '#ffffff', '#00704a', 'sans', { sub: 'COFFEE', w: 512, h: 128 }), signH: 1.0, win: 'cafe', style: 'modern', awning: 'awn:green', awnDepth: 1.8, shop: { kind: 'store', catalog: 'starbucks-linq', label: 'Starbucks (Bellagio)', hint: 'cold brew (sprint)' } },
  { id: 'vancleef', ...south, a0: -45, a1: -37.5, h: 5.6, groundH: 3.8, wall: 0xe9e4da, trim: 0xc9a24a, sign: sg('Van Cleef & Arpels', '#e8d8a8', '#101010', 'serif', { look: 'channel', sub: 'PARIS', w: 512, h: 144 }), signH: 1.1, win: 'jewelry', style: 'stone', shop: { kind: 'store', catalog: 'van-cleef', label: 'Van Cleef & Arpels', hint: 'high jewellery under glass' } },
  // (the Via's own south door is at x -50.75..-45.75: nothing here)
  { id: 'carbone', ...south, a0: -67, a1: -52.5, h: 6.2, groundH: 4.2, wall: 0x5a1a14, trim: 0xe8d8b8, sign: sg('CARBONE', '#fff4e0', '#8a1a1a', 'serif', { border: '#e8d8a8', sub: 'RIVIERA • POOL TERRACE', w: 640, h: 160 }), signH: 1.3, win: 'diner', style: 'stone', awning: 'awn:red', awnDepth: 1.8, patio: 3.0, shop: { kind: 'store', catalog: 'carbone-riviera', label: 'Carbone Riviera (Bellagio)', hint: 'the spicy rigatoni' } },
  { id: 'gallery', ...south, a0: -89, a1: -68, h: 6.6, groundH: 4.4, wall: 0xe6d8bb, trim: 0xc9a24a, sign: sg('BELLAGIO GALLERY OF FINE ART', '#e8d8a8', '#1a1a1e', 'serif', { look: 'channel', border: '#c9a24a', w: 768, h: 128 }), signH: 1.1, win: 'lobby', style: 'stone', shop: { kind: 'store', catalog: 'bellagio-gallery', label: 'Bellagio Gallery of Fine Art', hint: 'prints, postcards, a café' } },
];

registerSigns(A, FRONTS);

/** The gallery's portico: two stone columns and an entablature over the door. */
function portico(b: WorldBuilder, c: FrontCluster, cx: number): void {
  const k = c.k;
  const stone = vcMat(0.8);
  const gold = vcMat(0.45, 0.5);
  k.at(cx, 0, WALL_Z, 0, () => {
    for (const sx of [-1, 1]) {
      const x = sx * 3.2;
      k.box(stone, 0xcdbb98, x, 0.15, 1.5, 1.0, 0.3, 1.0); // plinth
      k.cyl(stone, 0xeae0c6, x, 2.15, 1.5, 0.34, 0.38, 3.7, 12);
      k.box(stone, 0xcdbb98, x, 4.0, 1.5, 0.95, 0.2, 0.95); // capital
    }
    k.box(stone, 0xe6d8bb, 0, 4.2, 0.8, 8.2, 0.4, 2.0); // entablature (its top is the lintel line)
    k.box(gold, 0xc9a24a, 0, 4.42, 1.75, 8.3, 0.08, 0.14); // brass edge
  });
  for (const sx of [-1, 1]) b.collider(cx + sx * 3.2 - 0.4, cx + sx * 3.2 + 0.4, WALL_Z + 1.1, WALL_Z + 1.9, 0, 4.2, true);
}

export function buildMidStripBellagio(b: WorldBuilder): void {
  const c = new FrontCluster(-58, 124, 115);
  for (const s of FRONTS) shopFront(b, c.k, A, s, c.pools);
  portico(b, c, -78.5);
  c.flush(b);
}
