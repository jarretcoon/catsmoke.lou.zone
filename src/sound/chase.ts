/**
 * The sound of the chase: the sirens of the Metro cruisers and the Animal Control vans that close in as the wanted
 * level rises, the helicopter's rotor at five stars, and the stings for a star going up and for slipping away.
 *
 * The vans, cruisers and helicopter live in chaos.ts, which publishes them in `cues` each frame (it never imports
 * audio); each one gets its own looping voice here, placed where it is, so a siren on your left is on your left,
 * swells as it closes in and drops in pitch as it goes by (a doppler shift from how fast the distance changes).
 * Indoors the whole chase is muffled. The music dips while the chase is close. Sirens are alerts, not scenery: they
 * ride the Effects slider and ignore the Background switch, but, like everything, never play while Sound is Off.
 */
import { bus } from './bus';
import type { Loop } from './bus';
import { cues } from './cues';
import type { LoopKind } from './loops';
import { eventBuffer } from './warm';

/** What each kind of chase source plays: the loop, how loud next to it, and how far away it can be heard (metres). */
const VOICES: Record<'van' | 'cop' | 'heli', { loop: LoopKind; level: number; range: number }> = {
  cop: { loop: 'siren', level: 0.85, range: 170 },
  van: { loop: 'chirp', level: 0.6, range: 130 },
  heli: { loop: 'rotor', level: 1, range: 190 },
};

/** A parked van or cruiser keeps its lights going but its siren down; one driving away is fading out of earshot; one Lou has taken is an ordinary car now. */
const STATE_LEVEL = { drive: 1, parked: 0.3, leave: 0.6, taken: 0 } as const;

/** The chase's overall loudness, under the Effects slider and the master volume. */
const CHASE_LEVEL = 0.55;
/** The speed of sound (metres a second), for the doppler shift. */
const SOUND_SPEED = 343;

/** How loud a source is at `d` metres: its level up close, fading smoothly to nothing at its range (a siren carries a long way). */
export function chaseGain(level: number, range: number, d: number): number {
  const t = Math.min(1, Math.max(0, (d - 4) / (range - 4)));
  return level * (1 - t) ** 1.5;
}

interface Voice {
  loop: Loop;
  dist: number;
}

export class Chase {
  private voices = new Map<object, Voice>();
  private seen = new Set<object>();
  private lastStars = 0;
  private held = false;
  private told = { siren: false, heli: false };
  /** What this frame has found: the loudest source, and whether any siren and the helicopter are heard. */
  private frameNearest = 0;
  private frameSiren = false;
  private frameHeli = false;

  /** Call every frame with where Lou is (the listener is set already), and whether he is indoors. */
  frame(dt: number, x: number, y: number, z: number, indoors: boolean): void {
    this.held = false;
    if (!bus.audible) {
      this.silence();
      return;
    }
    this.frameNearest = 0;
    this.frameSiren = false;
    this.frameHeli = false;
    this.seen.clear();
    for (const c of cues.chaseVehicles) this.visit(c, c.kind, c.group.position, c.state, dt, x, y, z, indoors);
    if (cues.chaseHeli) this.visit(cues.chaseHeli, 'heli', cues.chaseHeli.position, 'drive', dt, x, y, z, indoors);
    if (cues.newsHeli) this.visit(cues.newsHeli, 'heli', cues.newsHeli.position, 'leave', dt, x, y, z, indoors);
    for (const [ref, voice] of this.voices) {
      if (!this.seen.has(ref)) {
        voice.loop.stop(0.6);
        this.voices.delete(ref);
      }
    }
    this.told.siren = this.frameSiren;
    this.told.heli = this.frameHeli;
    // make room for the siren under the music while the chase is close
    bus.duck('chase', Math.min(1, this.frameNearest / 0.35) * 0.35);
  }

  private visit(ref: object, kind: 'van' | 'cop' | 'heli', p: { x: number; y: number; z: number }, state: keyof typeof STATE_LEVEL, dt: number, x: number, y: number, z: number, indoors: boolean): void {
    const v = VOICES[kind];
    const d = Math.hypot(p.x - x, p.y - y, p.z - z);
    const g = chaseGain(v.level, v.range, d) * STATE_LEVEL[state] * (indoors ? 0.4 : 1);
    if (g < 0.008) return; // out of earshot: not even a voice
    this.seen.add(ref);
    this.frameNearest = Math.max(this.frameNearest, g);
    let voice = this.voices.get(ref);
    if (!voice) {
      const loop = bus.loop(bus.loopBuffer(v.loop), { channel: 'sfx', spatial: true, filter: true });
      if (!loop) return; // its loop is still being drawn: next frame
      voice = { loop, dist: d };
      this.voices.set(ref, voice);
      if (g > 0.05) {
        if (kind === 'heli' && !this.told.heli) {
          this.told.heli = true;
          bus.cue('helicopter');
        } else if (kind !== 'heli' && !this.told.siren) {
          this.told.siren = true;
          bus.cue('siren');
        }
      }
    }
    if (kind === 'heli') this.frameHeli = true;
    else this.frameSiren = true;
    // the pitch drops as the source moves away and rises as it comes closer
    const away = dt > 0 ? (d - voice.dist) / dt : 0;
    voice.dist = d;
    voice.loop.at(p.x, p.y, p.z);
    voice.loop.set(g * CHASE_LEVEL, 0.15);
    voice.loop.cutoff(indoors ? 600 : 20000, 0.3);
    voice.loop.rate(Math.min(1.07, Math.max(0.93, SOUND_SPEED / (SOUND_SPEED + Math.max(-60, Math.min(60, away))))), 0.25);
  }

  /** The menu is open or the game has not begun: hold every voice quiet (they pick up again with the next frame). */
  hold(): void {
    if (this.held) return;
    this.held = true;
    for (const voice of this.voices.values()) voice.loop.set(0, 0.04);
    bus.duck('chase', 0);
  }

  /** The wanted level changed to `n` stars: a rising sting when it goes up, one more blip for each star. */
  stars(n: number): void {
    const up = n > this.lastStars;
    this.lastStars = n;
    if (up) bus.play(eventBuffer('starUp', Math.min(4, n - 1)), { channel: 'sfx', gain: 0.5, cue: 'starsUp' });
  }

  /** Lou shook the heat: four rising notes that settle, and a long soft breath out. */
  escaped(): void {
    this.lastStars = 0;
    bus.play(eventBuffer('escaped', 0), { channel: 'sfx', gain: 0.55, cue: 'escaped' });
  }

  /** How many sources have a voice right now (for the tests). */
  get playing(): number {
    return this.voices.size;
  }

  private silence(): void {
    for (const voice of this.voices.values()) voice.loop.stop(0.1);
    this.voices.clear();
    this.told.siren = this.told.heli = false;
    bus.duck('chase', 0);
  }
}
