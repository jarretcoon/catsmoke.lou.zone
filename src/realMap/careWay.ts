// Where the nearest body shop is, in words, and the pins of the washes and shops round Lou for the map on his phone. The places: metro/carCarePlan.ts.
import { BUYS, CARE, type CarePlace } from '../metro/carCarePlan.ts';
import type { MapMarker } from '../minimap';

const WAYS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
const PINNED = 6;

const byDistance = (want: (p: CarePlace) => boolean, x: number, z: number): { p: CarePlace; far: number }[] =>
  [...CARE.values()].filter(want).map((p) => ({ p, far: Math.hypot(p.x - x, p.z - z) })).sort((a, b) => a.far - b.far);

/** "Pep Boys, 1.8 miles northeast"; with `buys`, one that buys cars after dark. */
export function wayToShop(x: number, z: number, buys = false): string {
  const [{ p, far }] = byDistance((q) => (buys ? BUYS(q) : q.kind === 'shop'), x, z);
  const way = WAYS[(Math.round(Math.atan2(p.x - x, -(p.z - z)) / (Math.PI / 4)) + 8) % 8];
  const miles = far / 1609.34;
  return `${p.name}, ${miles < 0.1 ? `${Math.round(far * 1.0936)} yards` : `${miles.toFixed(1)} miles`} ${way}`;
}

let pins: MapMarker[] = [];
let looked: [number, number] | null = null;
/** The nearest of each (looked up again every hundred yards: the little map asks every frame). */
export function carePins(x: number, z: number): MapMarker[] {
  if (looked && Math.hypot(looked[0] - x, looked[1] - z) < 90) return pins;
  looked = [x, z];
  return (pins = (['wash', 'shop'] as const).flatMap((k) => byDistance((q) => q.kind === k, x, z).slice(0, PINNED).map(({ p }) => ({ x: p.x, z: p.z, color: k === 'wash' ? '#6fc8ff' : '#ff9a4a', shape: 'square' as const, size: 2.6, glyph: k === 'wash' ? '🫧' : '🔧' }))));
}
