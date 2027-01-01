import * as THREE from 'three';
import type { MapFeature, MapMarker } from '../minimap';
import type { CrowdConfig } from '../npcs';
import type { Rideable } from '../rides';
import type { RestaurantDef } from './food';
import { bakeGroup } from '../meshBake';
import { cigPack, mesh } from './props';
import { type SeatSpot, resetStools, seatRideable, watchStools } from './seats';
import { decorNear, looksUsable, resetUsable } from './usable';
import { openAir } from './openAir';

export interface PlatformBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  topY: number;
  isWall?: boolean;
  /** A bridge approach or deck slab: cars drive up it rather than into it. */
  ramp?: boolean;
  /** It is meant to stand in a lane (the barriers of a closed road): nothing cuts it out of one. */
  inLane?: boolean;
  /** A row of slot machines: solid, but the camera goes through it, because a machine between the camera and Lou is drawn see-through (sightLine.ts). */
  see?: boolean;
  /** A shelf or a rack that opens a window round Lou (sightWindow.ts): the camera takes it for this much of its height only, and so looks down over it. */
  seeOver?: number;
}

export type GameType = 'slots' | 'roulette' | 'blackjack' | 'craps';

export interface GamblingSpot {
  id: string;
  casinoName: string;
  gameType: GameType;
  position: THREE.Vector3;
  /** A bank of machines: the spot is the segment position..end (F works at any cabinet of the row). */
  end?: THREE.Vector3;
  label: string;
  vipOnly?: boolean;
}

export interface CigPickup {
  id: number;
  mesh: THREE.Group;
  position: THREE.Vector3;
  amount: number;
  label: string;
  insideCasino: boolean;
  stolenCooldown: number;
}

export type ShopKind = 'abc' | 'boutique' | 'vip-host' | 'bar' | 'store' | 'bowling' | 'golf' | 'talk';
export interface ShopSpot {
  kind: ShopKind;
  position: THREE.Vector3;
  radius: number;
  label: string;
  /** 'store': which menu in shopCatalogs.ts opens. */
  catalog?: string;
  /** Short what-they-sell line for the [F] prompt. */
  hint?: string;
  /** A long counter: the spot is the segment position..end (F works along the whole desk). */
  end?: THREE.Vector3;
  /** A gaming table that answers F with a menu (a private poker game): it works for a table that looks usable. */
  gaming?: boolean;
  /** 'talk': somebody to talk to; what they say this time. */
  say?: () => string;
  /** 'talk': one of the old neon signs on the Boulevard, by its name in the plan (src/neonTrail.ts keeps which he has read). */
  sign?: string;
}

export interface Zone {
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  area: number;
}

export interface NightMaterial {
  mat: THREE.MeshStandardMaterial;
  day: number;
  night: number;
}

export interface LightAnchor {
  light: THREE.PointLight | THREE.SpotLight;
  day: number;
  night: number;
}

const viewProj = new THREE.Matrix4();
/** Refresh `viewer.frustum` from the camera (once a frame, with `viewer.cam`). */
export function updateViewFrustum(camera: THREE.Camera): void {
  camera.updateMatrixWorld();
  viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  viewer.frustum.setFromProjectionMatrix(viewProj);
}

/**
 * Where the camera and the cat are, refreshed every frame just before the `every(...)` updaters run.
 * Use it to hide interiors and dynamic dressing nobody can see (things added straight to `b.scene`
 * are never culled by the world). `zone` is the cat's current zone name.
 */
export const viewer = {
  cam: new THREE.Vector3(),
  /** What the camera sees (as of the last frame, refreshed with `cam` by `updateViewFrustum`): for dressing that culls itself instance by instance. */
  frustum: new THREE.Frustum(),
  /** A unit vector toward the sun (kept just above the horizon at night): the Sphere's skin is lit by it. */
  sun: new THREE.Vector3(0, 1, 0),
  cat: new THREE.Vector3(),
  zone: '',
  /** He is in a room: by the name of the zone (INDOOR_ZONE), or on the true-size map because he stands in one (gameplay/openings.ts). */
  indoors: false,
  /** Lou's velocity (m/s), so the crowd can tell a running cat from a sitting one. */
  catVel: new THREE.Vector3(),
  /** A moving stair under him: what it adds to his speed (m/s); its district sets it every frame. */
  belt: new THREE.Vector3(),
  /** Lou is bowling things over this frame (a pounce, or a ragdoll at speed): the street crowd can be knocked down. */
  pounce: false,
  /** How full the street crowd is kept, 0-1 (the graphics level sets it: Low and Medium field fewer people, graphicsTiers.ts). */
  crowdScale: 1,
  /** The car the player is driving (`on` false on foot), for the street crowd to dodge, flinch from and be hit by. */
  car: { on: false, x: 0, y: 0, z: 0, yaw: 0, speed: 0, hl: 2.4, hw: 1.0 },
  /** Lou is a passenger (the Deuce, a cab, the monorail …): the road traffic does not take him for somebody standing in the road. */
  riding: false,
  /** Loud things main queues for the street crowd to flinch from and look at (it empties the queue each frame). */
  noises: [] as Array<{ x: number; z: number; kind: 'crash' | 'horn' | 'thump' | 'blast'; /** How far a blast throws people over, m. */ r?: number }>,
  /** People the street crowd was knocked down: main empties this to score them, play the sound and so on. */
  knocks: [] as Array<{ by: 'cat' | 'car'; x: number; y: number; z: number }>,
  /** Something worth stopping for and getting the phone out (Lou in the air, a chase, a car on fire): where, how near it has to be (m; 0: there is nothing), and how
   * many of those there film it (0 to 1). main sets it each frame. `caught`: how many have, since main last looked. */
  spectacle: { x: 0, z: 0, r: 0, share: 0, caught: 0 },
  /** What Lou won or heard at a place that keeps its own score (a touchdown): main empties this to pay him, say it and let the crowd be heard. */
  wins: [] as Array<{ text: string; cash?: number; degen?: [number, string]; cheer?: number }>,
  /** Is there something solid (a wall, a post, a parked car) where somebody standing at this spot would be? main answers it. */
  solid: (_x: number, _y: number, _z: number): boolean => false,
  /**
   * The street crowd's people, for Lou's hustle [B] (streetCrowd.ts fills these in): `nearest` is the closest adult within `r` m of a
   * spot who can be hustled (-1 for nobody), `cooling` says they were hustled lately, `hasCamera` that they would take a photo, and
   * `hustle` has them stop, turn to Lou and say something (a speech bubble) for `secs` seconds.
   */
  life: {
    nearest: (_x: number, _z: number, _r: number): number => -1,
    cooling: (_i: number): boolean => false,
    hasCamera: (_i: number): boolean => false,
    hustle: (_i: number, _text: string, _secs: number): void => {},
    /** Somebody drawn within `r` m of a spot, written to `out` when given (the street's animals keep clear of walkers). */
    walkerNear: (_x: number, _z: number, _r: number, _out?: { x: number; z: number }): boolean => false,
  },
};

/** Zone names that count as indoors: police lose sight of Lou, and the lighting adapts to the room. The smallest zone at a spot wins, so a room whose name has none of the words in the first line (a bar, a poker room, a mall) has to be named here too. */
export const INDOOR_ZONE = /Hurricane Hall|Gallery of Fine Art|Casino|Lounge|Chandelier|ABC Stores|Conservatory|Forum Shops|Lobby|Shoppes|Atrium|Wizard of Oz|Adventuredome|Bonanza Gift Shop|Fashion Show (?:mall|food court)|Encore Esplanade|The Tavern \(Fontainebleau\)|LIV \(Fontainebleau\)|Famous Foods Street Eats|RedTail \(Resorts World\)|Zouk Nightclub|Brooklyn Bowl|Aria (?:High Limit Salon|Poker Room|Race & Sports Book)|Bardot Brasserie|Bavette.s Steakhouse|The Library \(Park MGM\)|Sports Bar \(Park MGM\)|Hollywood Boulevard \(Planet Hollywood\)|(?:Heart Bar|Glass Bar|Purple Zebra|Ringer|PH Live) \(Planet Hollywood\)|High Limit \(LINQ\)|LINQ Check-In|The LINQ Bar|Caesars Sportsbook \(LINQ\)|Gallery Shop & Caf|Sphere (?:Bowl|Gallery)|Shark Reef (?!Aquarium)|Garden Arena •|(?:JD Sports|H&M|adidas|lululemon|Pandora|PUMA) \(BLVD\)/;
/** Does this zone's name say that he is in a room? (One under the open sky may have such a word in its name: openAir.ts.) */
export const namesRoom = (zone: string): boolean => INDOOR_ZONE.test(zone) && !openAir.has(zone);

/** Shared state every district writes into while the world is assembled. */
/** The zone name where no zone matches (a streamed district's meta is only asked when this comes back). */
export const DEFAULT_ZONE_NAME = 'Las Vegas Boulevard';

export class WorldBuilder {
  readonly root = new THREE.Group();
  readonly colliders: PlatformBox[] = [];
  readonly gamblingSpots: GamblingSpot[] = [];
  readonly cigPickups: CigPickup[] = [];
  readonly shopSpots: ShopSpot[] = [];
  readonly zones: Zone[] = [];
  readonly mapFeatures: MapFeature[] = [];
  readonly staticMarkers: MapMarker[] = [];
  readonly nightMaterials: NightMaterial[] = [];
  readonly lights: LightAnchor[] = [];
  readonly rideables: Rideable[] = [];
  /** Every bench, lounger, pool edge and step Lou can sit on (also registered in `rideables`): seats.ts. */
  readonly seats: SeatSpot[] = [];
  readonly updaters: Array<(dt: number, t: number, night: number) => void> = [];
  /** How each moving thing notes where it starts and gets back there (the PR check; see `onReset`). */
  readonly resetters: Array<() => () => void> = [];
  /**
   * Builds every interior that waits for the cat to come near: the check's usable report (usable.ts) sees them all, and a streamed district (placed.ts)
   * builds its own with them. A big one hands back its parts by name, to be built one `next()` at a time so that no frame waits for the whole of it.
   */
  readonly prebuild: Array<() => void | Iterator<string>> = [];
  readonly crowd: CrowdConfig = { tourists: [], performers: [], guards: [] };
  /** Water the cat refuses to swim in (it gets bounced back to the edge with a splash). */
  readonly waterZones: Array<{ name: string; minX: number; maxX: number; minZ: number; maxZ: number; y: number }> = [];
  /** In-N-Outs and the Whataburger (restaurant gameplay). */
  readonly restaurants: RestaurantDef[] = [];
  /** Knockable street props (trash cans, urns, newsracks, cones…) simulated by PropPhysics. */
  readonly props: Array<{ obj: THREE.Object3D; r: number; h: number; kind: string }> = [];
  /** Colliders that disappear when the player earns VIP. */
  readonly vipColliders: PlatformBox[] = [];

  readonly scene: THREE.Scene;

  /**
   * `world` false is a streamed district's builder (src/streaming/districtBuilder.ts): it must not start the world's global lists
   * again (the usable list and the grid of stools belong to the whole game, and a district loads while the game is running).
   */
  constructor(scene: THREE.Scene, world = true) {
    this.scene = scene;
    if (!world) return; // a district's group is mounted by its host when the district has finished building, not before
    scene.add(this.root);
    resetUsable(); // the "looks usable" list (usable.ts) starts empty with the world
    resetStools(); // so does the grid of stools and chairs (seats.ts), which tells the usable check what it draws and which stools a drawn guest sits on
    watchStools({ added: (x, z) => looksUsable('stool', x, z), taken: (x, z) => decorNear('stool', x, z, 'a drawn guest is sitting on it') });
  }

  add<T extends THREE.Object3D>(obj: T, x?: number, y?: number, z?: number, rotY?: number): T {
    if (x !== undefined) obj.position.set(x, y ?? 0, z ?? 0);
    if (rotY !== undefined) obj.rotation.y = rotY;
    this.root.add(obj);
    return obj;
  }

  collider(minX: number, maxX: number, minZ: number, maxZ: number, minY: number, topY: number, isWall = false): PlatformBox {
    const c = { minX, maxX, minZ, maxZ, minY, topY, isWall };
    this.colliders.push(c);
    return c;
  }

  /** A physics prop: lives outside the static batch so it can be knocked over. */
  prop(obj: THREE.Object3D, x: number, z: number, r: number, h: number, kind: string, rotY = 0, y = 0): THREE.Object3D {
    obj.position.set(x, y, z);
    obj.rotation.y = rotY;
    this.scene.add(obj);
    this.props.push({ obj, r, h, kind });
    return obj;
  }

  /** Solid box mesh + matching collider (y = bottom). */
  box(x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material, isWall = false, cast = true): THREE.Mesh {
    const m = mesh(new THREE.BoxGeometry(w, h, d), material, x, y + h / 2, z, cast && h < 30);
    this.root.add(m);
    this.collider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y, y + h, isWall);
    return m;
  }

  /** Thin floor plane (no collider). */
  floor(x: number, z: number, w: number, d: number, material: THREE.Material, y = 0.02): THREE.Mesh {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    this.root.add(m);
    return m;
  }

  /** Somewhere Lou can sit ([G]): a bench, a lounger, a cabana daybed, a pool edge, steps (seats.ts). */
  seat(s: SeatSpot): void {
    // a sofa is a bench for sitting but not 'the first bench in the world' (the sit-bench-day postcard walks to the first seat-bench-): its own prefix
    s.id = `seat-${s.furniture ? 'sofa' : s.kind}-${this.seats.length + 1}`;
    this.seats.push(s);
    this.rideables.push(seatRideable(s, s.id, this));
  }

  zone(name: string, minX: number, maxX: number, minZ: number, maxZ: number): void {
    this.zones.push({ name, minX, maxX, minZ, maxZ, area: (maxX - minX) * (maxZ - minZ) });
  }

  feature(f: MapFeature): void {
    this.mapFeatures.push(f);
  }

  /** A building on the minimap + optional label. */
  building(x: number, z: number, w: number, d: number, color: string, label?: string): void {
    this.mapFeatures.push({ kind: 'building', x, z, w, d, color, label });
  }

  pickup(x: number, y: number, z: number, amount: number, label: string, inside: boolean): void {
    const g = cigPack();
    bakeGroup(g);
    g.position.set(x, y, z);
    this.scene.add(g);
    this.cigPickups.push({ id: this.cigPickups.length, mesh: g, position: new THREE.Vector3(x, y, z), amount, label, insideCasino: inside, stolenCooldown: 0 });
  }

  /** The light pool is on (the default; `?lightpool=0` turns it off; src/streaming/lightPool.ts): a point light is only a record here, never a scene child; the pool lends real lights to the camera. */
  pooledLights = false;

  light(color: number, intensity: number, distance: number, x: number, y: number, z: number, dayScale = 1): THREE.PointLight {
    const l = new THREE.PointLight(color, intensity, distance, 1.3);
    l.position.set(x, y, z);
    if (!this.pooledLights) this.scene.add(l);
    this.lights.push({ light: l, day: intensity * dayScale, night: intensity });
    return l;
  }

  /**
   * A flood aimed at a point (sign faces, statues): unlike a point light it doesn't also light the
   * pavement and the people standing around its base. `angle` is the cone half-angle in radians.
   */
  spot(color: number, intensity: number, distance: number, from: THREE.Vector3, to: THREE.Vector3, angle: number, penumbra = 0.6, dayScale = 1): THREE.SpotLight {
    const l = new THREE.SpotLight(color, intensity, distance, angle, penumbra, 1.3);
    l.position.copy(from);
    l.target.position.copy(to);
    this.scene.add(l, l.target);
    this.lights.push({ light: l, day: intensity * dayScale, night: intensity });
    return l;
  }

  nightGlow(m: THREE.MeshStandardMaterial, day: number, night: number): THREE.MeshStandardMaterial {
    this.nightMaterials.push({ mat: m, day, night });
    return m;
  }

  /**
   * Register a moving thing (traffic, a crowd) for the PR check (`__game.resetSim`). `capture` runs once, when the game
   * has finished starting up and nothing has moved, and returns the function that puts the thing back to that state.
   */
  onReset(capture: () => () => void): void {
    this.resetters.push(capture);
  }

  every(fn: (dt: number, t: number, night: number) => void): void {
    this.updaters.push(fn);
  }

  zoneAt(x: number, z: number): string {
    let best: Zone | null = null;
    for (const zn of this.zones) {
      if (x < zn.minX || x > zn.maxX || z < zn.minZ || z > zn.maxZ) continue;
      if (!best || zn.area < best.area) best = zn;
    }
    return best ? best.name : DEFAULT_ZONE_NAME;
  }
}
