/**
 * Water you can hear, placed where it is. Every water zone in the world (lakes, pools, canals, the lazy river, 52 of
 * them in 23 named bodies) becomes a sound source; the three nearest that are in earshot each play a looping bed
 * through a panner, so a fountain on your left is on your left, gets louder as you walk up to it and fades as you leave.
 * Water indoors heard from outside (or the other way round) is muffled. The Bellagio show adds a roar over the lake
 * that follows the show's real strength (cues.fountainShow). All of it is drawn in code (loops.ts); no files.
 */
import { onVolumeChange } from '../audioPrefs';
import { bus } from './bus';
import type { Loop } from './bus';
import { cues } from './cues';
import type { LoopKind } from './loops';

export interface WaterBox {
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
}

interface Source {
  name: string;
  kind: LoopKind;
  /** How loud next to the water (1 = the loop's own level). */
  level: number;
  /** Metres at which it can no longer be heard. */
  range: number;
  indoors: boolean;
  boxes: WaterBox[];
  /** The Bellagio show: its level is the show's strength, not a constant. */
  show?: boolean;
}

/** What a water zone sounds like, by its name. Pure, so the tests can check every zone in the world. */
export function waterKind(name: string): { kind: LoopKind; level: number; range: number } {
  if (/Wave Pool/.test(name)) return { kind: 'wave', level: 0.9, range: 70 };
  if (/Lazy River/.test(name)) return { kind: 'flow', level: 0.6, range: 28 };
  if (/Canal/.test(name)) return { kind: 'flow', level: 0.7, range: 36 };
  if (/Waterfall/.test(name)) return { kind: 'fall', level: 1, range: 50 };
  if (/[Ff]ountain|Armillary/.test(name)) return { kind: 'fountain', level: 0.75, range: 42 };
  if (/Lake Bellagio/.test(name)) return { kind: 'lap', level: 0.5, range: 55 };
  return { kind: 'lap', level: 0.55, range: 30 }; // lakes, ponds, pools, moats, lagoons, coves
}

/** Water that is inside a building (heard muffled from the street, and the other way round). */
const INDOOR_WATER = /indoors|Waterfall|Forum|Armillary|Fountain of the Gods/;

/** How loud one source is at distance `d` (metres): its level up close, fading smoothly to nothing at its range. */
export function waterGain(level: number, range: number, d: number): number {
  const t = Math.min(1, Math.max(0, (d - 2) / (range - 2)));
  return level * (1 - t) * (1 - t);
}

/** The overall loudness of water, under the Effects slider and the master volume. */
const WATER_LEVEL = 0.6;
const MAX_VOICES = 3;

interface Heard {
  src: Source;
  g: number;
  x: number;
  y: number;
  z: number;
  muffled: boolean;
}

export class Water {
  private sources: Source[] = [];
  private count = -1;
  private voices = new Map<Source, Loop>();
  private acc = 0;

  constructor() {
    onVolumeChange(() => {
      if (!bus.background) this.silence();
    });
  }

  /** Call every frame with the live list of water zones and where Lou is. */
  frame(dt: number, zones: readonly WaterBox[], x: number, y: number, z: number, indoors: boolean): void {
    if (!bus.ctx) return;
    if (!bus.background) {
      this.silence();
      return;
    }
    if (zones.length !== this.count) this.regroup(zones);
    this.acc += dt;
    if (this.acc < 0.07) return; // fifteen updates a second is plenty for a sound that moves at walking pace
    this.acc = 0;

    const heard: Heard[] = [];
    for (const s of this.sources) {
      const level = s.show ? cues.fountainShow * 1.1 : s.level;
      if (level < 0.02) continue;
      let best = Infinity;
      let bx = x;
      let bz = z;
      let by = y;
      for (const b of s.boxes) {
        const cx = Math.min(b.maxX, Math.max(b.minX, x));
        const cz = Math.min(b.maxZ, Math.max(b.minZ, z));
        const dy = Math.max(0, Math.abs(y - b.y) - 0.6);
        const d = Math.hypot(x - cx, z - cz, dy);
        if (d < best) {
          best = d;
          bx = cx;
          bz = cz;
          by = b.y;
        }
      }
      if (best >= s.range) continue;
      const muffled = s.indoors !== indoors;
      const g = waterGain(level, s.range, best) * (muffled ? 0.45 : 1);
      if (g < 0.01) continue;
      heard.push({ src: s, g, x: bx, y: by, z: bz, muffled });
    }
    cues.showHeard = heard.find((h) => h.src.show)?.g ?? 0;
    heard.sort((a, b) => b.g - a.g);
    heard.length = Math.min(heard.length, MAX_VOICES);

    for (const [s, loop] of this.voices) {
      if (!heard.some((h) => h.src === s)) {
        loop.stop(0.6);
        this.voices.delete(s);
      }
    }
    for (const h of heard) {
      let loop = this.voices.get(h.src);
      if (!loop) {
        const made = bus.loop(bus.loopBuffer(h.src.kind), { channel: 'amb', spatial: true, filter: true });
        if (!made) continue; // its loop is still being drawn: next time
        loop = made;
        this.voices.set(h.src, loop);
      }
      loop.at(h.x, h.y, h.z);
      loop.set(h.g * WATER_LEVEL, 0.25);
      loop.cutoff(h.muffled ? 700 : 20000, 0.3);
    }
  }

  /** What is audible right now: [name, gain] per playing voice (for the tests). */
  get playing(): Array<[string, number]> {
    return [...this.voices.keys()].map((s) => [s.name, s.show ? cues.fountainShow : s.level]);
  }

  private silence(): void {
    for (const loop of this.voices.values()) loop.stop(0.1);
    this.voices.clear();
    cues.showHeard = 0;
  }

  private regroup(zones: readonly WaterBox[]): void {
    this.count = zones.length;
    this.silence();
    const by = new Map<string, Source>();
    for (const z of zones) {
      let s = by.get(z.name);
      if (!s) {
        s = { name: z.name, ...waterKind(z.name), indoors: INDOOR_WATER.test(z.name), boxes: [] };
        by.set(z.name, s);
      }
      s.boxes.push(z);
    }
    this.sources = [...by.values()];
    const lake = by.get('Lake Bellagio');
    if (lake) this.sources.push({ name: 'Bellagio fountain show', kind: 'fountain', level: 1, range: 150, indoors: false, boxes: lake.boxes, show: true });
  }
}
