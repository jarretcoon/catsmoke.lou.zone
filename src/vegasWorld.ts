import * as THREE from 'three';
import { setSightLine } from './sightLine.ts';
import type { AtmosphereState } from './look';
import type { MapFeature, MapMarker } from './minimap';
import type { CrowdConfig } from './npcs';
import type { Rideable } from './rides';
import { buildBackdrop, setMountainsSky } from './world/backdrop';
import { buildBackOfHouse } from './world/backOfHouse';
import { buildCrossRoads } from './world/crossRoads';
import { buildStreetShops } from './world/streetShops';
import { buildFrontageShops } from './world/frontageShops';
import { buildStreetLife } from './world/streetLife';
import { CigPickup, DEFAULT_ZONE_NAME, GamblingSpot, INDOOR_ZONE, PlatformBox, ShopSpot, updateViewFrustum, viewer, WorldBuilder } from './world/builder';
import { buildEastSide } from './world/eastSide';
import type { RestaurantDef } from './world/food';
import { buildFoodAndShops } from './world/foodAndShops';
import { buildNorthStrip } from './world/northStrip';
import { buildSouthStrip } from './world/southStrip';
import { SkyDome } from './world/sky';
import type { SkyFrame } from './world/sky';
import { buildSkyLife } from './world/skyLife';
import { buildSphereLab, labRequested } from './world/sphere/lab';
import { moonAgeAt, moonDirAt, moonLitFraction, moonPhaseName, sunDirAt } from './world/sunPath';
import { applyWeatherLight, applyWeatherSky, REDUCED_MOTION, Weather } from './world/weather';
import { WeatherFx } from './world/weatherFx';
import { setWeatherSound, thunder } from './world/weatherSound';
import { setGroundWeather } from './world/groundDetail';
import { setCarRain } from './world/carRain';
import { buildGarageFloods, updateGarageFloods } from './world/garageFlood';
import { setWaterRain } from './world/waterSurface';
import { collectSeats, edgeSeats, pruneSeats, type SeatSpot } from './world/seats';
import { bakeStatic } from './world/staticBatch';
import { buildStrip, DeuceState, TrafficCar } from './world/strip';
import { DEUCE_STOPS_REAL } from './realMap/deuceStops.ts';
import { takeQueuedRigs } from './world/rig';
import { buildDeanMartin } from './world/deanMartin';
import { buildInterstate } from './world/interstate';
import { buildTMobileArea } from './world/tmobileArena';
import { buildWalkIns } from './world/walkins';
import { buildWestSide } from './world/westSide';
import { createLightPool, poolSizeFromSearch, type LightPool } from './streaming/lightPool';
import type { DistrictOpenings } from './streaming/districtHost.ts';
import { BuildPace } from './streaming/buildPace';
import { createStreaming, type Streaming } from './streaming/streaming';
import { MILE_M } from './realScale.ts';
import { isRealMap, placeFor } from './realMap/places.ts';
import { buildRealStreets } from './realMap/streets';
import type { Room } from './streaming/partCull.ts';

export type { CigPickup, GamblingSpot, PlatformBox, ShopSpot } from './world/builder';
export type TimePreset = 'day' | 'sunset' | 'night' | 'auto';

export interface WaterZone {
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
}

export interface VegasWorldContext {
  colliders: PlatformBox[];
  cigPickups: CigPickup[];
  gamblingSpots: GamblingSpot[];
  shopSpots: ShopSpot[];
  /** Check-only: builds the interiors that wait for the cat (see WorldBuilder.prebuild). */
  prebuild: WorldBuilder['prebuild'];
  rideables: Rideable[];
  /** Everywhere Lou can sit (also in `rideables`). */
  seats: SeatSpot[];
  waterZones: WaterZone[];
  mapFeatures: MapFeature[];
  staticMarkers: MapMarker[];
  crowd: CrowdConfig;
  props: Array<{ obj: THREE.Object3D; r: number; h: number; kind: string }>;
  restaurants: RestaurantDef[];
  deuceBuses: DeuceState[];
  deuceStops: ReadonlyArray<{ x?: number; z: number; side: 1 | -1; name: string }>;
  trafficVehicles: TrafficCar[];
  /** A crash at (x, z): the traffic near it brakes hard for a moment. */
  panicTraffic: (x: number, z: number) => void;
  /** The traffic car nearest (x, z) honks at once (a crash, a close call): false when none is within range. */
  honkTraffic: (x: number, z: number, range?: number) => boolean;
  /** New games start at the Welcome sign (3:47 AM). */
  spawn: THREE.Vector3;
  spawnYaw: number;
  /** [R] puts Lou back at the Bellagio fountains. */
  resetPoint: THREE.Vector3;
  sun: THREE.DirectionalLight;
  stats: { meshesBefore: number; meshesAfter: number };
  setTimePreset: (preset: TimePreset) => void;
  getTimePreset: () => TimePreset;
  getDaylightLabel: () => string;
  getNight: () => number;
  /** 0..1: how hot and bright the air is outdoors right now (drives the heat shimmer). */
  getHeat: () => number;
  /** Live sky state (day/sunset/night, sun direction, sky colours) for the env map and grade. */
  atmosphere: AtmosphereState;
  /** The weather system (setting, state, thunder hook); see world/weather.ts. */
  weather: Weather;
  /** Today's moon, for the HUD and the sky: "Waning crescent", lit 0..1. */
  getMoon: () => { name: string; lit: number; age: number };
  /** Dev/test: pin the moon's age in days (0 new, 14.8 full) instead of the calendar's. */
  setMoonAge: (days: number) => void;
  /** Where the sun and the moon are in the sky right now (unit vectors, y < 0 = under the horizon). */
  skyBodies: () => { sun: THREE.Vector3; moon: THREE.Vector3 };
  getZoneName: (x: number, z: number) => string;
  /** Is that spot in a room: a casino, a shop, a station? */
  isIndoors: (p: { x: number; y: number; z: number }) => boolean;
  /** `?map=real`: the inside of a building this point is in, when it is open. */
  roomAt: (p: { x: number; y: number; z: number }) => Room | null;
  unlockVip: () => void;
  /** Scales every distance-cull limit (Low graphics draws less of the far Strip). */
  setDrawDistance: (scale: number) => void;
  /** How many instanced far cars the Boulevard's traffic stream drives (graphicsTiers.ts `farCars`; 0 on a phone or tablet). */
  setFarTraffic: (n: number) => void;
  update: (dt: number, elapsed: number, focus: THREE.Vector3, camera: THREE.Camera, vehicle?: boolean) => void;
  /** PR check only: note where the traffic, the sidewalk crowd and anything else that moves starts (once the game is up), and put it all back there. */
  captureSim: () => void;
  resetSim: () => void;
  /** The light pool (on by default, `?lightpool=0` turns it off; src/streaming/lightPool.ts), null when off. */
  lightPool: LightPool | null;
  /** Streamed districts (src/streaming/streaming.ts): the registry, the loader and the host. Nothing is registered unless `?district=test`. */
  streaming: Streaming;
  /** Milliseconds the last frame worked: what is left of it is time to build in. */
  worked: (ms: number) => void;
  /** Builds as fast as it can until all within so many metres stands, for so many milliseconds at most: behind a dark screen, when nobody sees the frames it costs. */
  settle: (withinM: number, mostMs: number) => Promise<void>;
  /** Settles when the `?district=` files have registered their districts (resolved at once without the flag; rejects if the chunk would not load). `?loader=core` asks which are near the start only after this. */
  heroesLoaded: Promise<unknown>;
}

/** Real Deuce stops on this stretch (+ the two ends of the map). side −1 = west curb (southbound). */
const DEUCE_STOPS: Array<{ z: number; side: 1 | -1; name: string }> = [
  // southbound (west curb)
  { z: -906, side: -1, name: 'SAHARA AVE • FESTIVAL GROUNDS' },
  { z: -722, side: -1, name: 'CIRCUS CIRCUS' },
  { z: -640, side: -1, name: 'RESORTS WORLD' },
  { z: -455, side: -1, name: 'FASHION SHOW' },
  { z: -360, side: -1, name: 'TREASURE ISLAND' },
  { z: -194, side: -1, name: 'HARD ROCK (MIRAGE)' },
  { z: -108, side: -1, name: 'CAESARS PALACE' },
  { z: 186, side: -1, name: 'COSMOPOLITAN' },
  { z: 495, side: -1, name: 'EXCALIBUR' },
  { z: 575, side: -1, name: 'LUXOR' },
  { z: 665, side: -1, name: 'MANDALAY BAY' },
  { z: 872, side: -1, name: 'WELCOME SIGN • SOUTH STRIP' },
  // northbound (east curb)
  { z: 880, side: 1, name: 'WELCOME SIGN • SOUTH STRIP' },
  { z: 690, side: 1, name: 'MANDALAY BAY RD' },
  { z: 515, side: 1, name: 'BALLPARK SITE' },
  { z: 405, side: 1, name: 'MGM GRAND' },
  { z: 175, side: 1, name: 'PLANET HOLLYWOOD' },
  { z: 94, side: 1, name: 'PARIS' },
  { z: -156, side: 1, name: "HARRAH'S" },
  { z: -238, side: 1, name: 'VENETIAN' },
  { z: -470, side: 1, name: 'WYNN' },
  { z: -680, side: 1, name: 'PEPPERMILL • RIVIERA' },
  { z: -770, side: 1, name: 'FONTAINEBLEAU' },
  { z: -966, side: 1, name: 'SAHARA • THE STRAT' },
];

/** One finished step of the Strip's build: the title screen shows "k of n" (src/loading.ts, buildInStages). */
export interface BuildStep {
  name: string;
  k: number;
  n: number;
}

/**
 * The districts in the order they are built. The order is the world (a later district reads what an earlier one placed, and the
 * check's seeded random numbers are drawn in this order), so it must not change when a step is added. Each one is a step of the
 * title screen's progress bar.
 */
const DISTRICTS: ReadonlyArray<readonly [name: string, build: (b: WorldBuilder) => unknown]> = [
  ['West side', buildWestSide],
  ['East side', buildEastSide],
  ['North Strip', buildNorthStrip],
  ['South Strip', buildSouthStrip],
  ['Food and shops', buildFoodAndShops],
  ['Back of house', buildBackOfHouse],
  ['Garage floods', buildGarageFloods],
  ['Cross roads', buildCrossRoads], // the real cross streets off the Boulevard: Harmon, Reno, Mandalay Bay Rd, Fashion Show Dr, …
  ['T-Mobile area', buildTMobileArea],
  ['Interstate', buildInterstate],
  ['Dean Martin', buildDeanMartin],
  ['Walk-ins', buildWalkIns],
  ['Street shops', buildStreetShops],
  ['Frontage shops', buildFrontageShops], // the real frontage shops and restaurants (map-audit section 3)
  ['Street life', buildStreetLife],
  ['Backdrop', buildBackdrop],
  ['Sky life', buildSkyLife],
];

/** `?map=real`: districts load 3 miles out (the old 0.3 mile is the street band of a map that streams its far half as tiles; here there are none yet). */
// the road he is on comes first, then the buildings around him: six road tiles, two of them side streets a quarter mile off, used to be built
// before the first building, and he stood in bare sand for 8 to 11 seconds after every jump
const REAL_LOADER = { loadM: 3 * MILE_M, keepM: 3.5 * MILE_M, groundFirstM: 200 };
/**
 * How much of a frame goes into building at least (streaming/buildPace.ts: more when the frame has time to spare). Once all within half a mile stands
 * the rest is only the skyline: it gets less, which took New York-New York from 38 to 46 frames a second while it came up.
 */
const BUILD_NEAR = { withinM: 0.5 * MILE_M, share: 0.25, leastMs: 4 };
const BUILD_FAR = { share: 0.1, leastMs: 2 };
/** Behind a dark screen (`settle`). */
const HURRY_MS = 90;
/** While a building's shaders are linked on the graphics card the next one is worked on; this many wait at a time. */
const WAITING_BUILDS = 3;
/** What a desktop may hold of it: the loader's own limit is the old, smaller Strip, and with it the far resorts never came up on the skyline. */
const REAL_DESKTOP_CAP = { vertices: 11e6, geometryMB: 480, canvasMB: 1600 };
/** Fog (exp2) of `?map=real`: by day a tower 2 miles off keeps 88% of its own colour, by night a light 4 miles off keeps 71%. */
const REAL_FOG_DAY = 0.00011;
const REAL_FOG_NIGHT = 0.00009;

/** Steps of the build: the Strip itself, every district, the seats, and the batching. */
export const BUILD_STEPS = 1 + DISTRICTS.length + 2;

/**
 * The Strip, built in steps: it yields after each one so the title screen can draw its progress (src/loading.ts runs it step by
 * step, a browser turn in between; drained back to back it is the old one-piece build). Nothing in a step depends on having been
 * paused: the order, the objects and the random numbers drawn (the check pins that stream) are the same either way, and nothing
 * else may draw from it in a gap (Lou's model is parsed only after the build: main.ts calls loadLou() after it).
 */
export function* buildVegasStripSteps(scene: THREE.Scene): Generator<BuildStep, VegasWorldContext, void> {
  const b = new WorldBuilder(scene);
  // the point lights are data and a small pool of real ones follows the camera (src/streaming/lightPool.ts); `?lightpool=0` = every light a scene child, as before the pool
  const poolSize = poolSizeFromSearch(location.search);
  b.pooledLights = poolSize > 0;
  const lightPool = poolSize > 0 ? createLightPool(scene, b.lights, poolSize) : null;
  // streamed districts: with none registered (every normal visit) the controller's update returns at once. `?district=test` registers four small test districts far out in the desert.
  // `?map=real` (src/realMap/): the true-size map on its own. The old map is not built, and the districts load from miles away.
  const real = isRealMap(location.search);
  const buildPace = new BuildPace();
  let hurryUntil = 0;
  let [frameWork, builtFor] = [0, 0]; // milliseconds the last frame worked, and built
  let streamedAt = performance.now(); // (`?map=real`) when the last frame handed the loader its turn
  // the far batches and the small parts left out far away are for desktops: a phone keeps what the loader's cap counts
  const desktop = !window.matchMedia('(pointer: coarse)').matches;
  let openings: DistrictOpenings | null = null; // `?map=real`: the insides of buildings, and how the buildings open for them
  const streaming = createStreaming({ scene, target: b, vipOpen: () => vipUnlocked, openings: () => openings, lightPool: () => lightPool, pooledLights: () => b.pooledLights, ...(real ? { config: desktop ? { ...REAL_LOADER, cap: REAL_DESKTOP_CAP, waitingBuilds: WAITING_BUILDS } : REAL_LOADER, lighterFar: desktop, batchFar: desktop } : {}) });
  const districtFlag = new URLSearchParams(location.search).get('district');
  let heroesLoaded: Promise<unknown> = Promise.resolve();
  let metro: { update(x: number, z: number): void } | null = null; // `?map=real`: the valley round the hand-built map, square by square
  if (real) {
    // every district file there is: downloaded all together, registered one after another (one may register another's ids first)
    heroesLoaded = Promise.all([
      import('./streaming/heroChunks'),
      import('./gameplay/openings'),
      import('./gameplay/insides'),
      import('./districts/bridgeOpenings'),
      import('./realMap/railLines'),
      import('./hotelRooms'),
    ]).then(async ([m, o, i, w, r, h]) => {
      openings = o.createOpenings([...i.INSIDES, ...w.BRIDGE_OPENINGS, ...r.RAIL_OPENINGS, ...h.ROOM_ROWS, ...h.KIOSK_ROWS]);
      const heroes = m.createHeroes(streaming.registry);
      heroes.fetchAll();
      for (const name of heroes.names()) await heroes.load(name);
      metro = await (await import('./metro/metro')).openMetro(streaming.registry);
    });
    heroesLoaded.catch((e: unknown) => console.error('Streaming: ?map=real:', e));
  } else if (districtFlag === 'test') heroesLoaded = streaming.registerTestField();
  else if (districtFlag === 'heavy') heroesLoaded = streaming.registerTestField({ heavy: true });
  // `?district=<name>`: the hero district file src/districts/<name>.district.ts (a lazy chunk, heroChunks.ts); none exist yet, so today this only says so
  else if (districtFlag) {
    heroesLoaded = import('./streaming/heroChunks').then((m) => m.createHeroes(streaming.registry).load(districtFlag));
    heroesLoaded.catch((e: unknown) => console.warn(`Streaming: ?district=${districtFlag}:`, e));
  }
  heroesLoaded.catch(() => {}); // a rejection is the caller's to read (coreFirst.ts); nobody else waits on it
  // `?tilepack=<folder>` (or `synth`): generated tiles from a tile pack, built around the player (packFlag.ts, a chunk that is downloaded only with the flag)
  if (new URLSearchParams(location.search).has('tilepack')) {
    void import('./streaming/packFlag')
      .then(async (m) => {
        const flag = m.parseTilePackFlag(location.search, location);
        if (flag === null) return;
        if ('error' in flag) console.warn(`Streaming: ${flag.error}`);
        else await m.startTilePack(streaming, flag);
      })
      .catch((e: unknown) => console.warn('Streaming: the tile pack could not be read:', e));
  }
  let vipUnlocked = false;
  let stepNo = 0;
  const stepDone = (name: string): BuildStep => ({ name, k: ++stepNo, n: real ? 3 : BUILD_STEPS });

  // ---- Lighting & atmosphere ----
  const sky = new SkyDome(900);
  const skyFrame = {} as SkyFrame; // filled in each frame (below) and handed to the dome and to the mountains
  scene.add(sky.mesh);
  // the true-size map, on its own or in a district's view beside the old one: thin haze and a dark night sky, so a resort reads at its real distance
  const trueSize = real || (districtFlag !== null && districtFlag !== 'test' && districtFlag !== 'heavy');
  if (trueSize) sky.useTrueSizeNight();
  // The PR check pins clear weather and a fixed moon so its views are the same every run.
  const pinned = import.meta.env.MODE === 'check';
  const weather = new Weather(pinned ? { pinned: 'clear' } : {});
  let moonAge = pinned ? 12 : moonAgeAt(Date.now());
  const fog = new THREE.FogExp2(0x9fc4e8, 0.0018);
  scene.fog = fog;
  scene.background = new THREE.Color(0x070917);
  const hemi = new THREE.HemisphereLight(0x7c92d6, 0x201828, 0.85);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4de, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 260;
  sun.shadow.camera.left = -70;
  sun.shadow.camera.right = 70;
  sun.shadow.camera.top = 70;
  sun.shadow.camera.bottom = -70;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  // ---- Build the Strip ----
  const strip = real ? buildRealStreets(b) : buildStrip(b, DEUCE_STOPS);
  yield stepDone('Strip');
  for (const [name, build] of real ? [] : DISTRICTS) {
    build(b);
    yield stepDone(name);
  }
  // `?sphere=lab` (dev and check builds only): the true-size Sphere on its own, at its real-scale position (src/world/sphere/lab.ts)
  // (the env test is spelled out here so the live build folds it to `null` and drops the lab from the bundle)
  const lab = import.meta.env.DEV || import.meta.env.MODE === 'check' ? (labRequested() ? buildSphereLab(b) : null) : null;
  // Every bench, lounger and pool edge Lou can sit on (before the batch merges the tagged props away).
  collectSeats(b.scene, (s) => b.seat(s));
  edgeSeats(b, (s) => b.seat(s));
  pruneSeats(b); // no seat Lou couldn't stand up from
  yield stepDone('Seats');
  const baked = bakeStatic(b.root, 64, new Set<THREE.Material>(b.nightMaterials.map((n) => n.mat)));
  yield stepDone('Batching');
  // Distance culling for a 1.8 km Strip: small clutter fades out past ~380 m, towers past ~650 m.
  const cullables: Array<{ m: THREE.Object3D; c: THREE.Vector3; r: number; limit: number }> = [];
  b.root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    // a mesh can name its own cull sphere (centre x/z, radius, limit): a district's own bit of dressing that should go
    // once the camera is a bit out, rather than by the size of the one mesh (a sign quad's sphere is its own 13 m)
    const own = m.userData.cull as { x: number; z: number; r: number; limit: number } | undefined;
    if (own) {
      cullables.push({ m, c: new THREE.Vector3(own.x, m.getWorldPosition(new THREE.Vector3()).y, own.z), r: own.r, limit: own.limit });
      return;
    }
    m.updateWorldMatrix(true, false);
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    const bs = m.geometry.boundingSphere!;
    const c = bs.center.clone().applyMatrix4(m.matrixWorld);
    const r = bs.radius * m.matrixWorld.getMaxScaleOnAxis();
    if (r > 140) return; // mountains, freeway, ground planes: always drawn
    // Street-level clutter goes at ~230 m, the skyline stays out to ~700 m; anything unbaked keeps the old rule.
    const limit = m.userData.lod === 'small' ? 230 : m.userData.lod === 'big' ? 700 : r > 18 ? 650 : 380;
    cullables.push({ m, c, r, limit });
  });
  let cullTimer = 0;
  let drawScale = 1;

  // ---- Time of day ----
  let timePreset: TimePreset = 'day';
  let phase = 0.28;
  const presetPhase = (p: TimePreset) => (p === 'day' ? 0.3 : p === 'sunset' ? 0.52 : 0.8);
  let night = 0;
  const cTop = new THREE.Color();
  const cHorizon = new THREE.Color();
  const sunDir = new THREE.Vector3();
  /** The sun's real direction (below the horizon at night); sunDir is the same, kept just above it for lighting. */
  const sunTrue = new THREE.Vector3();
  const moonTrue = new THREE.Vector3();
  const moonKey = new THREE.Vector3();
  /** Where the night key light comes from when the moon is down: the Strip's own glow, from the south-east. */
  const GLOW_KEY = new THREE.Vector3(0.45, 0.42, 0.78).normalize();
  const keyDir = new THREE.Vector3();
  const tmpC = new THREE.Color();
  const sunColor = new THREE.Color();
  const atmosphere: AtmosphereState = { day: 1, sunset: 0, night: 0, sunDir, top: cTop, horizon: cHorizon };
  /** 0 outdoors → 1 inside a casino/shop, eased so walking through a door adapts like eyes do. */
  let indoor = 0;
  let roomIn: Room | null = null; // roomAt's last answer
  let house = 0; // the house light of the big room he is in (gameplay/openings.ts)

  const applyAtmosphere = (focus: THREE.Vector3, t: number) => {
    let day = 0;
    let sunset = 0;
    if (phase < 0.45) day = 1;
    else if (phase < 0.6) {
      const k = (phase - 0.45) / 0.15;
      day = 1 - k;
      sunset = Math.sin(k * Math.PI);
    } else if (phase < 0.9) day = 0;
    else {
      const k = (phase - 0.9) / 0.1;
      day = k;
      sunset = Math.sin(k * Math.PI) * 0.6;
    }
    night = 1 - day;
    atmosphere.day = day;
    atmosphere.sunset = sunset;
    atmosphere.night = night;

    cTop.setHex(0x05060f).lerp(tmpC.setHex(0x2b6fd0), day).lerp(tmpC.setHex(0x3a3470), sunset * 0.8);
    cHorizon.setHex(trueSize ? 0x140f12 : 0x1a1030).lerp(tmpC.setHex(0xbcd8f0), day).lerp(tmpC.setHex(0xff8a4a), sunset);
    // The sun rises in the east, crosses the south and sets over the Spring Mountains; the moon keeps its real phase
    // and its place relative to the sun (world/sunPath.ts). Lighting keeps the sun just above the horizon.
    sunDirAt(phase, sunTrue);
    sunDir.set(sunTrue.x, Math.max(sunTrue.y, 0.05), sunTrue.z).normalize();
    moonDirAt(phase, moonAge, moonTrue);
    applyWeatherSky(weather.state, cTop, cHorizon, day);
    sunColor.setHex(0xfff2d0).lerp(tmpC.setHex(0xff7a3a), sunset);
    skyFrame.top = cTop;
    skyFrame.horizon = cHorizon;
    skyFrame.sunDir = sunTrue;
    skyFrame.sunColor = sunColor;
    skyFrame.moonDir = moonTrue;
    skyFrame.moonAge = moonAge;
    skyFrame.night = night;
    skyFrame.sunset = sunset;
    skyFrame.time = t;
    skyFrame.weather = weather.state;
    sky.set(skyFrame);
    setMountainsSky(skyFrame);
    fog.color.copy(cHorizon).lerp(cTop, 0.15);
    // at true size the old haze hides everything past half a mile: there a tower reads at 2 miles by day and its lights at 4 miles by night
    fog.density = trueSize ? THREE.MathUtils.lerp(REAL_FOG_NIGHT, REAL_FOG_DAY, day) : THREE.MathUtils.lerp(0.0024, 0.0016, day);

    // At night the Strip lights itself: warm neon bounce from below, violet sky above
    hemi.color.setHex(trueSize ? 0x74748f : 0x8a8fe0).lerp(tmpC.setHex(0xdff0ff), day).lerp(tmpC.setHex(0xffb58a), sunset);
    // (what comes back off the ground at true size is asphalt and concrete more than sand: a bridge's underside is grey, not brown)
    hemi.groundColor.setHex(trueSize ? 0x705145 : 0x7a4a3a).lerp(tmpC.setHex(trueSize ? 0x746d64 : 0x7a6a58), day);
    // The env map (look.ts) now adds sky and neon fill, so the flat hemisphere light steps back:
    // more contrast between lit and shaded sides, deeper night shadows.
    hemi.intensity = THREE.MathUtils.lerp(0.8, 0.78, day);
    scene.environmentIntensity = THREE.MathUtils.lerp(0.62, 0.85, day);
    sun.color.setHex(0x9fb4ff).lerp(tmpC.setHex(0xfff4de), day).lerp(tmpC.setHex(0xff924c), sunset);
    sun.intensity = THREE.MathUtils.lerp(0.55, 2.9, day);
    // The key light is the sun by day and the moon by night, shining from where the sky draws it, so night shadows
    // fall away from the moon you can see. While the moon is down the Strip's own glow (south-east) keys the night,
    // a little dimmer, and a thin moon lights less than a full one. It swings over late in the dusk.
    const moonUp = THREE.MathUtils.smoothstep(moonTrue.y, 0.02, 0.2);
    moonKey.copy(GLOW_KEY).lerp(moonTrue, moonUp).normalize();
    keyDir.copy(sunDir).lerp(moonKey, night * night).normalize();
    sun.intensity *= 1 - night * 0.22 * (1 - moonUp * (0.35 + 0.65 * moonLitFraction(moonAge)));
    // Street lamps and signs from every side fill what the moon leaves dark: by night a shadow takes a little under half of its light.
    sun.shadow.intensity = THREE.MathUtils.lerp(1, 0.45, night);
    applyWeatherLight(weather.state, t, sun, hemi, fog, tmpC);
    // Moon shadows only show near Lou under the neon, and the higher moon's box takes in more of the Strip than
    // the old low light did. At night the box is tighter and stops a little past Lou (anything beyond him can only
    // shadow things farther off still), which keeps the shadow draws down and the shadows sharper. With the real moon the light can come from the Strip's side of a cross street (west), so the night box is 36 m wide and reaches 85 m toward the moon (it was 48 m and 120 m): that keeps the cross streets' draws near what they were. The day box is 58 m (was 70): the sun now crosses the south, not the old fixed west-ish spot, which put a dozen more casters in the box for views near Lou; at 58 m every view is back at or under what it drew before.
    const reach = Math.round(THREE.MathUtils.lerp(58, 36, night));
    const sc = sun.shadow.camera;
    if (sc.right !== reach) {
      sc.left = sc.bottom = -reach;
      sc.right = sc.top = reach;
      sc.far = Math.round(THREE.MathUtils.lerp(260, 115, night));
      sc.updateProjectionMatrix();
    }
    // Shadow frustum follows the cat so shadows stay crisp across a 700 m map
    sun.position.copy(focus).addScaledVector(keyDir, THREE.MathUtils.lerp(120, 85, night));
    sun.target.position.copy(focus);

    // Indoors the eyes adjust: no sun through the roof, less sky in the reflections, warm house light,
    // and a casino's own lights read the same at noon as at midnight (there are no clocks or windows).
    if (indoor > 0.001) {
      sun.intensity *= 1 - 0.8 * indoor;
      scene.environmentIntensity *= 1 - 0.4 * indoor;
      hemi.color.lerp(tmpC.setHex(0xffd6a6), 0.55 * indoor);
      hemi.groundColor.lerp(tmpC.setHex(0x5a3424), 0.5 * indoor);
      if (house > 0.001) {
        // down on the carpet and the people, and back up from the floor to the ceiling; the same at noon as at midnight
        hemi.color.lerp(tmpC.setHex(0xffe2bd), 0.6 * house);
        hemi.groundColor.lerp(tmpC.setHex(0xa8805c), 0.75 * house);
        hemi.intensity = THREE.MathUtils.lerp(hemi.intensity, 1.75, house);
        scene.environmentIntensity = THREE.MathUtils.lerp(scene.environmentIntensity, 0.55, house);
      }
    }
    const glow = Math.max(night, 0.85 * indoor);
    for (const nm of b.nightMaterials) nm.mat.emissiveIntensity = THREE.MathUtils.lerp(nm.day, nm.night, glow);
    for (const l of b.lights) l.light.intensity = THREE.MathUtils.lerp(l.day, l.night, night);
  };

  const getDaylightLabel = () => (phase < 0.45 ? 'Mojave Day' : phase < 0.62 ? 'Golden Sunset' : phase < 0.9 ? 'Neon Night' : 'Desert Dawn');

  const unlockVip = () => {
    if (vipUnlocked) return;
    vipUnlocked = true;
    for (const c of b.vipColliders) {
      const i = b.colliders.indexOf(c);
      if (i >= 0) b.colliders.splice(i, 1);
    }
  };

  let restores: Array<() => void> = [];
  // Rain and dust you can see and the sound of them (world/weatherFx.ts, weatherSound.ts); thunder follows each flash.
  const fx = new WeatherFx(scene);
  weather.onThunder = (delay, loud) => thunder(delay, loud * (1 - 0.55 * indoor));
  let heat = 0;
  let soundTimer = 0;

  const isIndoors = (p: { x: number; y: number; z: number }): boolean => INDOOR_ZONE.test(b.zoneAt(p.x, p.z)) || !!openings?.room(p.x, p.y, p.z);

  const update = (dt: number, elapsed: number, focus: THREE.Vector3, camera: THREE.Camera, vehicle?: boolean) => {
    if (timePreset === 'auto') phase = (phase + dt * 0.006) % 1; // ~2.8 min per full day
    viewer.zone = b.zoneAt(focus.x, focus.z);
    viewer.indoors = isIndoors(focus);
    indoor = THREE.MathUtils.lerp(indoor, viewer.indoors ? 1 : 0, Math.min(1, dt * 2.5));
    house = THREE.MathUtils.lerp(house, openings?.room(focus.x, focus.y, focus.z)?.house ?? 0, Math.min(1, dt * 2.5));
    weather.update(dt, night);
    applyAtmosphere(focus, elapsed);
    const w = weather.state;
    setGroundWeather(w.wet, w.rain);
    setCarRain(w.wet * (1 - indoor), w.rain * (1 - indoor), elapsed);
    setWaterRain(w.rain * (1 - indoor));
    updateGarageFloods(dt, elapsed, w, focus);
    fx.update(elapsed, camera, w, 1 - indoor, atmosphere.day);
    // hot, bright, dry, outdoors: the air shimmers over the road (not in the check, which must be the same every run)
    heat = pinned || REDUCED_MOTION ? 0 : atmosphere.day * (1 - 0.7 * atmosphere.sunset) * (1 - Math.min(1, w.overcast * 1.4)) * (1 - w.rain) * (1 - 0.6 * w.dust) * (1 - indoor);
    soundTimer -= dt;
    if (soundTimer <= 0) {
      soundTimer = 0.2;
      if (!pinned) setWeatherSound(w.rain * (1 - 0.7 * indoor), w.dust * (1 - 0.7 * indoor));
    }
    sky.follow(camera);
    cullTimer -= dt;
    if (cullTimer <= 0) {
      cullTimer = 0.25;
      const cam = camera.position;
      const far = (night > 0.5 ? 0.85 : 1) * drawScale;
      for (const k of cullables) {
        k.m.visible = cam.distanceTo(k.c) - k.r < k.limit * far;
      }
    }
    viewer.cam.copy(camera.position);
    updateViewFrustum(camera);
    viewer.sun.copy(sunDir);
    viewer.cat.copy(focus);
    setSightLine(viewer.cam, viewer.cat, !viewer.car.on && !viewer.riding);
    for (const fn of b.updaters) fn(dt, elapsed, night);
    for (const p of b.cigPickups) {
      if (p.stolenCooldown > 0) {
        p.stolenCooldown = Math.max(0, p.stolenCooldown - dt);
        if (p.stolenCooldown === 0) p.mesh.visible = true;
      } else {
        p.mesh.rotation.y = elapsed * 1.8 + p.id;
        p.mesh.position.y = p.position.y + Math.sin(elapsed * 2.6 + p.id) * 0.08;
      }
    }
    if (real) {
      const now = performance.now(); // (the time the last frame really took: `dt` is capped)
      const pace = streaming.loader.waitingWithin(BUILD_NEAR.withinM) ? BUILD_NEAR : BUILD_FAR;
      const budgetMs = buildPace.budget(now - streamedAt, frameWork, builtFor, pace);
      streaming.loader.setBudget({ budgetMs: now < hurryUntil ? HURRY_MS : budgetMs });
      streamedAt = now;
    }
    metro?.update(focus.x, focus.z);
    const from = performance.now();
    streaming.update(dt, focus, vehicle); // before the pool: a district that just mounted brings its lights with it
    builtFor = performance.now() - from;
    lightPool?.update(dt, [camera]); // after every light has its intensity for this frame (applyAtmosphere and the updaters above)
  };

  applyAtmosphere(new THREE.Vector3(), 0);
  strip.cars.push(...takeQueuedRigs()); // the semis placed by the districts are vehicles like the rest

  const start = real ? placeFor(location.search) : null;
  return {
    colliders: b.colliders,
    cigPickups: b.cigPickups,
    gamblingSpots: b.gamblingSpots,
    shopSpots: b.shopSpots,
    prebuild: b.prebuild,
    rideables: b.rideables,
    seats: b.seats,
    waterZones: b.waterZones,
    mapFeatures: b.mapFeatures,
    staticMarkers: b.staticMarkers,
    crowd: b.crowd,
    props: b.props,
    restaurants: b.restaurants,
    deuceBuses: strip.buses,
    deuceStops: !real ? DEUCE_STOPS : strip.buses.length ? DEUCE_STOPS_REAL : [],
    trafficVehicles: strip.cars,
    panicTraffic: strip.panic,
    honkTraffic: strip.honkNear,
    spawn: lab ? lab.spawn : start ? new THREE.Vector3(start.lou[0], 0.3, start.lou[1]) : new THREE.Vector3(1.5, 0.3, 919.6),
    spawnYaw: lab ? lab.yaw : start ? start.face : Math.PI,
    resetPoint: start ? new THREE.Vector3(start.lou[0], 0.2, start.lou[1]) : new THREE.Vector3(-15, 0.2, 40),
    sun,
    stats: { meshesBefore: baked.before, meshesAfter: baked.after },
    setTimePreset: (p) => {
      timePreset = p;
      if (p !== 'auto') phase = presetPhase(p);
    },
    getTimePreset: () => timePreset,
    getDaylightLabel,
    getNight: () => night,
    getHeat: () => heat,
    atmosphere,
    weather,
    getMoon: () => ({ name: moonPhaseName(moonAge), lit: moonLitFraction(moonAge), age: moonAge }),
    setMoonAge: (days) => {
      moonAge = days;
    },
    skyBodies: () => ({ sun: sunTrue, moon: moonTrue }),
    isIndoors,
    roomAt: (p) => {
      const i = openings?.room(p.x, p.y - 0.5, p.z); // (room() looks a little over the feet it is given)
      if (!i?.id.startsWith('inside-')) return (roomIn = null);
      if (roomIn?.mount.name === `district:${i.id}` && roomIn.mount.parent === scene) return roomIn;
      const mount = scene.children.find((c) => c.name === `district:${i.id}`);
      return (roomIn = mount ? { mount, spaces: [...i.rooms, ...openings!.terraces(i.id)].map((r) => new THREE.Box3(new THREE.Vector3(r.x0, r.y0, r.z0), new THREE.Vector3(r.x1, r.y1, r.z1))) } : null);
    },
    getZoneName: (x, z) => {
      const name = b.zoneAt(x, z);
      // where the Strip's own zones say nothing, a streamed district's meta may (always on for hero districts, range-loaded for tiles)
      return name === DEFAULT_ZONE_NAME && !streaming.meta.idle() ? (streaming.meta.zoneAt(x, z) ?? name) : name;
    },
    unlockVip,
    setFarTraffic: strip.setFarTraffic,
    setDrawDistance: (s) => {
      drawScale = s;
      fx.setDensity(s < 0.7 ? 0.45 : 1);
      cullTimer = 0;
      // cloud detail follows the graphics level: 3 octaves on Low, 4 on Medium and High, 5 on Ultra
      sky.setDetail(s < 0.7 ? 3 : s > 1.3 ? 5 : 4);
    },
    update,
    captureSim: () => {
      restores = b.resetters.map((capture) => capture());
    },
    resetSim: () => {
      for (const restore of restores) restore();
      cullTimer = 0;
      lightPool?.reset();
      streaming.reset();
    },
    lightPool,
    streaming,
    worked: (ms) => {
      frameWork = ms;
    },
    settle: async (withinM, mostMs) => {
      if (!real) return;
      hurryUntil = performance.now() + mostMs;
      do await new Promise((done) => setTimeout(done, 90));
      while (performance.now() < hurryUntil && streaming.loader.waitingWithin(withinM));
      hurryUntil = 0;
    },
    heroesLoaded,
  };
}
