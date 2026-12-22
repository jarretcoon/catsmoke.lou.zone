// The doors Lou can walk through on the true-size map, one line each: on the radar, the whole map (M) and the phone's Map from anywhere, and in the place
// text ("Bellagio • Casino door 290 yd west") while he is on the grounds of a place whose door is a long walk away. Plain data (Node reads it in
// checks/unit/realmap.test.mjs); `inside` is the row in src/gameplay/insides.ts.

import type { MapMarker } from '../minimap';

export interface Door {
  readonly inside: string;
  /** The middle of the doorway, world metres. */
  readonly x: number;
  readonly z: number;
  readonly glyph: string;
  readonly color: string;
  /** The zone whose grounds the door belongs to, and what the place text calls the door. */
  readonly zone?: string;
  readonly what?: string;
}

export const DOORS: readonly Door[] = [
  { inside: 'inside-bellagio', x: -258, z: 323, glyph: '🎰', color: '#ffd24d', zone: 'Bellagio', what: 'Casino door' },
  { inside: 'inside-abc-miracle-mile', x: 24, z: 632, glyph: 'ABC', color: '#5ab4ff' },
  { inside: 'inside-innout-linq', x: 243.7, z: -282.75, glyph: '🍔', color: '#ffc72c' },
];

/** The markers of the doors that no marker already on the map stands for (a loaded store brings its own). */
export function doorMarkers(shown: readonly MapMarker[]): MapMarker[] {
  return DOORS.filter((d) => !shown.some((m) => m.glyph === d.glyph && Math.hypot(m.x - d.x, m.z - d.z) < 20)).map((d) => ({ x: d.x, z: d.z, color: d.color, glyph: d.glyph, size: 2.6 }));
}

const WAYS = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'];

/** Where the door of the grounds he stands on is, to the nearest 10 yards; empty when there is none or he is at it. */
export function doorHint(zone: string, x: number, z: number): string {
  const d = DOORS.find((e) => e.zone === zone);
  if (!d) return '';
  const yards = Math.round(Math.hypot(d.x - x, d.z - z) / 0.9144 / 10) * 10;
  if (yards < 20) return '';
  return `${d.what} ${yards} yd ${WAYS[(Math.round(Math.atan2(d.z - z, d.x - x) / (Math.PI / 4)) + 8) % 8]}`;
}
