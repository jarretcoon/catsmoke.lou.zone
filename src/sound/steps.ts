/**
 * Lou's feet. Which floor he is on (from the zone he is in, how high he is and where on the Boulevard) decides
 * the sound; the steps themselves follow the gait phase of his walk cycle (catMotion.ts), so a paw's sound lands
 * when the paw does. Plus the take-off and the landing, and the door when he walks into or out of a room.
 */
import { INDOOR_ZONE } from '../world/builder';
import { openAir } from '../world/openAir';
import { STRIP } from '../world/strip';
import { bus } from './bus';
import { renderDoor, renderJump, renderShopBell, renderStep, renderThud, STEP_VARIANTS, SURFACE_LOUDNESS, type Surface } from './voices';

/** Zones whose floor is stone or tile rather than carpet (they are all inside; some are not in INDOOR_ZONE). */
const TILE_ZONE =
  /Lobby|Shoppes|Forum Shops|Atrium|Conservatory|Gallery|Esplanade|Fashion Show (?:mall|food court)|Famous Foods|Terminal 1 (?:Lobby|Gates)|Shark Reef|Hollywood Boulevard|ABC Stores|Showcase Mall|M&M|Eataly|Grand Bazaar|Via Bellagio|Miracle Mile|Grand Canal|Rialto Bridge|Coca-Cola|Record City|Spiral Escalator|Wall of Chocolate|Bucherer|Gift Shop|Hello Kitty|Front Desk|LINQ Check-In|Concourse/;
/** Bridges, platforms and drawbridges: a hollow, ringing floor. */
const METAL_ZONE = /Skybridge|Skywalk|Footbridge|Bridge Landing|Guideway|(?<!Boulder |Palace |Sunset |Main Street )Station|Drawbridge/;
/** Lawns, golf and gardens. */
const GRASS_ZONE = /Golf|Wynn Mountain|Wildlife Habitat|Lawn|Bali Hai|Topgolf/;
/** Dirt and gravel: vacant lots, building sites and the yards behind the resorts. */
const GRAVEL_ZONE = /Vacant|Parcel|Construction|Future Development|Stalled|Industrial|Diamond Lot|Frontier Lot|Business Park|Receiving|Service (?:Drive|Yard)|Central Plant|east lots|Festival Grounds|Former /;
/** Car parks, curbs and drives: asphalt, not paving. */
const PAVED_ZONE = /Parking|garage|Curb|Porte-Cochère|porte-cochère|Motor Lobby|Loading Dock/;
/** Outdoor zones that are the street itself: a deck high above one is a skybridge. */
const STREET_ZONE = /^Las Vegas Boulevard$| (?:Ave|Rd|Dr|St|Ln|Blvd)\b/;
/** Shops with a bell over the door (the malls and bars around them have none). */
const SHOP_ZONE = /\bShop\b|Store|Gift|Boutique|Dunkin|Starbucks|Walgreens|Eataly|Deli|Pizza|Caf/;

/** Which floor Lou is standing on. `zone` is `world.getZoneName`; positions are game metres. */
export function surfaceAt(zone: string, x: number, y: number, indoors: boolean): Surface {
  if (y < -0.15) return 'gravel'; // the desert plane outside the map
  if (!indoors && openAir.has(zone)) return GRASS_ZONE.test(zone) ? 'grass' : GRAVEL_ZONE.test(zone) ? 'gravel' : 'sidewalk'; // a resort's drives, not its rooms
  if (METAL_ZONE.test(zone)) return 'metal';
  if (/Parking|garage/.test(zone)) return 'asphalt';
  if (/Casino/.test(zone)) return 'carpet';
  if (TILE_ZONE.test(zone)) return 'tile';
  if (INDOOR_ZONE.test(zone)) return 'carpet';
  if (y > 4 && STREET_ZONE.test(zone)) return 'metal'; // a deck high above the street: a skybridge
  if (GRASS_ZONE.test(zone)) return 'grass';
  if (GRAVEL_ZONE.test(zone)) return 'gravel';
  if (PAVED_ZONE.test(zone)) return 'asphalt';
  if (zone === 'Las Vegas Boulevard' && Math.abs(x) < STRIP.curb) return 'asphalt';
  return 'sidewalk';
}

export const stepKey = (s: Surface, v: number) => `step:${s}:${v}`;

export class Steps {
  private lastPhase = -1;
  private lastVariant = -1;
  private prevGrounded = true;
  private airVy = 0;
  private prevIndoors: boolean | null = null;
  private doorLock = 0;
  private lastX = 0;
  private lastZ = 0;
  /** The floor under Lou right now (read by the sound tests and the captions). */
  surface: Surface = 'sidewalk';

  private variant(): number {
    let v = Math.floor(Math.random() * STEP_VARIANTS);
    if (v === this.lastVariant) v = (v + 1) % STEP_VARIANTS;
    this.lastVariant = v;
    return v;
  }

  /** One paw down. `energy` 0..1 is how hard (walking is soft, a sprint is firm). */
  step(surface: Surface, energy: number): void {
    const v = this.variant();
    const gain = 0.2 * SURFACE_LOUDNESS[surface] * (0.55 + 0.7 * energy);
    bus.play(
      bus.buffer(stepKey(surface, v), (sr) => renderStep(surface, v, sr)),
      { gain, rate: 0.94 + Math.random() * 0.12 + energy * 0.04 },
    );
  }

  /** Called once a frame while the game runs. */
  frame(dt: number, mode: string, grounded: boolean, vx: number, vy: number, vz: number, x: number, y: number, z: number, zone: string, indoors: boolean, gaitPhase: number): void {
    const floor = surfaceAt(zone, x, y, indoors);
    this.surface = floor;
    const speed = Math.hypot(vx, vz);
    const free = mode === 'free';

    // ---- footsteps: a paw lands when the gait phase passes 0 (the left hind, a firm step) or 0.5 (a lighter one)
    if (free && grounded && speed > 0.9 && this.lastPhase >= 0) {
      const wrapped = gaitPhase < this.lastPhase - 0.5;
      const half = this.lastPhase < 0.5 && gaitPhase >= 0.5;
      const energy = Math.min(1, Math.max(0, (speed - 2) / 7));
      if (wrapped) this.step(floor, energy);
      else if (half && speed > 6.2) this.step(floor, energy * 0.6); // the gallop's second beat; a walk is one tap a stride
    }
    this.lastPhase = free && grounded ? gaitPhase : -1;

    // ---- take-off and landing
    if (free || mode === 'rag') {
      if (free && this.prevGrounded && !grounded && vy > 3) this.jump(floor);
      if (!this.prevGrounded && grounded) {
        const impact = -this.airVy;
        if (impact > 2.2) this.land(floor, Math.min(1, (impact - 2) / 11));
      }
    }
    this.prevGrounded = grounded;
    this.airVy = vy;

    // ---- doors: a change of air when Lou walks (not teleports, not rides) into a room or back out
    this.doorLock = Math.max(0, this.doorLock - dt);
    const moved = Math.hypot(x - this.lastX, z - this.lastZ);
    this.lastX = x;
    this.lastZ = z;
    if (this.prevIndoors === null) this.prevIndoors = indoors;
    else if (indoors !== this.prevIndoors) {
      this.prevIndoors = indoors;
      if (free && moved < 1.5 && this.doorLock <= 0) {
        this.door(indoors ? 'in' : 'out', indoors && SHOP_ZONE.test(zone));
        this.doorLock = 2;
      }
    }
  }

  jump(surface: Surface): void {
    bus.play(bus.buffer('jump', renderJump), { gain: 0.11, rate: 0.95 + Math.random() * 0.1 });
    this.step(surface, 0.8);
  }

  /** `power` 0..1: a hop down off a kerb is 0, a fall from a roof is 1. */
  land(surface: Surface, power: number): void {
    const v = this.variant();
    bus.play(bus.buffer('thud', renderThud), { gain: 0.07 + 0.3 * power });
    bus.play(
      bus.buffer(stepKey(surface, v), (sr) => renderStep(surface, v, sr)),
      { gain: (0.14 + 0.2 * power) * SURFACE_LOUDNESS[surface], rate: 0.8 - 0.1 * power },
    );
  }

  door(dir: 'in' | 'out', shop: boolean): void {
    bus.play(bus.buffer(`door:${dir}`, (sr) => renderDoor(dir, sr)), { gain: 0.3, cue: 'door' });
    if (shop) bus.play(bus.buffer('shopBell', renderShopBell), { gain: 0.1, delay: 0.05 });
  }
}
