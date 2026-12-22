// The doors Lou can walk through on the true-size map, one line each: on the radar, the whole map (M) and the phone's Map from anywhere, and in the place
// text the nearest one within a quarter of a mile ("Paris Las Vegas • Neon Night • Bellagio door 290 yd west"). Plain data (Node reads it in
// checks/unit/realmap.test.mjs); `inside` is the row in src/gameplay/insides.ts.

import type { MapMarker } from '../minimap';

export interface Door {
  readonly inside: string;
  /** The middle of the doorway, world metres. */
  readonly x: number;
  readonly z: number;
  readonly glyph: string;
  readonly color: string;
  /** What the place text calls it. */
  readonly name: string;
}

export const DOORS: readonly Door[] = [
  { inside: 'inside-bellagio', x: -258, z: 323, glyph: '🎰', color: '#ffd24d', name: 'Bellagio door' },
  { inside: 'inside-abc-miracle-mile', x: 24, z: 632, glyph: 'ABC', color: '#5ab4ff', name: 'ABC Store' },
  { inside: 'inside-innout-linq', x: 243.7, z: -282.75, glyph: '🍔', color: '#ffc72c', name: 'In-N-Out' },
  { inside: 'inside-innout-blvd', x: 15.4, z: 950.97, glyph: '🍔', color: '#ffc72c', name: 'In-N-Out on the BLVD roof' },
  { inside: 'inside-innout-deanmartin', x: -874.75, z: 1505.95, glyph: '🍔', color: '#ffc72c', name: 'In-N-Out' },
  { inside: 'inside-sphere', x: 924.2, z: -771.1, glyph: '🔮', color: '#7fc4ff', name: 'Sphere entry' },
];

/** The markers of the doors that no marker already on the map stands for (a loaded store brings its own). */
export function doorMarkers(shown: readonly MapMarker[]): MapMarker[] {
  return DOORS.filter((d) => !shown.some((m) => m.glyph === d.glyph && Math.hypot(m.x - d.x, m.z - d.z) < 20)).map((d) => ({ x: d.x, z: d.z, color: d.color, glyph: d.glyph, size: 2.6 }));
}

const WAYS = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'];

/** The nearest door and where it is, to 10 yards; empty when none is within a quarter of a mile or he is at it. */
export function doorHint(x: number, z: number): string {
  const far = (e: Door): number => Math.hypot(e.x - x, e.z - z) / 0.9144;
  const d = DOORS.reduce((a, b) => (far(b) < far(a) ? b : a));
  const yards = Math.round(far(d) / 10) * 10;
  if (yards < 20 || yards > 440) return '';
  return `${d.name} ${yards} yd ${WAYS[(Math.round(Math.atan2(d.z - z, d.x - x) / (Math.PI / 4)) + 8) % 8]}`;
}
