/**
 * What each kind of place sounds like. The map has 339 named zones; here each one is sorted into one of a dozen kinds
 * (a casino floor, a mall, a kitchen, a pool deck, the airport hall, an aquarium, a nightclub, a car park, open desert,
 * the street) and the sound cross-fades as Lou walks from one to the next. The casino floor and the street are the
 * two older beds in ambience.ts; the rest are looping beds drawn in code (loops.ts) with a few random one-offs on top
 * (a murmur of voices, a plate, a chime, a bubble). Wind rises over open ground and on roofs; after dark the Strip
 * hums with neon. Nothing here plays while Sound is Off.
 */
import { onVolumeChange } from '../audioPrefs';
import { bus } from './bus';
import type { Loop } from './bus';
import type { EventKind } from './events';
import type { LoopKind } from './loops';
import { eventBuffer } from './warm';
import type { Surface } from './voices';
import { openAir } from '../world/openAir';

export type PlaceKind = 'street' | 'desert' | 'casino' | 'club' | 'mall' | 'food' | 'lobby' | 'pool' | 'airport' | 'aquarium' | 'hall' | 'garage';
export const PLACE_KINDS: readonly PlaceKind[] = ['street', 'desert', 'casino', 'club', 'mall', 'food', 'lobby', 'pool', 'airport', 'aquarium', 'hall', 'garage'];

const AQUARIUM = /Shark Reef|Aquarium/;
const TERMINAL = /Terminal 1 (?:Lobby|Gates)/;
const HALL = /• (?:Bowl|Floor|Field|Concourse)|Garden Arena •|Adventuredome \(/;
const POOL = /Pool|Beach|Lagoon|Lazy River|Rooftop|pool deck/;
const FOOD = /[Ff]ood [Cc]ourt|Famous Foods|Deli|Steakhouse|Brasserie|Restaurant|Seafood|Charlie Palmer|Pizza|Shake Shack|Caf[eé]|Guy Fieri|Eataly|Beerhaus|Top Round|Mojito|Wall of Chocolate|Fireside|RedTail/;
const CLUB = /Nightclub|Marquee|Zouk|LIV \(|^LIV|PH Live|Brooklyn Bowl|Pink Elephant|Rhythm & Riffs|Piano Bar|Purple Zebra|Heart Bar|Glass Bar|Ringer|Breeze Bar|The Bar at|LINQ Bar|MINT Tavern|Tavern|Lounge|Tommy Rocker|VIP High-Roller/;
const CASINO = /Casino|Sportsbook|Sports Book|Sports Bar|Poker|High Limit|Salon|Slots-A-Fun|Baccarat|Lion Rotunda|Rotunda/;
const MALL = /Shoppes|Shops|Via Bellagio|Bazaar|Miracle Mile|Fashion Show mall|Esplanade|Showcase Mall|Store|M&M|Bonanza|ABC|Record City|Bucherer|Escalator|Hollywood Boulevard|Atlantis|Gallery Shop|Cloud/;
const GARAGE = /Parking|garage|Porte-Coch|porte-coch|Motor Lobby|Entrance Tunnel/;

/** Which kind of place is this? Pure, so the tests can sort every zone in the world. */
export function placeKind(zone: string, y: number, surface: Surface, indoors: boolean): PlaceKind {
  if (!indoors && (surface === 'gravel' || y < -0.15)) return 'desert';
  if (!indoors && openAir.has(zone)) return GARAGE.test(zone) ? 'garage' : POOL.test(zone) ? 'pool' : 'street'; // a resort's drives, not its rooms
  if (/ row \(/.test(zone)) return 'street'; // a street of shops that the world's indoor test happens to catch
  if (/Gift Shop/.test(zone)) return 'mall';
  if (GARAGE.test(zone)) return 'garage';
  if (AQUARIUM.test(zone)) return 'aquarium';
  if (TERMINAL.test(zone)) return 'airport';
  if (HALL.test(zone)) return 'hall';
  if (POOL.test(zone)) return 'pool';
  if (FOOD.test(zone) || (indoors && /Hello Kitty|Dunkin|Starbucks/.test(zone))) return 'food';
  if (CLUB.test(zone)) return 'club';
  if (CASINO.test(zone)) return 'casino';
  if (indoors && MALL.test(zone)) return 'mall';
  if (indoors) return 'lobby';
  return 'street';
}

/** How much of the street's own bed (traffic, far crowd) is still heard in each kind of place. */
export const STREET_BLEED: Record<PlaceKind, number> = {
  street: 1,
  desert: 0.5,
  casino: 0,
  club: 0,
  mall: 0,
  food: 0.05,
  lobby: 0.05,
  pool: 0.7,
  airport: 0.1,
  aquarium: 0,
  hall: 0,
  garage: 0.5,
};

/** The looping beds a kind of place plays, and how loud (1 = the same loudness as every other loop at its level). */
const BEDS: Partial<Record<PlaceKind, Array<[LoopKind, number]>>> = {
  club: [
    ['club', 1],
    ['hush', 0.35],
  ],
  mall: [['hush', 0.6]],
  lobby: [['hush', 0.4]],
  food: [['food', 0.65]],
  pool: [['deck', 0.55]],
  airport: [['airport', 0.7]],
  aquarium: [['aquarium', 0.75]],
  hall: [['hall', 0.65]],
  garage: [['garage', 0.6]],
};

/** One-offs on top of a kind of place: [sound, quickest gap, slowest gap in seconds, loudness]. */
const ONE_OFFS: Partial<Record<PlaceKind, Array<[EventKind, number, number, number]>>> = {
  mall: [['murmur', 1.1, 3.2, 0.5]],
  lobby: [
    ['murmur', 3.5, 9, 0.4],
    ['ding', 18, 45, 0.18],
  ],
  food: [
    ['clink', 1.6, 4.5, 0.4],
    ['clatter', 3.5, 8, 0.35],
    ['murmur', 2, 5, 0.4],
  ],
  club: [['murmur', 1.5, 4, 0.35]],
  pool: [
    ['splash', 2.8, 8, 0.45],
    ['murmur', 2, 6, 0.35],
  ],
  airport: [
    ['chime', 18, 40, 0.3],
    ['murmur', 1.5, 4, 0.4],
  ],
  aquarium: [['bubble', 0.35, 1.3, 0.35]],
  hall: [['murmur', 1.2, 3.5, 0.45]],
  garage: [['squeak', 8, 20, 0.28]],
};

/** Everything here sits under the Effects slider and master volume; this is the beds' overall level. */
const BED_LEVEL = 0.4;
const WIND_LEVEL = 0.45;
const NEON_LEVEL = 0.12;
/** Seconds to cross-fade from one kind of place to the next. */
const FADE = 0.9;

export class Places {
  /** How much of each kind of place Lou is in, 0..1, smoothed: they add up to 1. */
  readonly mix = Object.fromEntries(PLACE_KINDS.map((k) => [k, k === 'street' ? 1 : 0])) as Record<PlaceKind, number>;
  /** The kind of place right now (before the smoothing). */
  kind: PlaceKind = 'street';
  /** 0..1: how much of the street bed (traffic, far crowd) to hear, from the places Lou is fading between. */
  street = 1;
  private beds = new Map<LoopKind, { loop: Loop; idle: number }>();
  private next = new Map<string, number>();
  private clock = 0;
  private variant = 0;

  constructor() {
    // Background or Sound switched off in the menu (where the game, and so frame(), is paused): go quiet at once.
    onVolumeChange(() => {
      if (!bus.background) this.silence();
    });
  }

  frame(dt: number, zone: string, y: number, indoors: boolean, surface: Surface, night: number): void {
    this.kind = placeKind(zone, y, surface, indoors);
    const k = 1 - Math.exp(-dt / FADE);
    let street = 0;
    for (const p of PLACE_KINDS) {
      this.mix[p] += ((p === this.kind ? 1 : 0) - this.mix[p]) * k;
      street += this.mix[p] * STREET_BLEED[p];
    }
    this.street = Math.min(1, street);
    if (!bus.ctx) return;
    if (!bus.background) {
      this.silence();
      return;
    }
    this.clock += dt;

    // The loops each kind wants, added up (a hush is shared by a mall and a lobby).
    const want = new Map<LoopKind, number>();
    const add = (kind: LoopKind, g: number) => want.set(kind, (want.get(kind) ?? 0) + g);
    for (const p of PLACE_KINDS) {
      const m = this.mix[p];
      if (m < 0.004) continue;
      for (const [loop, level] of BEDS[p] ?? []) add(loop, m * level * BED_LEVEL);
    }
    // Wind: faint everywhere outdoors, strong over open ground, stronger up on a roof.
    const open = this.mix.desert + 0.18 * (this.mix.street + this.mix.pool + this.mix.garage);
    const roof = Math.min(0.6, Math.max(0, (y - 6) / 40)) * (this.mix.street + this.mix.pool + this.mix.desert);
    add('wind', Math.min(1.4, open + roof) * WIND_LEVEL);
    // Neon: the Strip's electrical buzz, after dark.
    add('neon', night * (this.mix.street + 0.6 * this.mix.pool + 0.4 * this.mix.garage) * NEON_LEVEL);

    for (const [loop, g] of want) {
      const bed = this.beds.get(loop);
      if (g < 0.006) {
        if (bed && (bed.idle += dt) > 2.5) {
          bed.loop.stop(0.6);
          this.beds.delete(loop);
        } else bed?.loop.set(g, FADE / 2);
        continue;
      }
      if (bed) {
        bed.idle = 0;
        bed.loop.set(g, FADE / 2);
      } else {
        const made = bus.loop(bus.loopBuffer(loop), { channel: 'amb' });
        if (made) {
          made.set(g, FADE / 2);
          this.beds.set(loop, { loop: made, idle: 0 });
        }
      }
    }
    for (const [loop, bed] of this.beds) {
      if (!want.has(loop)) {
        bed.loop.stop(0.6);
        this.beds.delete(loop);
      }
    }

    // The one-offs of the place Lou is mostly in.
    const main = this.mix[this.kind];
    if (main > 0.5) for (const [name, lo, hi, level] of ONE_OFFS[this.kind] ?? []) this.maybe(name, lo, hi, level * main);
  }

  private maybe(name: EventKind, lo: number, hi: number, level: number): void {
    const due = this.next.get(name) ?? 0;
    if (this.clock < due) return;
    this.next.set(name, this.clock + lo + Math.random() * (hi - lo));
    const variants = name === 'murmur' || name === 'clink' || name === 'bubble' || name === 'splash' || name === 'squeak' || name === 'clatter' ? 4 : 1;
    const v = this.variant++ % variants;
    const buf = eventBuffer(name, v);
    bus.play(buf, { channel: 'amb', gain: level * (0.6 + Math.random() * 0.5), pan: Math.random() * 1.6 - 0.8, rate: 0.95 + Math.random() * 0.1 });
  }

  /** Names of the beds playing (for the tests). */
  get playing(): string[] {
    return [...this.beds.keys()];
  }

  private silence(): void {
    for (const bed of this.beds.values()) bed.loop.stop(0.1);
    this.beds.clear();
  }
}
