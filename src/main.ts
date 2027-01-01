import './firstPaint';
import './keymap'; // first: its key listener must run before every other one (remapped keys)
import * as THREE from 'three';
import { installCrashContext } from './crashContext';
import { markAlive, markStage, reportCrash, showFatal, watchContext } from './fatal';
import { buildInStages, deviceClass, loadingDone, loadingFailed, loadLou, loadSeconds, stageGap, tailStep, warmAside, warmEarly, warmLou, warmWorld } from './loading';
import { warmFonts } from './realMap/warmFonts';
import { EMBER_LIGHT, openingPose, programKeys } from './tier';
import { startStats, statsNote } from './stats';
import { parseFarRingFlag } from './streaming/farRingFlag.ts';
import { loadMapBase, type MapBase } from './realMap/mapDrawing.ts';
import { groundName } from './realMap/streetNames.ts';
import { chooseDoor, doorHint, doorMarkers, doorPin } from './realMap/doors.ts';
import type { Door } from './realMap/doors.ts';
import type { DoorLight } from './realMap/doorLight.ts';
import type { Crashes } from './crashes';
import type { NewYear } from './realMap/newYear.ts';
import { partyStreet, sinceMidnight } from './realMap/newYearClock.ts';
import { isRealMap, mapSwitch, nearestPlace } from './realMap/places.ts';
import { loadWater, type WaterGuard } from './realMap/water.ts';
import { standingCarBoxes, standingTraffic } from './realMap/standingCars.ts';
import { SIGN_X, SIGN_Z } from './realScale.ts';
import { parseCoreAt, parseLoaderFlag } from './streaming/loaderFlag';
import type { CoreReport } from './streaming/coreFirst';
import { DEFAULT_LOADER } from './streaming/loader';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import type { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { EnvLighting, applyGrade, applyShimmer, capSpecularHighlights, makeBloomPass, makeGradePass, stripLook } from './look';
import { rollPointLightLoop, rollPointLights } from './pointLightLoop';
import { lightsOnce } from './lightsOnce';
import { getBrightness, mountBrightnessSlider } from './brightness';
import { mountEffectsSlider, mountMusicSlider, mountVolumeSlider, saveSoundOn } from './audioPrefs';
import { bus } from './sound/bus';
import { placeKind } from './sound/places';
import { cues } from './sound/cues';
import { soundscape } from './sound/soundscape';
import type { Radio } from './radio';
import type { NewsDesk } from './radioNews';
import type { NewsHeli } from './newsHeli';
import { surfaceAt } from './sound/steps';
import type { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import type { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { AbcItem, AbcShopController } from './abcShop';
import { applyShopFx } from './shopFx';
import { catalogById } from './shopCatalogs';
import { useOfShop, type UseKind } from './useKind.ts';
import { flatBarCatalog } from './flatBars';
import { BowlingGame } from './bowling';
import { SoundFX } from './audio';
import { CasinoController } from './casino';
import { CatLook, setFurQuality } from './catLook';
import { furQualityFor } from './furGate';
import { CatMotion } from './catMotion';
import { CAT_HEAD, CAT_RADIUS, CAT_STEP, headRoom, moveCat, NearSolids } from './catPhysics';
import { drawnWalls } from './streaming/drawnWalls';
import { raisedRoads } from './world/raisedRoads';
import { playerGround } from './world/standOn';
import { cameraY } from './world/airportTunnel';
import { DegenScore, PropPhysics, WantedSystem } from './chaos';
import { IntroComic } from './intro';
import { warmScreen } from './warmScreen';
import { MissionCtx, MissionEvent, MissionManager } from './missions';
import { PlayerDriving } from './driving';
import { sky } from './realMap/airSpace.ts';
import { RoadsterFx } from './world/roadsterFx';
import { CabFares } from './cabFares';
import { Deliveries } from './deliveries';
import { fareStops, type FareStop } from './realMap/fares.ts';
import { pedals, steerKeys } from './driveModel';
import { padDrive } from './padDrive';
import { padPedals } from './padRead';
import { obbHit } from './world/carBody';
import { bindTraffic, farCars, openUpCar, promoteFarCar, refreshBlockers, releaseFarCar, renewCar } from './world/carPool';
import { createNearCars } from './world/nearCarDetail';
import { closePeople } from './world/closePeople';
import { freeRig, stepRigs } from './world/rig';
import { deuceCar } from './world/deuceDrive';
import { trafficCalls } from './world/trafficCalls';
import { DriveFx } from './driveFx';
import { DriveLights } from './driveLights';
import { warmCarEnter } from './carEnterWarm';
import { dentCar } from './carDamage';
import { hitFromImpulse } from './carDent';
import { TrafficBrakeLights } from './trafficBrakeLights';
import { toMph } from './driveGovernor';
import { RestaurantSystem } from './restaurants';
import { BoutiqueController, CatWardrobe, cosmeticById, swagFor } from './cosmetics';
import { CarryProps } from './carryProps';
import { GoalTracker } from './goals';
import { hasPerk, legacyMult } from './legend';
import { LegendUi } from './legendUi';
import { AccessUi } from './accessUi';
import { describeSurroundings } from './describe';
import { reduceMotion } from './access';
import { BlendNum, BlendVec, chooseSwing, damp, FOV_BASE, lookAhead, MIN_PITCH, orbitPitch, setLegacyEase, SWING_GOOD, SWING_PITCH_MAX, SWING_PITCH_MIN, sprintFov, tiltAim } from './gameCamera';
import { getLookInvert, getLookSens, mountLookSettings } from './lookSettings';
import { MapMarker, Minimap } from './minimap';
import { addNights, roomOf } from './hotelRooms.ts';
import { Stay } from './stay';
import { barred } from './casinoCredit.ts';
import { cardLine, compsFor } from './comps.ts';
import { doorKeys, homePins } from './homes.ts';
import { Money } from './money';
import { NEON_TIP, readSign } from './neonTrail.ts';
import { GuardNPC, StripCrowdSystem, torch, type PerformerKind } from './npcs';
import { rideLens, type Rideable } from './rides';
import { parkedAircraft } from './world/parkedAircraft';
import { createRideSkip, dropSpot } from './realMap/rideSkip.ts';
import type { SkipTarget } from './realMap/rideSkip.ts';
import { SERVE_S, SQUEEZE_STARS, bailFor, jail } from './realMap/arrest.ts';
import { fineFor } from './realMap/speeding.ts';
import { VetCare } from './vetCare';
import { CarCare, nextPaint, type CareCar } from './carCareGame';
import { VET_ID } from './realMap/vetFacts.ts';
import { reported } from './bank.ts';
import { LANDING, PAVEMENT, SQUEEZED, STATION_AT, STATION_ID, inWorld } from './realMap/metroStationFacts.ts';
import { means } from './reach.ts';
import type { InReach } from './reach.ts';
import { installRideshare } from './rideshare';
import { nearestSafeSpot, SAFE_SPOTS, spotIsClear } from './unstick';
import { SmokeSystem, VapeTrick } from './smoke';
import { CosmeticId, defaultState, GameState, justMoved, localSaveBackend } from './state';
import { buildVegasStripSteps, PlatformBox, TimePreset } from './vegasWorld';
import { viewer } from './world/builder';
import { NEAR_ONLY_LAYER } from './world/lifeMath';
import { WEATHER_LABELS, type WeatherMode } from './world/weather';
import { usableReport } from './world/usable';
import { allStools, exitFor, nearestStool, stoolAt, stoolRideable } from './world/seats';
import { hiddenIndoors } from './world/grandInteriors';
import { Ambience } from './ambience';
import { STRIP, trafficHonk, type TrafficCar } from './world/strip';
import { trouble } from './world/trouble';
import { GraphicsQuality, startingQuality, type Quality } from './quality';
import { setGroundDetail } from './world/groundDetail';
import { wadeCurrent, wadeFactor } from './world/garageFlood';
import { Anisotropy, DepthAOPass, ShadowFit, TIERS, makeOutputPass, resizeOutputPass, softShadowFilter } from './graphicsTiers';
import { setTextureDetail } from './world/textures';
import { contextRestored, holdAll, pumpRestore, restoreBusy, resetReviveStats, reviveReport, sweepKeep, textureStats, verifyRegen } from './world/textureKeep';
import { Hud, menuOpen } from './hud';
import { installMouseCamera } from './mouseCam';
import { Phone } from './phone';
import { ABOVE_POOLS } from './world/drawOrder.ts';

// public/boot.js decides within a few milliseconds whether this device has just died twice while loading (then it shows the "keeps closing" card and
// never opens this gate: the game does not start); every other load goes straight on.
if (window.__catGate) await window.__catGate;
markStage('main'); // every module has run; main.ts's own code starts
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('game-canvas');
const gameRoot = $('game-root');
const cashEl = $('cash-value');
const stashEl = $('stash-value');
const deviceLabelEl = $('device-label');
const deviceValueEl = $('device-value');
const swagEl = $('swag-value');
const stateEl = $('state-value');
const zoneEl = $('zone-label');
const promptEl = $('prompt-pill');
const toastEl = $('toast-banner');
const heatMeter = $('heat-meter');
const heatFill = $('heat-fill');
const heatPct = $('heat-pct');
const heatBar = $('heat-bar');
const titleScreen = $('title-screen');
const btnContinue = $<HTMLButtonElement>('btn-continue');
const btnNewGame = $<HTMLButtonElement>('btn-new-game');
const otherMap = mapSwitch(location.search, window.matchMedia('(pointer: coarse)').matches);
if (otherMap) {
  for (const row of document.querySelectorAll<HTMLElement>('[data-map-switch]')) {
    const link = row.querySelector('a')!;
    link.href = otherMap.href;
    link.textContent = otherMap.label;
    const note = row.querySelector<HTMLElement>('span:not(.setting-name)');
    if (note) note.textContent = otherMap.note;
    row.hidden = false;
  }
}
if (!isRealMap(location.search)) document.querySelector('.title-kicker')!.textContent = 'Las Vegas Blvd • Welcome sign to Slots-A-Fun';
const titleSaveInfo = $('title-save-info');
const titleLoading = $('title-loading');
const btnPuff = $<HTMLButtonElement>('btn-puff');
const btnDevice = $<HTMLButtonElement>('btn-device');
const btnBeg = $<HTMLButtonElement>('btn-beg');
const btnSteal = $<HTMLButtonElement>('btn-steal');
const btnDance = $<HTMLButtonElement>('btn-dance');
const btnBus = $<HTMLButtonElement>('btn-bus');
const btnInteract = $<HTMLButtonElement>('btn-interact');
const btnSound = $<HTMLButtonElement>('btn-sound');
const btnMood = $<HTMLButtonElement>('btn-mood');
const btnWeather = $<HTMLButtonElement>('btn-weather');
const btnResetSave = $<HTMLButtonElement>('btn-reset-save');
const goalsPopover = $('goals-popover');

// ---------------------------------------------------------------- state
const saved = localSaveBackend.load();
let S: GameState = saved ?? defaultState();
let started = false;

// ---------------------------------------------------------------- renderer / scene
let renderer: THREE.WebGLRenderer;
markStage('gl'); // the graphics context is about to be made
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  // No WebGL 2 (a blocked or software-only graphics stack): say so instead of sitting on "Loading" forever.
  loadingFailed();
  showFatal('webgl', e instanceof Error ? e.message : String(e));
  throw e;
}
markStage('renderer');
watchContext(canvas);
// a lost context: the canvases given back after upload are drawn again (in slices) before three.js uploads them a second time
canvas.addEventListener('webglcontextrestored', contextRestored);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
capSpecularHighlights();
// the point lights as one loop in the shader, on a desktop only (src/pointLightLoop.ts; ?unrolled=1 / ?rolled=1 override)
if (rollPointLights(deviceClass(), location.search)) rollPointLightLoop();
const sendsLightsOnce = lightsOnce(renderer);
softShadowFilter();
// Ultra draws the generated textures (roads, pavers, facades, signs) at twice the resolution; decided at load.
const startTier = startingQuality(); // the level the load starts at, known before anything builds (decideTier in tier.ts)
setTextureDetail(startTier === 'ultra' ? 2 : 1);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.25, 1600);
camera.layers.enable(NEAR_ONLY_LAYER); // people (world/lifeMath.ts)
const sfx = new SoundFX();
const ambience = new Ambience();
const world = await buildInStages(buildVegasStripSteps(scene));
soundscape.attachWorld(world.waterZones);
cues.transitBuses = world.deuceBuses; // the Deuce's air brakes and the tram's bell (sound/transit.ts) watch these
cues.transitRides = world.rideables;
bindTraffic(world.trafficVehicles);
// Reflections: a PMREM env map of a stand-in Vegas that follows the time of day.
const envLighting = new EnvLighting(renderer, scene);
envLighting.update(world.atmosphere);
// `?loader=core` (loader step 3b, src/streaming/coreFirst.ts): the streamed districts within 300 m of where Lou starts are built now, by themselves, BEFORE the opening view's
// shaders are compiled. A district brings real lights with it (S1's Welcome sign has a spotlight), and a program is keyed by how many lights the scene has: compiled
// first, every lit program of the view would be linked twice and the second time in the first frame (measured: a 5 to 6 s stall).
// The far ring (?farring=ghost; streaming PR 10) is made here so that `?loader=core` can build its skyline too. Without the flag nothing below runs: no chunk is loaded,
// the composer keeps its one RenderPass and the canvas is drawn with one render call.
// `?map=real` draws miles with its own three passes (src/realMap/farView.ts), which stand where the far ring would.
const onRealMap = isRealMap(location.search);
if (onRealMap) closePeople.start(scene); // before anybody is built
const farRing = onRealMap
  ? new (await import('./realMap/farView')).FarView(scene, camera)
  : parseFarRingFlag(location.search)
    ? new (await import('./farRing')).FarRing(scene, camera)
    : null;
// `?map=real` always builds the nearby ground before the shaders compile: Lou starts on real ground, not on desert that fills in under him.
const loaderCore = parseLoaderFlag(location.search) === 'core' || isRealMap(location.search); // otherwise nothing below runs and the load is the one it was
let coreReport: CoreReport | null = null;
if (loaderCore) {
  const { runCoreFirst } = await import('./streaming/coreFirst');
  const start = S === saved ? { x: S.position[0], z: S.position[2] } : { x: world.spawn.x, z: world.spawn.z };
  const at = (import.meta.env.DEV || import.meta.env.MODE === 'check' ? parseCoreAt(location.search) : null) ?? start; // `?coreat=x,z`: check and dev builds only
  const focus = new THREE.Vector3(at.x, 0, at.z);
  farRing?.prime(at.x, at.z); // the skyline around the start, not around wherever the camera is before Lou's pose is set
  // Nobody is playing yet: the ground is built in long stretches, not in the few milliseconds a frame that a drive can spare.
  if (onRealMap) world.streaming.loader.setBudget({ budgetMs: 40, stepsPerUpdate: 4096 });
  if (onRealMap && farRing) warmAside(renderer, farRing.farScene, farRing.camera);
  if (farRing && 'sight' in farRing) {
    farRing.sight.roomAt = world.roomAt;
    farRing.sight.prime(renderer);
  }
  const keys = onRealMap ? programKeys(deviceClass(), location.search, TIERS[startTier]) : null;
  const asked = new Set<string>();
  let warmed = { loads: 0, at: 0 };
  const warm = (): void => {
    const loads = world.streaming.loader.stats().loads;
    if (!keys || loads === warmed.loads || performance.now() - warmed.at < 500) return;
    warmEarly(renderer, scene, camera, keys, openingPose(S.position, S.yaw, S === saved), asked);
    warmed = { loads, at: performance.now() };
  };
  coreReport = await runCoreFirst({
    at,
    registry: world.streaming.registry,
    // The Welcome sign's spot light is the one light a district adds. Arriving later it made every shader on screen compile again at once
    // (a 3 s freeze), so the sign is built with the start wherever that is.
    also: isRealMap(location.search) ? { x: SIGN_X, z: SIGN_Z } : undefined,
    timeoutMs: isRealMap(location.search) ? 60000 : undefined, // a slow machine waits for its ground rather than start on bare desert
    loader: world.streaming.loader,
    registered: world.heroesLoaded,
    pump: () => world.streaming.update(1 / 60, focus),
    warm,
    skyline: farRing ? { pump: () => farRing.buildSome(), pending: () => farRing.pending() } : undefined,
    pause: () => new Promise<void>((resolve) => setTimeout(resolve, 0)),
    now: () => performance.now(),
    mark: (name) => performance.mark(name),
  });
  if (onRealMap) world.streaming.loader.setBudget({ budgetMs: DEFAULT_LOADER.budgetMs, stepsPerUpdate: DEFAULT_LOADER.stepsPerUpdate });
  console.info(`Loader: core ${coreReport.core.map((r) => `${r.id} (${Math.round(r.distanceM)} m)`).join(', ') || 'none'} in ${Math.round(coreReport.coreMs)} ms${coreReport.skylineMs === null ? '' : `, skyline ${farRing?.stats.cells ?? 0} cells in ${Math.round(coreReport.skylineMs)} ms`}${coreReport.timedOut ? ' (timed out)' : ''}${coreReport.failed ? `; failed: ${coreReport.failed}` : ''}`);
}
// Loader step 3: on a desktop the opening view's shaders start compiling here, while the rest of the setup goes on (loading.ts warmEarly; nothing else changes).
const earlyKeys = programKeys(deviceClass(), location.search, TIERS[startTier]);
if (earlyKeys) warmEarly(renderer, scene, camera, earlyKeys, openingPose(S.position, S.yaw, S === saved));
// The rest of the setup goes on in steps too, so the title screen keeps drawing (the crowd alone is a second and more). Only plain code runs
// in these gaps: loadLou() below must not be called before the last of them (his parse draws from Math.random), and the key and pointer handlers are added after them all.
await tailStep();
const crowd = new StripCrowdSystem(scene, world.crowd, true);
for (const step of crowd.buildSteps()) {
  void step;
  await stageGap();
}
await tailStep();
const smokeSystem = new SmokeSystem(scene);
const minimap = new Minimap(world.mapFeatures);
// `?map=real`: the old map's features are not built, so the radar and the phone paint the true-size drawing instead (realMap/mapDrawing.ts)
let realBase: MapBase | null = null;
if (isRealMap(location.search)) {
  void loadMapBase()
    .then((base) => {
      realBase = base;
      minimap.setBase(base);
    })
    .catch((e: unknown) => console.warn('?map=real: no map drawing:', e));
}
const props = new PropPhysics();
props.register(world.props);
world.streaming.attachGame({ crowd, props }); // what streamed districts bring joins the same crowd and the same physics
const driving = new PlayerDriving();
// `?map=real`: every mapped pool, lake and canal keeps Lou and the cars out (realMap/water.ts); the old map has its own zones (world.waterZones)
let realWater: WaterGuard | null = null;
if (isRealMap(location.search)) {
  void loadWater()
    .then((w) => {
      realWater = driving.water = w;
    })
    .catch((e: unknown) => console.warn('?map=real: no water data:', e));
}
/** How far from the shore he stops: half his length, so that he does not hang over it. */
const CAT_BY_WATER = 0.3;
let catWasInAir = false;
let waterToastAt = 0;
const DRIVER_LINES = ['MY UBER!! A CAT TOOK MY UBER!', 'Hey! That is a rental!', 'Was that cat SMOKING?!', 'I just got this detailed!', 'Somebody call Animal Control!'];

// ---------------------------------------------------------------- the far ring (?farring=ghost; streaming PR 10): made above, before the core phase
const drawScene = (): void => (farRing ? farRing.drawDirect(renderer, scene, camera) : renderer.render(scene, camera));

// ---------------------------------------------------------------- graphics quality + bloom
// The level comes from src/quality.ts: Auto (measured from real frame times) unless the player picked one.
let quality: Quality = 'high';
let composer: EffectComposer | null = null;
/** Scales the distance culling of props, pickups, guards and vehicles (Low graphics = 0.7). */
let dynCullScale = 1;
let bloom: UnrealBloomPass | null = null;
let grade: ShaderPass | null = null;
let output: OutputPass | null = null;
let ao: DepthAOPass | null = null;
/** The composer's render scale over the canvas (Ultra supersamples; graphicsTiers.ts). */
let composerSuper = 1;
const shadowFit = new ShadowFit(world.sun);
const anisotropy = new Anisotropy(renderer, scene);
const look = { exposure: 1.12, bloomStrength: 0.6, bloomThreshold: 0.9 };
// The slider goes before its anchor: anchor it on the menu's first setting row so it's the top row of Settings.
mountBrightnessSlider(document.querySelector('#controls-popover .controls-footer > .setting-row'));
mountLookSettings(document.querySelector('#controls-popover .controls-footer > .setting-row')); // mouse look sensitivity + invert, under Brightness

/**
 * Frees the post-processing chain. three.js's EffectComposer.dispose() frees only its own two render targets and its copy
 * pass, not the passes added to it: every quality change that rebuilt the chain left the bloom pass's eleven render
 * targets (and Ultra's AO pass) on the GPU, about a dozen textures a rebuild, and Auto changes levels over a long session.
 */
function disposeComposer(): void {
  if (!composer) return;
  for (const pass of composer.passes) pass.dispose?.();
  composer.dispose();
  composer = null;
}

function applyQuality(): void {
  const tier = TIERS[quality];
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, tier.maxPixelRatio));
  const shadows = tier.shadows;
  if (renderer.shadowMap.enabled !== shadows) {
    renderer.shadowMap.enabled = shadows;
    scene.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (m) (Array.isArray(m) ? m : [m]).forEach((mm) => (mm.needsUpdate = true));
    });
  }
  world.sun.castShadow = shadows;
  const size = tier.shadowSize;
  if (world.sun.shadow.mapSize.x !== size) {
    world.sun.shadow.mapSize.set(size, size);
    world.sun.shadow.map?.dispose();
    world.sun.shadow.map = null;
  }
  world.sun.shadow.radius = tier.shadowRadius;
  shadowFit.setTier(tier);
  // Post-processing renders off-screen, where the canvas's own antialiasing doesn't apply:
  // give the composer a multisampled target so edges stay smooth with bloom on.
  const samples = tier.msaa;
  // Supersampling up to 2x the CSS pixels in all: a high-DPI screen (pixel ratio 2) already has them.
  const ss = Math.max(1, Math.min(tier.superSample, 2 / renderer.getPixelRatio()));
  if (composer && (composer.renderTarget1.samples !== samples || composerSuper !== ss || !!ao !== tier.ao > 0)) disposeComposer();
  if (samples === 0) {
    disposeComposer();
    bloom = null;
    grade = null;
    output = null;
    ao = null;
  } else if (!composer) {
    const pr = renderer.getPixelRatio() * ss;
    const w = window.innerWidth * pr;
    const h = window.innerHeight * pr;
    // Ultra's AO reads the scene's own depth: the composer's targets (it clones this one) carry a depth texture.
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, ...(tier.ao > 0 ? { depthTexture: new THREE.DepthTexture(w, h) } : {}) });
    composer = new EffectComposer(renderer, rt);
    composerSuper = ss;
    if (farRing) for (const p of farRing.passes(scene, camera)) composer.addPass(p);
    else composer.addPass(new RenderPass(scene, camera));
    ao = tier.ao > 0 ? new DepthAOPass(scene, farRing && 'nearCamera' in farRing ? farRing.nearCamera : camera, w, h, tier.ao) : null;
    if (ao) composer.addPass(ao);
    bloom = makeBloomPass(window.innerWidth, window.innerHeight);
    composer.addPass(bloom);
    grade = makeGradePass();
    composer.addPass(grade);
    output = makeOutputPass(ss);
    composer.addPass(output);
    // (not the output pass: it writes its shader when it first draws)
    if (onRealMap) warmAside(renderer, null, camera, [bloom, grade, farRing && 'plate' in farRing ? farRing.plate : null].flatMap((p) => Object.values(p ?? {}).flat()));
  }
  world.setDrawDistance(tier.drawDistance);
  world.setFarTraffic(deviceClass() === 'desktop' ? tier.farCars : 0); // the Boulevard's traffic stream: desktop-class devices only, none on a phone or tablet at any level
  dynCullScale = tier.dynCull;
  viewer.crowdScale = tier.crowd;
  setFurQuality(furQualityFor(quality, deviceClass())); // shell fur: desktop-class devices only for now (src/furGate.ts)
  anisotropy.set(tier.anisotropy);
  setGroundDetail(quality !== 'low');
  composer?.setPixelRatio(renderer.getPixelRatio() * composerSuper);
  composer?.setSize(window.innerWidth, window.innerHeight);
  resizeOutputPass(output, window.innerWidth, window.innerHeight);
}
/**
 * Shadows on/off changes every lit material's shader, and building them all at once froze the game for seconds
 * (35 s on a busy PC) the first time anyone picked Low. Build that level's shaders in the background first
 * (KHR_parallel_shader_compile) while the current level keeps drawing; the switch itself is then instant.
 */
function prewarmQuality(q: Quality): Promise<void> {
  const shadows = q !== 'low';
  if (renderer.shadowMap.enabled === shadows) return Promise.resolve();
  const was = renderer.shadowMap.enabled;
  const sunWas = world.sun.castShadow;
  const rtWas = renderer.getRenderTarget();
  // Medium / High draw through the bloom composer's render target (shaders without tone mapping); Low draws
  // straight to the canvas. Compile the variants that level will really use.
  const rt = q === 'low' ? null : new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  renderer.shadowMap.enabled = shadows;
  world.sun.castShadow = shadows;
  renderer.setRenderTarget(rt);
  let programs: { isReady(): boolean }[] = [];
  try {
    programs = [...renderer.compile(scene, camera), ...(farRing ? renderer.compile(farRing.farScene, farRing.camera) : [])]
      .map((m) => (renderer.properties.get(m) as { currentProgram?: { isReady(): boolean } }).currentProgram)
      .filter((p): p is { isReady(): boolean } => !!p);
  } finally {
    renderer.setRenderTarget(rtWas);
    rt?.dispose();
    renderer.shadowMap.enabled = was;
    world.sun.castShadow = sunWas;
  }
  return new Promise((resolve) => {
    const check = () => (programs.every((p) => p.isReady()) ? resolve() : window.setTimeout(check, 50));
    check();
  });
}
const graphics = new GraphicsQuality(
  (q) => {
    quality = q;
    applyQuality();
  },
  // Measure only real play: past the title screen, menu closed, no shop or casino open.
  () => started && !menuOpen() && !document.querySelector('dialog[open]'),
  prewarmQuality
);

const catHolder = new THREE.Group();
// the other drivers' horns come from their own cars: panned, and quieter the further off they are
trafficHonk.fn = (x, z, voice) => sfx.playHonk(voice, { x, z, dist: Math.hypot(x - catHolder.position.x, z - catHolder.position.z) });
catHolder.position.fromArray(S.position);
scene.add(catHolder);
// Waymos and Ubers in traffic; [G] at a RIDESHARE PICKUP sign or the phone's `catsmoke:hail` calls one (rideshare.ts).
const rideshare = installRideshare({
  world,
  scene,
  camera,
  cat: catHolder,
  pay: (amount) => {
    const paid = Math.min(Math.max(0, S.cash), amount);
    S.cash -= paid;
    updateHUD();
    return paid;
  },
  toast: (msg, ms) => showToast(msg, ms),
  dev: import.meta.env.DEV || import.meta.env.MODE === 'check',
});
const catVelocity = new THREE.Vector3();
let catYaw = S.yaw;
let isGrounded = false;
let coyoteTimer = 0;
let puffTimer = 0;
let idleAutoPuffTimer = 5.5;
let dynCullTimer = 0;
let buzzTimer = 0;
let performerTipCooldown = 0;
let toastTimeout: number | undefined;
let riding: Rideable | null = null;
/** Sitting on a bench: walking off stands Lou up, but only after the keys he arrived with are let go. */
let sitArmed = false;
/** The bar or counter a stool belongs to: sitting round the far side of a ring bar, [F] still reaches it (its spot is on the near side). */
let seatShop: (typeof world.shopSpots)[number] | null = null;
let waitingStop: { z: number; side: 1 | -1; name: string } | null = null;
let lastZone = '';
let wardrobe: CatWardrobe | null = null;
let catModel: THREE.Object3D | null = null;
let pounceTimer = 0;
let vapeChargeStart = -1;
let trickCooldown = 0;
let airTime = 0;
let peakY = 0;
/** A hit (car, bus) tumbles Lou as a ragdoll; the Z key is a 'flop': he drops onto his side and rests until he is moved (kind). */
const rag = { active: false, kind: 'hit' as 'hit' | 'flop', t: 0, spin: new THREE.Vector3(), lastVy: 0, thud: 0 };
const cigMeshes: THREE.Mesh[] = [];
const vapeMeshes: THREE.Mesh[] = [];
const tmpV = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();

world.setTimePreset(S.timePreset);
if (S.vip) world.unlockVip();

const swag = () => swagFor(S.cosmetics.equipped);
const buff = { tip: 1, speed: 1, t: 0, label: '' };
const tipMultiplier = (nearPerformer: boolean) => (1 + swag() * 0.18) * (buzzTimer > 0 ? 1.5 : 1) * (nearPerformer ? 1.3 : 1) * (buff.t > 0 ? buff.tip : 1) * care.tips * carCare.tips * (hasPerk(S, 'silver-tongue') ? 1.25 : 1);

// ---------------------------------------------------------------- HUD
function updateHUD(): void {
  cashEl.textContent = `$${S.cash.toLocaleString()}`;
  stashEl.textContent = String(S.cigStash);
  swagEl.textContent = `${swag()}${buzzTimer > 0 ? ' 🍹' : ''}${buff.t > 0 ? ` ${buff.label}${Math.ceil(buff.t)}s` : ''}`;
  if (S.deviceMode === 'cig') {
    deviceLabelEl.textContent = 'Cig Lit';
    deviceValueEl.textContent = S.isLit ? `${Math.ceil(S.cigBurn)}%` : 'OUT';
    btnDevice.innerHTML = 'Mode: Cig <kbd>V</kbd>';
  } else {
    deviceLabelEl.textContent = S.vapeFlavor;
    deviceValueEl.textContent = `${Math.ceil(S.vapeJuice)}%`;
    btnDevice.innerHTML = 'Mode: Vape <kbd>V</kbd>';
  }
  for (const m of cigMeshes) m.visible = S.deviceMode === 'cig' && S.isLit;
  for (const m of vapeMeshes) m.visible = S.deviceMode === 'vape' && S.hasVapeMod;
}

function showToast(msg: string, ms = 2800): void {
  toastEl.textContent = msg;
  toastEl.classList.add('is-visible');
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toastEl.classList.remove('is-visible'), ms);
}

// A controller that does not report the standard layout (src/gamepad.ts says so once): its D-pad is read as well as it can be, a button may not match its label.
window.addEventListener('smokingcat:pad-nonstandard', () => showToast('Not a standard controller: a button may not match its label. Remap in Accessibility & controls.', 5200));

function save(): void {
  if (!started) return;
  if (!riding) {
    S.position = [catHolder.position.x, Math.max(0.2, catHolder.position.y), catHolder.position.z];
    S.yaw = catYaw;
  }
  // a game saved up in a hotel room goes on before the hotel's door
  const door = stay.outside();
  if (door) [S.position, S.yaw] = [[door[0], 0.3, door[1]], door[2]];
  // a game saved in the cell goes on before the station's door
  if (jail.shut) [S.position, S.yaw] = [[CELL_OUT[0], 0.2, CELL_OUT[1]], PAVEMENT.yaw];
  // and one saved in the dark on the way to the vet before the hospital
  const away = care.outside();
  if (away) [S.position, S.yaw] = [[away[0], 0.2, away[1]], 0];
  S.timePreset = world.getTimePreset();
  S.mission = missions.snapshot();
  localSaveBackend.save(S);
}

// The end-game (src/legend.ts, src/legendUi.ts): the reward screen, endless Legend goals, the Degen Points perk shop.
const legend = new LegendUi(sfx, {
  state: () => S,
  save,
  toast: showToast,
  refresh: () => {
    updateHUD();
    degen.render();
  },
  newRun: () => startGame(true, { perks: [...S.perks], legacy: S.legacy + 1 }),
  canShow: () => started && !anyDialogOpen() && !driving.active && !document.querySelector(':popover-open'),
});

const goals = new GoalTracker(
  (g, cash) => {
    sfx.playJackpot();
    showToast(`🏆 Goal complete: ${g.title}! +$${cash}`, 3600);
    updateHUD();
  },
  {
    unlocked: (bonus) => {
      legend.celebrate(bonus);
      updateHUD();
      degen.render();
    },
    legend: (done) => {
      sfx.playJackpot();
      const cash = done.reduce((a, g) => a + g.cash, 0);
      const pts = done.reduce((a, g) => a + g.points, 0);
      showToast(`🏅 Legend goal${done.length > 1 ? 's' : ''}: ${done.map((g) => g.title).join(' · ')}! +$${cash}, +${pts.toLocaleString()} Degen Points`, 4200);
      updateHUD();
      degen.render();
    },
  }
);
goals.render(S);
// the Legend rows show live progress: refresh them whenever the list is opened
goalsPopover.addEventListener('toggle', (e) => {
  if ((e as ToggleEvent).newState === 'open') goals.render(S);
});
window.addEventListener('catsmoke:legend', () => {
  if (!started) return;
  phone.close();
  legend.open();
});
for (const b of document.querySelectorAll<HTMLElement>('[data-open-legend]')) {
  b.addEventListener('click', () => {
    if (!started) return;
    for (const id of ['controls-popover', 'goals-popover']) document.getElementById(id)?.hidePopover();
    legend.open();
  });
}
// Accessibility & controls: from the pause menu and the title card (keys and display options work before the game starts too).
for (const b of document.querySelectorAll<HTMLElement>('[data-open-access]')) {
  b.addEventListener('click', () => {
    for (const id of ['controls-popover', 'goals-popover']) document.getElementById(id)?.hidePopover();
    access.open();
  });
}

// ---------------------------------------------------------------- shops & casinos
/** The bank, his cards and his own cars (money.ts). */
const money = new Money({
  state: () => S,
  scene,
  traffic: world.trafficVehicles,
  cat: () => catHolder.position,
  yaw: () => catYaw,
  driven: () => driving.car,
  toast: (m, ms) => showToast(m, ms),
  sound: (k) => (k === 'cash' ? sfx.playCash() : k === 'no' ? sfx.playBusted() : sfx.playPhone('tap')),
  text: (m, from) => phone.receive(from ?? 'bank', m),
  outdoors: () => started && !viewer.indoors && !jail.shut && !care.down && !driving.craft && wanted.stars === 0,
  spotted: (say) => {
    crime(2.2);
    showToast(say, 5200);
  },
  hud: () => updateHUD(),
  save: () => save(),
  doors: onRealMap ? world.shopSpots : null,
  solid: (x, y, z) => viewer.solid(x, y, z),
  ready: (o) => renderer.compileAsync(o, camera, scene),
  roomKeys: () => stay.keys().filter((k) => stay.has(k.id)).map((k) => ({ hotel: roomOf(k.id)!.hotel, until: untilText(k.until) })),
});
const untilText = (t: number): string => new Date(t).toLocaleString('en-US', { weekday: 'long', hour: 'numeric', minute: '2-digit' });
doorKeys.has = (id) => S.homes.includes(id);
/** A hotel room of his own (stay.ts). */
const stay = new Stay({
  state: () => S,
  cat: () => catHolder.position,
  place: (x, y, z, yaw) => {
    if (riding) exitRide();
    catHolder.position.set(x, y, z);
    catVelocity.set(0, 0, 0);
    catYaw = yaw;
    camYaw = yaw + Math.PI;
    landedAt(x, z);
  },
  load: (id) => world.streaming.loader.ensureIds([id]),
  loaded: (id) => world.streaming.loader.state(id) === 'loaded',
  lie: () => {
    if (riding) return; // (in it already)
    let bed: Rideable | null = null;
    let near = 2.4;
    for (const r of world.rideables) {
      if (!r.casual || r.pose !== 'lounge') continue;
      const d = r.boardPoint(tmpV).distanceTo(catHolder.position);
      if (d < near) [bed, near] = [r, d];
    }
    if (bed) takeSeat(bed);
  },
  fade: async (then) => {
    const veil = document.createElement('div');
    veil.className = 'stay-veil';
    document.body.append(veil);
    await new Promise((o) => setTimeout(o, 380));
    try {
      await then();
      await new Promise((o) => setTimeout(o, 60));
      await world.settle(400, 2000); // (what he will see from there goes up while the screen is dark)
      await new Promise((o) => setTimeout(o, 300));
    } finally {
      veil.classList.add('stay-veil--off');
      setTimeout(() => veil.remove(), 500);
    }
  },
  slept: () => {
    care.rested();
    const day = world.getNight() < 0.5;
    world.setTimePreset(day ? 'night' : 'day');
    updateMoodButton();
    wanted.clearAll();
    return day ? 'He slept till dark. The city is just getting up.' : 'He slept till the sun was in his face. It is noon somewhere.';
  },
  toast: (m, ms) => showToast(m, ms),
  sound: (k) => (k === 'cash' ? sfx.playCash() : k === 'no' ? sfx.playBusted() : sfx.playPhone('tap')),
  hud: () => updateHUD(),
  save: () => save(),
});
const casino = new CasinoController(sfx, {
  getCash: () => S.cash,
  setCash: (n) => {
    S.cash = n;
    updateHUD();
  },
  onOutcome: (msg) => showToast(msg),
  card: (house) => cardLine(house, S.played[house] ?? 0),
  recordResult: (game, net, vipTable, casinoName, stake) => {
    const before = S.played[casinoName] ?? 0;
    if (casinoName) S.played[casinoName] = before + stake;
    for (const comp of compsFor(casinoName, before, stake)) {
      S.cash += comp.cash;
      if (comp.room) S.rooms = addNights(S.rooms, comp.room, 1, Date.now());
      statsNote('feat', 'comp');
      degen.add(40, 'Comped');
      // (after what the table itself has to say)
      window.setTimeout(() => showToast(comp.say, 5200), 1600);
    }
    if (game === 'slots') emit('slots-spin', { casino: casinoName });
    if (net > 0) {
      emit('casino-win', { amount: net, vip: vipTable, game });
      if (game === 'blackjack') emit('blackjack-win', {});
      S.stats.casinoWon += net;
      S.stats.biggestWin = Math.max(S.stats.biggestWin, net);
      if (game === 'blackjack') S.stats.blackjackWins += 1;
      if (game === 'craps') S.stats.crapsWins += 1;
    } else if (net < 0) {
      S.stats.casinoLost += -net;
    }
    goals.check(S);
    save();
  },
  isVip: () => S.vip,
});

const WEARABLES = new Set(['trucker-hat', 'lei', 'cheap-shades', 'bandana']);
const COLLECTIBLES = new Set(['shot-glass', 'snow-globe', 'magnet', 'cards']);
function addCigs(count: number): void {
  S.cigStash += count;
  if (!S.isLit && S.cigStash > 0) {
    S.cigStash -= 1;
    S.isLit = true;
    S.cigBurn = 100;
  }
}
/** Put on (or take off) a wearable cosmetic; null if the id isn't one. */
function wearCosmetic(cid: CosmeticId): string | null {
  const def = cosmeticById(cid);
  if (!def) return null;
  const owned = S.cosmetics.owned.includes(cid);
  let equipped = S.cosmetics.equipped.filter((e) => e !== cid);
  if (!S.cosmetics.equipped.includes(cid)) {
    equipped = equipped.filter((e) => cosmeticById(e).slot !== def.slot);
    equipped.push(cid);
  }
  S.cosmetics = { owned: owned ? S.cosmetics.owned : [...S.cosmetics.owned, cid], equipped };
  wardrobe?.apply(equipped);
  goals.check(S);
  return equipped.includes(cid) ? `Wearing the ${def.name}. Swag ${swag()}.` : `Took off the ${def.name}.`;
}
/** Buy something: apply it, and if he would use it (a drink, chips, a shot, a lighter) he holds it up for a moment once the dialog is closed. */
function applyAbcItem(item: AbcItem): { ok: boolean; msg: string } {
  const res = applyAbcItemCore(item);
  if (res.ok) carryProps.queue(item);
  return res;
}
function applyAbcItemCore(item: AbcItem): { ok: boolean; msg: string } {
  // the LINQ Promenade shops, bars and counters (shopCatalogs.ts)
  if (item.fx)
    return applyShopFx(item, {
      buff,
      buzz: (sec) => {
        buzzTimer = Math.max(buzzTimer, sec);
      },
      addCigs,
      degen: (n, label) => degen.add(n, label),
      collect: (cid) => {
        S.collectibles.push(cid);
        return S.collectibles.length;
      },
      wear: (cid) => wearCosmetic(cid as CosmeticId),
      loseHeat: (n) => {
        const before = wanted.stars;
        wanted.lose(n);
        return before - wanted.stars;
      },
      refillJuice: () => {
        if (!S.hasVapeMod) return false;
        S.vapeJuice = 100;
        return true;
      },
      addCash: (n) => {
        S.cash += n;
      },
      // (the photo of the welcome sign was free, and he may have only one)
      pawn: () => {
        const i = S.collectibles.map((c) => c !== 'welcome-photo').lastIndexOf(true);
        if (i >= 0) S.collectibles.splice(i, 1);
        return i >= 0;
      },
    });
  const id = item.id;
  if (id === 'pack' || id === 'carton' || id === 'cigarillo') {
    addCigs(id === 'pack' ? 20 : id === 'carton' ? 200 : 5);
    if (id === 'carton') S.stats.cartonsBought += 1;
    S.deviceMode = 'cig';
    emit('abc-buy', { id });
    return { ok: true, msg: id === 'carton' ? 'A whole carton. Lou cradles it like a newborn. (+200)' : id === 'pack' ? 'Pack secured. (+20 smokes)' : 'Cigarillos. Fancy. (+5)' };
  }
  if (id === 'lighter') return { ok: true, msg: 'Lighter #7 acquired. Lou now has a lighter for every day of the week.' };
  if (id === 'mod') {
    if (S.hasVapeMod) return { ok: false, msg: 'Lou already has the Neon Mod. Grab pods instead.' };
    S.hasVapeMod = true;
    S.vapeJuice = 100;
    S.deviceMode = 'vape';
    emit('abc-buy', { id });
    return { ok: true, msg: 'Neon Sub-Ohm Mod! Hold [E] for huge clouds, [1–4] for tricks.' };
  }
  if (id.startsWith('pod:') || id === 'disposable') {
    if (!S.hasVapeMod && id !== 'disposable') return { ok: false, msg: 'Pods need the Neon Mod first ($35).' };
    S.hasVapeMod = true;
    S.vapeFlavor = id === 'disposable' ? 'Watermelon Ice' : (id.slice(4) as GameState['vapeFlavor']);
    S.vapeJuice = 100;
    S.deviceMode = 'vape';
    emit('abc-buy', { id });
    return { ok: true, msg: `${S.vapeFlavor} loaded. Juice 100%.` };
  }
  if (id === 'coil') {
    if (S.upgrades.includes('coil')) return { ok: false, msg: 'The Cloud Beast Coil is already installed.' };
    S.upgrades.push('coil');
    return { ok: true, msg: 'Cloud Beast Coil installed. Every rip is ~35% bigger. The fire marshal has been notified.' };
  }
  if (id === 'nuts') {
    buff.speed = Math.max(buff.speed, 1.2);
    buff.t = Math.max(buff.t, 90);
    buff.label = '🥜';
    return { ok: true, msg: 'Macadamia power. Sprint +20% for 90 s.' };
  }
  if (id === 'energy') {
    buff.speed = 1.3;
    buff.t = Math.max(buff.t, 60);
    buff.label = '⚡';
    return { ok: true, msg: 'ZOOMIES. +30% speed for 60 s.' };
  }
  if (id === 'musubi') {
    buff.tip = Math.max(buff.tip, 1.15);
    buff.t = Math.max(buff.t, 90);
    buff.label = '🍙';
    return { ok: true, msg: 'Spam musubi. Tourists find Lou 15% more charming for 90 s.' };
  }
  if (id === 'beer') {
    buzzTimer = 60;
    return { ok: true, msg: '24 oz of liquid courage. Tips +50% for 60 s.' };
  }
  if (id === 'cheetos') {
    degen.add(15, 'Orange Paws');
    return { ok: true, msg: 'Lou’s paws are now permanently orange. Worth it.' };
  }
  if (id === 'water') return { ok: true, msg: 'Lou stares at the water. The water stares back. He does not drink it.' };
  if (WEARABLES.has(id)) {
    const cid = id as CosmeticId;
    const owned = S.cosmetics.owned.includes(cid);
    let equipped = S.cosmetics.equipped.filter((e) => e !== cid);
    const def = cosmeticById(cid);
    if (!S.cosmetics.equipped.includes(cid)) {
      equipped = equipped.filter((e) => cosmeticById(e).slot !== def.slot);
      equipped.push(cid);
    }
    S.cosmetics = { owned: owned ? S.cosmetics.owned : [...S.cosmetics.owned, cid], equipped };
    wardrobe?.apply(equipped);
    goals.check(S);
    return { ok: true, msg: equipped.includes(cid) ? `Wearing the ${def.name}. Swag ${swag()}.` : `Took off the ${def.name}.` };
  }
  if (COLLECTIBLES.has(id)) {
    if (item.price === 0 && S.collectibles.includes(id)) return { ok: false, msg: 'Free, but one each. He already has his.' };
    S.collectibles.push(id);
    degen.add(10, 'Souvenir Hoarder');
    return { ok: true, msg: `${item.name} added to the collection (${S.collectibles.length} souvenirs).` };
  }
  if (id === 'charger') {
    degen.add(40, 'Peak Degen Purchase');
    return { ok: true, msg: 'Lou bought a phone charger. Lou does not own a phone.' };
  }
  return { ok: true, msg: `${item.name}: ${item.desc}` };
}
const abcShop = new AbcShopController(sfx, {
  getCash: () => money.purse(),
  setCash: (n, what) => {
    money.setPurse(n, what);
    updateHUD();
    save();
  },
  apply: (item) => {
    const r = applyAbcItem(item);
    updateHUD();
    return r;
  },
  owns: (id) => ((WEARABLES.has(id) || !!cosmeticById(id as CosmeticId)) && S.cosmetics.owned.includes(id as CosmeticId)) || (id === 'coil' && S.upgrades.includes('coil')) || (id === 'mod' && S.hasVapeMod),
  onOutcome: (msg) => showToast(msg),
});

const boutique = new BoutiqueController(sfx, {
  getCash: () => money.purse(),
  setCash: (n) => {
    money.setPurse(n, 'Boutique');
    updateHUD();
  },
  getOwned: () => S.cosmetics.owned,
  getEquipped: () => S.cosmetics.equipped,
  setOwnedEquipped: (owned, equipped) => {
    S.cosmetics = { owned, equipped };
    wardrobe?.apply(equipped);
    if (wanted.stars > 0) {
      wanted.lose(2);
      showToast('New look! Animal Control lost your description (-2 stars).');
    }
    goals.check(S);
    updateHUD();
    save();
  },
  onOutcome: (msg) => showToast(msg),
});

/** What Lou holds up for a moment after a purchase (carryProps.ts); played in the frame loop once nothing else owns his paws. */
const carryProps = new CarryProps(); // what Lou holds up for a moment after a purchase (not the run `carry` of startGame)
const restaurants = new RestaurantSystem(scene, crowd, world.restaurants, {
  getCash: () => money.purse(),
  spend: (n) => {
    money.setPurse(money.purse() - n, 'Restaurant');
    updateHUD();
  },
  toast: (msg, ms) => showToast(msg, ms),
  onAte: (place, item) => {
    const burger = !item.meal || !!item.meal.burger; // (fries, a shake or the free water are no burger)
    if (burger) S.stats.burgersEaten += 1;
    buff.tip = item.tipBoost;
    buff.speed = item.speedBoost;
    buff.t = item.minutes * 60;
    buff.label = place.kind === 'innout' ? '🍔' : '🟠';
    if (burger) emit('burger-eaten', { kind: place.kind });
    if (!burger) {
      buff.label = '🥤';
      degen.add(item.price ? 25 : 5, item.price ? 'In-N-Out, No Burger' : 'Free Water');
      showToast(item.tipBoost > 1 ? `Lou finished the ${item.name}. Tips ×${item.tipBoost}, sprint +${Math.round((item.speedBoost - 1) * 100)}% for ${item.minutes} min.` : `Lou finished the water. Sprint +${Math.round((item.speedBoost - 1) * 100)}% for ${item.minutes} min.`, 4000);
    } else if (place.kind === 'innout') {
      degen.add(100, 'Double-Double Down');
      sfx.playJackpot();
      showToast(`Lou demolished the ${item.name}. Burger buff: tips ×${item.tipBoost}, sprint +${Math.round((item.speedBoost - 1) * 100)}% for ${item.minutes} min.`, 4200);
    } else {
      degen.add(20, 'Whataburger… Done');
      showToast(`Lou ate the ${item.name}. It was… fine. Tips ×${item.tipBoost} for ${item.minutes} min.`, 4000);
    }
    goals.check(S);
    updateHUD();
    save();
  },
  onKicked: () => {
    S.stats.tablesLost += 1;
    degen.add(30, 'Booted From In-N-Out');
    sfx.playBusted();
    startRagdoll(new THREE.Vector3(Math.sin(catYaw + Math.PI) * 4, 4.5, Math.cos(catYaw + Math.PI) * 4));
  },
  onTableWon: () => {
    degen.add(75, 'Table Secured');
    emit('table-won', {});
  },
  sfxCash: () => sfx.playCash(),
  sfxBad: () => sfx.playBusted(),
});
world.streaming.attachRestaurants(restaurants); // a streamed district's restaurant opens and closes with it
await tailStep();
const bowling = new BowlingGame(sfx, {
  getCash: () => S.cash,
  addCash: (n) => {
    S.cash += n;
    updateHUD();
    save();
  },
  degen: (n, label) => degen.add(n, label),
  toast: (msg) => showToast(msg),
});
// Topgolf's game, fetched the first time somebody steps up to a bay
let golf: import('./golfRange').GolfRange | null = null;
async function openGolf(label: string): Promise<void> {
  const { GolfRange } = await import('./golfRange');
  golf ??= new GolfRange(sfx, {
    getCash: () => S.cash,
    addCash: (n) => {
      S.cash += n;
      updateHUD();
      save();
    },
    degen: (n, what) => degen.add(n, what),
    toast: (msg) => showToast(msg),
  });
  if (!anyDialogOpen()) golf.open(label);
}
const access = new AccessUi({ describe: () => describeNow() });
const anyDialogOpen = () => casino.isOpen() || money.isOpen() || abcShop.isOpen() || bowling.isOpen() || !!golf?.isOpen() || boutique.isOpen() || restaurants.isOpen() || legend.isOpen() || access.isOpen() || menuOpen() || phone.busy();

// ---------------------------------------------------------------- chaos: score + wanted level
const degen = new DegenScore(
  () => S.stats.degenPoints,
  (n) => {
    S.stats.degenPoints = n;
  },
  (rank) => {
    sfx.playJackpot();
    showToast(`New Degen rank: ${rank}!`, 3600);
  }
);
/** For the officers who run after him: walls, and bridges to run over. */
const onFoot = { solid: (x: number, y: number, z: number): boolean => viewer.solid(x, y, z), ground: (x: number, z: number, y: number): number => playerGround(x, z, y + 0.6)?.(x, z) ?? 0 };
const wanted = new WantedSystem(scene, crowd, STRIP.laneCenters, {
  onBusted: (by) => impound(by.kind),
  onEscaped: (stars) => {
    S.stats.wantedEscapes += 1;
    emit('wanted-escaped', { stars });
    degen.add(150 * stars, `Shook ${stars} star heat`);
    soundscape.chase.escaped();
    showToast(stars >= 3 ? 'Animal Control lost the trail. They are telling everyone it was a raccoon.' : 'Animal Control gave up. Lou is a free cat again.');
    goals.check(S);
    save();
  },
  onStarsChanged: (n) => {
    if (n && onRealMap) callSquad();
    soundscape.chase.stars(n);
    S.stats.maxStars = Math.max(S.stats.maxStars, n);
  },
}, () => world.trafficVehicles);
if (isRealMap(location.search)) void import('./realMap/boulevard').then((m) => (wanted.road = m.kerbLane));
/** Metro's cruisers (realMap/pursuit.ts): their code comes with his first star, or the first time he drives. */
let squadAsked = false;
function callSquad(): void {
  if (squadAsked) return;
  squadAsked = true;
  void import('./realMap/pursuit').then((m) => {
    wanted.squad = new m.Pursuit({
      scene, camera, cars: world.trafficVehicles,
      lou: () => {
        const p = catHolder.position;
        const car = driving.active ? driving.car! : null;
        const at = car ? car.mesh.position : p;
        const floor = playerGround(at.x, at.z, at.y + 0.7)?.(at.x, at.z) ?? 0;
        const v = car ? driving.velocity : catVelocity;
        return { x: at.x, y: floor, z: at.z, vx: v.x, vz: v.z, yaw: car ? driving.heading : catYaw, hl: car ? car.halfLen - 0.3 : 0.4, car: !!car || !!riding?.fly, up: at.y - floor, indoors: viewer.indoors };
      },
      solid: viewer.solid,
      officer: (x, z) => void crowd.spawnPursuer('cop', x, z),
      toast: showToast,
      caught: () => impound('cop'),
      ticket: (mph, limit) => {
        if (!money.ofCar(driving.car)) {
          showToast('The officer reads the plate twice. “This car was reported stolen. By a man with a cat allergy.” Drive!', 5200);
          return crime(2.2);
        }
        const fine = Math.min(money.purse(), fineFor(mph, limit));
        money.setPurse(money.purse() - fine, 'Speeding ticket');
        sfx.playCash();
        showToast(`“${mph} in a ${limit}. License?” Lou looks at him for a long time. The ticket is $${fine}, and nobody will believe this at the station.`, 6000);
        updateHUD();
        save();
      },
      flee: () => {
        crime(2.2);
        showToast('He did not pull over. Metro is after him now.', 3600);
      },
      night: () => world.getNight(),
      ready: (o) => renderer.compileAsync(o, camera, scene),
    });
  });
}
const intro = new IntroComic();
const missions = new MissionManager(
  scene,
  () => S,
  (m) => {
    S.cash += m.reward.cash;
    degen.add(m.reward.points, 'MISSION PASSED');
    sfx.playJackpot();
    showToast(`MISSION PASSED: ${m.title} — +$${m.reward.cash}`, 4200);
    updateHUD();
    goals.check(S);
    save();
  },
  (msg) => showToast(msg, 3600)
);
/** Fares for a cab he took: the true-size map's own game (its kerbs and places). */
const cab = onRealMap
  ? new CabFares({
      scene,
      camera,
      driving,
      toast: showToast,
      paid: (cash, streak) => {
        S.cash += cash;
        S.stats.cabFares += 1;
        S.stats.cabBest = Math.max(S.stats.cabBest, streak);
        sfx.playCash();
        updateHUD();
        goals.check(S);
        save();
      },
      points: (n, label) => degen.add(n, label),
      leaves: (x, z, toX, toZ, line) => void crowd.spawnBystander(x, z, toX, toZ, line),
    })
  : null;
/** The hotels' front doors on the Boulevard, once its lanes are here: people there order in too. */
let hotelDoors: readonly FareStop[] = [];
if (cab)
  void import('./realMap/boulevard').then((m) => {
    cab.onto(m.kerbLane);
    hotelDoors = fareStops(m.kerbLane);
  });
/** The hit of this frame on the car he drives (0: none): whatever is in the bag feels it too. */
let jolt = 0;
/** DoorCat: dinner for the whole valley, brought by a cat. True-size map only. */
const doorCat = onRealMap
  ? new Deliveries({
      scene,
      camera,
      stats: () => S.stats,
      lou: () => {
        if (!started || jail.shut || viewer.indoors || (riding && !riding.fly)) return null;
        const at = driving.active ? driving.car!.mesh.position : catHolder.position;
        return { at, car: driving.active || !!riding };
      },
      ground: (x, z, y) => playerGround(x, z, y)?.(x, z) ?? 0,
      hotels: () => hotelDoors,
      toast: (m, ms) => showToast(m, ms),
      sound: (k) => (k === 'eat' ? sfx.playMeow() : k === 'no' ? sfx.playBusted() : k === 'got' ? sfx.playCarDoor() : sfx.playPhone('text')),
      text: (m) => phone.receive('doorcat', m),
      paid: (cash) => {
        if (cash) {
          S.cash += cash;
          sfx.playCash();
        }
        updateHUD();
        goals.check(S);
        save();
      },
      points: (n, label) => degen.add(n, label),
      leaves: (x, z, toX, toZ, line) => void crowd.spawnBystander(x, z, toX, toZ, line),
      starts: () => cab?.rest(),
    })
  : null;
function missionCtx(): MissionCtx {
  return { state: S, catPos: catHolder.position, driving: driving.active, stars: wanted.stars, cigLit: S.deviceMode === 'cig' && S.isLit };
}
function emit(event: MissionEvent, data: Record<string, unknown> = {}): void {
  if (event === 'abc-buy') statsNote('ev', 'shop'); // the stats count it (src/stats.ts); the cosmetics bought come from the save's own counts
  missions.emit(event, data, missionCtx());
}

function crime(amount: number): void {
  const before = wanted.stars;
  wanted.crime(amount);
  if (wanted.stars > before && before === 0) showToast('Clark County Animal Control has been called. Run, Lou!');
  else if (wanted.stars > before && wanted.stars === 4) showToast('Metro Police joined the chase!');
  else if (wanted.stars > before && wanted.stars === 5) showToast('They sent a HELICOPTER. For a cat.');
}
function impound(kind: 'ac' | 'cop'): void {
  if (onRealMap && (rideSkip.busy || care.down)) return; // (out cold, or in the dark between two places: they catch him when he is there)
  if (jail.phase === 'held') return wanted.clearAll(); // (nobody is arrested in a cell)
  const lawyer = hasPerk(S, 'good-lawyer') ? 0.5 : 1; // a Legend perk: half the bail, half the smokes
  const bail = bailFor(S.cash, lawyer < 1);
  const lost = Math.min(S.cigStash, Math.ceil(8 * lawyer));
  S.cigStash -= lost;
  wanted.clearAll();
  if (onRealMap) return takeToStation(kind, bail, lost);
  S.cash -= bail;
  if (riding) exitRide();
  if (driving.active) exitCar();
  endRagdoll();
  catHolder.position.copy(world.resetPoint);
  landedAt(catHolder.position.x, catHolder.position.z);
  catVelocity.set(0, 0, 0);
  sfx.playBusted();
  showToast(
    kind === 'cop'
      ? `BUSTED by Metro. Lou spent the night at the Clark County Animal Shelter. Bail: $${bail}, ${lost} smokes confiscated.`
      : `Caught in the catch-pole! Animal Control impounded Lou. A volunteer paid $${bail} bail and kept ${lost} of your smokes.`,
    5200
  );
  updateHUD();
  save();
}

/** People and loose things in the way of what Lou drives or flies: `at` is its middle, `reach` how far to the side it takes them. */
function runInto(at: THREE.Vector3, velocity: THREE.Vector3, speed: number, reach: number): void {
  if (speed > 4) {
    for (const npc of crowd.allPeople()) {
      if (npc.knock) continue;
      const dx = npc.mesh.position.x - at.x;
      const dz = npc.mesh.position.z - at.z;
      if (dx * dx + dz * dz > reach * reach || Math.abs(npc.mesh.position.y - at.y) > 1.5) continue;
      crowd.knockdown(npc, velocity.x + dx, velocity.z + dz, Math.min(9, speed * 0.5));
      S.stats.knockdowns += 1;
      degen.add(75, 'Pedestrian Bowling');
      crime(0.8);
      sfx.playBusted();
    }
  }
  for (const k of props.hit(at, velocity, reach - 0.09, 3)) {
    S.stats.propsSmashed += 1;
    degen.add(k === 'newsrack' ? 30 : 15, k === 'trash' ? 'Trash Day' : k === 'cone' ? 'Cone Zone' : 'Street Sweeper');
  }
}

/** A frame at the controls of a helicopter or a plane (src/realMap/flying.ts): the keys and the controller to it, and what came of them. False when that was the end of it: he is out. */
/** What he does with the car just now: the Roadster's gas and wing go by it (world/roadsterFx.ts). */
const carKeys = { throttle: 0, steer: 0, lift: 0 };
const roadsterFx = new RoadsterFx();
/** He flew the Roadster into something at more than a hundred miles an hour. */
function wreckRoadster(): void {
  const { x, y, z } = driving.car!.mesh.position;
  trouble.down('car', x, y, z, driving.velocity.x, driving.velocity.z, driving.car!.color ?? 0xe8eaec);
  const own = driving.car!;
  driving.scrap();
  money.wrecked(own);
  sfx.playCrash();
  sfx.stopEngine();
  btnBus.innerHTML = 'Ride <kbd>G</kbd>';
  degen.add(500, 'Unscheduled Landing');
  viewer.noises.push({ x, z, kind: 'crash' });
  crime(1);
  sky.space?.aloft();
  catHolder.position.set(x, y + 0.6, z);
  startRagdoll(new THREE.Vector3((Math.random() - 0.5) * 6, 7, (Math.random() - 0.5) * 6));
  care.hurt(1, '', 'That was one of his nine lives, and all of the Roadster.');
}

function flyOn(craft: NonNullable<Rideable['fly']>, dt: number): boolean {
  const live = started && !anyDialogOpen();
  const held = (a: string, b: string): number => (live && (keys.has(a) || keys.has(b)) ? 1 : 0);
  const one = (v: number): number => THREE.MathUtils.clamp(v, -1, 1);
  jumpQueued = false;
  const r = craft.step(
    {
      ahead: one(held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown') - stick.y),
      turn: one(held('KeyA', 'ArrowLeft') - held('KeyD', 'ArrowRight') - stick.x - padDrive.steer),
      lift: one(held('Space', 'Space') - held('ShiftLeft', 'ShiftRight') + padDrive.gas - padDrive.brake),
    },
    dt
  );
  if (r.low) runInto(r.low.at, r.low.velocity, r.low.velocity.length(), r.low.reach);
  if (r.impact > 2 || r.landed > 5) {
    sfx.playCrash();
    if (!reduceMotion()) camShake = Math.max(camShake, Math.min(0.5, Math.max(r.impact * 0.03, r.landed * 0.03)));
  }
  if (!r.crashed) return true;
  degen.add(500, 'Unscheduled Landing');
  viewer.noises.push({ x: catHolder.position.x, z: catHolder.position.z, kind: 'crash' });
  crime(1);
  exitRide('');
  care.hurt(1, '', 'That was one of his nine lives.');
  startRagdoll(new THREE.Vector3((Math.random() - 0.5) * 6, 7, (Math.random() - 0.5) * 6));
  return false;
}

// Hurt too badly on the real-size map (src/vetCare.ts): it goes dark, and he comes to at the vet's.
const care = new VetCare({
  state: () => S,
  purse: () => money.purse(),
  setPurse: (n, what) => money.setPurse(n, what),
  mark: (by) => reported(S.bank, by),
  toast: (m, ms) => showToast(m, ms),
  skip: (to) => rideSkip.start(to),
  room: () => world.streaming?.loader.state(VET_ID),
  fetch: (x, z) => {
    if (riding) exitRide('');
    if (driving.active) exitCar();
    endRagdoll();
    putLou(x, z);
    landedAt(x, z);
  },
  put: (x, z, yaw) => {
    putLou(x, z);
    catYaw = yaw;
    camYaw = yaw + Math.PI;
  },
  lieDown: () => startFlop(),
  cone: (on) => wardrobe?.cone(on),
  clearWanted: () => wanted.clearAll(),
  cash: () => sfx.playCash(),
  changed: () => {
    updateHUD();
    save();
  },
});

care.reset();

// Car washes and body shops of the valley (src/carCareGame.ts has the rules, src/metro/carCare.ts builds them).
const CAR_PAINTS = [0xe8eaed, 0x16171b, 0x7b828c, 0xa8242c, 0x244e86, 0x3b6e52, 0xd8a828] as const;
const PAINTED = new Set(['sedan', 'suv', 'sport', 'van', 'pickup', 'moto', 'cobra', 'gt40', 'gt500', 'roadster']);
let careWay: typeof import('./realMap/careWay') | null = null;
let dentedCar: TrafficCar | null = null;
let hotFor = 0;
function careCar(): CareCar | null {
  const car = driving.active ? driving.car : null;
  if (!car) return null;
  const own = money.ofCar(car);
  const damage = car.dmg ?? 0;
  return { damage, speed: Math.abs(driving.speed), fits: !!car.kind && car.color !== undefined && car.halfLen < 3.5 && !car.burnt && damage < 0.8 && !driving.craft, paints: PAINTED.has(car.kind ?? ''), electric: car.kind === 'roadster', ...(car.far && !own ? { hot: car.kind } : {}), ...(own ? { price: money.fixPrice(own) } : {}) };
}
const carCare = new CarCare({
  purse: () => money.purse(),
  pay: (n, what) => {
    money.setPurse(money.purse() - n, what);
    sfx.playCash();
    updateHUD();
    save();
  },
  toast: (m, ms) => showToast(m, ms),
  stars: () => wanted.stars,
  coolOff: (n) => wanted.lose(n),
  seen: () => wanted.watched,
  dark: () => world.getDaylightLabel() === 'Neon Night',
  sell: (n) => {
    const car = driving.car!;
    exitCar();
    driving.forget(car);
    releaseFarCar(car);
    money.setPurse(money.purse() + n, 'Sold a car');
    degen.add(120, 'No Papers');
    sfx.playCash();
    showToast(`$${n.toLocaleString('en-US')}, counted twice. By morning it is in nine boxes on its way to nine places.`, 5200);
    updateHUD();
    save();
  },
  renew: (paint) => {
    const car = driving.car!;
    const own = money.ofCar(car);
    const list: readonly number[] = (own && money.paintsOf(own)) || CAR_PAINTS;
    renewCar(car, paint ? nextPaint(list, car.color!) : undefined);
    if (own) Object.assign(own, { damage: 0, color: car.color });
    save();
  },
  washed: () => degen.add(60, 'Squeaky Clean'),
  tank: () => driving.premium,
  fill: (s) => driving.fill(s),
  brushed: (dx, dz) => {
    startRagdoll(new THREE.Vector3(dx * 7, 5, dz * 7));
    if (S.isLit) S.isLit = false;
    showToast('Shampooed, brushed and furious. A wet cat gets better tips for a while.', 4600);
    updateHUD();
  },
});
/** Once a frame. */
function stepCarCare(dt: number): void {
  const p = catHolder.position;
  carCare.step(dt, p, riding || p.y > 3 ? null : careCar());
  const car = driving.active ? driving.car : null;
  // half a minute in a car that is not his, after dark: somebody has seen it
  if (careWay && car?.far && hotFor < 30 && PAINTED.has(car.kind ?? '') && world.getDaylightLabel() === 'Neon Night' && (hotFor += dt) >= 30) showToast(`Unknown number: “Nice car. Not yours. I buy at night, no papers. ${careWay.wayToShop(p.x, p.z, true)}.”`, 7000);
  if (!car || car === dentedCar || (car.dmg ?? 0) < 0.35 || !PAINTED.has(car.kind ?? '')) return;
  dentedCar = car;
  if (careWay) showToast(`That is a lot of dents. A body shop takes them out: ${careWay.wayToShop(p.x, p.z)}.`, 5200);
}
if (isRealMap(location.search)) void import('./realMap/careWay').then((m) => (careWay = m));

// Caught on the real-size map (src/realMap/arrest.ts): it goes dark as when a ride is skipped, and he comes to in the cell of the Metro station.
const CELL = { name: 'the Metro station', ...((([x, z]) => ({ x, z }))(inWorld(LANDING.x, LANDING.z))), room: STATION_ID };
const CELL_OUT = inWorld(PAVEMENT.x, PAVEMENT.z);
let arrestText = '';
function takeToStation(kind: 'ac' | 'cop', bail: number, lost: number): void {
  S.stats.busted += 1;
  const smokes = lost ? ` They kept ${lost} of his smokes.` : '';
  arrestText = kind === 'cop' ? `BUSTED by Metro.${smokes}` : `Caught in the catch-pole! Animal Control handed Lou to Metro.${smokes}`;
  jail.take(bail);
  sfx.playBusted();
  rideSkip.start(CELL);
  updateHUD();
  save();
}
const arrestSkip: Parameters<typeof rideSkip.update>[1] = {
  still: () => true,
  leave: (to) => {
    if (riding) exitRide('');
    if (driving.active) exitCar();
    endRagdoll();
    putLou(to.x, to.z);
    landedAt(to.x, to.z);
  },
  ready: (to) => world.streaming.loader.state(STATION_ID) === 'failed' || skipReady(to),
  land: (to) => {
    if (world.streaming.loader.state(STATION_ID) === 'loaded') {
      putLou(to.x, to.z);
      catYaw = LANDING.yaw;
      camYaw = LANDING.yaw + Math.PI;
      return jail.lock();
    }
    // the station did not come: let out before its door with the bail paid, so nobody is left in the dark
    S.cash -= Math.min(S.cash, jail.bail);
    jail.end();
    putLou(CELL_OUT[0], CELL_OUT[1]);
    catYaw = PAVEMENT.yaw;
    showToast(`${arrestText} Bail was $${jail.bail}, and he is out.`, 5200);
    updateHUD();
    save();
  },
};
/** [F] in the cell: the bail, if he has it. */
function payBail(): void {
  const paid = jail.pay(S.cash);
  if (paid === null) return showToast('Officer: “No money, no bail. Sit down, cat.”', 3200);
  S.cash -= paid;
  sfx.playCash();
  showToast(`Paid $${paid} bail. The door slides open. Officer: “Stay out of trouble. You will not, but say it.”`, 4600);
  updateHUD();
  save();
}
function stepArrest(dt: number): void {
  if (!onRealMap) return;
  if (started && !anyDialogOpen()) care.step(dt, catHolder.position);
  if (started && !anyDialogOpen()) stepCarCare(dt);
  Object.assign(jail.record, { busts: S.stats.busted, stars: wanted.stars });
  const how = jail.update(dt, catHolder.position, riding ? NOWHERE : moveDir);
  // (a moment after the light is back: the line that names a new place comes first, and would take this one away)
  if (arrestText && jail.phase === 'held' && jail.left < SERVE_S - 1.3) {
    showToast(`${arrestText} The bars are four inches apart. Lou is not.`, 6500);
    arrestText = '';
  }
  if (how === 'served') showToast('Time served. The door slides open and nobody says goodbye.', 4200);
  if (how === 'squeezed') {
    catHolder.position.x = STATION_AT[0] + SQUEEZED.x;
    crime(Math.max(0, SQUEEZE_STARS + 0.05 - wanted.heat));
    sfx.playBusted();
    showToast('He pours himself out between the bars. Officer: “HEY! The cat is out! THE CAT IS OUT!”', 5200);
  }
  if (how) save();
}
const NOWHERE = { x: 0, z: 0 };

function startRagdoll(launch?: THREE.Vector3): void {
  if (riding) return;
  rag.active = true;
  rag.kind = 'hit';
  rag.t = 0;
  if (launch) catVelocity.copy(launch);
  rag.spin.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 14);
  isGrounded = false;
}
/** The Z key: a dramatic flop. No launch and no spin: the Flop clip is the whole thing (a hop, a roll onto his side, a thud, then he breathes and swishes his tail). */
function startFlop(): void {
  if (riding) return;
  rag.active = true;
  rag.kind = 'flop';
  rag.t = 0;
  rag.thud = 0.4; // the clip lands on its side about here: a soft thump
  rag.spin.set(0, 0, 0);
  catVelocity.x *= 0.3;
  catVelocity.z *= 0.3;
}
function endRagdoll(): void {
  if (!rag.active) return;
  rag.active = false;
  rag.kind = 'hit';
  rag.thud = 0;
  if (catModel) {
    catModel.rotation.set(0, 0, 0);
    // a hit or a flop can lift his body 0.12 m while he lies there: every way out of it puts that back, not only the one that waits for him to stop
    // (getting up early left him 0.12 m high for good: on foot unnoticed, in a car with his head through the roof)
    catModel.position.y = 0;
  }
}

/**
 * A key that cannot do its thing in the state Lou is in says so in one line, so no key is a silent no-op (the key-by-state table is
 * in the notes: pounce, dance and flop were the ones that did nothing at all while riding, driving, mid-flop or at a table).
 */
function notNow(what: string): void {
  showToast(
    driving.active ? `Can't ${what} in a car. [G] to bail out.`
    : restaurants.cat.state === 'eating' ? `Can't ${what} mid-meal. [G] to get up.`
    : riding?.casual ? `Can't ${what} while sitting. [G] to get up.`
    : riding ? `Can't ${what} while riding. [G] to hop off.`
    : rag.active ? `Lou is mid-flop. Give him a second to get up.`
    : `Can't ${what} in the air.`
  );
}

function triggerPounce(): void {
  if (driving.active || riding || rag.active || !isGrounded) return notNow('pounce');
  pounceTimer = 0.6;
  catVelocity.x = Math.sin(catYaw) * 10.5;
  catVelocity.z = Math.cos(catYaw) * 10.5;
  catVelocity.y = 4.4;
  isGrounded = false;
  // the physics launches him now, so the clip starts at its leap (past the crouch and butt wiggle)
  motion.play(actions.Pounce ?? actions.Steal, 0.6, actions.Pounce ? 0.34 : 0);
  sfx.playMeow();
}

/** What a place that keeps its own score (the stadium's touchdown) has for him: the money, the points, the crowd's noise, the words. */
function payWins(): void {
  for (const w of viewer.wins.splice(0)) {
    if (w.degen) degen.add(...w.degen);
    if (w.cheer) soundscape.crowd.react(w.cheer);
    if (w.cash) {
      S.cash += w.cash;
      sfx.playJackpot();
      updateHUD();
      save();
    }
    showToast(w.text);
  }
}

/** The sidewalk crowd (streetCrowd.ts) bowled over someone this frame: score it, play the sound, maybe a dropped note. */
/** What there is to film just now (builder.ts viewer.spectacle), the grandest thing first; and what being filmed is worth. */
let filmedNow = 0, viralAt = -Infinity;
/** Seconds between two such moments: a crowd that keeps its phones up is one of them, not a combo without end. */
const VIRAL_GAP_S = 25;
function setSpectacle(): void {
  const s = viewer.spectacle;
  const { x, y, z } = catHolder.position;
  const at = (px: number, pz: number, r: number, share: number): void => void Object.assign(s, { x: px, z: pz, r, share });
  s.r = 0;
  if (s.caught) {
    S.stats.filmed += s.caught;
    // (at midnight on New Year's Eve it is the sky they film, not him)
    if (!(party?.toward && party.left < 0)) filmedNow += s.caught;
    if (filmedNow >= 8 && performance.now() / 1000 - viralAt > VIRAL_GAP_S) {
      filmedNow = 0;
      viralAt = performance.now() / 1000;
      degen.add(60, 'Going Viral');
    }
    s.caught = 0;
  }
  if (!started || viewer.indoors) return;
  const up = (driving.active && driving.craft) || (riding?.fly && y > 4);
  if (up && y < 90) return at(x, z, 55, 0.55);
  if (party?.toward && party.left < 0) return at(x + party.toward.x * 250, z + party.toward.z * 250, 310, 0.4);
  const fire = crashes?.blaze.fires.find((f) => (f.x - x) ** 2 + (f.z - z) ** 2 < 80 * 80);
  if (fire) return at(fire.x, fire.z, 34, 0.5);
  if (wanted.stars >= 2) return at(x, z, 32, 0.3);
  if (danceCooldown > 1) return at(x, z, 13, 0.5);
}
function scoreStreetKnocks(): void {
  for (const k of viewer.knocks.splice(0)) {
    S.stats.knockdowns += 1;
    emit('knockdown', {});
    sfx.playBusted();
    if (k.by === 'car') {
      degen.add(75, 'Pedestrian Bowling');
      crime(0.8);
    } else {
      degen.add(50, 'Tourist Bowling');
      crime(0.45);
      if (Math.random() < 0.4) {
        const drop = 5 + Math.floor(Math.random() * 4) * 5;
        S.cash += drop;
        sfx.playCash();
        showToast(`They dropped $${drop}. Finders keepers.`);
      }
    }
  }
}

/** While pouncing (or ragdolling at speed) bowl over anyone in the way. */
function pounceHits(): void {
  const p = catHolder.position;
  for (const npc of crowd.allPeople()) {
    if (npc.knock) continue;
    const dx = npc.mesh.position.x - p.x;
    const dz = npc.mesh.position.z - p.z;
    if (dx * dx + dz * dz > 1.5 || p.y > 1.6) continue;
    crowd.knockdown(npc, dx, dz, 5.5);
    S.stats.knockdowns += 1;
    emit('knockdown', {});
    sfx.playBusted();
    if ('casinoName' in npc) {
      degen.add(120, 'Security Takedown');
      crime(0.9);
      crowd.say(npc, 'OOF! Assault by feline!', 2.2);
    } else if ('kind' in npc && (npc.kind === 'ac' || npc.kind === 'cop')) {
      degen.add(200, npc.kind === 'ac' ? 'Catch-Pole Denied' : 'Cop Bowling');
      crime(1.0);
    } else {
      degen.add(50, 'Tourist Bowling');
      crime(0.45);
      const lines = ['MY YARD DRINK!', 'Was that a CAT?!', 'I am calling Animal Control!', 'Ow! Vegas is wild...', 'He took my dignity!'];
      crowd.say(npc, lines[Math.floor(Math.random() * lines.length)], 2.6);
      if (Math.random() < 0.4) {
        const drop = 5 + Math.floor(Math.random() * 4) * 5;
        S.cash += drop;
        sfx.playCash();
        showToast(`They dropped $${drop}. Finders keepers.`);
      }
    }
  }
}

// ---------------------------------------------------------------- cat model
// Lou's clips, blends, gait, lean, jumps and idle life live in catMotion.ts.
const motion = new CatMotion();
const actions = motion.actions;
let cigTipObj: THREE.Object3D | null = null;
let vapeTipObj: THREE.Object3D | null = null;
let cigEmberMat: THREE.MeshStandardMaterial | null = null;
// A small, soft glow: enough to light the smoke and the pavement under his chin, not to dye Lou orange.
const emberLight = new THREE.PointLight(...EMBER_LIGHT); // the early compile (warmEarly) stands one of these in before it exists: tier.ts EMBER_LIGHTS counts it
scene.add(emberLight);

function playOneShot(act: THREE.AnimationAction | null, lockSeconds: number): void {
  motion.play(act, lockSeconds);
}

function getTipWorld(preferVape: boolean, out = new THREE.Vector3()): THREE.Vector3 {
  const obj = preferVape ? vapeTipObj : cigTipObj;
  if (obj) return obj.getWorldPosition(out);
  return out.set(0.08, 0.48, 0.44).applyAxisAngle(THREE.Object3D.DEFAULT_UP, catYaw).add(catHolder.position);
}

// Lou's model is Draco-compressed with WebP textures. loading.ts started downloading it (content-hashed URL,
// a lighter one on phones) before the Strip was built.
let catLook: CatLook | null = null;
loadLou().then(
  async (gltf) => {
    const model = gltf.scene;
    model.scale.setScalar(1.35);
    model.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.renderOrder = ABOVE_POOLS; // Lou stands over the lamp glow, not under it (drawOrder.ts)
        const m = mesh.material as THREE.MeshStandardMaterial;
        if (m?.name === 'CigEmber') cigEmberMat = m;
        if (mesh.name.startsWith('Cig')) cigMeshes.push(mesh);
        if (mesh.name.startsWith('Vape')) vapeMeshes.push(mesh);
      }
      if (child.name === 'CigTip') cigTipObj = child;
      if (child.name === 'VapeTip') vapeTipObj = child;
    });
    catHolder.add(model);
    catModel = model;
    // shell fur, matte coat, wet eyes with light-following pupils, blinks/twitches/glances
    catLook = new CatLook(model);
    restaurants.burger.position.set(0, 0.5, 0.76); // in front of his muzzle, low: his face stays in view from the side and from behind
    catHolder.add(restaurants.burger);
    carryProps.root.position.set(0, 0.6, 0.72); // the same spot as his burger, a little higher: the thing he holds up for a moment after a purchase
    catHolder.add(carryProps.root);
    wardrobe = new CatWardrobe(model);
    wardrobe.apply(S.cosmetics.equipped);
    motion.attach(model, gltf.animations);
    updateHUD();
    if (loaderCore) performance.mark('lou-ready'); // his model is in, in his first pose, his body and input live
    // Lou's shaders compile in the background too, and the Strip's must be done: no stall on the first frames.
    await warmLou(renderer, model, camera, drawTarget(), scene);
    if (loaderCore) performance.mark('programs-compiled'); // the Strip's, Lou's and the core's programs are linked (the core was built before the early compile)
    startLoop();
    await firstFrameDrawn(); // the Strip's first frame (about a second of uploads) is drawn behind the title card, not right after "Ready"
    loadingDone();
    titleLoading.textContent = 'Ready. Tip: tourists pay more when your Swag is up.';
    btnNewGame.disabled = false;
    btnContinue.disabled = false;
    // The first [G] of a run hitched (shader programs of a stolen car's lights and cabin linked on the spot, the carve's bounds computed): do
    // that now, in small pieces behind the title card. Desktop only.
    if (!touchUi && import.meta.env.MODE !== 'check') {
      setTimeout(() => {
        void warmCarEnter({
          renderer,
          scene,
          camera,
          target: drawTarget(),
          from: saved ? { x: S.position[0], z: S.position[2] } : world.spawn,
          cars: () => [
            ...world.trafficVehicles.flatMap((c) => (c.kind && c.color !== undefined && !c.rig ? [{ kind: c.kind, color: c.color, x: c.mesh.position.x, z: c.mesh.position.z }] : [])),
            ...farCars.filter((f) => !f.taken && !f.hidden && f.src.live).map((f) => ({ kind: f.kind, color: f.color, x: f.x, z: f.z })),
          ],
          lights: () => driveLights.warmMeshes(),
        });
      }, 150);
    }
  },
  (err) => {
    console.error('Failed to load tabby_cat.glb:', err);
    loadingFailed();
    stripWarm.then(startLoop);
    titleLoading.textContent = 'Could not load the cat model.';
    showFatal('model', err instanceof Error ? err.message : String(err));
  }
);

// ---------------------------------------------------------------- title screen
if (saved) {
  btnContinue.hidden = false;
  const zone = world.getZoneName(S.position[0], S.position[2]);
  titleSaveInfo.hidden = false;
  titleSaveInfo.textContent = `Saved hustle: $${S.cash.toLocaleString()} • ${S.cigStash} smokes • ${S.goalsDone.length} goals • ${justMoved() ? 'ready for the real-size Strip' : `last seen at ${zone}`}`;
}
btnNewGame.disabled = true;
btnContinue.disabled = true;

/** `carry`: a new run after a finished one: the Strip starts over, his perks and legacy stay (src/legend.ts). */
function startGame(fresh: boolean, carry?: { perks: string[]; legacy: number }): void {
  if (fresh) {
    missions.abandon();
    localSaveBackend.clear();
    S = defaultState();
    if (carry) {
      S.perks = carry.perks;
      S.legacy = carry.legacy;
    }
    care.reset();
    catHolder.position.copy(world.spawn);
    // the camera is there at once: it glided in from the old map's start, up to two miles off, and a slow first second was a picture without Lou
    if (onRealMap) camTarget.set(world.spawn.x, world.spawn.y + 0.75, world.spawn.z);
    landedAt(catHolder.position.x, catHolder.position.z);
    catYaw = world.spawnYaw;
    // behind him when `?map=real` starts him facing a landmark; 0 as before for every other start
    camYaw = isRealMap(location.search) ? world.spawnYaw - Math.PI : 0;
    world.setTimePreset('night');
    S.timePreset = 'night';
    S.position = [world.spawn.x, world.spawn.y, world.spawn.z];
    S.yaw = world.spawnYaw;
    wardrobe?.apply([]);
    goals.render(S);
    phone.reset();
  }
  missions.refreshMarkers();
  started = true;
  window.setTimeout(sayParty, 6000);
  titleScreen.hidden = true;
  sfx.playBusBell();
  updateHUD();
  updateMoodButton();
  showToast(
    carry
      ? `Run ${carry.legacy + 1}: a fresh Strip. Your perks came along, and goals pay +${Math.round((legacyMult(S) - 1) * 100)}%.`
      : fresh
        ? 'Welcome to the Strip! Beg [B], steal [Q], smoke [E], ride [G], gamble & shop [F].'
        : justMoved()
          ? 'Welcome to the real-size Strip! Your cash, smokes, swag and goals came along.'
          : 'Back on the Strip. The hustle never sleeps.',
    4200
  );
  if (!fresh) missions.restore(S.mission); // a mission he was in the middle of
  degen.render();
  save();
}
btnNewGame.addEventListener('click', async () => {
  titleScreen.hidden = true;
  await intro.play();
  startGame(true);
});
btnContinue.addEventListener('click', () => startGame(false));
btnResetSave.addEventListener('click', () => {
  if (!window.confirm('Start over? This erases your saved cash, smokes, swag and goals.')) return;
  startGame(true);
  $('controls-popover').hidePopover();
});

// ---------------------------------------------------------------- actions
function toggleDevice(): void {
  if (S.deviceMode === 'cig') {
    if (!S.hasVapeMod) return showToast('Buy a Neon Vape Mod at ABC Stores first!');
    S.deviceMode = 'vape';
    showToast(`Switched to Neon Vape (${S.vapeFlavor})`);
  } else {
    S.deviceMode = 'cig';
    showToast('Switched to cigarettes');
  }
  updateHUD();
}

const TRICKS: Record<VapeTrick, { name: string; points: number }> = {
  orings: { name: 'O-Ring Barrage', points: 50 },
  french: { name: 'French Inhale', points: 60 },
  ghost: { name: 'The Ghost', points: 80 },
  tornado: { name: 'Vape Tornado', points: 110 },
};

const TRICK_ORDER: VapeTrick[] = ['orings', 'french', 'ghost', 'tornado'];
const TRICK_SHORT: Record<VapeTrick, string> = { orings: 'O-Ring', french: 'French', ghost: 'Ghost', tornado: 'Tornado' };
/** The trick the touch / controller button does next: each one goes through the four in turn. */
let nextTrick = 0;

/** True when the trick went off (the touch button only moves on to the next one then). */
function vapeTrick(trick: VapeTrick): boolean {
  if (S.deviceMode !== 'vape') {
    showToast(S.hasVapeMod ? 'Tricks are for the vape: switch with [V].' : 'Tricks need the Neon Vape Mod. ABC Stores sells it.');
    return false;
  }
  if (trickCooldown > 0) return false;
  if (S.vapeJuice < 4) {
    showToast('Not enough juice for tricks. Pods at ABC Stores.');
    return false;
  }
  nextTrick = (TRICK_ORDER.indexOf(trick) + 1) % TRICK_ORDER.length;
  S.vapeJuice -= 4;
  trickCooldown = 1.4;
  S.stats.vapeTricks += 1;
  emit('vape-trick', { trick });
  sfx.playVapeRip();
  playOneShot(actions.VapeRip ?? actions.Puff, 1.1);
  const mouth = getTipWorld(true);
  const forward = new THREE.Vector3(Math.sin(catYaw), 0.1, Math.cos(catYaw)).normalize();
  smokeSystem.spawnTrick(trick, mouth, forward, S.vapeFlavor);
  degen.add(TRICKS[trick].points, TRICKS[trick].name);
  const reaction = crowd.reactToCloud(catHolder.position, tipMultiplier(false) * 1.5);
  soundscape.crowd.react(reaction.cheers, reaction.coughs);
  if (reaction.tips > 0) {
    S.cash += reaction.tips;
    S.stats.tipsEarned += reaction.tips;
    S.stats.cloudsCheered += reaction.cheers;
    sfx.playCash();
  }
  showToast(`${TRICKS[trick].name}!${reaction.tips ? ` The crowd tipped $${reaction.tips}.` : ''}`);
  goals.check(S);
  updateHUD();
  return true;
}

/** Vape: hold E to charge a bigger rip; release to exhale. Too long = dry hit. */
function releaseVapeCharge(): void {
  if (vapeChargeStart < 0) return;
  const held = elapsed - vapeChargeStart;
  vapeChargeStart = -1;
  if (held > 3.2) {
    S.vapeJuice = Math.max(0, S.vapeJuice - 3);
    sfx.playMeow();
    window.setTimeout(() => sfx.playMeow(), 220);
    degen.add(5, 'Dry Hit');
    showToast('DRY HIT. *cough cough hack* Lou sees colors.');
    playOneShot(actions.Beg ?? actions.Puff, 1);
    return;
  }
  triggerSmokeOrVape(THREE.MathUtils.clamp(held / 1.1, 0.35, 2.4));
}

function triggerSmokeOrVape(power = 1): void {
  if (S.deviceMode === 'vape') {
    if (S.vapeJuice <= 0) {
      sfx.playMeow();
      return showToast('Pod empty! Flavor pods at ABC Stores (Miracle Mile) [F].');
    }
    S.vapeJuice = Math.max(0, S.vapeJuice - (4 + power * 3));
    S.stats.vapeRips += 1;
    puffTimer = 1.4 + power * 0.4;
    idleAutoPuffTimer = 7 + Math.random() * 4;
    sfx.playVapeRip();
    playOneShot(actions.VapeRip ?? actions.Puff, 1.3);
    const tip = getTipWorld(true);
    const forward = new THREE.Vector3(Math.sin(catYaw), 0.16, Math.cos(catYaw)).normalize();
    if (S.upgrades.includes('coil')) power *= 1.35;
    if (hasPerk(S, 'cloud-whale')) power *= 1.25;
    smokeSystem.spawnVapeCloud(tip, forward, S.vapeFlavor, catVelocity, power);
    // Thick clouds are a smoke screen: Animal Control loses sight of Lou inside
    wanted.addCloud(catHolder.position.x + forward.x * 1.2, catHolder.position.z + forward.z * 1.2, 1.4 + power * 1.7, 3 + power * 2.5);
    if (power > 1.6) {
      S.stats.bigClouds += 1;
      degen.add(Math.round(40 * power), 'Cloud Chaser');
    }
    const reaction = crowd.reactToCloud(catHolder.position, tipMultiplier(false) * (0.7 + power * 0.4));
    soundscape.crowd.react(reaction.cheers, reaction.coughs);
    if (reaction.tips > 0) {
      S.cash += reaction.tips;
      S.stats.tipsEarned += reaction.tips;
      S.stats.cloudsCheered += reaction.cheers;
      sfx.playCash();
      showToast(`Cloud chasers! ${reaction.cheers} tourist${reaction.cheers > 1 ? 's' : ''} tipped $${reaction.tips}`);
      goals.check(S);
    }
    updateHUD();
    return;
  }

  if (!S.isLit) {
    if (S.cigStash > 0) {
      S.cigStash -= 1;
      S.isLit = true;
      S.cigBurn = 100;
      sfx.playPuff();
      showToast('Lit a fresh one from the stash.');
    } else {
      sfx.playMeow();
      return showToast('Out of smokes! Steal [Q] or buy a pack at ABC Stores.');
    }
  }
  puffTimer = 1.4;
  idleAutoPuffTimer = 6 + Math.random() * 4;
  S.cigBurn = Math.max(0, S.cigBurn - 12);
  emit('smoke', {});
  sfx.playPuff();
  playOneShot(actions.Puff, 1.0);
  const tipWorld = getTipWorld(false);
  const forward = new THREE.Vector3(Math.sin(catYaw), 0.12, Math.cos(catYaw)).normalize();
  smokeSystem.spawnExhaleBurst(tipWorld, forward);
  if (S.cigBurn <= 0) finishCig();
  updateHUD();
}

function finishCig(): void {
  S.stats.cigsSmoked += 1;
  if (S.cigStash > 0) {
    S.cigStash -= 1;
    S.cigBurn = 100;
    showToast(`Finished cig #${S.stats.cigsSmoked} — lit another.`);
  } else {
    S.isLit = false;
    S.cigBurn = 0;
    showToast(`Finished cig #${S.stats.cigsSmoked}. That was your last one.`);
  }
  goals.check(S);
}

let danceCooldown = 0;
function triggerDance(): void {
  if (riding || driving.active || rag.active || restaurants.cat.state === 'eating') return notNow('dance');
  motion.resetIdle();
  playOneShot(actions.Dance ?? actions.Beg, 3);
  if (actions.Dance) {
    actions.Dance.setLoop(THREE.LoopRepeat, 3);
    actions.Dance.timeScale = 1.1;
  }
  sfx.playMeow();
  if (danceCooldown > 0) return;
  danceCooldown = 4;
  const reaction = crowd.reactToDance(catHolder.position, tipMultiplier(false));
  soundscape.crowd.react(reaction.cheers);
  degen.add(reaction.cheers ? 20 + reaction.cheers * 10 : 5, reaction.cheers ? 'Sidewalk Showcat' : 'Dancing Alone');
  if (reaction.tips > 0) {
    S.cash += reaction.tips;
    S.stats.tipsEarned += reaction.tips;
    sfx.playCash();
    showToast(`Lou busts a move. The crowd tipped $${reaction.tips}.`);
  } else showToast(reaction.cheers ? 'Lou busts a move.' : 'Lou dances for nobody. Pure art.');
  goals.check(S);
  updateHUD();
}

/** What each street act says when Lou works the crowd beside them, and the name in the prompt and the toast. */
const PERFORMER_ACT: Record<PerformerKind, { name: string; says: (cut: number) => string }> = {
  elvis: { name: 'Elvis', says: (c) => `Thank you very much! Here's your cut: $${c}` },
  showgirl: { name: 'showgirl', says: (c) => `Cute! Split the photo tips: $${c}` },
  slapper: { name: 'card slapper', says: () => '*slap* Here kitty, VIP club card!' },
  robot: { name: 'robot', says: (c) => `*beep boop* TIP SPLIT: $${c}` },
  statue: { name: 'living statue', says: (c) => `*slips you $${c} without moving*` },
  water: { name: 'water seller', says: (c) => `Water money! Your cut: $${c}` },
  drummer: { name: 'bucket drummer', says: (c) => `*ba-da-boom* Bucket money! Your cut: $${c}` },
};

function triggerBeg(): void {
  sfx.playMeow();
  playOneShot(actions.Beg, 1.35);
  if (/Welcome to Fabulous/.test(world.getZoneName(catHolder.position.x, catHolder.position.z))) {
    emit('photo-sign', {});
    if (!S.collectibles.includes('welcome-photo')) {
      S.collectibles.push('welcome-photo');
      degen.add(100, 'Welcome Sign Selfie');
      showToast('📸 Lou poses in front of the Welcome to Fabulous Las Vegas sign. Iconic.');
    }
  }
  S.stats.begs += 1;
  const performer = crowd.nearestPerformer(catHolder.position, 9);
  const mult = tipMultiplier(!!performer);

  let closest = null as (typeof crowd.tourists)[number] | null;
  let bestD = 4.6;
  for (const t of crowd.tourists) {
    if (!t.mesh.visible) continue;
    const d = t.mesh.position.distanceTo(catHolder.position);
    if (d < bestD) {
      bestD = d;
      closest = t;
    }
  }

  // the people of the street crowd can be hustled too, when one of them is nearer than any tourist
  const walker = viewer.life.nearest(catHolder.position.x, catHolder.position.z, closest ? bestD : 4.2);
  if (walker >= 0) closest = null;
  if (!closest && walker < 0) {
    if (performer && performerTipCooldown <= 0) {
      performerTipCooldown = 25;
      if (performer.kind === 'slapper') {
        crowd.showPerformerSpeech(performer, '*slap* Here kitty, VIP club card!', 2.6);
        showToast('The card slapper hands you a promo card. Useless… but you look connected.');
      } else {
        const cut = Math.round(5 * mult);
        S.cash += cut;
        S.stats.tipsEarned += cut;
        emit('tip', { amount: cut });
        sfx.playCash();
        crowd.showPerformerSpeech(performer, PERFORMER_ACT[performer.kind].says(cut), 3);
        crowd.tipPerformer(performer, 3); // the crowd Lou worked drops bills in the bucket
        showToast(`Worked the crowd with the ${PERFORMER_ACT[performer.kind].name} — +$${cut}`);
        goals.check(S);
      }
      updateHUD();
      return;
    }
    showToast('Meow! Get close to tourists to hustle [B]. Performers draw bigger crowds.');
    return;
  }
  const say = (text: string, secs: number): void => (closest ? crowd.showTouristSpeech(closest, text, secs) : viewer.life.hustle(walker, text, secs));
  if (closest ? closest.begCooldown > 0 : viewer.life.cooling(walker)) {
    say('Already tipped you, kitty!', 2.2);
    return;
  }
  if (closest) {
    closest.begCooldown = 18;
    closest.lookAtCat = 1.8;
  }
  const roll = Math.random();
  if ((closest ? closest.hasCamera : viewer.life.hasCamera(walker)) && roll < 0.75) {
    const tip = Math.round((10 + Math.floor(Math.random() * 3) * 5) * mult);
    S.cash += tip;
    S.stats.tipsEarned += tip;
    S.stats.photoOps += 1;
    emit('tip', { amount: tip });
    sfx.playCash();
    say(`Selfie with the smoking cat! +$${tip}`, 3.2);
    showToast(`📸 Photo op! +$${tip}`);
  } else if (roll < 0.62 + Math.min(0.2, swag() * 0.03)) {
    const tip = Math.round([5, 10, 15, 20][Math.floor(Math.random() * 4)] * mult);
    S.cash += tip;
    S.stats.tipsEarned += tip;
    emit('tip', { amount: tip });
    sfx.playCash();
    say(`OMG a smoking cat! +$${tip}`, 3.2);
    showToast(`Tourist tipped $${tip}${mult > 1.01 ? ` (×${mult.toFixed(1)} swag)` : ''}`);
  } else if (roll < 0.84) {
    S.cigStash += 1;
    sfx.playSteal();
    say('Respect the hustle. +1 cig', 3.2);
    showToast('Tourist gave you a spare smoke (+1)');
  } else {
    say(['Lost it all at the craps table…', 'Tipping is voluntary, kitty!', 'I only have chips, sorry'][Math.floor(Math.random() * 3)], 2.6);
  }
  goals.check(S);
  updateHUD();
}

function inCasinoFloor(): boolean {
  return (viewer.indoors && /Casino$/.test(world.getZoneName(catHolder.position.x, catHolder.position.z))) || world.getZoneName(catHolder.position.x, catHolder.position.z) === 'VIP High-Roller Lounge';
}

function triggerSteal(): void {
  playOneShot(actions.Steal, 0.75);
  const insideCasino = inCasinoFloor();

  const stolen = (amount: number, label: string) => {
    S.cigStash += amount;
    S.stats.steals += 1;
    if (insideCasino) S.stats.casinoSteals += 1;
    degen.add(insideCasino ? 60 : 25, insideCasino ? 'Casino Heist' : 'Five-Finger Discount');
    if (Math.random() < (insideCasino ? 0.5 : 0.3)) crime(insideCasino ? 0.6 : 0.4);
    if (!S.isLit) {
      S.cigStash -= 1;
      S.isLit = true;
      S.cigBurn = 100;
    }
    sfx.playSteal();
    showToast(`Swiped ${label}! (+${amount})`);
    if (insideCasino) {
      const alerted = crowd.alertGuards(catHolder.position, 16);
      if (alerted.length) {
        sfx.playBusted();
        showToast(`${alerted[0].casinoName} Security spotted you! RUN — sprint [Shift] out the doors!`, 3600);
      }
    }
    goals.check(S);
    updateHUD();
  };

  for (const p of world.cigPickups) {
    if (p.stolenCooldown > 0) continue;
    if (p.position.distanceTo(catHolder.position) < 3.2) {
      p.stolenCooldown = 45;
      p.mesh.visible = false;
      return stolen(p.amount, p.label);
    }
  }
  for (const t of crowd.tourists) {
    if (!t.hasCig || t.cigStolen) continue;
    if (t.mesh.position.distanceTo(catHolder.position) < 3.4) {
      t.cigStolen = true;
      if (t.cigMesh) t.cigMesh.visible = false;
      crowd.showTouristSpeech(t, 'Hey! That cat took my cig!', 3.0);
      return stolen(1, "a tourist's lit cig");
    }
  }
  showToast('Nothing to swipe here. Look for glowing red packs, ash urns and smokers.');
}

/** The ride within reach. A casual seat (bench, lounger, pool edge) only counts when `seats` is set: real rides come first. */
function nearestRideable(seats = false): Rideable | null {
  let best: Rideable | null = null;
  let bestD = Infinity;
  for (const r of world.rideables) {
    if (r.casual && !seats) continue;
    r.boardPoint(tmpV);
    const d = tmpV.distanceTo(catHolder.position);
    if (d < r.boardRadius && d < bestD) {
      bestD = d;
      best = r;
    }
  }
  // a slot cabinet's stool, a bar stool, a table chair: kept in a grid, not in the list above (seats.ts)
  if (seats) {
    const st = nearestStool(catHolder.position.x, catHolder.position.y, catHolder.position.z);
    if (st && st.d < bestD) best = stoolRideable(st.seat, world);
  }
  return best;
}

const deuceStopX = (s: { x?: number; side: 1 | -1 }): number => s.x ?? s.side * (STRIP.curb + 3.2);

/** The car [G] would take from where Lou stands. On the real-size map, where the traffic runs right along the kerb, a bench at his feet comes before a car farther off. */
function carInReach(): ReturnType<typeof driving.nearestCar> {
  const p = catHolder.position;
  const car = driving.nearestCar(world.trafficVehicles, p);
  if (!car || !isRealMap(location.search)) return car;
  const seat = nearestRideable(true);
  if (!seat?.casual) return car;
  const at = seat.boardPoint(tmpV).distanceTo(p);
  const c = 'mesh' in car ? car.mesh.position : car;
  return at < 1.7 && at < Math.hypot(c.x - p.x, c.z - p.z) ? null : car;
}

const gRide: InReach = { x: 0, z: 0 };
const gCar: InReach = { x: 0, z: 0 };
const gLou = { x: 0, z: 0, yaw: 0 };
/** The car [G] takes: one in reach, unless a ride or a Deuce stop is nearer or is what Lou faces (src/reach.ts). The prompt asks this too. */
function carToTake(): ReturnType<typeof driving.nearestCar> {
  const car = carInReach();
  if (!car) return null;
  const ride = nearestRideable();
  const stop = ride ? null : nearestDeuceStop();
  if (!ride && !stop) return car;
  const at = 'mesh' in car ? car.mesh.position : car;
  Object.assign(gLou, { x: catHolder.position.x, z: catHolder.position.z, yaw: catYaw });
  Object.assign(gCar, { x: at.x, z: at.z, yaw: 'mesh' in car ? car.mesh.rotation.y : car.yaw, hl: car.halfLen - 0.3, hw: 0.95 });
  const bus = ride?.kind === 'deuce' ? world.deuceBuses.find((_, i) => `deuce-${i}` === ride.id) : undefined;
  if (stop) Object.assign(gRide, { x: deuceStopX(stop), z: stop.z, yaw: 0, hl: 0, hw: 0 });
  else if (bus) Object.assign(gRide, { x: bus.mesh.position.x, z: bus.mesh.position.z, yaw: bus.mesh.rotation.y, hl: bus.halfLen, hw: 1.3 });
  else {
    ride!.boardPoint(tmpV);
    // the car is the ride: the Waymo that came for him
    if (Math.hypot(tmpV.x - at.x, tmpV.z - at.z) < car.halfLen + 1) return null;
    Object.assign(gRide, { x: tmpV.x, z: tmpV.z, yaw: 0, hl: 0, hw: 0 });
  }
  return means(gLou, gRide, gCar) ? car : null;
}
const carPrompt = (car: NonNullable<ReturnType<typeof carToTake>>): string => {
  const own = 'owned' in car ? money.ofCar(car) : undefined;
  if (own) return money.bootOn(own) ? `Press [G] — pay $${money.bootOn(own)} and the boot comes off Lou’s ${money.nameOf(own)}` : `Press [G] — drive Lou’s ${money.nameOf(own)}`;
  return `Press [G] — steal this ${car.label ?? carName(car.kind, car.halfLen)}${car.speed > 6 ? ' (the driver brakes as Lou jumps in)' : ''}`;
};

function nearestDeuceStop() {
  for (const s of world.deuceStops) {
    const x = deuceStopX(s);
    if (Math.hypot(catHolder.position.x - x, catHolder.position.z - s.z) < 5) return s;
  }
  return null;
}

/** Is (x, z) over a bus's floor, `hw` metres to each side of its middle? */
const REAL_MAP = isRealMap(location.search);
function overDeuce(bus: { mesh: THREE.Object3D; halfLen: number }, x: number, z: number, hw: number): boolean {
  const dx = x - bus.mesh.position.x;
  const dz = z - bus.mesh.position.z;
  const s = Math.sin(bus.mesh.rotation.y);
  const c = Math.cos(bus.mesh.rotation.y);
  return Math.abs(dx * c - dz * s) < hw && Math.abs(dx * s + dz * c) < bus.halfLen;
}

function deuceEta(stop: { x?: number; z: number; side: 1 | -1 }): string {
  const dir = stop.side < 0 ? 1 : -1;
  let best = Infinity;
  if (stop.x !== undefined) {
    // the true-size map: a bus is behind the stop on its side of the Boulevard, or one is on its way from further off
    for (const bus of world.deuceBuses) if (bus.dir === dir && !bus.driven && (stop.z - bus.mesh.position.z) * dir > -2) best = Math.min(best, Math.hypot(stop.x - bus.mesh.position.x, stop.z - bus.mesh.position.z));
    return best < 2000 ? `Next Deuce in ~${Math.max(5, Math.round(best / 40) * 5)}s.` : 'The next Deuce is on its way.';
  }
  for (const bus of world.deuceBuses) {
    if (bus.dir !== dir) continue;
    const d = (stop.z - bus.mesh.position.z) * dir;
    const loop = STRIP.south - STRIP.north;
    const dist = d >= 0 ? d : d + loop;
    best = Math.min(best, dist);
  }
  return best < Infinity ? `Next Deuce in ~${Math.max(3, Math.round(best / 7))}s.` : '';
}

/** Board automatically when the bus we're waiting for pulls in (or we land on its roof). */
function deuceAutoBoard(): void {
  trafficCalls.waiting = waitingStop?.side ?? 0;
  if (riding || driving.active) return;
  const p = catHolder.position;
  world.deuceBuses.forEach((bus, i) => {
    if (riding || bus.driven) return;
    const onRoof = p.y - bus.mesh.position.y > 3.4 && overDeuce(bus, p.x, p.z, 1.5);
    const arrived = waitingStop && bus.stopTimer > 0 && (bus.atStop !== undefined ? world.deuceStops[bus.atStop] === waitingStop : Math.abs(bus.mesh.position.z - waitingStop.z) < 1.5 && Math.sign(bus.laneX) === waitingStop.side);
    if (!onRoof && !arrived) return;
    const ride = world.rideables.find((r) => r.id === `deuce-${i}`);
    if (!ride) return;
    endRagdoll(); // as getting into a car does: a flop left running lies sprawled across the seat
    riding = ride;
    ride.onBoard?.();
    waitingStop = null;
    S.stats.deuceRides += 1;
    btnBus.innerHTML = 'Hop off <kbd>G</kbd>';
    sfx.playBusBell();
    showToast(onRoof ? 'Landed on THE DEUCE. Lou climbs in through the roof hatch.' : 'THE DEUCE pulled in. Lou boards and takes the front seat upstairs.');
    goals.check(S);
  });
  if (waitingStop) {
    if (Math.hypot(p.x - deuceStopX(waitingStop), p.z - waitingStop.z) > 7) waitingStop = null;
  }
}

function exitRide(msg?: string): void {
  if (!riding) return;
  const r = riding;
  r.exitPoint(tmpV);
  catHolder.position.copy(tmpV);
  catVelocity.set(0, 0, 0);
  riding = null;
  seatShop = null;
  r.onExit?.();
  btnBus.innerHTML = 'Ride <kbd>G</kbd>';
  if (!r.casual) sfx.playBusBell();
  showToast(msg ?? r.exitMessage?.() ?? `Hopped off ${r.label}.`, r.kind === 'rideshare' ? 4200 : undefined);
}

// Skipping a long ride ([C], src/realMap/rideSkip.ts)
const rideSkip = createRideSkip();
const rideDark = document.createElement('div');
rideDark.className = 'ride-dark';
canvas.after(rideDark);
let skipped: Rideable | null = null;
/** The skipped ride was the bus: its stops lie on the pavement. */
let skippedBus = false;
function skipRide(): boolean {
  const to = riding?.skipTo?.();
  if (!to) return false;
  skipped = riding;
  rideSkip.start(to);
  return true;
}
/** Lou stands at (x, z), and the camera is there with him at once. */
function putLou(x: number, z: number): void {
  catHolder.position.set(x, 0.2, z);
  catVelocity.set(0, 0, 0);
  jumpQueued = false;
  camTarget.set(x, 0.95, z);
  camSwing = camSwingWant = camLeadX = camLeadZ = 0;
}
/** The road he is let out at (or the room he is put in) is there, and what stands nearest it. */
const skipReady = (to: SkipTarget): boolean =>
  (to.room ? world.streaming.loader.state(to.room) === 'loaded' : !!trafficCalls.hire?.curb(to.x, to.z)) && world.streaming.loader.wantedIds().slice(0, 4).every((id) => ['loaded', 'failed'].includes(world.streaming.loader.state(id) ?? ''));
function stepSkip(dt: number): void {
  rideSkip.update(dt, jail.phase === 'taken' ? arrestSkip : care.taken ? { ...care.skip, ready: (to) => care.gone() || skipReady(to) } : {
    still: () => !!skipped && riding === skipped,
    leave: (to) => {
      const kind = riding!.kind;
      riding!.arrive?.();
      emit('ride', { kind });
      skippedBus = kind === 'deuce';
      exitRide(kind === 'deuce' ? `Hopped off THE DEUCE at ${to.name}.` : undefined);
      skipped = null;
      putLou(to.x, to.z);
      landedAt(to.x, to.z);
    },
    // the road he is let out at, and what stands nearest it
    ready: skipReady,
    land: (to) => {
      if (to.room && world.streaming.loader.state(to.room) === 'loaded') return putLou(to.x, to.z);
      const c = trafficCalls.hire?.curb(to.x, to.z);
      if (c) {
        const free = (x: number, z: number): boolean => spotIsClear({ x, z, name: '' }, world.colliders) && !world.trafficVehicles.some((v) => Math.hypot(v.mesh.position.x - x, v.mesh.position.z - z) < v.halfLen + 0.6);
        const p = skippedBus && free(to.x, to.z) ? to : dropSpot(c, free);
        return putLou(p.x, p.z);
      }
      const { lou } = nearestPlace(to.x, to.z);
      putLou(lou[0], lou[1]);
    },
  });
  if (rideSkip.at) {
    putLou(rideSkip.at.x, rideSkip.at.z);
    airTime = 0; // (held up in the dark is no jump)
  }
  rideDark.style.opacity = String(Math.max(rideSkip.dark, riding?.dark?.() ?? 0));
}

/** Take a bench, a lounger or a pool edge (src/world/seats.ts). */
function takeSeat(r: Rideable): void {
  endRagdoll();
  riding = r;
  r.onBoard?.();
  catVelocity.set(0, 0, 0);
  sitArmed = false;
  seatShop = r.serves ? (world.shopSpots.find((s) => s.label === r.serves) ?? null) : r.id.startsWith('seat-stool') ? shopForSeat() : null;
  S.stats.seatsTaken += 1;
  // which seats he's tried, by where they are (the ids shift whenever someone adds a bench)
  r.boardPoint(tmpV);
  const spot = `${Math.round(tmpV.x)},${Math.round(tmpV.z)}`;
  if (!S.stats.seatsVisited.includes(spot) && S.stats.seatsVisited.length < 399) S.stats.seatsVisited.push(spot);
  btnBus.innerHTML = 'Get up <kbd>G</kbd>';
  showToast(r.boardMessage ?? `Lou sits on the ${r.label.toLowerCase()}.`);
  goals.check(S);
}

function enterCar(car: (typeof world.trafficVehicles)[number]): void {
  // [G] while he is flopped (a [Z] flop, a knock from a car) gets him up and into the car: the flop must be over, or it runs on under the Drive pose
  // (the body stays lifted 0.12 m for as long as he drives: his head through the roof of the low cars)
  endRagdoll();
  driving.enter(car);
  freeRig(car, world.colliders);
  openUpCar(car);
  const own = money.ofCar(car);
  if (own) {
    // his own: no alarm, nobody to call
    btnBus.innerHTML = 'Exit car <kbd>G</kbd>';
    sfx.startEngine(driving.spec.engine);
    return showToast(`Lou’s own ${money.nameOf(own)}.${driving.spec.hover ? ' Hold [Space] to lift off.' : ''}`);
  }
  S.stats.carsStolen += 1;
  crime(1.6);
  emit('car-stolen', {});
  degen.add(150, 'Grand Theft Auto-Cat');
  const parked = !!car.far?.parked || !!car.empty; // nobody in it
  if (!parked) {
    const side = new THREE.Vector3(Math.cos(car.mesh.rotation.y), 0, -Math.sin(car.mesh.rotation.y));
    const out = car.mesh.position.clone().addScaledVector(side, 2.2);
    crowd.spawnBystander(out.x, out.z, out.x + side.x * 8, out.z + side.z * 8, DRIVER_LINES[Math.floor(Math.random() * DRIVER_LINES.length)], [side.x, side.z]);
  }
  btnBus.innerHTML = 'Exit car <kbd>G</kbd>';
  sfx.playCrash();
  sfx.startEngine(driving.spec.engine);
  showToast(`${parked ? (car.rig ? `Lou climbed up into the ${car.label}. The trailer cuts corners: swing wide.` : car.label ? `Lou climbed into the ${car.label}.` : 'Lou popped the lock on a parked car.') : 'Lou yanked the driver out.'} ${touchUi ? 'The stick is gas, brake and steering, Brake is the handbrake,' : '[W]/[S] gas & brake, [A]/[D] steer, Space handbrake,'} [H] honk, [G] to bail.`, 4200);
  goals.check(S);
}

function carName(kind: string | undefined, halfLen: number): string {
  if (kind === 'taxi') return 'taxi';
  if (kind === 'limo') return 'limo';
  if (kind === 'sport') return 'sports car';
  if (kind === 'cobra') return 'Cobra';
  if (kind === 'gt40') return 'GT40';
  if (kind === 'gt500') return 'GT500';
  if (kind === 'roadster') return 'Tesla Roadster';
  if (kind === 'suv') return 'SUV';
  if (kind === 'van') return 'van';
  if (kind === 'bus') return 'bus';
  if (kind === 'pickup') return 'pickup';
  if (kind === 'truck') return 'delivery truck';
  if (kind === 'moto') return 'motorcycle';
  return kind ? 'car' : halfLen > 3.6 ? 'limo' : 'car';
}

/** Riding the Deuce and Lou asks for the wheel: the route code lets go of the bus and he drives it like any car (deuceDrive.ts). */
function takeDeuceWheel(): void {
  const r = riding;
  if (!r) return;
  const bus = world.deuceBuses.find((_, i) => `deuce-${i}` === r.id);
  if (!bus) return;
  riding = null;
  r.onExit?.();
  driveDeuce(bus);
}

/** Riding a vehicle that is a real car too (the airport shuttle) and Lou asks for the wheel: the ride lets go and he drives it. */
function takeRideWheel(): void {
  const r = riding;
  const car = r?.takeWheel?.();
  if (!r || !car) return;
  riding = null;
  r.onExit?.();
  if (!world.trafficVehicles.includes(car)) world.trafficVehicles.push(car);
  enterCar(car);
}

function driveDeuce(bus: (typeof world.deuceBuses)[number]): void {
  const tc = deuceCar(bus);
  bus.driven = true;
  tc.speed = bus.stopTimer > 0 ? 0 : bus.speed; // as fast as it was running (the drive model starts at half that)
  bus.stopTimer = 0;
  if (!world.trafficVehicles.includes(tc)) world.trafficVehicles.push(tc);
  enterCar(tc);
}

function exitCar(): void {
  const own = money.ofCar(driving.car);
  driving.exit(tmpV, nearSolids.along(world.colliders, catHolder.position.x, catHolder.position.z));
  const riderLeft = cab?.reading().state === 'riding';
  cab?.update(0, { impact: 0, nearMiss: 0 });
  catHolder.position.copy(tmpV);
  catVelocity.set(0, 0, 0);
  sfx.stopEngine();
  btnBus.innerHTML = 'Ride <kbd>G</kbd>';
  if (own) return showToast(`Locked. The ${money.nameOf(own)} waits here for him.`);
  showToast(riderLeft ? 'Lou ditched the cab, and his fare got out too. No pay.' : 'Lou ditched the car. Somebody else can explain the scratches.');
}

function toggleRide(): void {
  if (restaurants.cat.state === 'eating') return restaurants.getUp();
  if (driving.active) return exitCar();
  if (riding) {
    const can = riding.canExit?.();
    if (can && !can.ok) return showToast(can.reason ?? 'Not right now.');
    return exitRide();
  }
  const car = carToTake();
  const own = car && 'owned' in car ? money.ofCar(car) : undefined;
  if (own && money.bootOn(own)) {
    const r = money.fine(own.id);
    if (r.ok) sfx.playCash();
    else sfx.playBusted();
    return showToast(r.ok ? r.say : `There is a boot on it. ${r.say}`, 4200);
  }
  if (car) return enterCar('mesh' in car ? car : promoteFarCar(car));
  // a Deuce Lou parked off its route is a car again: take it back
  const parkedDeuce = nearestRideable();
  if (parkedDeuce?.kind === 'deuce') {
    const bus = world.deuceBuses.find((_, i) => `deuce-${i}` === parkedDeuce.id);
    if (bus?.driven) return driveDeuce(bus);
  }
  if (!nearestRideable()) {
    const stop = nearestDeuceStop();
    if (stop) {
      waitingStop = stop;
      showToast(`Waiting at the ${stop.name} stop. ${deuceEta(stop)}`);
      return;
    }
  }
  const r = nearestRideable() ?? nearestRideable(true); // a bench is the last thing [G] reaches for
  if (!r && isRealMap(location.search)) return showToast('Nothing to ride or sit on here. Any car on the street, Deuce stops, benches, stools and chairs take [G] when you stand close.');
  if (!r) return showToast('Nothing to ride or sit on here. Any car on the street, Deuce stops, the High Roller, the Eiffel elevator, Venetian gondolas, benches and loungers all take [G] when you stand close.');
  const can = r.canBoard();
  if (!can.ok) return showToast(can.reason ?? 'Not right now.');
  if (r.casual) return takeSeat(r);
  // [G] while he is flopped (a [Z] flop, a knock from a car) gets him up and aboard, as it does into a car (enterCar): the flop outranks the
  // ride in the animation, so it ran on in the back seat with him stretched out through the side of the car
  endRagdoll();
  riding = r;
  r.onBoard?.();
  catVelocity.set(0, 0, 0);
  if (r.kind === 'deuce') S.stats.deuceRides += 1;
  if (r.kind === 'highroller') S.stats.highRollerRides += 1;
  if (r.kind === 'gondola') S.stats.gondolaRides += 1;
  btnBus.innerHTML = r.fly ? 'Get out <kbd>G</kbd>' : 'Hop off <kbd>G</kbd>';
  if (r.fly) {
    jumpQueued = false;
    crime(2.2);
    degen.add(400, 'Grand Theft Aero');
    showToast(r.boardMessage ?? `Lou took ${r.label}.`, 6000);
    goals.check(S);
    return;
  }
  sfx.playBusBell();
  showToast(`Boarded ${r.label}!`);
  goals.check(S);
}

/** The shop spot a stool at Lou's feet belongs to: the one whose reach is nearest, within 9.5 m of it (a bar's spot, a counter's), else none. */
function shopForSeat(): (typeof world.shopSpots)[number] | null {
  let best = null as (typeof world.shopSpots)[number] | null;
  let bestOver = 9.5;
  for (const s of world.shopSpots) {
    if (s.kind === 'abc' || s.kind === 'vip-host' || s.kind === 'boutique') continue;
    const over = spotDistance(s, catHolder.position) - s.radius;
    if (over < bestOver) {
      bestOver = over;
      best = s;
    }
  }
  return best;
}

function nearestShop() {
  let best = null as (typeof world.shopSpots)[number] | null;
  let bestD = Infinity;
  for (const s of world.shopSpots) {
    const d = spotDistance(s, catHolder.position);
    if ((d < s.radius || (s === seatShop && riding)) && d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}
/** Distance from p to a spot: a point, or the segment of a bank of machines or a long counter. */
function spotDistance(g: { position: THREE.Vector3; end?: THREE.Vector3 }, p: THREE.Vector3): number {
  const a = g.position;
  const e = g.end;
  if (!e) return a.distanceTo(p);
  const dx = e.x - a.x;
  const dy = e.y - a.y;
  const dz = e.z - a.z;
  const len2 = dx * dx + dy * dy + dz * dz;
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy + (p.z - a.z) * dz) / len2)) : 0;
  const qx = a.x + dx * t - p.x;
  const qy = a.y + dy * t - p.y;
  const qz = a.z + dz * t - p.z;
  return Math.sqrt(qx * qx + qy * qy + qz * qz);
}
function nearestGame() {
  let best = null as (typeof world.gamblingSpots)[number] | null;
  let bestD = 3.4;
  for (const g of world.gamblingSpots) {
    const d = spotDistance(g, catHolder.position);
    if (d < bestD) {
      bestD = d;
      best = g;
    }
  }
  return best;
}

/** F and its prompt use the nearer of a shop spot and a game spot, so a cage or a bar never steals the table beside it. */
function pickInteract() {
  const shop = nearestShop();
  const game = nearestGame();
  if (shop && game && spotDistance(game, catHolder.position) < spotDistance(shop, catHolder.position)) return { shop: null, game };
  return { shop, game };
}

/** He reads one of the old neon signs on the Boulevard: its story, and the first time a tip and how many he has read. */
function readNeon(id: string, story: string): void {
  const { fresh, line } = readSign(S.stats, id);
  if (!fresh) return showToast(story, 5200);
  S.cash += NEON_TIP;
  sfx.playCash();
  showToast(`${story} ${line} A tourist takes his picture under it (+$${NEON_TIP}).`, 7000);
  goals.check(S);
  save();
}

function vipProgress(): string {
  return `$${Math.min(500, S.stats.casinoWon)}/$500 won at the tables, or ${swag()}/5 Swag`;
}

function triggerInteract(): void {
  if (jail.phase === 'held') return payBail();
  if (riding?.kind === 'deuce') return takeDeuceWheel();
  if (riding?.takeWheel) return takeRideWheel();
  if (riding?.controls) return showToast(riding.controls.taken() ? riding.controls.release() : riding.controls.take(), 3600);
  if (riding?.byF) return toggleRide();
  if (riding?.swapView) return showToast(riding.swapView(), 2600);
  const offer = missions.nearbyOffer(catHolder.position);
  if (offer) {
    missions.start(offer);
    sfx.playBusBell();
    return;
  }
  if (restaurants.interact(catHolder.position)) return;
  const { shop, game } = pickInteract();
  if (shop) {
    if (shop.kind === 'talk') {
      const said = shop.say?.() ?? shop.label;
      return shop.sign ? readNeon(shop.sign, said) : showToast(said, 4600);
    }
    if (shop.kind === 'abc') return abcShop.open(shop.label);
    if (shop.kind === 'store' && shop.catalog?.startsWith('atm-')) return money.open('atm', shop.label);
    if (shop.kind === 'store' && shop.catalog?.startsWith('cage-')) {
      const wares = catalogById(shop.catalog);
      return money.open('cage', shop.label, { rooms: () => [], until: () => '', rent: () => null, up: () => undefined, house: shop.label.replace(/ Cashier’s Cage$/, ''), shop: () => abcShop.open(shop.label, wares) });
    }
    if (shop.kind === 'store' && shop.catalog?.startsWith('stay-door-')) return void stay.down();
    if (shop.kind === 'store' && shop.catalog?.startsWith('stay-bed-')) return void stay.sleep();
    const flats = stay.homes(shop.label, shop.catalog);
    if (flats.length) {
      const wares = shop.catalog?.startsWith('kiosk-') || !shop.catalog ? undefined : catalogById(shop.catalog);
      return money.open('home', shop.label, { rooms: () => [], until: () => '', rent: () => null, homes: flats, up: (id) => void stay.up(id), ...(wares ? { shop: () => abcShop.open(shop.label, wares) } : {}) });
    }
    if (shop.kind === 'store' && shop.catalog && stay.offers(shop.catalog).length) {
      const catalog = shop.catalog;
      const until = (id: string): string => (stay.has(id) ? untilText(stay.keys().find((k) => k.id === id)!.until) : '');
      return money.open('hotel', shop.label, { rooms: () => stay.offers(catalog), until, rent: (id, n) => stay.rent(id, n), up: (id) => void stay.up(id), ...(catalog.startsWith('desk-') ? { shop: () => abcShop.open(shop.label, catalogById(catalog)) } : {}) });
    }
    if (shop.kind === 'store' && (shop.catalog === 'bank' || shop.catalog === 'dealer')) return money.open(shop.catalog, shop.label);
    if (shop.kind === 'store') return abcShop.open(shop.label, catalogById(shop.catalog));
    if (shop.kind === 'bowling') return bowling.open(shop.label);
    if (shop.kind === 'golf') return void openGolf(shop.label).catch(() => showToast('The bay is busy. Try again in a moment.'));
    if (shop.kind === 'boutique') return boutique.open();
    if (shop.kind === 'vip-host') {
      if (S.vip) return showToast('VIP Host: "Welcome back, high roller. Your tables are waiting."');
      if (S.stats.casinoWon >= 500 || swag() >= 5) {
        S.vip = true;
        world.unlockVip();
        sfx.playJackpot();
        showToast('VIP Host: "Right this way." The velvet rope drops — VIP lounge unlocked!', 4000);
        goals.check(S);
        save();
      } else {
        sfx.playBusted();
        showToast(`VIP Host: "Not tonight, kitty." Need ${vipProgress()}.`, 4000);
      }
      return;
    }
    if (shop.kind === 'bar') {
      // every bar has a menu: its own, or one themed by its name (flatBars.ts)
      return abcShop.open(shop.label, catalogById(shop.catalog) ?? catalogById(flatBarCatalog(shop.label)));
    }
  }
  if (game) {
    if (game.vipOnly && !S.vip) return showToast(`VIP only. Talk to the VIP host — ${vipProgress()}.`);
    if (barred(S.markers, game.casinoName)) return showToast('The pit boss shakes his head: “Your check came back, cat. Talk to the cage.”', 4200);
    return casino.open(game);
  }
  const theatre = nearestRideable(true);
  if (theatre?.byF) return takeSeat(theatre);
  if (isRealMap(location.search)) return showToast('Nothing to use right here. Stand close to a slot machine, a table, a shop or a food counter and press [F].');
  showToast('Find a slot bank or table inside a casino, ABC Stores (Miracle Mile), the Forum Shops boutique, or a bar.');
}

function onCaught(g: GuardNPC): void {
  const lawyer = hasPerk(S, 'good-lawyer') ? 0.5 : 1; // a Legend perk: half the fine, half the smokes
  const fine = Math.min(S.cash, Math.floor(Math.max(15, Math.floor(S.cash * 0.25)) * lawyer));
  const lostCigs = Math.min(S.cigStash, Math.ceil(5 * lawyer));
  S.cash -= fine;
  S.cigStash -= lostCigs;
  S.stats.busted += 1;
  if (riding) exitRide();
  catHolder.position.set(g.kickPoint.x, 0.2, g.kickPoint.z);
  landedAt(g.kickPoint.x, g.kickPoint.z);
  catVelocity.set(0, 0, 0);
  sfx.playBusted();
  showToast(`BUSTED by ${g.casinoName} Security! Fined $${fine}, ${lostCigs} smokes confiscated, tossed out the door.`, 4200);
  updateHUD();
  save();
}
function onEscaped(g: GuardNPC): void {
  S.stats.escapes += 1;
  sfx.playSteal();
  showToast(`You shook off ${g.casinoName} Security. Smooth.`);
  goals.check(S);
  save();
}

// ---------------------------------------------------------------- input
const keys = new Set<string>();
let jumpQueued = false;
window.addEventListener('keydown', (e) => {
  if (!started || anyDialogOpen()) return;
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
  keys.add(e.code);
  if (e.repeat || rideSkip.busy) return;
  switch (e.code) {
    case 'KeyE':
      if (S.deviceMode === 'vape' && S.vapeJuice > 0) vapeChargeStart = elapsed;
      else triggerSmokeOrVape();
      break;
    case 'Digit1':
      vapeTrick('orings');
      break;
    case 'Digit2':
      vapeTrick('french');
      break;
    case 'Digit3':
      vapeTrick('ghost');
      break;
    case 'Digit4':
      vapeTrick('tornado');
      break;
    case 'VapeTrick': // the Trick button on a phone (src/hud.ts)
      vapeTrick(TRICK_ORDER[nextTrick]);
      break;
    case 'KeyV':
      toggleDevice();
      break;
    case 'KeyB':
      triggerBeg();
      break;
    case 'KeyQ':
      if (driving.active) turnRadio();
      else triggerSteal();
      break;
    case 'KeyX':
      triggerDance();
      break;
    case 'KeyG':
      toggleRide();
      break;
    case 'KeyF':
      if (driving.active && driving.spec.water) break; // (held: the water cannon)
      if (driving.active && carCare.use(catHolder.position, careCar()!)) break;
      triggerInteract();
      break;
    case 'KeyT':
      cycleTimePreset();
      break;
    case 'KeyR':
      resetCat();
      break;
    case 'KeyU':
      unstick();
      break;
    case 'KeyC':
      if (!skipRide()) triggerPounce();
      break;
    case 'KeyH':
      if (driving.active) {
        sfx.playHonk(driving.spec.horn);
        viewer.noises.push({ x: catHolder.position.x, z: catHolder.position.z, kind: 'horn' });
        for (const t of crowd.tourists) {
          if (t.mesh.position.distanceTo(catHolder.position) < 14 && !t.knock) {
            t.lookAtCat = 1.5;
            if (Math.random() < 0.3) crowd.say(t, ['JEEZ!', 'Is a cat DRIVING?', 'Learn to drive!'][Math.floor(Math.random() * 3)], 2);
          }
        }
      } else showToast('Honk is for the car. Steal one with [G].');
      break;
    case 'KeyZ':
      if (rag.active) {
        if (!care.down) endRagdoll();
      } else if (driving.active || riding || restaurants.cat.state === 'eating') notNow('flop');
      else {
        startFlop();
        degen.add(10, 'Dramatic Flop');
      }
      break;
    case 'KeyM': {
      statsNote('feat', 'map');
      const label = minimap.cycle();
      const map = $('minimap');
      // on a portrait phone the map lives in Lou's phone (CSS hides the radar): say so instead of naming a size nobody can see
      showToast(!map.hidden && getComputedStyle(map).display === 'none' ? "The map is in Lou's phone here. Tap Phone (top right)." : label);
      break;
    }
    case 'KeyN':
      statsNote('feat', 'sound');
      showToast(ambience.toggle() ? '🔊 Background sound on' : '🔇 Background sound off');
      break;
    case 'KeyJ':
      statsNote('feat', 'goals');
      goalsPopover.togglePopover();
      break;
    case 'KeyL':
      legend.toggle();
      break;
    case 'KeyY':
      showToast(describeNow(), 9000);
      break;
    case 'Slash':
      $('controls-popover').togglePopover();
      break;
  }
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (e.code === 'KeyE') releaseVapeCharge();
});
window.addEventListener('blur', () => keys.clear());

let camYaw = S === saved ? catYaw + Math.PI : Math.PI;
let camPitch = 0.26;
/** Radians the aim is tilted up past the camera's lowest pitch (the player looking up at the towers); 0 in every scripted view. */
let camLookUp = 0;
/** The view turns there by itself (the fireworks), until he takes the camera or walks on; and when he last turned it himself. */
let lookAway: { yaw: number; up: number; left: number } | null = null;
let lookedAt = -9;
let camDist = 4.2;
let isDragging = false;
const camTarget = catHolder.position.clone().add(new THREE.Vector3(0, 0.8, 0));
/** How far along the boom the camera may sit (1 = full distance), eased back out after a wall pulls it in. */
let camClip = 1;
let camBehind = 0; // how long something has stood between him and the camera (s)
/** Dev and check builds only (`__game.camFree`): a camera put at a world position, for the Sphere likeness rig. */
let camFree: { pos: THREE.Vector3; look: THREE.Vector3; fov: number } | null = null;
/** Camera knock from a car crash (metres of jitter, fading fast). */
let camShake = 0;
const driveFx = new DriveFx(scene);
const driveLights = new DriveLights();
const trafficBrakes = new TrafficBrakeLights(scene);
const nearCars = createNearCars(scene); // close-up detail over the plain car models
let lastBumpHonk = -9;
/** Dents that stay, fires, blasts and who comes for them (crashes.ts): fetched while he looks round. */
let crashes: Crashes | null = null;
/** The radio of what he drives (radio.ts). Not on a phone: there is no knob to turn there. */
let radio: Radio | null = null;
void import('./radio').then((m) => {
  if (!touchUi) radio = new m.Radio(soundscape.music, m.radioDisplay(turnRadio));
});
function turnRadio(): void {
  if (!radio || !driving.active) return;
  statsNote('feat', 'radio');
  radio.turn();
}
/** The other cats in town, and Duke (gameplay/strays.ts), on the real map: fetched once he is out and about. */
let strays: import('./gameplay/strays').Strays | null = null;
let straysAsked = false;
let straysIn = 5;
function tickStrays(dt: number): void {
  if (!onRealMap || !started) return;
  // (not in the first seconds of a game: the street itself is still filling in then)
  if (!straysAsked && !viewer.indoors && (straysIn -= dt) < 0) {
    straysAsked = true;
    void import('./gameplay/strays').then((m) => {
      const going = { vx: 0, vz: 0, car: false };
      strays = new m.Strays({
        scene, camera, lou: catHolder.position,
        going: () => {
          if (viewer.indoors || jail.shut || driving.craft || (riding && !riding.fly) || catHolder.position.y > 9) return null;
          going.car = driving.active || !!riding;
          going.vx = driving.active ? Math.sin(catYaw) * driving.speed : catVelocity.x;
          going.vz = driving.active ? Math.cos(catYaw) * driving.speed : catVelocity.z;
          return going;
        },
        // (a player who has left the keyboard is not robbed all night)
        easy: () => motion.idleTime < 25 && !riding && !driving.active && !rag.active && wanted.stars === 0 && !crowd.anyChasing() && !missions.isActive() && !doorCat?.on && !menuOpen() && !phone.isOpen() && restaurants.cat.state === 'idle',
        solid: onFoot.solid,
        ground: onFoot.ground,
        water: world.waterZones,
        spots: world.shopSpots,
        stats: () => S.stats,
        cash: () => S.cash,
        give: (what, n) => {
          if (what === 'cash') S.cash = Math.max(0, S.cash + n);
          else S.cigStash += n;
          if (n > 0) sfx.playCash();
          updateHUD();
        },
        toast: showToast,
        sound: (k) => (k === 'meow' ? sfx.playMeow() : k === 'cash' ? sfx.playCash() : sfx.playWhoosh(1)),
        points: (n, why) => degen.add(n, why),
        model: () => catModel,
        load: loadLou,
        ready: (o) => renderer.compileAsync(o, camera, scene),
        night: () => world.atmosphere.night,
        save: () => {
          goals.check(S);
          save();
        },
      });
    });
  }
  strays?.update(dt);
}
/** The news helicopter (newsHeli.ts), on the real map; its code comes the first time there is something for it to film. */
let newsHeli: NewsHeli | null = null;
let newsAsked = false;
function tickNews(dt: number): void {
  if (!onRealMap || !started) return;
  const p = catHolder.position;
  const kind = driving.craft || (riding?.fly && wanted.stars > 0 && p.y > 8) ? 'air' : wanted.stars >= 3 ? 'chase' : crashes?.blaze.fires.some((f) => f.r > 2 && (f.x - p.x) ** 2 + (f.z - p.z) ** 2 < 140 * 140) ? 'fire' : null;
  const see = kind && !viewer.indoors ? { kind: kind as 'air' | 'chase' | 'fire', place: placeName(world.getZoneName(p.x, p.z)), driving: driving.active } : null;
  if (see && !newsAsked) {
    newsAsked = true;
    void import('./newsHeli').then((m) => {
      newsHeli = new m.NewsHeli({ scene, lou: catHolder.position, solid: viewer.solid, ready: (o) => renderer.compileAsync(o, camera, scene) });
    });
  }
  newsHeli?.update(dt, see);
}
const newsDesk = (): NewsDesk => {
  const p = catHolder.position;
  const s = onRealMap ? sinceMidnight(Date.now()) : null;
  const w = world.weather.state;
  return { stats: S.stats, homes: S.homes.length, cars: S.cars.length, stars: wanted.stars, place: placeName(world.getZoneName(p.x, p.z)), sky: !!newsHeli?.there, night: world.atmosphere.night > 0.5, weather: w.rain > 0.2 ? 'rain' : w.dust > 0.3 ? 'dust' : '', toMidnight: s === null || s > 600 ? null : -s / 60 };
};
void import('./crashes').then((m) => {
  crashes = new m.Crashes({
    scene, camera, cars: world.trafficVehicles, driving, lou: catHolder.position,
    toast: showToast,
    boom: (near) => sfx.playBoom(near),
    shake: (n) => void (reduceMotion() || (camShake = Math.max(camShake, n))),
    ready: (o) => renderer.compileAsync(o, camera, scene),
    burst: (...a) => driveFx.crash(...a),
    thrown: blownOut,
    treated: () => care.treated(),
    ran: () => {
      S.stats.knockdowns += 1;
      degen.add(75, 'Pedestrian Bowling');
      crime(1);
      sfx.playBusted();
    },
    hero: () => {
      S.cash += 100;
      sfx.playCash();
      degen.add(250, 'Volunteer Firefighter');
      showToast('The fire is out. The radio: “Whoever is driving Engine 32: good work. Now bring it back.” $100 from a grateful tourist.', 5200);
      updateHUD();
    },
    broke: () => {
      sfx.playCrash();
      sfx.playWhoosh(1);
      degen.add(75, 'Water Feature');
      viewer.noises.push({ x: catHolder.position.x, z: catHolder.position.z, kind: 'crash' });
      showToast('That was a fire hydrant. The water goes thirty feet up, and so does a cat who steps in it.', 4600);
    },
    lift: (vy) => {
      if (driving.active || riding || viewer.indoors) return false;
      if (isGrounded) {
        sfx.playWhoosh(0.8);
        degen.add(40, 'Old Faithful');
      }
      catVelocity.y = vy;
      isGrounded = false;
      return true;
    },
    blown: (dx, dz, hard) => {
      if (driving.active || riding) return;
      startRagdoll(new THREE.Vector3(dx * 9 * hard, 3 + 4 * hard, dz * 9 * hard));
    },
    bowl: (x, z, r) => {
      viewer.noises.push({ x, z, kind: 'blast', r });
      let n = 0;
      for (const npc of crowd.allPeople()) {
        const dx = npc.mesh.position.x - x, dz = npc.mesh.position.z - z;
        if (npc.knock || dx * dx + dz * dz > r * r) continue;
        crowd.knockdown(npc, dx, dz, 6);
        n++;
      }
      return n;
    },
  });
}).catch(() => {}); // (without it the cars only dent)
/** His car blew up under him. */
function blownOut(car: TrafficCar): void {
  const { x, y, z } = car.mesh.position, own = money.ofCar(car);
  const riderLeft = cab?.reading().state === 'riding';
  driving.exit(tmpV, []);
  cab?.update(0, { impact: 0, nearMiss: 0 });
  money.wrecked(car);
  sfx.stopEngine();
  btnBus.innerHTML = 'Ride <kbd>G</kbd>';
  degen.add(300, 'Hot Wheels');
  catHolder.position.set(x, y + 1.9, z);
  const u = Math.random() * Math.PI * 2;
  startRagdoll(new THREE.Vector3(Math.cos(u) * 6, 8, Math.sin(u) * 6));
  const singed = 'He is singed and he is up. One more like that and he is out cold.';
  care.hurt(0.6, own ? `That was all of the ${money.nameOf(own)}. ${singed}` : riderLeft ? `His fare walks from here. ${singed}` : singed, own ? `That was one of his nine lives, and all of the ${money.nameOf(own)}.` : riderLeft ? 'That was one of his nine lives. His fare walks from here.' : 'That was one of his nine lives.');
}
const camWant = new THREE.Vector3();
const camLook = new THREE.Vector3();
/** Mode changes (into a car, onto a ride, out again) glide the boom length and the aim instead of cutting (src/gameCamera.ts). */
const camDistBlend = new BlendNum();
const camAimBlend = new BlendVec();
const camAimWant = new THREE.Vector3();

/** The solid boxes around Lou, for him and his camera. */
const nearSolids = new NearSolids();
/** How far back Lou is drawn so that his head stays out of the wall he faces: wanted this frame (x and z of the world), and now. */
const headWant = { x: 0, z: 0 };
/** How far a bridge's wall or pier moves him. */
const bridgeShove = { x: 0, z: 0 };
const headBack = { x: 0, z: 0 };
const crowdSolids = new NearSolids();
/** And round the car he drives, which asks about them for each wheel and corner. */
const driveSolids = new NearSolids();
viewer.solid = (x, y, z) => crowdSolids.along(world.colliders, x, z).some((c) => c.maxX > x - 0.25 && c.minX < x + 0.25 && c.maxZ > z - 0.25 && c.minZ < z + 0.25 && c.minY < y + 1.5 && c.topY > y + 0.45);

/**
 * First hit (as a 0..1 fraction of the segment) of the camera boom against the world's boxes: walls,
 * ceilings and solid buildings, so the camera stays inside a casino instead of showing its outside.
 * Thin posts are skipped (the camera would pop on every lamp), and so is any box the cat's head is in, and a row of slot machines (they turn see-through).
 */
function boomHit(ax: number, ay: number, az: number, bx: number, by: number, bz: number, r = 0): number {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const x0 = Math.min(ax, bx) - r;
  const x1 = Math.max(ax, bx) + r;
  const z0 = Math.min(az, bz) - r;
  const z1 = Math.max(az, bz) + r;
  let best = 1;
  for (const box of nearSolids.along(world.colliders, ax, az, bx, bz)) {
    if (box.maxX < x0 || box.minX > x1 || box.maxZ < z0 || box.minZ > z1) continue;
    if (box.see || (box.maxX - box.minX < 0.9 && box.maxZ - box.minZ < 0.9)) continue;
    // `r` = a clearance around every box (the camera is a small ball, not a point): the walls are that much thicker for it
    const minX = box.minX - r;
    const maxX = box.maxX + r;
    const minY = box.minY - r;
    const topY = (box.seeOver ? box.minY + (box.topY - box.minY) * box.seeOver : box.topY) + r;
    const minZ = box.minZ - r;
    const maxZ = box.maxZ + r;
    if (ax > minX && ax < maxX && az > minZ && az < maxZ && ay > minY && ay < topY) continue;
    let tmin = 0;
    let tmax = best;
    // slab test per axis
    if (Math.abs(dx) < 1e-6) {
      if (ax < minX || ax > maxX) continue;
    } else {
      let t1 = (minX - ax) / dx;
      let t2 = (maxX - ax) / dx;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }
    if (Math.abs(dy) < 1e-6) {
      if (ay < minY || ay > topY) continue;
    } else {
      let t1 = (minY - ay) / dy;
      let t2 = (topY - ay) / dy;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }
    if (Math.abs(dz) < 1e-6) {
      if (az < minZ || az > maxZ) continue;
    } else {
      let t1 = (minZ - az) / dz;
      let t2 = (maxZ - az) / dz;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }
    if (tmin < best) best = tmin;
  }
  return best;
}

/** Clearance (metres) the camera keeps from walls and ceilings on a mouse or pad; a touch screen keeps the old point camera. */
const CAM_CLEARANCE = 0.22;
/** On foot, running, with less than this much boom before a wall (metres) the camera swings up over it; it comes back down once the plain boom has this much. */
const SWING_CRUSH = 1.5;
const SWING_RELEASE = 1.9;
/** Standing still it swings only when the plain boom would put it inside the thing behind him: a row of slot machines, say, whose backs then filled the screen. */
const SWING_INSIDE = 0.9;
/** And only for a view as near as the game opens with, or a little farther (metres): from far out the swing went ten metres up over a fence, and he was a speck. */
const SWING_STILL = 6;
/** The camera's swing (radians added to the player's pitch) over a wall or under a ceiling: where it is, and where it is going (src/gameCamera.ts `chooseSwing`). */
let camSwing = 0;
let camSwingWant = 0;
let camSwingTick = 0;
/** On foot the view aims a little ahead of him in the way he runs (src/gameCamera.ts `lookAhead`): metres east and south of him, eased. */
let camLeadX = 0;
let camLeadZ = 0;

// Drag to orbit, smooth wheel / pinch zoom (src/mouseCam.ts).
const orbitCamera = (dYaw: number, dPitch: number) => {
  if (dYaw || dPitch) [lookAway, lookedAt] = [null, elapsed];
  camYaw += dYaw;
  // Past the lowest pitch a mouse or pad drag tilts the aim up at the towers (the camera stays put); a touch screen keeps the old floor.
  const o = orbitPitch(camPitch, camLookUp, dPitch, !touchUi);
  camPitch = o.pitch;
  camLookUp = o.lookUp;
};
installMouseCamera(canvas, {
  orbit: orbitCamera,
  getDist: () => camDist,
  setDist: (d) => (camDist = d),
  setDragging: (on) => (isDragging = on),
});

// Touch: virtual stick + jump for phones/tablets
const stick = { x: 0, y: 0, id: -1 };
const touchUi = window.matchMedia('(pointer: coarse)').matches;
setLegacyEase(touchUi); // a touch screen keeps the old camera eases exactly: this camera work is for the mouse and the gamepad
/** Touch: the round button on the thumb's corner is Jump on foot and the handbrake (held, like Space) in a car. */
let touchJump: HTMLButtonElement | null = null;
let touchBrakeHeld = false;
function syncTouchJump(): void {
  if (!touchJump) return;
  const brake = driving.active;
  if (touchJump.classList.contains('is-brake') === brake) return;
  touchJump.classList.toggle('is-brake', brake);
  touchJump.textContent = brake ? 'Brake' : 'Jump';
  touchJump.setAttribute('aria-label', brake ? 'Handbrake (hold)' : 'Jump');
  if (!brake && touchBrakeHeld) {
    touchBrakeHeld = false;
    touchJump.classList.remove('is-down');
    keys.delete('Space');
  }
}
if (touchUi) {
  const stickEl = $('touch-stick');
  const knob = $('touch-knob');
  const jumpBtn = $<HTMLButtonElement>('touch-jump');
  touchJump = jumpBtn;
  stickEl.hidden = false;
  jumpBtn.hidden = false;
  const move = (e: PointerEvent) => {
    const r = stickEl.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    stick.x = dx;
    stick.y = dy;
    knob.style.transform = `translate(${dx * 34}px, ${dy * 34}px)`;
  };
  stickEl.addEventListener('pointerdown', (e) => {
    stick.id = e.pointerId;
    stickEl.setPointerCapture(e.pointerId);
    move(e);
  });
  stickEl.addEventListener('pointermove', (e) => {
    if (e.pointerId === stick.id) move(e);
  });
  const end = () => {
    stick.x = 0;
    stick.y = 0;
    stick.id = -1;
    knob.style.transform = '';
  };
  stickEl.addEventListener('pointerup', end);
  stickEl.addEventListener('pointercancel', end);
  jumpBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (driving.active) {
      jumpBtn.setPointerCapture(e.pointerId); // the lift is heard even if the thumb slid off
      jumpBtn.classList.add('is-down');
      touchBrakeHeld = true;
      keys.add('Space');
    } else jumpQueued = true;
  });
  const brakeUp = () => {
    if (!touchBrakeHeld) return;
    touchBrakeHeld = false;
    jumpBtn.classList.remove('is-down');
    keys.delete('Space');
  };
  jumpBtn.addEventListener('pointerup', brakeUp);
  jumpBtn.addEventListener('pointercancel', brakeUp);
  jumpBtn.addEventListener('contextmenu', (e) => e.preventDefault());
}

const TIME_ORDER: TimePreset[] = ['day', 'sunset', 'night', 'auto'];
const TIME_LABELS: Record<TimePreset, string> = { day: 'Mojave Day', sunset: 'Golden Sunset', night: 'Neon Night', auto: 'Auto Cycle' };
function updateMoodButton(): void {
  btnMood.innerHTML = `${TIME_LABELS[world.getTimePreset()]} <kbd>T</kbd>`;
}
function cycleTimePreset(): void {
  const next = TIME_ORDER[(TIME_ORDER.indexOf(world.getTimePreset()) + 1) % TIME_ORDER.length];
  world.setTimePreset(next);
  updateMoodButton();
  showToast(`Time of day: ${TIME_LABELS[next]}`);
}

/**
 * The cat was put somewhere else (a reset, a bust, a new run): with a tile pack set (`?tilepack=`) the tiles around that spot are first in line, and the
 * meta there is fetched first (streaming.ensureLoaded). Nothing happens, and no promise is made, without tile data. Not waited for: the game goes on.
 */
function landedAt(x: number, z: number): void {
  if (world.streaming.hasTileData()) void world.streaming.ensureLoaded(x, z);
}

function resetCat(): void {
  if (riding) exitRide();
  if (driving.active) exitCar();
  catHolder.position.copy(world.resetPoint);
  landedAt(catHolder.position.x, catHolder.position.z);
  catVelocity.set(0, 0, 0);
  showToast(isRealMap(location.search) ? 'Back where you started' : 'Back at the Bellagio Fountains');
}

/**
 * "Stuck? Get me out" [U], in the pause menu: the way out of any place the world traps Lou in. Gets him out of whatever
 * he is in or on (seat, ride, car, ragdoll), then puts him on the nearest open street spot (src/unstick.ts).
 */
function unstick(): void {
  if (restaurants.cat.state === 'eating') restaurants.getUp();
  if (riding) exitRide();
  if (driving.active) exitCar();
  endRagdoll();
  const p = catHolder.position;
  const spot = isRealMap(location.search)
    ? (({ lou, id }) => ({ x: lou[0], z: lou[1], name: id }))(nearestPlace(p.x, p.z))
    : nearestSafeSpot(p.x, p.z, world.colliders);
  catHolder.position.set(spot.x, 0.2, spot.z);
  catVelocity.set(0, 0, 0);
  isGrounded = false;
  jumpQueued = false;
  showToast(`Unstuck. Lou is back on ${spot.name}.`);
}

const guard = (fn: () => void) => () => {
  if (started && !anyDialogOpen() && !rideSkip.busy) fn();
};
btnPuff.addEventListener('click', guard(() => triggerSmokeOrVape(1.2)));
btnDevice.addEventListener('click', guard(toggleDevice));
btnBeg.addEventListener('click', guard(triggerBeg));
btnSteal.addEventListener('click', guard(triggerSteal));
btnDance.addEventListener('click', guard(triggerDance));
btnBus.addEventListener('click', guard(toggleRide));
btnInteract.addEventListener('click', guard(triggerInteract));
btnMood.addEventListener('click', guard(cycleTimePreset));
// Weather (world/weather.ts): the menu button steps through the moods; Auto lets the Mojave decide.
const WEATHER_CYCLE: WeatherMode[] = ['auto', 'clear', 'cloudy', 'dusty', 'storm'];
function updateWeatherButton(): void {
  btnWeather.textContent = WEATHER_LABELS[world.weather.getMode()];
  btnWeather.title = `Weather: ${WEATHER_CYCLE.map((m) => WEATHER_LABELS[m]).join(', ')}`;
}
btnWeather.addEventListener('click', () => {
  const cur = world.weather.getMode();
  const next = WEATHER_CYCLE[(WEATHER_CYCLE.indexOf(cur) + 1) % WEATHER_CYCLE.length];
  world.weather.setMode(next);
  updateWeatherButton();
  showToast(`Weather: ${WEATHER_LABELS[next]}`);
});
updateWeatherButton();
// The Sound switch and the volume are remembered between visits (src/audioPrefs.ts).
btnSound.textContent = sfx.enabled ? 'Sound: On' : 'Sound: Off';
mountVolumeSlider(btnSound.closest('.setting-row'));
mountEffectsSlider(btnSound.closest('.setting-row'));
mountMusicSlider(btnSound.closest('.setting-row'));
btnSound.addEventListener('click', () => {
  sfx.enabled = !sfx.enabled;
  saveSoundOn(sfx.enabled);
  btnSound.textContent = sfx.enabled ? 'Sound: On' : 'Sound: Off';
});

/** What [F] does at the prompt that shows, for the key bar (src/hud.ts). */
let promptUse: UseKind | null = null;

// Key hints, context button, menu, title screen (src/hud.ts).
new Hud({
  started: () => started,
  context: () => ({
    prompt: promptEl.hidden ? '' : (promptEl.textContent ?? ''),
    use: promptUse,
    riding: !!riding,
    seated: !!riding?.casual,
    skip: !!riding?.skipTo?.(),
    driving: driving.active,
    flying: !!riding?.fly,
    eating: restaurants.cat.state === 'eating',
    vape: S.deviceMode === 'vape',
    mod: S.hasVapeMod,
    trick: S.deviceMode === 'vape' ? TRICK_SHORT[TRICK_ORDER[nextTrick]] : '',
  }),
  orbit: orbitCamera,
  graphics,
  ambience,
  sfx,
});

// Lou's smartphone: [P] / the phone button / View on a controller (src/phone.ts).
const phone = new Phone({
  started: () => started,
  state: () => S,
  zone: () => world.getZoneName(catHolder.position.x, catHolder.position.z),
  daylight: () => world.getDaylightLabel(),
  cat: () => ({ x: catHolder.position.x, z: catHolder.position.z, yaw: catYaw }),
  features: world.mapFeatures,
  mapLayer: world.streaming.mapLayer,
  mapBase: () => realBase,
  markers: () => {
    const out: MapMarker[] = [...world.staticMarkers, ...(onRealMap ? doorMarkers(world.staticMarkers) : []), ...(onRealMap ? homePins(S.homes) : []), ...(strays?.markers() ?? []), ...missions.markers2D(), ...(cab?.markers2D() ?? []), ...(doorCat?.markers2D() ?? []), ...money.markers(), ...(careWay?.carePins(catHolder.position.x, catHolder.position.z) ?? [])];
    if (toDoor) out.push(doorPin(toDoor));
    for (const bus of world.deuceBuses) out.push({ x: bus.mesh.position.x, z: bus.mesh.position.z, color: '#ffcc33', shape: 'square', size: 2.6 });
    return out;
  },
  stars: () => wanted.stars,
  blocked: () => casino.isOpen() || money.isOpen() || abcShop.isOpen() || bowling.isOpen() || !!golf?.isOpen() || boutique.isOpen() || restaurants.isOpen() || menuOpen(),
  onFoot: () => !riding && !driving.active && !rag.active && restaurants.cat.state !== 'eating',
  pose: (clip, at) => motion.holdPose(clip ? actions[clip] : null, at),
  model: () => catModel,
  toast: showToast,
  sound: (k) => sfx.playPhone(k),
  getTime: () => world.getTimePreset(),
  setTime: (p) => {
    world.setTimePreset(p);
    updateMoodButton();
  },
  party: { start: () => startParty(false), left: () => party?.left ?? null },
  wallet: (el) => money.wallet(el),
  work: (el) => doorCat?.open(el),
  scene,
  photo: {
    canvas,
    camera,
    cat: catHolder,
    catYaw: () => catYaw,
    // one frame drawn now, so the photo can read the canvas in the same task
    render: () => (composer ? composer.render(0) : drawScene()),
  },
});

// Dragging a window edge fires dozens of resizes a second: resize the buffers once per frame at most.
let resizeQueued = false;
window.addEventListener('resize', () => {
  if (resizeQueued) return;
  resizeQueued = true;
  requestAnimationFrame(() => {
    resizeQueued = false;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer?.setSize(window.innerWidth, window.innerHeight);
    resizeOutputPass(output, window.innerWidth, window.innerHeight);
  });
});
window.addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) save();
});

// ---------------------------------------------------------------- physics
function resolveCatPhysics(dt: number, moveDir: THREE.Vector3, sprinting: boolean): void {
  const maxSpeed = (sprinting ? 9.0 : 5.2) * (buff.t > 0 ? buff.speed : 1) * (hasPerk(S, 'zoomies') ? 1.1 : 1) * wadeFactor(catHolder.position);
  const accel = isGrounded ? 24 : 10;
  const steering = pounceTimer <= 0 && !rag.active;
  if (!steering) {
    if (isGrounded) {
      const f = Math.max(0, 1 - dt * (rag.active && rag.kind === 'hit' ? 2.5 : 6));
      catVelocity.x *= f;
      catVelocity.z *= f;
    }
  } else if (moveDir.lengthSq() > 0.001) {
    catVelocity.x = THREE.MathUtils.lerp(catVelocity.x, moveDir.x * maxSpeed, Math.min(1, accel * dt));
    catVelocity.z = THREE.MathUtils.lerp(catVelocity.z, moveDir.z * maxSpeed, Math.min(1, accel * dt));
    catYaw = motion.steer(catYaw, Math.atan2(moveDir.x, moveDir.z), dt);
  } else {
    const drag = isGrounded ? 12 : 2;
    catVelocity.x = THREE.MathUtils.lerp(catVelocity.x, 0, Math.min(1, drag * dt));
    catVelocity.z = THREE.MathUtils.lerp(catVelocity.z, 0, Math.min(1, drag * dt));
  }
  wadeCurrent(catHolder.position, catVelocity, dt, isGrounded);
  if (steering && (keys.has('Space') || jumpQueued) && (isGrounded || coyoteTimer > 0)) {
    catVelocity.y = 7.4;
    isGrounded = false;
    coyoteTimer = 0;
  }
  jumpQueued = false;
  catVelocity.y -= 18.5 * dt;

  const pos = catHolder.position;
  // walls, steps, floors and ceilings: src/catPhysics.ts (the walkability check runs the same function)
  // a moving stair carries him along on top of his own steps (0 anywhere else)
  const { x: beltX, z: beltZ } = viewer.belt;
  catVelocity.x += beltX;
  catVelocity.z += beltZ;
  const cars = onRealMap ? standingCarBoxes([...world.trafficVehicles, ...standingTraffic(farCars, pos)], pos) : [];
  const solids = nearSolids.along(world.colliders, pos.x, pos.z);
  const around = cars.length ? solids.concat(cars) : solids;
  const floorY = moveCat(pos, catVelocity, dt, around, playerGround(pos.x, pos.z, pos.y + CAT_STEP));
  if (raisedRoads.push(pos.x, pos.z, pos.y + CAT_STEP, pos.y + CAT_HEAD, CAT_RADIUS, bridgeShove)) {
    pos.x += bridgeShove.x;
    pos.z += bridgeShove.z;
  }
  if (catVelocity.x) catVelocity.x -= beltX;
  if (catVelocity.z) catVelocity.z -= beltZ;
  if (pos.y <= floorY) {
    pos.y = floorY;
    const impact = catVelocity.y;
    if (rag.active && impact < -4) {
      catVelocity.y = -impact * 0.42;
      isGrounded = false;
      sfx.playMeow();
    } else {
      catVelocity.y = 0;
      isGrounded = true;
    }
    coyoteTimer = 0.12;
  } else {
    isGrounded = false;
    coyoteTimer = Math.max(0, coyoteTimer - dt);
  }
  if (isGrounded && !rag.active) headRoom(pos, catYaw, around, headWant, REAL_MAP ? drawnWalls : undefined, raisedRoads);

  // Cats don't swim: bounce out of fountains, canals and pools
  for (const wz of world.waterZones) {
    if (pos.x < wz.minX || pos.x > wz.maxX || pos.z < wz.minZ || pos.z > wz.maxZ) continue;
    if (pos.y > wz.y + 0.35 || pos.y < wz.y - 1) continue;
    const dl = pos.x - wz.minX;
    const dr = wz.maxX - pos.x;
    const dn = pos.z - wz.minZ;
    const ds = wz.maxZ - pos.z;
    const m = Math.min(dl, dr, dn, ds);
    if (m === dl) pos.x = wz.minX - 0.9;
    else if (m === dr) pos.x = wz.maxX + 0.9;
    else if (m === dn) pos.z = wz.minZ - 0.9;
    else pos.z = wz.maxZ + 0.9;
    pos.y = wz.y + 0.2;
    catVelocity.set(0, 4.5, 0);
    splashOut(wz.name, wz.y);
  }
  keepDry(pos);
}

function splashOut(name: string, y: number): void {
  soundscape.splash();
  sfx.playMeow();
  smokeSystem.spawnWisp(tmpV.copy(catHolder.position).setY(y + 0.3), catVelocity, true);
  showToast(`SPLASH! The ${name} — cats don't swim.`);
}

/** `?map=real`: walking, the shore stops him as a rail would; jumping or falling in, he splashes and is put back on it. */
function keepDry(pos: THREE.Vector3): void {
  // landing on it this frame, or about to (a jump that only passes over a narrow channel is left alone)
  const falling = isGrounded ? catWasInAir : catVelocity.y < 0 && pos.y < 0.4;
  catWasInAir = !isGrounded;
  if (!realWater || (!isGrounded && !falling)) return;
  // the map's water is under the sky: the pool on the roof of Paris is not in the casino under it
  if (world.isIndoors(pos)) return;
  if (falling) {
    const body = realWater.at(pos.x, pos.y, pos.z);
    if (body) {
      const [x, z] = realWater.shore(pos.x, pos.z, 0.6);
      pos.set(x, 0.2, z);
      catVelocity.set(0, 4.5, 0);
      catWasInAir = false;
      splashOut(body.n, 0);
      return;
    }
  }
  const out = realWater.push(pos.x, pos.y, pos.z, CAT_BY_WATER);
  if (!out) return;
  // the water lies the other way from the push: look that far to name it
  const k = CAT_BY_WATER / (Math.hypot(out[0], out[1]) || 1);
  const name = (realWater.at(pos.x, pos.y, pos.z) ?? realWater.at(pos.x - out[0] * k, pos.y, pos.z - out[1] * k))?.n;
  pos.x += out[0];
  pos.z += out[1];
  if (name && performance.now() > waterToastAt) {
    waterToastAt = performance.now() + 8000;
    showToast(`The ${name}. Lou does not do water.`);
  }
}

function vehicleBumps(): void {
  const p = catHolder.position;
  if (p.y > 3) return;
  for (const car of world.trafficVehicles) {
    const along = car.axis === 'z' ? Math.abs(p.z - car.mesh.position.z) : Math.abs(p.x - car.mesh.position.x);
    const across = car.axis === 'z' ? Math.abs(p.x - car.mesh.position.x) : Math.abs(p.z - car.mesh.position.z);
    // the true-size Strip runs aslant for half its length: there the car's own box counts
    if (p.y < 1.8 && (REAL_MAP ? overDeuce(car, p.x, p.z, 1.2) : across < 1.2 && along < car.halfLen) && car.speed > 1 && !rag.active) {
      const side = car.axis === 'z' ? Math.sign(p.x - car.laneX || 1) : Math.sign(p.z - car.laneX || 1);
      const fwd = car.dir * car.speed * 0.9;
      if (car.speed > 5) {
        startRagdoll(car.axis === 'z' ? new THREE.Vector3(side * 6, 7 + car.speed * 0.25, fwd) : new THREE.Vector3(fwd, 7 + car.speed * 0.25, side * 6));
        degen.add(Math.round(car.speed * 8), 'Hood Ornament');
        if (onRealMap) care.hurt(Math.min(0.5, 0.12 + car.speed * 0.016), 'SPLAT… just kidding. He walks it off.', 'SPLAT. That was one of his nine lives.');
        else showToast('SPLAT… just kidding. Nine lives, baby.');
      } else {
        catVelocity.y = 5.8;
        if (car.axis === 'z') catVelocity.x = side * 7.4;
        else catVelocity.z = side * 7.4;
        showToast('HONK! Use the skybridges or crosswalks, kitty.');
      }
      sfx.playMeow();
    }
  }
  for (const bus of world.deuceBuses) {
    if (!bus.driven && bus.speed > 1.5 && bus.stopTimer <= 0 && !rag.active && !waitingStop && Math.abs(p.y - bus.mesh.position.y) < 2.2 && overDeuce(bus, p.x, p.z, 1.5)) {
      const s = Math.sin(bus.mesh.rotation.y);
      const c = Math.cos(bus.mesh.rotation.y);
      const side = Math.sign((p.x - bus.mesh.position.x) * c - (p.z - bus.mesh.position.z) * s || 1) * 7;
      startRagdoll(new THREE.Vector3(c * side + s * 8, 9, -s * side + c * 8));
      degen.add(120, 'Deuce Bumper Sticker');
      sfx.playMeow();
      if (onRealMap) care.hurt(0.45, 'Flattened by The Deuce. Next time wait at a gold stop and press [G].', 'Flattened by The Deuce, and that was one of his nine lives.');
      else showToast('Flattened by The Deuce. Next time wait at a gold stop and press [G].');
    }
  }
}

function chaosStep(dt: number, moving: boolean): void {
  const p = catHolder.position;
  if (pounceTimer > 0) {
    pounceTimer -= dt;
    pounceHits();
  }
  if (rag.active) {
    rag.t += dt;
    const speed = Math.hypot(catVelocity.x, catVelocity.z);
    if (speed > 5) pounceHits();
    if (rag.thud > 0 && (rag.thud -= dt) <= 0) soundscape.steps.land(soundscape.steps.surface, 0.25);
    if (catModel && rag.kind === 'hit') {
      if (!isGrounded) {
        catModel.rotation.x += rag.spin.x * dt;
        catModel.rotation.y += rag.spin.y * dt;
        catModel.rotation.z += rag.spin.z * dt;
      } else {
        rag.spin.multiplyScalar(Math.max(0, 1 - dt * 4));
        catModel.rotation.x = THREE.MathUtils.lerp(catModel.rotation.x, 0, dt * 6);
        catModel.rotation.z = THREE.MathUtils.lerp(catModel.rotation.z, Math.PI / 2, dt * 6);
        catModel.position.y = THREE.MathUtils.lerp(catModel.position.y, 0.12, dt * 6);
      }
    }
    // a hit ends on its own after a few seconds; a flop lasts until he is moved (or Z again): he rolls up (catMotion's GetUp)
    if (!care.down && (rag.kind === 'flop' ? rag.t > 1.2 && moving : (rag.t > 1.2 && isGrounded && speed < 0.8 && moving) || rag.t > 6)) {
      endRagdoll();
      if (catModel) catModel.position.y = 0;
    }
  }
  // Knock over street props (Goat-Simulator rules: everything is a bowling pin)
  const kinds = props.hit(p, catVelocity, rag.active ? 0.6 : 0.42, rag.active ? 2 : 3.4);
  for (const k of kinds) {
    S.stats.propsSmashed += 1;
    sfx.playBusted();
    if (k === 'trash') degen.add(15, 'Trash Panda');
    else if (k === 'newsrack') degen.add(25, 'Breaking News');
    else if (k === 'cone') degen.add(10, 'Cone Zone');
    else if (k === 'urn') {
      degen.add(20, 'Ash Tray Toss');
      if (Math.random() < 0.3) {
        S.cigStash += 1;
        showToast('A perfectly good half-smoked butt fell out. (+1)');
      }
    } else degen.add(15, 'Vandal Cat');
  }
  // Air time
  if (!isGrounded && !riding) {
    airTime += dt;
    peakY = Math.max(peakY, p.y);
  } else if (airTime > 0) {
    if (airTime > 1.1) degen.add(Math.round(airTime * 40), 'Big Air');
    if (peakY - p.y > 6) degen.add(Math.round((peakY - p.y) * 12), 'Gravity Check');
    airTime = 0;
    peakY = p.y;
  }
}

/** The scene in words (src/describe.ts): the Y key, or "Describe my surroundings" in Settings > Keys & display. */
function describeNow(): string {
  const p = catHolder.position;
  const feet = (m: number) => Math.round(m * 3.28);
  const inReach: string[] = [];
  const shop = nearestShop();
  if (shop) inReach.push(`${shop.label} to shop at`);
  const game = nearestGame();
  if (game) inReach.push(`${game.label} to play${game.vipOnly && !S.vip ? ' (VIP only)' : ''}`);
  const offer = missions.nearbyOffer(p);
  if (offer) inReach.push(`a mission to start: ${offer.title}`);
  const ride = nearestRideable();
  if (ride) inReach.push(`${ride.label} to ride`);
  const seat = nearestRideable(true);
  if (seat && seat !== ride) inReach.push(`a ${seat.label.toLowerCase()} to sit on`);
  for (const q of world.cigPickups) if (q.stolenCooldown === 0 && q.position.distanceTo(p) < 3.2) inReach.push(`${q.label} to swipe`);
  if (!driving.active && driving.nearestCar(world.trafficVehicles, p)) inReach.push('a car to steal');
  let nearest: number | null = null;
  let tourists = 0;
  for (const t of crowd.tourists) {
    const d = t.mesh.position.distanceTo(p);
    if (d < 12) tourists++;
    if (nearest === null || d < nearest) nearest = d;
  }
  const act = crowd.nearestPerformer(p, 12);
  const doing = driving.active ? `driving a car at ${Math.round(Math.abs(driving.speed) * 2.237)} mph` : riding ? (riding.stateText ?? `on ${riding.label}`).toLowerCase() : restaurants.cat.state === 'eating' ? 'eating' : '';
  return describeSurroundings({
    place: `${placeName(world.getZoneName(p.x, p.z))}, ${world.getDaylightLabel()}`,
    doing,
    inReach,
    tourists,
    nearestTouristFeet: nearest !== null && nearest < 40 ? feet(nearest) : null,
    act: act ? PERFORMER_ACT[act.kind].name : null,
    chasing: crowd.guards.filter((g) => g.mode === 'chase').length,
    heat: Math.round(crowd.heat(p) * 100),
    goal: document.getElementById('goal-tracker')?.textContent ?? '',
    cash: S.cash,
    stash: S.cigStash,
  });
}

// ---------------------------------------------------------------- context prompt + zones
/** What [F] does where Lou is: the shop or the game in reach (pickInteract), as the prompt says it. */
function interactPrompt(shop: ReturnType<typeof pickInteract>['shop'], game: ReturnType<typeof pickInteract>['game']): string {
  promptUse = shop ? useOfShop(shop, catalogById(shop.catalog ?? '')?.items) : game ? 'gamble' : null;
  if (shop) {
    return shop.kind === 'store' || shop.kind === 'bowling' || shop.kind === 'golf' || shop.kind === 'bar' || shop.kind === 'talk'
      ? `Press [F] — ${shop.label}${shop.hint ? `: ${shop.hint}` : ''}`
      : shop.kind === 'abc'
        ? 'Press [F] — ABC Stores: packs, cartons, vapes & pods'
        : shop.kind === 'boutique'
          ? `Press [F] — ${shop.label} (swag = bigger tips)`
          : shop.kind === 'vip-host'
            ? S.vip
              ? 'VIP Lounge — you’re on the list'
              : `Press [F] — VIP Host (${vipProgress()})`
            : `Press [F] — ${shop.label}`;
  }
  if (game) return `Press [F] — ${game.label}${game.vipOnly && !S.vip ? ' (VIP only)' : ''}`;
  return '';
}


function updatePrompt(): void {
  let text = '';
  promptUse = null;
  const shopTalk = driving.active ? carCare.prompt(catHolder.position, careCar()!) : null;
  const foodPrompt = restaurants.promptFor(catHolder.position), own = driving.active ? money.ofCar(driving.car) : undefined;
  if (jail.phase === 'held') [text, promptUse] = [jail.prompt(S.cash), 'bail'];
  else if (foodPrompt && !driving.active && !riding) [text, promptUse] = [foodPrompt, 'eat'];
  else if (shopTalk) [text, promptUse] = [shopTalk, 'fix'];
  else if (driving.active && driving.spec.hover && sky.space) text = driving.craft ? 'Flying the Roadster • [W]/[S] forward/back • [A]/[D] turn • Space up • Shift down to land • [G] jump out' : 'Driving the Roadster • [W]/[S] gas/brake • [A]/[D] steer • hold Space to take off • [H] honk • [G] get out';
  else if (driving.active) text = cab?.prompt() ?? (own ? `Driving Lou’s ${money.nameOf(own)} — [W]/[S] gas/brake, [A]/[D] steer, Space handbrake, [H] honk, [G] to get out` : driving.spec.water ? 'Driving a fire engine — [W]/[S] gas/brake, [A]/[D] steer, hold [F] for the water cannon, [H] honk, [G] to bail' : 'Driving a stolen car — [W]/[S] gas/brake, [A]/[D] steer, Space handbrake, [H] honk, [G] to bail');
  else if (riding) {
    text = riding.status ? `${riding.ridingPrompt} • ${riding.status()}` : riding.ridingPrompt;
    if (riding.casual) {
      // sitting at a slot, a bar or a table: [F] still plays it from the seat
      const { shop, game } = pickInteract();
      if (shop || game) text = `${text} · ${interactPrompt(shop, game)}`;
    }
    if (riding.byF) promptUse = 'up';
  }
  else if (waitingStop) text = `Waiting for THE DEUCE at ${waitingStop.name} — ${deuceEta(waitingStop)}`;
  else if (missions.nearbyOffer(catHolder.position)) {
    promptUse = 'mission';
    text = `Press [F] — start mission: ${missions.nearbyOffer(catHolder.position)!.title}`;
    const ride = nearestRideable();
    const car = ride && carToTake();
    if (ride) text = `${text} · ${car ? carPrompt(car) : ride.boardPrompt}`; // (the marker by the BLVD lift hid the lift's own prompt)
  }
  else {
    const { shop, game } = pickInteract();
    const ride = nearestRideable();
    if (shop || game) {
      text = interactPrompt(shop, game);
    } else if (ride) {
      const car = carToTake();
      text = car ? carPrompt(car) : ride.boardPrompt;
    } else {
      for (const p of world.cigPickups) {
        if (p.stolenCooldown === 0 && p.position.distanceTo(catHolder.position) < 3.2) {
          text = `Press [Q] to swipe ${p.label} (+${p.amount})${p.insideCasino ? ' — guards are watching!' : ''}`;
          break;
        }
      }
      {
        // A bench or lounger in reach: sit. A car to steal (also [G]) wins over it; a tourist to hustle does not.
        // With a pack to swipe in reach as well, the swipe stays the prompt and the seat is added to it ([G] still sits).
        const seat = nearestRideable(true);
        const stop = nearestDeuceStop();
        if (stop && !carToTake()) text = `${text ? `${text} · or` : 'Press'} [G] to wait for THE DEUCE at ${stop.name}`;
        else if (seat && !stop && !carInReach()) {
          if (!text && seat.byF) promptUse = 'sit';
          text = text ? `${text} · or [G] to ${seat.kind === 'seat' ? 'sit' : 'ride'}` : seat.boardPrompt;
        }
      }
      if (!text) {
        for (const t of crowd.tourists) {
          if (t.mesh.position.distanceTo(catHolder.position) < 3.8) {
            text = t.hasCamera ? 'Press [B] — pose for a tourist photo (camera = big tips)' : t.hasCig && !t.cigStolen ? 'Press [B] to hustle or [Q] to swipe their cig' : 'Press [B] to hustle this tourist';
            break;
          }
        }
      }
      if (!text && performerTipCooldown <= 0) {
        // A street act pays a cut for working the crowd beside them (triggerBeg); say so, and how.
        const act = crowd.nearestPerformer(catHolder.position, 6);
        if (act) text = act.kind === 'slapper' ? 'Press [B] — take a promo card from the card slapper' : `Press [B] — work the crowd with the ${PERFORMER_ACT[act.kind].name} (a cut of the tips)`;
      }
      if (!text) {
        const w = viewer.life.nearest(catHolder.position.x, catHolder.position.z, 3.8);
        if (w >= 0) text = viewer.life.hasCamera(w) ? 'Press [B] — pose for a tourist photo (camera = big tips)' : 'Press [B] to hustle this tourist';
      }
      if (!text) {
        const car = carToTake();
        if (car) text = carPrompt(car);
      }
    }
  }
  promptEl.hidden = !text;
  if (text && promptEl.textContent !== text) promptEl.textContent = text;
}

/** The door the place text, the radar and the light over it lead to on the true-size map (realMap/doors.ts). */
let toDoor: Door | null = null;
let doorLight: DoorLight | null = null;
if (onRealMap) void import('./realMap/doorLight.ts').then((m) => (doorLight = new m.DoorLight(scene)));

/** The place's name, or where the real-size map has none the street's; from the air he is over it. */
function placeName(zone: string): string {
  const { x, y, z } = catHolder.position;
  const base = realBase;
  const name = base ? groundName(zone, () => base.nameAt(x, z)) : zone;
  return riding?.fly && y > 25 ? `Over ${name.replace(/^Off /, '')}` : name;
}
function trackZone(): void {
  // (up in a room he is nowhere near what is under it on the ground)
  const room = stay.room();
  if (room) {
    toDoor = null;
    zoneEl.textContent = `${room.hotel} • ${room.name} • ${world.getDaylightLabel()}`;
    return;
  }
  const z = world.getZoneName(catHolder.position.x, catHolder.position.z);
  if (z !== lastZone) {
    lastZone = z;
    if (z !== 'Las Vegas Boulevard' && !S.stats.zonesVisited.includes(z)) {
      S.stats.zonesVisited.push(z);
      if (started) showToast(`📍 Discovered: ${z} (${S.stats.zonesVisited.length} ${S.stats.zonesVisited.length === 1 ? 'spot' : 'spots'})`);
      goals.check(S);
    }
  }
  if (onRealMap) toDoor = chooseDoor(catHolder.position.x, catHolder.position.z, z, toDoor);
  const door = toDoor ? doorHint(catHolder.position.x, catHolder.position.z, toDoor) : '';
  zoneEl.textContent = `${placeName(z)} • ${world.getDaylightLabel()}${door && ` • ${door}`}`;
}

// ---------------------------------------------------------------- loop
let isPaused = false;
let rafId = 0;
let lastTime = performance.now();
let elapsed = 0;
/** Check build only (`__game.freeze`): the real-time loop is stopped and `simNow` is the page clock the world reads. */
let frozen = false;
let simNow = 0;
/** Where `resetSim` puts the page clock (ms) and the game's elapsed seconds. */
const SIM_T0 = 100000;
const SIM_E0 = 100;
/** Check build: every step reseeds Math.random (the check page defines `__reseed`) from its number since the last reset, so what one step rolls does not depend on how much the ones before it drew. */
let stepSeq = 0;
const reseed = (): void => (window as unknown as { __reseed?: (s: number) => void }).__reseed?.(++stepSeq);
let hudTimer = 0;
let saveTimer = 0;
let mapTimer = 0;
let zoneTimer = 0;

function pauseLoop(): void {
  if (isPaused) return;
  isPaused = true;
  cancelAnimationFrame(rafId);
}
/**
 * The loop starts once the Strip's shaders and Lou's are both linked (the Lou block calls this after warmLou). A frame drawn while the GPU was
 * still linking Lou's waited for it inside the render call: 2.6 to 5 seconds in which the page drew nothing at all, now spent drawing the
 * title screen's progress instead. The Strip behind the title card appears with "Ready" (before, it appeared when that waiting frame ended,
 * just before Ready).
 */
function startLoop(): void {
  if (!isPaused && rafId === 0) rafId = requestAnimationFrame(tick);
}
/** Called once by the first tick that has finished drawing (see firstFrameDrawn). */
let onFirstFrame: (() => void) | null = null;
/**
 * Resolves when the loop has drawn its first frame, so "Ready" is not announced just before a stretch of about a second in which the
 * page draws nothing (the first frame builds the GPU buffers and uploads the textures the title camera sees). It does not wait when no
 * frame is coming (a hidden or paused tab, the check's frozen loop), and gives up after 4 s so a stuck GPU can never hold the title card.
 */
function firstFrameDrawn(): Promise<void> {
  if (isPaused || frozen || document.hidden || rafId === 0) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const done = (): void => {
      window.clearTimeout(timer);
      onFirstFrame = null;
      resolve();
    };
    const timer = window.setTimeout(done, 4000);
    onFirstFrame = done;
  });
}
function resumeLoop(): void {
  if (!isPaused || frozen) return;
  isPaused = false;
  lastTime = performance.now();
  rafId = requestAnimationFrame(tick);
}
gameRoot.addEventListener('contentvisibilityautostatechange', (e) => {
  if ((e as Event & { skipped?: boolean }).skipped) pauseLoop();
  else resumeLoop();
});
document.addEventListener('visibilitychange', () => (document.hidden ? pauseLoop() : resumeLoop()));

const camForward = new THREE.Vector3();
const camRight = new THREE.Vector3();
const moveDir = new THREE.Vector3();
const tipPos = new THREE.Vector3();
const desiredTarget = new THREE.Vector3();
/** The chase camera follows its target at 6 per second (a lag of speed / 6 metres); aim ahead by 85% of that lag. */
const CHASE_LEAD = 0.85 / 6;
/** Extra distance (m) the chase camera pulls back at top speed. */
const CHASE_PULLBACK = 2.2;

/** Check build: stop the real-time loop for good; from here the world moves only through the hooks below, and performance.now() reads the sim clock. */
function freezeSim(): void {
  if (frozen) return;
  frozen = true;
  cancelAnimationFrame(rafId);
  simNow = lastTime;
  performance.now = () => simNow;
}

/** Frames in a row that threw: one logged line per streak, and after a second and a half the game says it's stuck. */
let frameErrors = 0;
function tick(now: number): void {
  if (isPaused || frozen) return;
  rafId = requestAnimationFrame(tick);
  try {
    const from = performance.now();
    step(now);
    world.worked(performance.now() - from);
    frameErrors = 0;
  } catch (e) {
    if (frameErrors++ === 0) {
      console.error('Frame error:', e);
      reportCrash('frame', e);
    }
    if (frameErrors === 90) showFatal('crash', e instanceof Error ? e.message : String(e));
  }
  onFirstFrame?.();
}

// ---- New Year's Eve (realMap/newYear.ts): the real one at midnight in Las Vegas, and one of his own from the phone on any night
let party: NewYear | null = null;
let partyComing = false;
let partyLook = 0;
function startParty(real: boolean): void {
  if (party || partyComing) return;
  partyComing = true;
  void import('./realMap/newYear.ts')
    .then((m) => {
      party = new m.NewYear({ scene, camera, height: () => renderer.domElement.height, toast: showToast, calm: reduceMotion, night: () => { if (world.getTimePreset() !== 'night') { world.setTimePreset('night'); updateMoodButton(); } }, look: lookThere, struck: (year) => { degen.add(year, 'Happy New Year'); soundscape.crowd.react(9); } }, real);
    })
    .catch(() => showToast('No fireworks right now. Try again in a moment.'))
    .finally(() => (partyComing = false));
}
/** On foot, standing in the open, his hand off the camera: the view turns to the show. */
function lookThere(x: number, z: number, up: number): void {
  if (touchUi || reduceMotion() || riding || driving.active || isDragging || elapsed - lookedAt < 2.5 || world.isIndoors(catHolder.position)) return;
  lookAway = { yaw: Math.atan2(-x, -z), up, left: 3.2 };
}
function tickParty(dt: number): void {
  party?.tick(dt);
  if (party?.over) {
    party.dispose();
    party = null;
  }
  if (!onRealMap || !started || (partyLook += dt) < 1) return;
  partyLook = 0;
  const s = sinceMidnight(Date.now());
  if (s !== null && s > -75 && s < 470) startParty(true);
}
/** What the night is, for whoever starts to play on it. */
function sayParty(): void {
  const s = onRealMap ? sinceMidnight(Date.now()) : null;
  if (s === null || s > -80 || !partyStreet(location.search)) return;
  const min = Math.ceil(-s / 60);
  showToast(`New Year’s Eve: the Boulevard is closed to cars tonight. Fireworks at midnight, in ${min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`}.`, 7000);
}

function step(now: number, render = true): void {
  // The menu pauses the game: the world still draws (settings show live) but its clock stands still.
  const dt = menuOpen() ? 0 : Math.max(0, Math.min(0.05, (now - lastTime) * 0.001));
  lastTime = Math.max(lastTime, now);
  if (frozen) simNow = lastTime;
  elapsed += dt;
  sweepKeep();
  pumpRestore(4);

  if (started) {
    if (trickCooldown > 0) trickCooldown -= dt;
    if (buff.t > 0) buff.t = Math.max(0, buff.t - dt);
    if (vapeChargeStart >= 0) {
      const held = elapsed - vapeChargeStart;
      stateEl.textContent = held > 3.2 ? 'TOO MUCH!' : `Charging ${'▮'.repeat(Math.min(8, Math.ceil(held * 3)))}`;
      if (held > 3.6) releaseVapeCharge();
    }
    if (buzzTimer > 0) buzzTimer = Math.max(0, buzzTimer - dt);
    if (performerTipCooldown > 0) performerTipCooldown -= dt;
    if (S.deviceMode === 'cig' && S.isLit) {
      S.cigBurn -= dt * 2.0 * (hasPerk(S, 'iron-lungs') ? 0.7 : 1);
      if (S.cigBurn <= 0) finishCig();
    }
  }

  // What the sidewalk crowd needs to know about Lou: how he is moving, and whether he is bowling people over
  viewer.catVel.copy(catVelocity);
  viewer.car.on = driving.active;
  viewer.riding = !!riding;
  viewer.pounce = started && !driving.active && !riding && (pounceTimer > 0 || (rag.active && Math.hypot(catVelocity.x, catVelocity.z) > 5));
  const lastNoise = viewer.noises.at(-1);
  setSpectacle();
  world.update(dt, elapsed, catHolder.position, camera, driving.active || riding !== null);
  tickParty(dt);
  // everybody has heard these now; what was knocked over just now is heard in the next frame
  if (lastNoise) viewer.noises.splice(0, viewer.noises.indexOf(lastNoise) + 1);
  scoreStreetKnocks();
  payWins();
  envLighting.update(world.atmosphere);
  // Phone out (or the Camera's photo mode): Lou's paws are busy and he can't run, so nobody may grab him.
  // The world keeps going (a hailed ride still drives up); chasers stop at arm's length and wait (npcs.ts).
  crowd.hold = started && phone.busy();
  crowd.update(dt, elapsed, catHolder.position, { onCaught, onEscaped });
  // People inside the big interiors (Bellagio, Venetian, Forum Shops, Luxor) aren't drawn from the street.
  for (const t of crowd.tourists) if (t.mesh.visible && hiddenIndoors(t.mesh.position.x, t.mesh.position.z)) t.mesh.visible = false;
  for (const t of crowd.guards) if (t.mesh.visible && hiddenIndoors(t.mesh.position.x, t.mesh.position.z)) t.mesh.visible = false;

  const seatAt = restaurants.update(dt, elapsed, catHolder.position);
  doorCat?.update(dt, jolt);
  jolt = 0;
  carryProps.update(dt, !started || !!seatAt || restaurants.burger.visible || driving.active || anyDialogOpen());
  if (seatAt && started) {
    const moving = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some((k) => keys.has(k));
    if (moving) restaurants.getUp();
    catHolder.position.copy(seatAt.pos);
    catYaw = seatAt.yaw;
    catVelocity.set(0, 0, 0);
  } else if (driving.active) {
    // gas and brake together: the one against the motion wins; left and right together: the one pressed last steers (driveModel.ts)
    const throttle = started && !anyDialogOpen() ? pedals(keys.has('KeyW') || keys.has('ArrowUp'), keys.has('KeyS') || keys.has('ArrowDown'), driving.speed) - stick.y + (started && !anyDialogOpen() ? padPedals(padDrive.gas, padDrive.brake, driving.speed) : 0) : 0;
    // the controller's stick and triggers are analog (half a push, half a turn): src/padDrive.ts, added to the keys and the touch stick here, so driveModel.ts is as it was
    const steer = started && !anyDialogOpen() ? steerKeys(keys, ['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']) - stick.x - padDrive.steer : 0;
    const held = (...k: string[]): number => (started && !anyDialogOpen() && k.some((q) => keys.has(q)) ? 1 : 0);
    const lift = driving.spec.hover ? held('Space') - held('ShiftLeft', 'ShiftRight') : 0;
    if (lift) jumpQueued = false;
    Object.assign(carKeys, { throttle: THREE.MathUtils.clamp(throttle, -1, 1), steer: THREE.MathUtils.clamp(steer, -1, 1), lift });
    if (driving.spec.water && held('KeyF')) crashes?.cannon(driving.car!, dt);
    crashes?.plough(dt); // before it moves, or it would stop dead against the hydrant it takes with it
    const vBeforeX = driving.velocity.x; // the hit's push is the change of velocity across the step: it says where on the body it landed (carDent.ts)
    const vBeforeZ = driving.velocity.z;
    const res = driving.update(dt, { throttle: THREE.MathUtils.clamp(throttle, -1, 1), steer: THREE.MathUtils.clamp(steer, -1, 1), handbrake: keys.has('Space') && !driving.spec.hover, lift }, driveSolids.along(world.colliders, catHolder.position.x, catHolder.position.z), world.trafficVehicles, world.deuceBuses);
    if (driving.governor.reading.announce) showToast(`Road ahead is still loading: top speed ${toMph(driving.governor.reading.cap)} mph for now`, 3600); // the toast is a polite live region
    if (res.wrecked) return void wreckRoadster();
    if ((res.landed ?? 0) > 1.5) {
      sfx.playWhoosh(0.5);
      if (!reduceMotion()) camShake = Math.max(camShake, Math.min(0.3, res.landed! * 0.04));
    }
    crashes?.struck(driving.knocks);
    if (res.crashed) {
      sfx.playCrash();
      world.panicTraffic(catHolder.position.x, catHolder.position.z);
      const wreck = driving.car!;
      const worse = THREE.MathUtils.clamp((res.impact - 5) * 0.0125, 0.02, 0.32); // each hard hit wrecks it a little more: five or six at street speed, three flat out
      if (crashes) crashes.hurt(wreck, worse);
      else wreck.dmg = Math.min(1, (wreck.dmg ?? 0) + worse);
      dentCar(wreck.mesh, hitFromImpulse(driving.velocity.x - vBeforeX, driving.velocity.z - vBeforeZ, driving.heading, wreck.halfLen, 0.95, res.impact)); // and the body shows it
      const nose = driving.d.forward < 0 ? -1 : 1;
      driveFx.crash(wreck.mesh.position.x + Math.sin(driving.heading) * wreck.halfLen * 0.8 * nose, wreck.mesh.position.y, wreck.mesh.position.z + Math.cos(driving.heading) * wreck.halfLen * 0.8 * nose, driving.velocity.x, driving.velocity.z, wreck.color ?? 0x9aa0a6);
      degen.add(30, 'Fender Bender');
      viewer.noises.push({ x: catHolder.position.x, z: catHolder.position.z, kind: 'crash' });
    }
    if (res.impact > 2) {
      if (!reduceMotion()) camShake = Math.max(camShake, Math.min(0.45, res.impact * 0.035)); // a knock, scaled by how hard
      if (res.impact > 4 && elapsed - lastBumpHonk > 1.6) {
        lastBumpHonk = elapsed;
        if (!world.honkTraffic(catHolder.position.x, catHolder.position.z, 18)) sfx.playHonk(); // the other driver
      }
    }
    if (res.nearMiss > 0) {
      // a car went by with a hand's width to spare at speed: air, a horn from the other driver, a flash of streaks
      sfx.playWhoosh(Math.min(1, res.nearMiss / 36));
      camShake = Math.max(camShake, 0.07);
      driveFx.pulse(Math.min(1, res.nearMiss / 40));
      if (elapsed - lastBumpHonk > 1.2) {
        lastBumpHonk = elapsed;
        if (!world.honkTraffic(catHolder.position.x, catHolder.position.z, 14)) sfx.playHonk();
      }
      degen.add(Math.round(15 + res.nearMiss), 'Close Call');
    }
    if (!doorCat?.on) cab?.update(dt, res);
    jolt = res.impact;
    driving.seat(catHolder.position);
    catYaw = driving.heading;
    catVelocity.copy(driving.velocity);
    sfx.setDrive(driving.speed, driving.d.rpm, driving.d.load, driving.d.skid, !!driving.spec.backup && driving.d.forward < -0.6);
    const carPos = driving.car!.mesh.position;
    Object.assign(viewer.car, { on: true, x: carPos.x, y: carPos.y, z: carPos.z, yaw: driving.heading, speed: driving.speed, hl: driving.car!.halfLen });
    runInto(carPos, driving.velocity, Math.abs(driving.speed), 1.79);
  } else if (riding && (!riding.fly || flyOn(riding.fly, dt))) {
    if (riding.controls?.taken()) {
      // Lou has the tram: W/S are its throttle
      const thr = started && !anyDialogOpen() ? (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - stick.y : 0;
      riding.controls.step(THREE.MathUtils.clamp(thr, -1, 1), dt);
    }
    riding.seat(catHolder.position);
    catYaw = riding.yaw();
    catVelocity.set(0, 0, 0);
    const end = riding.wantsExit?.() ? riding.endsAt?.() : null;
    if (end) {
      skipped = riding;
      if (!rideSkip.busy) rideSkip.start(end);
    } else if (riding.wantsExit?.()) {
      const r = riding;
      emit('ride', { kind: r.kind });
      exitRide(r.kind === 'highroller' ? 'Full loop on the High Roller — what a view!' : r.kind === 'gondola' ? 'Grazie! End of the canal.' : r.kind === 'elevator' ? r.exitMessage?.() ?? 'Doors open.' : undefined);
    }
    if ((keys.has('Space') || jumpQueued) && !anyDialogOpen() && riding?.kind === 'deuce') {
      exitRide();
      catVelocity.y = 6.2;
    }
    if (riding?.getUpOnMove && !anyDialogOpen()) {
      // Sitting on a bench: walking off or jumping stands him up (after the keys he arrived with are let go).
      const walk = keys.has('KeyW') || keys.has('KeyA') || keys.has('KeyS') || keys.has('KeyD') || keys.has('ArrowUp') || keys.has('ArrowDown') || keys.has('ArrowLeft') || keys.has('ArrowRight') || Math.hypot(stick.x, stick.y) > 0.3;
      const hop = keys.has('Space') || jumpQueued;
      if (!walk && !hop) sitArmed = true;
      else if (sitArmed) {
        jumpQueued = false;
        exitRide();
      }
    }
  } else {
    let inX = 0;
    let inZ = 0;
    if (started && !anyDialogOpen()) {
      if (keys.has('KeyW') || keys.has('ArrowUp')) inZ -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) inZ += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) inX -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) inX += 1;
      inX += stick.x;
      inZ += stick.y;
    }
    camForward.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
    camRight.set(Math.cos(camYaw), 0, -Math.sin(camYaw));
    moveDir.set(0, 0, 0).addScaledVector(camForward, -inZ).addScaledVector(camRight, inX);
    if (moveDir.lengthSq() > 1) moveDir.normalize();
    const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight') || Math.hypot(stick.x, stick.y) > 0.95;
    if (rag.active || motion.gettingUp) moveDir.set(0, 0, 0);
    resolveCatPhysics(dt, moveDir, sprinting);
    vehicleBumps();
    deuceAutoBoard();
    chaosStep(dt, inX !== 0 || inZ !== 0);
  }
  stepSkip(dt);
  stepArrest(dt);
  // (headWant is set while he is on his feet, by resolveCatPhysics: a jump, a flop, a seat or a ride leaves it at nothing)
  const easeBack = Math.min(1, dt * 14);
  headBack.x += (headWant.x - headBack.x) * easeBack;
  headBack.z += (headWant.z - headBack.z) * easeBack;
  headWant.x = headWant.z = 0;
  if (catModel) {
    catModel.position.x = headBack.x * Math.cos(catYaw) - headBack.z * Math.sin(catYaw);
    catModel.position.z = headBack.x * Math.sin(catYaw) + headBack.z * Math.cos(catYaw);
    carryProps.root.position.set(catModel.position.x, 0, catModel.position.z);
  }
  catHolder.rotation.y = catYaw;
  catHolder.rotation.order = 'YXZ';
  catHolder.rotation.x = driving.craft ? driving.craft.pitch : 0;
  catHolder.rotation.z = driving.craft ? driving.craft.roll : driving.active && driving.spec.rollMax ? driving.d.roll : 0; // on a bike he leans with it, and in the air
  props.update(dt, world.colliders);
  rideshare.update(dt);
  // Moving things live outside the baked world, so the world's distance culling never sees them.
  dynCullTimer -= dt;
  if (dynCullTimer <= 0) {
    dynCullTimer = 0.25;
    const cam = camera.position;
    const k = dynCullScale * dynCullScale;
    props.cull(cam, 110 * dynCullScale);
    for (const p of world.cigPickups) if (p.stolenCooldown <= 0) p.mesh.visible = p.position.distanceToSquared(cam) < 160 * 160 * k;
    for (const gd of crowd.guards) gd.mesh.visible = gd.mesh.position.distanceToSquared(cam) < 150 * 150;
    for (const c of world.trafficVehicles) c.mesh.visible = c.mesh.position.distanceToSquared(cam) < 300 * 300 * k;
    for (const bus of world.deuceBuses) bus.mesh.visible = bus.mesh.position.distanceToSquared(cam) < 400 * 400 * k;
  }
  refreshBlockers();
  driveFx.update(dt, driving, camera, scene);
  torch.dark = world.atmosphere.night;
  crashes?.update(dt, THREE.MathUtils.clamp(1 - world.atmosphere.night * 0.92 - world.atmosphere.sunset * 0.3, 0.06, 1));
  const wail = driving.active && driving.spec.siren && Math.abs(driving.speed) > 2 ? 1 : (crashes?.loud ?? 0);
  sfx.setSiren(wail > 0.02, wail);
  if (onRealMap && driving.active && !squadAsked) callSquad();
  tickNews(dt);
  tickStrays(dt);
  radio?.frame(started ? dt : 0, driving.active ? driving.car : null, !!money.ofCar(driving.car), newsDesk);
  driveLights.update(dt, driving, world.atmosphere.night, world.atmosphere.sunset);
  roadsterFx.update(dt, driving, carKeys, scene, world.atmosphere.night);
  trafficBrakes.update(dt, world.trafficVehicles, camera, THREE.MathUtils.clamp(world.atmosphere.night + world.atmosphere.sunset * 0.5, 0, 1));
  driving.tickAbandoned(dt, catHolder.position, world.colliders, world.trafficVehicles);
  stepRigs(dt, driving.active && driving.car!.rig ? { car: driving.car!, fwd: driving.d.forward, lat: driving.d.lateral + (driving.d.yawRate + driving.d.spin) } : null);
  if (started) missions.update(dt, elapsed, missionCtx());
  if (started) legend.update();
  degen.update(dt);
  const zoneNow = world.getZoneName(catHolder.position.x, catHolder.position.z);
  if (!S.vip && zoneNow === 'VIP High-Roller Lounge' && catHolder.position.y < 6) {
    // inside the VIP rope without the rope dropped (the walls are 8 m now, but no way in may ever be a trap): a host walks Lou out
    // a step past the host, wherever the lounge stands on this map
    const host = world.shopSpots.find((s) => s.kind === 'vip-host')?.position;
    const [hx, hz] = host && onRealMap ? [host.x + 0.9, host.z] : [-48.4, 182];
    catHolder.position.set(hx, 0, hz);
    catVelocity.set(0, 0, 0);
    camTarget.set(hx, 0.75, hz);
    showToast('VIP Host: "Members only, kitty. This way."', 3200);
  }
  if (started) {
    money.tick(dt);
    stay.tick(dt);
  }
  crowd.footing = viewer.indoors ? null : onFoot;
  wanted.update(dt, elapsed, catHolder.position, {
    riding: !!riding && riding.kind === 'deuce',
    inCar: driving.active || !!riding?.fly,
    indoors: viewer.indoors,
    dark: world.getNight(),
    floor: driving.active ? onFoot.ground(catHolder.position.x, catHolder.position.z, catHolder.position.y) : catHolder.position.y,
  });
  ambience.update(dt, soundscape.places.mix.casino, soundscape.places.street, world.getNight());

  // Animation state (the blends, gait, lean, jumps and idle life are in catMotion.ts)
  if (danceCooldown > 0) danceCooldown -= dt;
  if (puffTimer > 0) puffTimer = Math.max(0, puffTimer - dt);
  const horizSpeed = riding ? 0 : Math.hypot(catVelocity.x, catVelocity.z);
  const motionMode = restaurants.cat.state === 'eating' ? 'eat' : driving.active ? 'drive' : rag.active ? (rag.kind === 'flop' ? 'flop' : 'rag') : riding ? (riding.pose === 'lounge' ? 'lounge' : riding.kind === 'seat' || riding.kind === 'rideshare' ? 'seat' : 'ride') : 'free';
  motion.handsFull = restaurants.cat.state === 'carrying';
  const pose = motion.update(dt, motionMode, isGrounded, catVelocity, catYaw, catHolder.position.y);
  soundscape.frame(dt, started, motionMode, isGrounded, catVelocity, catHolder.position, zoneNow, viewer.indoors, motion.gaitPhase, world.getNight(), -camera.matrixWorld.elements[8], -camera.matrixWorld.elements[10]); // footsteps, doors, places, water (src/sound/)
  if (motionMode === 'eat') stateEl.textContent = 'Eating';
  else if (motionMode === 'drive' && driving.craft) stateEl.textContent = `Flying ${Math.round((driving.craft.y * 3.281) / 5) * 5} ft · ${Math.round(Math.abs(driving.speed) * 2.237)} mph${driving.craft.hurt > 0.04 ? ` · damage ${Math.round(driving.craft.hurt * 100)}%` : ''}`;
  else if (motionMode === 'drive') stateEl.textContent = `Driving ${Math.round(Math.abs(driving.speed) * 2.237)} mph · ${driving.speed < -0.5 ? 'reverse' : `gear ${driving.d.gear}`}${keys.has('Space') && !driving.spec.hover ? ' · handbrake' : ''}${driving.governor.reading.show ? ` · LIMIT ${toMph(driving.governor.reading.cap)} (road ahead is loading)` : ''}`;
  else if (motionMode === 'rag') stateEl.textContent = care.status ?? 'Ragdolling';
  else if (pose === 'action') {
    const cur = motion.current;
    stateEl.textContent = cur === actions.Pounce || pounceTimer > 0 ? 'POUNCE!' : cur === actions.Beg ? 'Hustling' : cur === actions.Steal ? 'Swiping!' : cur === actions.Dance && actions.Dance ? 'Dancing' : cur === actions.GetUp && actions.GetUp ? 'Getting up' : S.deviceMode === 'vape' ? 'Ripping Vape' : 'Taking a Drag';
  } else if (riding) stateEl.textContent = riding.stateText ?? `Riding ${riding.label}`;
  else if (pose === 'air' || pose === 'land') stateEl.textContent = 'Leaping';
  else if (pose === 'walk' || pose === 'run') stateEl.textContent = horizSpeed > 6.5 ? 'Sprinting' : 'Prowling';
  else {
    stateEl.textContent = pose === 'sit' ? 'Loafing' : pose === 'flop' ? 'Napping' : S.deviceMode === 'vape' ? 'Vaping' : S.isLit ? 'Smoking' : 'Craving';
    if (started && ((S.deviceMode === 'cig' && S.isLit) || (S.deviceMode === 'vape' && S.vapeJuice > 0))) {
      idleAutoPuffTimer -= dt;
      if (idleAutoPuffTimer <= 0) triggerSmokeOrVape();
    }
  }
  const phoneState = phone.update(dt); // the phone in his paws, its map, texts and rides
  if (phoneState) stateEl.textContent = phoneState;
  if (crowd.anyChasing() || wanted.stars > 0) stateEl.textContent = wanted.stars > 0 ? `WANTED ${'★'.repeat(wanted.stars)}` : 'ON THE RUN!';
  catLook?.update(dt, { night: world.getNight(), idle: pose === 'idle' || pose === 'sit' || pose === 'seat', roam: pose === 'walk' || pose === 'run', groom: motion.grooming, camera: camera.position, tourists: crowd.tourists, focus: riding?.view?.()?.focus });

  // Ember + smoke
  const useVape = S.deviceMode === 'vape';
  getTipWorld(useVape, tipPos);
  const isPuffing = puffTimer > 0.2;
  const flicker = reduceMotion() ? 0.85 : 0.85 + Math.sin(elapsed * 19) * 0.12 + Math.cos(elapsed * 31) * 0.08;
  const cigActive = S.deviceMode === 'cig' && S.isLit;
  // The glow sits ~40 cm out in front of the tip, small and dim: right at the tip it was 5 cm from Lou's white
  // chest and washed his whole face orange. Out here it still warms the smoke and the sidewalk at night.
  emberLight.position.set(Math.sin(catYaw) * 0.42, 0.04, Math.cos(catYaw) * 0.42).add(tipPos);
  emberLight.color.setHex(useVape ? 0x35e6ff : 0xff8a3c);
  emberLight.intensity = cigActive ? 0.16 * flicker * (isPuffing ? 2.0 : 1) : useVape && isPuffing ? 0.5 : 0;
  if (cigEmberMat) cigEmberMat.emissiveIntensity = cigActive ? 5 * flicker * (isPuffing ? 2.4 : 1) : 0;
  smokeSystem.update(dt, tipPos, catVelocity, cigActive, isPuffing, tmpV.set(Math.sin(catYaw), 0, Math.cos(catYaw)));
  if (Math.random() < dt * 4.5) {
    for (const t of crowd.tourists) {
      if (t.hasCig && !t.cigStolen && t.cigMesh && t.mesh.visible && t.mesh.position.distanceTo(catHolder.position) < 28) {
        t.cigMesh.getWorldPosition(tmpV2);
        smokeSystem.spawnWisp(tmpV2, tmpV.set(0, 0, 0), false);
        break;
      }
    }
  }

  // HUD / map / zones / autosave (throttled)
  hudTimer += dt;
  if (hudTimer > 0.25) {
    hudTimer = 0;
    updateHUD();
    updatePrompt();
    const chasing = crowd.anyChasing();
    heatMeter.hidden = !chasing;
    if (chasing) {
      const heat = Math.round(crowd.heat(catHolder.position) * 100);
      heatFill.style.width = `${heat}%`;
      heatPct.textContent = `${heat}%`;
      heatBar.setAttribute('aria-valuenow', String(heat));
    }
    if (started && goals.check(S)) save();
  }
  zoneTimer += dt;
  if (zoneTimer > 0.5) {
    zoneTimer = 0;
    trackZone();
  }
  doorLight?.update(started ? toDoor : null, catHolder.position.x, catHolder.position.z, elapsed);
  mapTimer += dt;
  if (mapTimer > 0.1) {
    mapTimer = 0;
    const markers: MapMarker[] = [...world.staticMarkers, ...(onRealMap ? doorMarkers(world.staticMarkers) : []), ...(onRealMap ? homePins(S.homes) : []), ...(strays?.markers() ?? []), ...missions.markers2D(), ...(cab?.markers2D() ?? []), ...(doorCat?.markers2D() ?? []), ...money.markers(), ...(careWay?.carePins(catHolder.position.x, catHolder.position.z) ?? [])];
    for (const u of wanted.squad?.units ?? []) if (u.state === 'drive') markers.push({ x: u.group.position.x, z: u.group.position.z, color: performance.now() % 440 < 220 ? '#ff3a30' : '#4a86ff', size: 3 });
    for (const g of crowd.guards) markers.push({ x: g.mesh.position.x, z: g.mesh.position.z, color: g.mode === 'chase' ? '#ff3030' : '#5a8cff', shape: g.mode === 'chase' ? 'diamond' : 'dot', size: g.mode === 'chase' ? 3.4 : 2.2 });
    for (const bus of world.deuceBuses) markers.push({ x: bus.mesh.position.x, z: bus.mesh.position.z, color: '#ffcc33', shape: 'square', size: 2.6 });
    for (const p of world.cigPickups) if (p.stolenCooldown === 0) markers.push({ x: p.position.x, z: p.position.z, color: '#ff7a3a', size: 1.5 });
    if (toDoor) markers.push(doorPin(toDoor));
    minimap.draw(catHolder.position.x, catHolder.position.z, catYaw, markers, riding?.fly ? catHolder.position.y : 0);
  }
  saveTimer += dt;
  if (saveTimer > 10) {
    saveTimer = 0;
    save();
  }

  syncTouchJump();
  // Camera
  const camSpeedFrac = driving.active ? Math.min(1.1, Math.abs(driving.speed) / driving.spec.vmax) : 0;
  // a rig: look at the middle of the cab-and-trailer, from behind and above the trailer, so the trailer isn't in the lens
  const rigCam = driving.active && driving.car!.rig ? 4.5 : 0;
  // a bus (the shuttle, the Deuce): Lou sits at its very front, so the look goes to its middle, from higher up, or its roof fills the lens
  const busCam = driving.active && driving.spec.name === 'bus' ? driving.car!.halfLen * 0.55 : 0;
  const backCam = rigCam || busCam;
  // Aim a little ahead of the car, by the distance the smoothing below would otherwise leave it in front of the lens (speed / 6 m): without this the camera drifts back as the car speeds up and the car shrinks on screen
  const camLead = driving.active ? CHASE_LEAD : 0;
  desiredTarget.set(catHolder.position.x - Math.sin(driving.heading) * backCam + driving.velocity.x * camLead, catHolder.position.y + 0.75 + (rigCam ? 1 : busCam ? 1.1 : 0), catHolder.position.z - Math.cos(driving.heading) * backCam + driving.velocity.z * camLead);
  // On foot, mouse or pad, not reduced motion: the view leans toward where he is running (to a metre and a bit at a full run), eased both ways, so
  // the street ahead is in the picture instead of the road behind. Touch, cars and rides keep the old centred view exactly.
  const aheadOk = !touchUi && !riding && !driving.active && !reduceMotion();
  if (aheadOk) {
    const ahead = horizSpeed > 0.05 ? lookAhead(horizSpeed) / horizSpeed : 0;
    const k = damp(2.5, dt);
    camLeadX += (catVelocity.x * ahead - camLeadX) * k;
    camLeadZ += (catVelocity.z * ahead - camLeadZ) * k;
    desiredTarget.x += camLeadX;
    desiredTarget.z += camLeadZ;
  } else {
    camLeadX = 0;
    camLeadZ = 0;
  }
  camTarget.lerp(desiredTarget, riding?.view?.()?.rigid ? 1 : damp(riding || driving.active ? 6 : 10, dt));
  if (driving.active && !isDragging) {
    // Chase cam swings in behind the car like GTA, leans toward where a slide is going, and when Lou backs up it
    // swings round to the nose so the road he is backing into is the one on screen
    const rev = driving.speed < -2.5;
    let diff = driving.heading + (rev ? 0 : Math.PI + driving.d.slip * 0.6) - camYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    camYaw += diff * damp(rev ? 1.6 : 2.5, dt);
    camPitch = THREE.MathUtils.lerp(camPitch, rigCam ? 0.4 : (busCam ? 0.33 : 0.24) - camSpeedFrac * 0.05, damp(2, dt));
  }
  // A ride can frame its own shot (a seat facing the Sphere's screen, say); dragging still wins.
  const rideView = riding?.view?.() ?? null;
  if (rideView && !isDragging) {
    let dy = rideView.yaw - camYaw;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    camYaw += dy * damp(3, dt);
    camPitch = THREE.MathUtils.lerp(camPitch, rideView.pitch, damp(3, dt));
  }
  if (lookAway) {
    const dy = Math.atan2(Math.sin(lookAway.yaw - camYaw), Math.cos(lookAway.yaw - camYaw)), k = damp(2.2, dt);
    camYaw += dy * k;
    camPitch += (MIN_PITCH - camPitch) * k;
    camLookUp += (lookAway.up + MIN_PITCH - camLookUp) * k;
    lookAway.left -= dt;
    if (lookAway.left < 0 || riding || driving.active || horizSpeed > 0.6) lookAway = null;
  }
  // Looking up is for standing still: once he moves on, or a car or ride takes over, the view eases back down to him.
  if (camLookUp > 0 && !isDragging && (rideView || driving.active || horizSpeed > 0.6)) camLookUp -= camLookUp * damp(1.6, dt);
  const distWant = rideView ? rideView.dist : driving.active ? Math.max(camDist, 8.5 + Math.max(0, driving.car!.halfLen - 3) * 1.2 + (rigCam ? 7 : busCam ? 3.5 : 0)) + camSpeedFrac * CHASE_PULLBACK : riding?.kind === 'highroller' || riding?.kind === 'elevator' ? Math.max(camDist, 6) : camDist;
  // Into a car, onto a ride, out again: the boom and the aim glide to the new shot (0.8 s) instead of jumping (the boom cut 4.3 m in one frame).
  const camMode = driving.active ? (driving.car!.rig ? 'rig' : 'car') : riding ? `ride:${riding.kind}${rideView ? ':view' : ''}` : 'foot';
  const dist = camDistBlend.step(camMode, distWant, dt, reduceMotion() || touchUi); // touch: the old cut
  // A wall or ceiling crushing the boom while he runs (the camera squeezed in to his flank, wall filling half the screen): swing the boom up over it
  // (or down under a ceiling) so the whole cat and the street stay in view. Standing at a wall keeps today's close portrait (no swing gets
  // clear of a house), and so does any wall with room enough for the plain boom; a slot machine or a counter at his back is looked over instead. On foot, mouse or pad only: a touch screen, cars and rides keep the old boom.
  const swingOk = !touchUi && !riding && !driving.active;
  const clear = swingOk ? CAM_CLEARANCE : 0;
  const placeBoom = (pitch: number): void => {
    const h = Math.cos(pitch) * dist;
    const z = camTarget.z + Math.cos(camYaw) * h;
    camWant.set(camTarget.x + Math.sin(camYaw) * h, cameraY(camTarget.y + Math.sin(pitch) * dist, camTarget, z), z); // never under the ground, the airport tunnel apart
  };
  /** The usable share (0..1) of the boom at this pitch: how far it runs before a wall, less the margin. */
  const boomClear = (pitch: number): number => {
    placeBoom(pitch);
    const h = boomHit(camTarget.x, camTarget.y, camTarget.z, camWant.x, camWant.y, camWant.z, clear);
    return h < 1 ? Math.max(0, h - 0.3 / Math.max(dist, 0.5)) : 1;
  };
  if (swingOk) {
    camSwingTick = (camSwingTick + 1) & 3;
    const plainUse = boomClear(camPitch) * dist;
    if (camSwingWant === 0) {
      if (plainUse < (horizSpeed > 0.6 ? SWING_CRUSH : dist < SWING_STILL ? SWING_INSIDE : 0)) camSwingWant = chooseSwing(camPitch, 0, boomClear);
    } else if (plainUse >= SWING_RELEASE) camSwingWant = 0;
    else if (camSwingTick === 0) camSwingWant = chooseSwing(camPitch, camSwingWant, boomClear); // the wall's distance changed: pick again
  } else camSwingWant = 0;
  if (camSwing !== camSwingWant) {
    camSwing = reduceMotion() ? camSwingWant : camSwing + (camSwingWant - camSwing) * damp(Math.abs(camSwingWant) > Math.abs(camSwing) ? 6 : 2, dt);
    if (Math.abs(camSwing - camSwingWant) < 0.002) camSwing = camSwingWant;
  }
  placeBoom(camSwing === 0 ? camPitch : Math.min(SWING_PITCH_MAX, Math.max(SWING_PITCH_MIN, camPitch + camSwing)));
  // Keep the camera on the cat's side of walls and under ceilings; ease back out once clear.
  const hit = rideView?.free ? 1 : boomHit(camTarget.x, camTarget.y, camTarget.z, camWant.x, camWant.y, camWant.z, clear);
  // Never closer than ~1.1 m: with a wall right behind Lou it's better to see through the wall's back
  // face (it's culled) than to put the camera inside the cat.
  const fit = hit < 1 ? Math.max(Math.min(1, 1.1 / Math.max(dist, 0.5)), hit - 0.3 / Math.max(dist, 0.5)) : 1;
  const inAir = !!riding?.fly || !!driving.craft;
  camBehind = fit < camClip ? camBehind + dt : 0;
  // Pulling in is a quick ease on a mouse or pad (a boom hitting a kiosk or a corner used to jump the camera a metre in one frame: it goes through
  // the wall's culled back face for about a tenth of a second instead); out is slower. A touch screen keeps the instant pull-in.
  // In the air the masts, signs and roof edges he flies past go by between the two all the time: each used to yank the camera in and let it go again, which is
  // what made low flying shake. Only what stays there for a third of a second is a wall, and then the camera glides in.
  if (fit < camClip) {
    if (!inAir) camClip = swingOk ? THREE.MathUtils.lerp(camClip, fit, damp(16, dt)) : fit;
    else if (camBehind > 0.33) camClip = THREE.MathUtils.lerp(camClip, fit, damp(3.5 * Math.min(1, (camBehind - 0.33) / 0.4), dt));
    if (camClip - fit < 0.01) camClip = fit;
  } else camClip = THREE.MathUtils.lerp(camClip, fit, damp(swingOk ? 5 : inAir ? 1.4 : 3, dt));
  camera.position.lerpVectors(camTarget, camWant, camClip);
  if (camSpeedFrac > 0.6 && !driving.craft) camShake = Math.max(camShake, (camSpeedFrac - 0.6) * 0.05); // the road at speed
  if (camShake > 0.002 && !reduceMotion()) {
    camera.position.x += (Math.random() - 0.5) * camShake;
    camera.position.y += (Math.random() - 0.5) * camShake * 0.6;
    camera.position.z += (Math.random() - 0.5) * camShake;
    camShake *= Math.max(0, 1 - dt * 7);
  }
  camAimBlend.step(camMode, camAimWant.copy(rideView?.look ?? camTarget), dt, reduceMotion() || touchUi, camLook);
  camera.lookAt(rideView || camLookUp <= 0.001 ? camLook : tiltAim(camLook, camera.position, camLook, camLookUp)); // looking up: the aim turns up, the camera stays
  // a sprint opens the lens a few degrees (eased); a walk leaves it alone
  const sprintLens = aheadOk ? sprintFov(horizSpeed) : FOV_BASE;
  rideLens(camera, rideView?.fov ?? (driving.active ? 56 + 15 * Math.max(0, camSpeedFrac - 0.3) : sprintLens > FOV_BASE + 0.05 ? sprintLens : undefined), dt);
  phone.camera(dt); // photo mode takes the camera over
  if (camFree) {
    camera.position.copy(camFree.pos);
    camera.lookAt(camFree.look);
    if (camera.fov !== camFree.fov) {
      camera.fov = camFree.fov;
      camera.updateProjectionMatrix();
    }
  }

  if (render && !restoreBusy()) {
    stripLook(world.atmosphere, look);
    renderer.toneMappingExposure = look.exposure * getBrightness();
    if (composer && bloom) {
      bloom.strength = look.bloomStrength;
      bloom.threshold = look.bloomThreshold;
      if (grade) {
        applyGrade(grade, world.atmosphere);
        applyShimmer(grade, camera, world.getHeat(), performance.now() / 1000);
      }
      shadowFit.update(TIERS[quality], camera);
      anisotropy.tick(dt);
      farRing?.update(world.atmosphere, scene.fog);
      nearCars.update(camera.position, farCars);
      closePeople.update(camera);
      composer.render(dt);
    } else {
      farRing?.update(world.atmosphere, scene.fog);
      nearCars.update(camera.position, farCars);
      closePeople.update(camera);
      drawScene();
    }
  }
}

updateHUD();
updateMoodButton();
trackZone();
// Lay out the first frame without drawing it, compile the Strip's shaders in the background, then start
// drawing (the title screen shows progress meanwhile instead of freezing on the first frame).
/** Where the scene is drawn (the bloom composer's target, or the screen on Low): shaders compile to match it. */
function drawTarget(): THREE.WebGLRenderTarget | null {
  return composer?.readBuffer ?? null;
}
// The PR check (`__game.resetSim`) puts everything that moves back to how it starts: note that once the game is up.
const restoreCrowd = import.meta.env.DEV || import.meta.env.MODE === 'check' ? crowd.captureHome() : null;
const restoreDiners = import.meta.env.DEV || import.meta.env.MODE === 'check' ? restaurants.captureHome() : null;
const restoreMotion = import.meta.env.DEV || import.meta.env.MODE === 'check' ? motion.captureHome() : null;
if (import.meta.env.DEV || import.meta.env.MODE === 'check') world.captureSim();
step(performance.now(), false);
// The PR check asks (`__freezeEarly`) for the loop to stay stopped from the first frame, so nothing moves before its first view.
if (import.meta.env.MODE === 'check' && (window as unknown as { __freezeEarly?: boolean }).__freezeEarly) freezeSim();
world.streaming.attach({ renderer, camera, target: drawTarget }); // streamed districts upload their textures and compile their shaders ahead of showing (PR 3)
markStage('warm');
if (deviceClass() === 'desktop') void warmScreen(intro);
if (isRealMap(location.search) && deviceClass() === 'desktop') warmFonts(); // (the signs of the new map are lettered while Lou drives)
const stripWarm = warmWorld(renderer, scene, camera, drawTarget(), isRealMap(location.search) && deviceClass() === 'desktop');
installCrashContext({ quality: () => quality, started: () => started, loaded: () => loadSeconds() !== null, gl: () => renderer.getContext() });
startStats({
  started: () => started,
  quality: () => quality,
  zone: () => world.getZoneName(catHolder.position.x, catHolder.position.z),
  goalsDone: () => S.goalsDone,
  missionsDone: () => S.stats.missionsDone,
  // schema s2 (src/stats.ts): read-only views of what the game already knows
  qualityChoice: () => graphics.choice,
  mission: () => missions.snapshot()?.id ?? '',
  mode: () => (anyDialogOpen() ? 'menu' : driving.active ? 'drive' : world.isIndoors(catHolder.position) ? 'interior' : 'foot'),
  position: () => (driving.active && driving.car ? driving.car.mesh.position : catHolder.position),
  driving: () => driving.active,
  stars: () => wanted.stars,
  counters: () => ({ ...(S.stats as unknown as Record<string, number>), cosmeticsOwned: S.cosmetics.owned.length }),
  wearing: () => S.cosmetics.equipped,
  features: () => {
    const f: string[] = [];
    if (menuOpen()) f.push('menu');
    if (abcShop.isOpen() || boutique.isOpen()) f.push('shop');
    if (phone.isOpen()) f.push('phone');
    if (legend.isOpen()) f.push('legend');
    if (casino.isOpen()) f.push('casino');
    if (bowling.isOpen()) f.push('bowling');
    if (restaurants.isOpen()) f.push('food');
    if (access.isOpen()) f.push('access');
    if (getLookSens() !== 1) f.push('mouselook');
    if (getLookInvert()) f.push('invert');
    return f;
  },
});

// `?frames=1`, any build: each slow frame is written down with the district and object it was drawing (src/perfFrames.ts). Nothing is sent.
if (new URLSearchParams(location.search).get('frames') === '1') {
  void import('./perfFrames').then((m) => Object.assign(window, { __slowFrames: m.watchFrames(renderer, world.streaming.host) }));
}

// Dev hooks: on in `vite dev` and in the PR-check build (`vite build --mode check`), never in the live build.
if (import.meta.env.DEV || import.meta.env.MODE === 'check') {
  // a lost context hands out no extensions: take it while the context is alive
  const loseExt = renderer.getContext().getExtension('WEBGL_lose_context');
  (window as unknown as { __game: unknown }).__game = {
    renderer,
    scene,
    camera,
    catHolder,
    /** Dev-only: what Lou wears (CatWardrobe.apply([ids])), for the shop wearables' close-ups. */
    wardrobe: () => wardrobe,
    /** Dev-only: the burger Lou holds while he eats (its parent is catHolder). */
    burger: restaurants.burger,
    /** Dev-only: the prop Lou holds up after a purchase (carry.play(kind) shows one now). */
    carry: carryProps,
    /** Dev-only: the restaurant system (cat.state = 'eating' puts Lou in his eating pose with the burger shown). */
    restaurants,
    /** Check and dev builds: the missions of the map in use (start, snapshot). */
    missions,
    /** Check and dev builds: the wrecks, the fires and who came for them (crashes.ts). */
    crashes: () => crashes,
    news: () => newsHeli,
    care,
    cone: (on: boolean) => wardrobe?.cone(on),
    /** Check and dev builds: the cab game and the delivery job (null on the old map). */
    cab,
    doorCat,
    strays: () => strays,
    money,
    /** Check and dev builds: the people of the street crowd Lou can hustle (viewer.life), and the line on screen that says what he can do. */
    life: viewer.life,
    prompt: () => (promptEl.hidden ? '' : promptEl.textContent),
    world,
    /** Dev-only: what `?loader=core` built before Ready (null without the flag): the core districts with their distances, how long, whether it timed out. */
    coreReport: () => coreReport,
    crowd,
    /** Check and dev builds: true while a flop or a knock still has him (the Game check's "Lou inside" asks after he boards). */
    flopped: () => rag.active,
    /** Dev-only: the wanted level (crime(n) raises the heat; the chase vehicles are cars in world.trafficVehicles). */
    wanted,
    /** Dev-only: the lights on the car Lou drives (`enabled = false` puts the car back as it was, for before and after shots). */
    driveLights,
    /** Dev-only: the brake lights of the traffic (`enabled = false` puts the street back as it was). */
    trafficBrakes,
    /** Check-only: what the kits drew that looks usable, and how much of it works (checks/usable.json holds it). */
    usable: () => {
      for (const f of world.prebuild) for (const parts = f(); parts && !parts.next().done; );
      // everything Lou can steal with [G]: the traffic and the far (instanced or parked) cars
      const vehicles = [...world.trafficVehicles.map((c) => ({ x: c.mesh.position.x, z: c.mesh.position.z })), ...farCars.filter((c) => !c.taken).map((c) => ({ x: c.x, z: c.z }))];
      return usableReport({ gamblingSpots: world.gamblingSpots, shopSpots: world.shopSpots, colliders: world.colliders, rideables: world.rideables, vehicles, stoolAt }, moveCat);
    },
    /** Check and dev builds: what the true-size map has so far, place by place (src/gameplay/parity.ts; checks/real-map.json holds it). */
    /** What makes the real-size map's frames cheaper, for a timing script to switch off and on. */
    savings: { nearSolids, lights: sendsLightsOnce, farBatches: async () => (await import('./streaming/farBatch')).farBatches, districtParts: async () => (await import('./streaming/partCull')).districtParts },
    realMapCounts: async () => (await import('./gameplay/parity')).realMapCounts(world.streaming.host),
    /** Check and dev builds: every stool and chair Lou can sit on so far (the casinos' interiors register theirs as they are built; `usable()` builds them all). */
    stools: () => allStools(),
    /** Check and dev builds: where Lou lands getting up from each stool, and whether that spot is clear (seats.ts exitFor). */
    stoolExits: () => allStools().map((s) => ({ id: s.id, kind: s.kind, x: s.x, y: s.y, z: s.z, exit: exitFor(s, world) })),
    /** Check and dev builds: how many canvas pictures were given back after upload and what is still held (src/world/textureKeep.ts). */
    textureStats,
    /** Check and dev builds: draw every opted-in picture again and compare it with the original (zero `bad` = a restored context looks the same). */
    keepVerify: verifyRegen,
    /** Check and dev builds: lose and give back the graphics context (WEBGL_lose_context), to test the restore path. */
    loseContext: () => loseExt?.loseContext(),
    restoreContext: () => loseExt?.restoreContext(),
    /**
     * Check and dev builds: the pop-in counter (src/popin.ts, loader gate check c). `start()` makes the next `sample()` the baseline, `sample()` is called by the
     * script after each step it takes (`advance`), `report()` gives the arrivals inside the view since `start()`. Nothing in the game calls it; with no `start()` it costs nothing.
     */
    popin: (() => {
      let counter: import('./popin').PopinCounter | null = null;
      return {
        start: async (options?: { radius?: number; keep?: number }) => {
          const { PopinCounter } = await import('./popin');
          counter = new PopinCounter(options);
        },
        sample: () => counter?.sample(scene, camera) ?? 0,
        report: () => counter?.report() ?? null,
        stop: () => {
          counter = null;
        },
      };
    })(),
    /** Check and dev builds: one frame drawn now without stepping the sim (a restored context is compared with the same frame). */
    drawNow: () => {
      farRing?.update(world.atmosphere, scene.fog); // the frame loop does this before it draws: a hook that draws must too, or the ring shows the light it was made with
      return composer ? composer.render(0) : drawScene();
    },
    /** Check and dev builds: one slice of drawing the pictures back after a restored context (the frame loop does this itself, but the check's loop is frozen). */
    keepPump: () => pumpRestore(4),
    /** Check and dev builds: true = give every canvas picture back now, false = bring them all back and keep them (the lost-context test compares the two). */
    keepHold: holdAll,
    /** Check and dev builds: what drawing the pictures again cost (by where they were opted in), and a way to start counting from now. */
    keepRevives: reviveReport,
    keepResetStats: resetReviveStats,
    /** Check and dev builds: the people drawn in full beside the camera (closePeople.ts). */
    closePeople,
    /** Dev-only: every far (instanced or parked) car and its district's live flag. */
    farCars,
    /**
     * Dev-only: the walkability check (src/world/walkCheck.ts) over the Sphere, on the world's real colliders and the cat's own
     * movement function: every spot Lou can stand on that has no way back to the street. The Game check fails on any.
     */
    walkCheck: async (opt?: { grid?: number; maxWays?: number }) => {
      const [{ walkCheck }, { CX, CZ }] = await Promise.all([import('./world/walkCheck'), import('./world/sphere')]);
      return walkCheck(world.colliders, moveCat, { cx: CX, cz: CZ, ...opt });
    },
    /** Dev-only: the true-size Sphere's reachability test (src/world/sphere/reach.ts): every module the rebuild has registered, flooded on the real colliders. */
    sphereReach: async () => {
      const { runReach } = await import('./world/sphere/reach');
      return runReach(world.colliders, moveCat);
    },
    /** Dev-only: the unstick spots (src/unstick.ts) that something has been built on. The Game check fails on any. */
    unstickBlocked: () => SAFE_SPOTS.filter((sp) => !spotIsClear(sp, world.colliders)).map((sp) => `${sp.name} (${sp.x}, ${sp.z})`),
    /** Dev-only: the shared audio engine and the movement sounds (src/sound/). */
    sound: { bus, soundscape, sfx, ambience, surfaceAt, placeKind, cues },
    /** Dev-only: the player's driving state and the box-box test the car collisions use. */
    driving,
    obbHit,
    state: () => S,
    start: startGame,
    cam: (yaw: number, pitch: number, dist: number, up = 0) => {
      camYaw = yaw;
      camPitch = pitch;
      camDist = dist;
      camLookUp = up;
      camDistBlend.reset(); // a scripted view starts from its own shot, not a glide from the last one
      camAimBlend.reset();
      camSwing = 0; // and from the plain boom: the swing over a wall finds its own way from here
      camSwingWant = 0;
      camLeadX = 0;
      camLeadZ = 0;
      // Put the camera where the follow cam will have it (the same boom as step()'s camera block, minus the wall clip). step() updates the
      // world BEFORE it moves the camera, so without this the first step after a tp hands the street crowd the PREVIOUS view's camera, and
      // the crowd (seeded around the camera) differed by up to 48 k triangles with whichever view the shard ran before: a view's numbers
      // depended on its neighbours, so adding a view moved other views' budgets. Check/dev hooks only: the live game is unchanged.
      const horiz = Math.cos(camPitch) * camDist;
      camera.position.set(camTarget.x + Math.sin(camYaw) * horiz, cameraY(camTarget.y + Math.sin(camPitch) * camDist, camTarget, camTarget.z + Math.cos(camYaw) * horiz), camTarget.z + Math.cos(camYaw) * horiz);
    },
    /** Dev-only: put the camera at (x, y, z) looking at (tx, ty, tz) with this vertical field of view (degrees); `null` gives it back to the cat. The Sphere likeness rig uses it (tools/sphere-likeness.mjs). */
    camFree: (pos: [number, number, number] | null, look?: [number, number, number], fov = 56) => {
      camFree = pos && look ? { pos: new THREE.Vector3(...pos), look: new THREE.Vector3(...look), fov } : null;
      if (!camFree) {
        camera.fov = 56;
        camera.updateProjectionMatrix();
      }
    },
    /** Dev-only: run the simulation forward `seconds` at 60 Hz without waiting for frames. */
    advance: (seconds: number) => {
      let t = lastTime;
      for (let i = 0; i < Math.round(seconds * 60); i++) {
        t += 1000 / 60;
        reseed();
        step(t, false);
      }
    },
    keys,
    /**
     * Check-only: stop the real-time loop. From here the world moves only through advance/bench/snap, and
     * performance.now() (signals, LED boards, the crowd's clock) reads the sim clock, so a view looks the same on every run.
     */
    freeze: freezeSim,
    /** Check-only: the clock, traffic and crowd back to one fixed state, so a view does not depend on the ones before it. */
    resetSim: () => {
      // what the reset itself rolls (the idle plan, the smoke) does not depend on how much was drawn before it
      (window as unknown as { __reseed?: (s: number) => void }).__reseed?.(0);
      lastTime = SIM_T0;
      simNow = SIM_T0;
      elapsed = SIM_E0;
      stepSeq = 0;
      // the periodic jobs of a step (the distance culling of moving things, HUD, map) start from nothing, so they fire on the same frames
      dynCullTimer = 0;
      hudTimer = 0;
      zoneTimer = 0;
      mapTimer = 0;
      world.resetSim();
      restoreCrowd?.();
      restoreDiners?.();
      rideshare.reset();
      smokeSystem.reset();
      // the cat starts every view settled: no puff or pounce half-way through, no idle fidget counting up, not moving
      puffTimer = 0;
      idleAutoPuffTimer = 5.5;
      pounceTimer = 0;
      trickCooldown = 0;
      buzzTimer = 0;
      coyoteTimer = 0;
      airTime = 0;
      peakY = 0;
      vapeChargeStart = -1;
      performerTipCooldown = 0;
      danceCooldown = 0;
      camShake = 0;
      // a car that knocked Lou down in one view must not leave him a ragdoll in the next (the current then carries him 4x as far as when he stands)
      endRagdoll();
      rag.t = 0;
      catVelocity.set(0, 0, 0);
      restoreMotion?.();
      // the cat's smoke: a cigarette burns for 50 s and he has two more, then he has none (and no smoke), so every view starts with a fresh one lit
      const fresh = defaultState();
      S.cigStash = fresh.cigStash;
      S.cigBurn = fresh.cigBurn;
      S.isLit = fresh.isLit;
      S.deviceMode = fresh.deviceMode;
      S.vapeJuice = fresh.vapeJuice;
      // and where the new game starts him, at night, looking the way it looks: a view that names no spot, time or camera gets these
      catHolder.position.copy(world.spawn);
      catYaw = world.spawnYaw;
      catHolder.rotation.y = catYaw;
      camTarget.set(world.spawn.x, world.spawn.y + 0.75, world.spawn.z);
      camYaw = 0;
      camPitch = 0.26;
      camDist = 4.2;
      camClip = 1;
      camSwing = 0;
      camSwingWant = 0;
      camLeadX = 0;
      camLeadZ = 0;
      world.setTimePreset('night');
    },
    /** Dev-only: the touch stick (x, y in -1..1, y < 0 = forward), for in-between speeds. */
    stick,
    /** The fireworks, `at` seconds into the show. */
    party: (at?: number) => {
      if (at !== undefined && party) party.jump(at);
      else startParty(false);
      return party?.left ?? null;
    },
    /** Every aircraft that can be taken now, and the one he flies put somewhere else, standing. */
    aircraft: () => [...parkedAircraft].map(({ kind, x, z, yaw, scale, paint }) => ({ kind, x, z, yaw, scale, paint })),
    flyTo: (x: number, z: number, yaw: number, y?: number) => (riding as { place?(x: number, z: number, yaw: number, y?: number): void } | null)?.place?.(x, z, yaw, y),
    tp: (x: number, y: number, z: number) => {
      catHolder.position.set(x, y, z);
      camTarget.set(x, y + 0.75, z);
      camSwing = 0; // the swing over a wall belongs to the place he left
      camSwingWant = 0;
      camLeadX = 0;
      camLeadZ = 0;
    },
    /** Dev-only: turn Lou to face `yaw` (0 = south, π = north), so a postcard doesn't depend on the views before it. */
    face: (yaw: number) => {
      catYaw = yaw;
      catHolder.rotation.y = yaw;
    },
    /** Dev-only: put Lou behind the wheel of a traffic car at (x, z) facing `yaw` (0 = south, π/2 = east, -π/2 = west). */
    driveAt: (x: number, z: number, yaw: number, kind?: string) => {
      const car = world.trafficVehicles.find((c) => !c.hijacked && (kind ? c.kind === kind : c.halfLen >= 2.5 && c.halfLen <= 3.6)) ?? world.trafficVehicles[0];
      if (driving.active) driving.exit(tmpV);
      car.mesh.position.set(x, 0, z);
      car.mesh.rotation.set(0, yaw, 0);
      car.speed = 0;
      enterCar(car);
      return { x, z };
    },
    /** Dev-only: where the player's car is (null when on foot). */
    carPos: () => (driving.active ? driving.car!.mesh.position.toArray().map((v) => +v.toFixed(2)) : null),
    /** Dev-only: re-apply the graphics level (after tweaking `__tiers`). */
    /** The far ring (src/farRing.ts) with ?farring=, else null: its `stats`, `group`, `camera`. */
    farRing,
    applyQuality,
    /** Dev-only: render one frame (with bloom when on) and return the canvas as a JPEG data URL. Works in a background tab. */
    snap: (q = 0.86): string => {
      reseed();
      step(lastTime + 1000 / 60, true);
      return canvas.toDataURL('image/jpeg', q);
    },
    /** Dev-only: render `n` frames back to back (GPU-synced) and report the average ms and per-frame draw stats. */
    bench: (n = 30) => {
      const gl = renderer.getContext();
      renderer.info.autoReset = false;
      let ms = 0;
      let calls = 0;
      let tris = 0;
      for (let i = 0; i < n; i++) {
        renderer.info.reset();
        const t0 = performance.now();
        reseed();
        step(lastTime + 1000 / 60, true);
        gl.finish();
        ms += performance.now() - t0;
        calls = renderer.info.render.calls;
        tris = renderer.info.render.triangles;
      }
      renderer.info.autoReset = true;
      return { ms: +(ms / n).toFixed(2), calls, tris, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures };
    },
  };
}

// The module ran to its end: public/boot.js stops treating a stray error as "the game couldn't start".
markStage('alive');
markAlive();
