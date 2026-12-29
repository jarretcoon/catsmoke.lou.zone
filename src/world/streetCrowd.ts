import * as THREE from 'three';
import { adultScale, bit, crowdGeometry, crowdLook, crowdMaterial, kidLook, OPT, POSE, PROP, type LookOverride } from '../humanKit';
import { CLOSE_M, CLOSE_MAX, LOD_CLOSE, NEAR_MAX } from './lifeMath.ts';
import { viewer, type WorldBuilder } from './builder';
import { kidScale, lifeSlots, strollerGeometry } from './crowdLife';
import { lifeSpots } from './lifeSpots';
import { CROSSWALKS, STRIP } from './strip';
import { bridgePinch, SPAN_BRIDGES, SPAN_X } from './stripBridges';
import { rng } from './textures';
import { ABOVE_POOLS } from './drawOrder.ts';

/**
 * The Boulevard's sidewalk crowd, all instanced (5 draw calls for everyone, whatever the count):
 * - every person is humanKit's crowd body (real proportions, a painted face, hair, hats, hands, shoes, shirts,
 *   shorts, skirts, dresses, jackets, bags), its outfit options, colours, build and print switched per person,
 *   and walked in the vertex shader (knees, elbows, hip sway, shoulder twist, idle weight shifts and glances);
 *   a detailed body within ~20 m of the camera, a lighter one to ~55 m, a light one beyond, a soft shadow blob each;
 * - walkers stream both ways along both sidewalks around the camera, spread across the whole width,
 *   denser at night and densest in the middle Strip (Tropicana to Spring Mountain), where the real sidewalks
 *   are packed shoulder to shoulder after dark;
 * - standers fill the places people really stop: a ring of onlookers round every street performer,
 *   people waiting at the crosswalks for the walk signal, the rail of Lake Bellagio for the fountain
 *   show, the Deuce shelters, and the rails of the pedestrian bridges, the Strip's favourite photo spot;
 * - when the walk signal comes up (strip.ts's crosswalk cycle) most of the people waiting at a crosswalk cross the
 *   Boulevard, hurrying (the walk gives them about eight seconds for 25 m), and take a free place to wait on the far
 *   side; a few at each performer ring, at the fountain rail and on the bridges are browsers who stroll about a metre
 *   or two and linger, instead of standing like statues;
 * - bridge walkers cross the Flamingo and Tropicana skybridges;
 * - walkers go round the street acts (the body and the props: tip bucket, drum kit) and anybody standing still: a smooth sidestep from a few
 *   metres ahead, back into their lane after, to the side they are already on (sidestep/clear below; the lane `a.x` stays, `a.avoid` is the swing);
 * - phones: walkers look down at theirs, and at the shows people hold them up to film (the screen a small
 *   cool glow after dark);
 * - they notice things (the `viewer` object carries Lou, the player's car and queued noises from main.ts): people
 *   within ~6 m turn their head (standers, their whole body) to look at Lou for a couple of seconds, hop out of the
 *   way of a running cat, flinch and look at a crash, a horn or someone going down, step aside from a car coming at
 *   them (the rest freeze, so a fast car still bowls somebody over), and get knocked down by Lou's pounce or the car:
 *   they fall on their back or onto hands and knees, lie there, sit or push up and walk on (the fall is the crowd
 *   shader's pose 20 + seconds, see humanKit.ts). Every knock-down is queued in `viewer.knocks` for main.ts to score;
 * - most of them are not alone: couples (hand in hand, or talking), friends talking three or four abreast, families (a parent
 *   or two with one to three children, who hold a hand or dart about, some with a stroller, an ice cream or a balloon) and
 *   tour groups behind a guide with a paddle sign walk together at one pace (a follower holds a place beside the leader and hurries
 *   back to it after a step aside or a fall); on their own many carry a coffee, a yard cup, shopping bags, a suitcase they tow,
 *   a camera or (by day) a parasol held up;
 * - the places people stop for a reason (crowdLife.ts): conversations, a group photo (one holds the phone up, the others pose),
 *   tourists gawking up at a tower, a call, a coffee, the benches (two sit on each), a valet at each hotel podium, a bellhop at
 *   each luggage cart, and a line at each taxi stand: the dispatcher in a hi-vis vest, the front of the line served now and
 *   then, everybody behind stepping up;
 * - Lou can hustle them like the skinned tourists ([B] near one, main.ts): they stop, turn to him and answer in a speech bubble
 *   (`viewer.life`; children and people on duty are not hustled);
 * - nobody pops: the count follows how busy it is (about half the walkers even at noon, all of them in the middle
 *   Strip at night) and people fade in and out over a second (a dither in the shader) unless they are far away.
 */

type Mode = 'walk' | 'stand' | 'bridge';
interface Agent {
  mode: Mode;
  x: number;
  y: number;
  z: number;
  dir: 1 | -1;
  speed: number;
  phase: number;
  scale: number;
  yaw: number;
  phone: boolean;
  /** standers: 0 arms free, 1 checking the phone, 2 filming, 3 hands in pockets */
  pose: number;
  /** bridge walkers: the span they cross */
  span?: Span;
  /** standers: the slot they hold */
  slot?: number;
  /** how much of them is there: 1 = fully, 0 = gone; eases over about a second (a dither fade in the shader) */
  vis: number;
  /** standers and bridge walkers: how far a shove or a step aside has taken them from where they belong */
  ox: number;
  oz: number;
  /** a step aside, a stumble or a slide, m/s, for `moveT` more seconds (a knock-down slide dies away by itself) */
  vx: number;
  vz: number;
  moveT: number;
  /** running from something (0 or 1) */
  run: number;
  /** the head turn, radians from straight ahead (0 = the idle glances), eased */
  look: number;
  /** what they look at (a point), for how much longer, and a wait before they look again */
  lookX: number;
  lookZ: number;
  /** what drew the look: 1 Lou, 2 the car, 3 a noise */
  lookKind: number;
  lookT: number;
  lookCool: number;
  /** a flinch 0…1 */
  startle: number;
  /** seconds since they were knocked down, or -1 */
  down: number;
  fwdFall: boolean;
  knockYaw: number;
  /** how they were facing when they were knocked down */
  yaw0: number;
  knocks: number;
  /** standers: how far round they have turned from their slot's facing to look at something */
  yawOff: number;
  /** walkers: how far they have swung sideways of their lane to go round an act, its props or somebody standing */
  avoid: number;
  /** a crosswalk waiter crossing the Boulevard on the walk signal: 0 no, 1 yes; `cx` is how far across they are from their slot, `cxTo` where they are going */
  crossing: number;
  cx: number;
  cxTo: number;
  crossWait: number;
  /** the signal cycle they last decided about, so they cross (or don't) once per walk signal */
  crossCycle: number;
  /** a person who has crossed and found no place to stand walks on along the sidewalk (+1 / -1 in z) while they fade */
  leave: number;
  /** standers who browse: where they are strolling to (an offset from their slot) and how long they linger when they get there */
  roamer: boolean;
  tx: number;
  tz: number;
  wait: number;
  /** a child (0 adult … 1 toddler: the shader grows the head, the scale makes the height), what they carry (PROP), and which side their partner is on (+1 left, -1 right, 0 both) */
  kid: number;
  prop: number;
  side: number;
  /** a walker's own pose while they walk (POSE: talking, holding hands, pushing a stroller, towing a case…), 0 = the usual */
  wpose: number;
  /** a walker in a party follows this person (index; -1 = walks alone or leads) at (gx, gz) metres: to their left and ahead (facing the way they walk) */
  lead: number;
  gx: number;
  gz: number;
  /** where a follower is now, as an offset from their leader (world axes), and how fast their leader moves along the street (0 = stopped) */
  fx: number;
  fz: number;
  vNow: number;
  /** a follower of this size darts about this much (children), and pushes a stroller */
  dart: number;
  stroller: boolean;
  /** stopped to answer Lou's hustle for this many more seconds; the way they face while they do */
  pause: number;
  hustled: number;
  faceYaw: number;
  /** the look they hold was made for one kind of place (a child's, or a uniform), so an ordinary place re-rolls it */
  isKid: boolean;
}
export interface Slot {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** 0 = always there, 1 = only once it gets busy (night) */
  busy: number;
  phone: number;
  /** a crosswalk waiter's crosswalk (index into CROSSWALKS): they cross on the walk signal */
  cw?: number;
  /** how far a browser strolls round this spot (m), and which way (along the rail, or anywhere) */
  roam?: number;
  axis?: 'x' | 'z';
  /** who stands here: a child (kid factor 0.2…1, else an adult), somebody in uniform, what they carry (PROP), their pose (POSE) and the side their partner is on */
  kid?: number;
  uni?: LookOverride;
  prop?: number;
  pose?: number;
  side?: number;
  /** a conversation or a photo: its slots are claimed (and let go) together; `gStart` is the first, `gSize` how many */
  gStart?: number;
  gSize?: number;
  /** a queue: its number and this place in the line (0 = the front); the line moves up when the front is served */
  q?: number;
  qi?: number;
  /** a bus-stop line: the stop's z and side; the front boards only while a Deuce stands there */
  stopZ?: number;
  stopSide?: number;
}
interface Span {
  axis: 'x' | 'z';
  a: number;
  b: number;
  /** the fixed coordinate (z for an x-span) */
  at: number;
  y: number;
}

/** Where people stop: performer rings, crosswalk corners, the fountain rail, bus shelters, bridge rails. */
function standSlots(b: WorldBuilder, R: () => number, deuceStops: Array<{ z: number; side: 1 | -1 }>): Slot[] {
  const slots: Slot[] = [];
  const clampSide = (x: number, s: number) => s * THREE.MathUtils.clamp(Math.abs(x), 12.3, 19.2);
  // a slot's `busy` is how crowded it has to be before somebody stands there: 0 = always, up to 1 = only at the very busiest
  const crowdy = () => 0.25 + R() * 0.75;
  // a ring of onlookers in front of each street performer, facing the act
  for (const p of b.crowd.performers) {
    if (Math.abs(p.x) > 21 || Math.abs(p.x) < 11) continue;
    const s = Math.sign(p.x);
    const fx = Math.sin(p.facing);
    const fz = Math.cos(p.facing);
    const n = 5 + Math.floor(R() * 4);
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1) - 0.5) * 2.4 + (R() - 0.5) * 0.25; // ±70° round the front
      const r = 2.0 + R() * 1.3 + (i % 2) * 0.6;
      const dx = fx * Math.cos(a) - fz * Math.sin(a);
      const dz = fz * Math.cos(a) + fx * Math.sin(a);
      const x = clampSide(p.x + dx * r, s);
      const z = p.z + dz * r;
      slots.push({ x, y: 0, z, yaw: Math.atan2(p.x - x, p.z - z), busy: i < 3 ? 0 : crowdy(), phone: 0.45, roam: 1.1 });
    }
  }
  // waiting at the crosswalks for the walk signal, facing across the Boulevard
  CROSSWALKS.forEach((cw, cwi) => {
    if (cw.bridged) return;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const x = s * (12.3 + (i % 3) * 0.75 + R() * 0.3);
        const z = cw.z + (Math.floor(i / 3) - 1) * 0.9 + (R() - 0.5) * 2.6;
        slots.push({ x, y: 0, z, yaw: s > 0 ? -Math.PI / 2 + (R() - 0.5) * 0.5 : Math.PI / 2 + (R() - 0.5) * 0.5, busy: i < 2 ? 0 : crowdy(), phone: 0.15, cw: cwi });
      }
    }
  });
  // the Lake Bellagio rail during the fountain show (people face the water)
  for (let z = 34; z < 96; z += 1.6 + R() * 1.6) {
    if (((z - 37) % 13 + 13) % 13 < 2.2) continue; // the cypresses
    slots.push({ x: -20.05 + R() * 0.25, y: 0, z, yaw: -Math.PI / 2 + (R() - 0.5) * 0.4, busy: R() < 0.35 ? 0 : crowdy(), phone: 0.55, roam: 1.3, axis: 'z' });
  }
  // (the Deuce stops' lines are in crowdLife.ts: they board when a bus really stands there)
  // the pedestrian bridges' rails, looking up and down the Strip
  const deckY = STRIP.bridgeY + 0.4;
  for (const zc of [0, STRIP.tropicanaZ]) {
    for (const sz of [-1, 1]) {
      const zr = zc + sz * (STRIP.bridgeZ + 1.55);
      for (let x = -15; x < 15; x += 1.4 + R() * 2.2) slots.push({ x, y: deckY, z: zr, yaw: sz < 0 ? Math.PI + (R() - 0.5) * 0.5 : (R() - 0.5) * 0.5, busy: R() < 0.3 ? 0 : crowdy(), phone: 0.7, roam: 1.0, axis: 'x' });
    }
  }
  for (const br of SPAN_BRIDGES) {
    for (const sz of [-1, 1]) {
      for (let x = -14; x < 14; x += 1.8 + R() * 2.6) slots.push({ x, y: deckY, z: br.z + sz * 1.55, yaw: sz < 0 ? Math.PI + (R() - 0.5) * 0.5 : (R() - 0.5) * 0.5, busy: R() < 0.3 ? 0 : crowdy(), phone: 0.7, roam: 1.0, axis: 'x' });
    }
  }
  return slots;
}

/** A repeatable pseudo-random 0…1 per (person, purpose): who is curious, which way they fall, how long they stare. */
const hash = (i: number, k: number): number => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const wrapPi = (a: number): number => a - Math.PI * 2 * Math.floor((a + Math.PI) / (Math.PI * 2));
/** The walkable width of a sidewalk (|x|): the curb side and the frontage side. */
const SIDE_MIN = 12.5;
const SIDE_MAX = 19.0;
/** How long a knocked-down person takes to fall, lie there and get up again (the shader's timeline in humanKit). */
const DOWN_TIME = 3.9;
/** The dither fade levels the shader knows: 0 = fully there, 1…8 = that many ninths of the pixels. */
const fadeLevel = (v: number): number => (v >= 0.96 ? 0 : Math.max(1, Math.min(8, Math.round(v * 9))));

export function buildStreetCrowd(b: WorldBuilder, deuceStops: Array<{ z: number; side: 1 | -1 }>): void {
  let stream = rng(321);
  let draws = 0; // how many numbers the crowd has drawn, so the PR check can put the stream back to where the build left it
  const R = (): number => {
    draws++;
    return stream();
  };
  const pick = <T>(a: readonly T[]): T => a[Math.floor(R() * a.length) % a.length];
  const N_WALK = 300;
  const N_STAND = 190;
  const N_BRIDGE = 33;
  const N = N_WALK + N_STAND + N_BRIDGE;
  const N_STROLLER = 24;

  // ---- geometry: humanKit's crowd body (every outfit option, switched per person in the shader), a level of detail per distance
  const cm = crowdMaterial();
  const baseClose = crowdGeometry(LOD_CLOSE);
  const baseNear = crowdGeometry(0);
  const baseMid = crowdGeometry(1);
  const baseFar = crowdGeometry(2);
  const shadowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(0,0,0,0.5)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const blob = new THREE.PlaneGeometry(0.85, 0.85).rotateX(-Math.PI / 2);
  interface Lod {
    mesh: THREE.InstancedMesh;
    colA: THREE.InstancedBufferAttribute;
    colB: THREE.InstancedBufferAttribute;
    style: THREE.InstancedBufferAttribute;
    anim: THREE.InstancedBufferAttribute;
    extra: THREE.InstancedBufferAttribute;
    n: number;
  }
  const lod = (base: THREE.BufferGeometry, cap: number): Lod => {
    const g = base.clone();
    const attr = (name: string) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(name, a);
      return a;
    };
    const l: Lod = { mesh: null!, colA: attr('iColA'), colB: attr('iColB'), style: attr('iStyle'), anim: attr('iAnim'), extra: attr('iExtra'), n: 0 };
    l.mesh = new THREE.InstancedMesh(g, cm.mat, cap);
    l.mesh.renderOrder = ABOVE_POOLS;
    return l;
  };
  // the close-up body for the few right beside the camera, the near one to ~20 m (at most NEAR_MAX), a mid one to ~55 m, a light one beyond
  const close = lod(baseClose, CLOSE_MAX);
  const near = lod(baseNear, NEAR_MAX);
  const midL = lod(baseMid, N);
  const far = lod(baseFar, N);
  const blobs = new THREE.InstancedMesh(blob, new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), N);
  const all = [close.mesh, near.mesh, midL.mesh, far.mesh, blobs];

  // ---- who they are: per person colours, outfit options, build, print and face (see humanKit's crowd material)
  const look = new Float32Array(N * 12);
  const agents: Agent[] = [];
  for (let i = 0; i < N; i++) {
    const mode: Mode = i < N_WALK ? 'walk' : i < N_WALK + N_STAND ? 'stand' : 'bridge';
    const side = i % 2 ? 1 : -1;
    // keep right, mostly: the curb half walks with the traffic, the frontage half against it
    const t = R();
    const x = side * (12.9 + t * 5.6);
    const dir: 1 | -1 = (side > 0) === (t < 0.5) ? -1 : 1;
    agents.push({
      mode,
      x,
      y: 0,
      z: 0,
      dir: R() < 0.82 ? dir : (-dir as 1 | -1),
      speed: 1.0 + R() * 0.55,
      phase: R() * 6.28,
      scale: R(), // the height's draw: it becomes the scale once the look says whether this is a man or a woman (below)
      yaw: 0,
      phone: R() < (mode === 'walk' ? 0.14 : 0.5),
      pose: 0,
      vis: 0,
      ox: 0,
      oz: 0,
      vx: 0,
      vz: 0,
      moveT: 0,
      run: 0,
      look: 0,
      lookX: 0,
      lookZ: 0,
      lookT: 0,
      lookKind: 0,
      lookCool: hash(i, 5) * 6,
      startle: 0,
      down: -1,
      fwdFall: false,
      knockYaw: 0,
      yaw0: 0,
      knocks: 0,
      yawOff: 0,
      avoid: 0,
      crossing: 0,
      cx: 0,
      cxTo: 0,
      crossWait: 0,
      crossCycle: -1,
      leave: 0,
      roamer: hash(i, 21) < 0.45,
      tx: 0,
      tz: 0,
      wait: 1 + hash(i, 22) * 5,
      kid: 0,
      prop: 0,
      side: 0,
      wpose: 0,
      lead: -1,
      gx: 0,
      gz: 0,
      fx: 0,
      fz: 0,
      vNow: 0,
      dart: 0,
      stroller: false,
      pause: 0,
      hustled: 0,
      faceYaw: 0,
      isKid: false,
    });
    look.set(crowdLook(R), i * 12);
    agents[i].scale = adultScale(look[i * 12 + 8], agents[i].scale);
    // everyone carries a phone in the geometry; it only shows (in the right hand) while they use it
  }

  // ---- parties: most walkers walk alone, but couples, friends, families (with children, some with a stroller) and tour groups
  // walk together, at the same pace, side by side; followers hold their place beside the leader (see the walker branch below)
  const RIGHT_HAND = [PROP.coffee, PROP.suitcase, PROP.parasol, PROP.iceCream, PROP.balloon, PROP.paddle] as number[];
  const setProp = (a: Agent, prop: number) => {
    a.prop = prop;
    if (RIGHT_HAND.includes(prop)) a.phone = false; // the phone is in the right hand
    if (prop === PROP.suitcase) a.wpose = POSE.tow;
  };
  const setKid = (i: number, kid: number) => {
    const a = agents[i];
    a.kid = kid;
    a.isKid = true;
    a.scale = kidScale(kid) * (0.97 + R() * 0.06);
    a.phone = false;
    look.set(kidLook(R), i * 12);
  };
  const follow = (i: number, lead: number, gx: number, gz: number, wpose = 0, side = 0) => {
    const a = agents[i];
    const L = agents[lead];
    a.lead = lead;
    a.gx = gx;
    a.gz = gz;
    a.fx = gx * L.dir;
    a.fz = gz * L.dir;
    a.dir = L.dir;
    a.speed = L.speed;
    a.x = L.x;
    a.wpose = wpose;
    a.side = side;
    a.phone = false;
  };
  const paint = (i: number, over: { top?: number; acc?: number; print?: number }) => {
    if (over.top !== undefined) look[i * 12 + 1] = over.top;
    if (over.acc !== undefined) look[i * 12 + 4] = over.acc;
    if (over.print !== undefined) look[i * 12 + 7] = over.print;
  };
  const SOLO_PROPS = [PROP.coffee, PROP.coffee, PROP.yard, PROP.yard, PROP.bags, PROP.bags, PROP.suitcase, PROP.camera, PROP.parasol];
  for (let i = 0; i < N_WALK; ) {
    const L = agents[i];
    const k = R();
    const room = N_WALK - i;
    if (k < 0.1 && room >= 4) {
      // a family: two parents (sometimes one), one to three children; some push a stroller, the little ones hold a hand
      const stroller = R() < 0.36;
      const two = R() < 0.82;
      const nKids = 1 + Math.floor(R() * 2.6);
      const need = (two ? 2 : 1) + Math.min(nKids, room - (two ? 2 : 1));
      L.speed = 0.85 + R() * 0.3;
      let n = 1;
      const parentB = two ? i + n++ : -1;
      const kidIdx: number[] = [];
      for (let c = 0; c < need - (two ? 2 : 1); c++) kidIdx.push(i + n++);
      for (const [c, ki] of kidIdx.entries()) setKid(ki, c === 0 ? 0.45 + R() * 0.55 : 0.15 + R() * 0.7);
      const young = kidIdx.length > 0 && agents[kidIdx[0]].kid > 0.35;
      if (stroller && parentB >= 0) {
        // B pushes the stroller on A's left, the first child holds A's right hand
        follow(parentB, i, 0.85, 0, POSE.push);
        agents[parentB].stroller = true;
        if (young) {
          follow(kidIdx[0], i, -0.5, 0, POSE.hold, 1);
          L.wpose = POSE.hold;
          L.side = -1;
        }
      } else if (parentB >= 0 && young) {
        // the first child holds both parents' hands
        follow(kidIdx[0], i, 0.45, 0, POSE.hold, 0);
        follow(parentB, i, 0.9, 0, POSE.hold, -1);
        L.wpose = POSE.hold;
        L.side = 1;
      } else {
        if (parentB >= 0) follow(parentB, i, 0.8, 0, POSE.talk, -1);
        if (kidIdx.length > 0 && young) {
          follow(kidIdx[0], i, -0.45, 0, POSE.hold, 1);
          L.wpose = POSE.hold;
          L.side = -1;
        }
      }
      // the others (and an older first child) run about the party
      for (const [c, ki] of kidIdx.entries()) {
        const a = agents[ki];
        if (a.lead >= 0) continue;
        follow(ki, i, (c % 2 ? -1 : 1) * (0.9 + R() * 0.8), 0.8 + R() * 1.2, 0);
        a.dart = 0.6 + R() * 0.8;
      }
      for (const ki of kidIdx) {
        const a = agents[ki];
        if (a.wpose === 0 && R() < 0.4) setProp(a, R() < 0.6 ? PROP.balloon : PROP.iceCream);
      }
      i += need;
    } else if (k < 0.2 && room >= 3) {
      // friends, three or four abreast, talking (a third of the time they are teenagers)
      const n = 3 + (R() < 0.35 ? 1 : 0);
      L.speed = 1.05 + R() * 0.35;
      const teens = R() < 0.3;
      follow(i + 1, i, 0.8, (R() - 0.5) * 0.3, POSE.talk, -1);
      follow(i + 2, i, -0.8, (R() - 0.5) * 0.3, POSE.talk, 1);
      if (n === 4 && room >= 4) follow(i + 3, i, 1.6, (R() - 0.5) * 0.3, POSE.talk, -1);
      L.wpose = POSE.talk;
      L.side = R() < 0.5 ? 1 : -1;
      const m = n === 4 && room >= 4 ? 4 : 3;
      for (let c = 0; c < m; c++) {
        const a = agents[i + c];
        if (teens) a.scale = 0.88 + R() * 0.09;
        if (R() < 0.3) setProp(a, pick(SOLO_PROPS.filter((p) => p !== PROP.suitcase && p !== PROP.parasol)));
      }
      i += m;
    } else if (k < 0.36 && room >= 2) {
      // a couple: holding hands, or talking
      L.speed = 0.95 + R() * 0.3;
      const hands = R() < 0.55;
      follow(i + 1, i, 0.62, 0, hands ? POSE.hold : POSE.talk, -1);
      L.wpose = hands ? POSE.hold : POSE.talk;
      L.side = 1;
      // (hand in hand, only the one whose right hand is free carries a cup)
      for (const c of hands ? [0] : [0, 1]) if (R() < 0.2) setProp(agents[i + c], hands ? PROP.coffee : pick([PROP.coffee, PROP.bags, PROP.yard]));
      i += 2;
    } else if (k < 0.375 && room >= 8) {
      // a tour group: a guide with a paddle up in front, the rest in a loose bunch behind, in matching shirts, with cameras and sun hats
      const n = Math.min(room, 6 + Math.floor(R() * 4));
      L.speed = 0.8 + R() * 0.2;
      setProp(L, PROP.paddle);
      const shirt = pick([0xff7b3b, 0x2ec4ff, 0xffc83d, 0x4de088, 0xff5a7a]);
      paint(i, { top: 0x26354d, acc: shirt, print: 6 });
      for (let c = 1; c < n; c++) {
        const a = agents[i + c];
        follow(i + c, i, (c % 2 ? 1 : -1) * (0.45 + R() * 1.1), -(1.0 + Math.floor((c + 1) / 2) * 0.62 + R() * 0.5), R() < 0.2 ? 2 : R() < 0.15 ? POSE.gawk : 0);
        if (R() < 0.8) paint(i + c, { top: shirt });
        if (R() < 0.3) setProp(a, PROP.camera);
        else if (R() < 0.18) setProp(a, PROP.parasol);
      }
      i += n;
    } else {
      // on their own, many of them with something in hand
      if (R() < 0.34) setProp(L, pick(SOLO_PROPS));
      i++;
    }
  }
  // parties walk in the middle of the sidewalk (room for the people beside the leader), and everyone starts facing the way they walk
  for (const a of agents) if (a.lead >= 0) agents[a.lead].x = Math.sign(agents[a.lead].x) * THREE.MathUtils.clamp(Math.abs(agents[a.lead].x), 14.3, 17.4);
  for (const a of agents) if (a.mode === 'walk') a.faceYaw = a.dir > 0 ? 0 : Math.PI;

  // ---- baby strollers: one instanced mesh, pushed ahead of the parent who holds the handle
  const strollerMesh = new THREE.InstancedMesh(strollerGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.04, side: THREE.DoubleSide }), N_STROLLER);
  strollerMesh.renderOrder = ABOVE_POOLS;
  const strollerOwners: number[] = [];
  agents.forEach((a, i) => {
    if (a.stroller && strollerOwners.length < N_STROLLER) strollerOwners.push(i);
  });
  const strollerOf = new Int16Array(N).fill(-1);
  const strollerColors = strollerOwners.map(() => pick([0xf4f1ea, 0xe6a3b4, 0x9ec8e8, 0xf0c36b, 0xb8d9a8, 0xc9c2e6]));
  const STROLLER_COL = new THREE.Color();
  strollerOwners.forEach((o, k) => {
    strollerOf[o] = k;
    strollerMesh.setColorAt(k, STROLLER_COL.set(strollerColors[k]));
  });
  // where each one stands (x, z, yaw) while its pusher is on the street and drawn; kept where it was while the pusher is down
  const strollerPos = new Float32Array(N_STROLLER * 3);
  const strollerLive = new Float32Array(N_STROLLER);
  strollerMesh.count = 0;
  all.push(strollerMesh);
  for (const m of all) {
    m.frustumCulled = false;
    m.castShadow = false;
    m.receiveShadow = m !== blobs;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    b.scene.add(m);
  }

  // Cross streets under the bridges: no sidewalk to walk on there
  const inStreet = (z: number) => Math.abs(z) < 11 || Math.abs(z - STRIP.tropicanaZ) < 11 || z < STRIP.north + 6 || z > 885;
  const slots = standSlots(b, R, deuceStops);
  // the places people stop for a reason (crowdLife.ts): conversations, photos, benches, the hotel doors and the taxi lines
  const lifeBase = slots.length;
  for (const s of lifeSlots(R, inStreet, deuceStops)) {
    if (s.gStart !== undefined) s.gStart += lifeBase;
    slots.push(s);
  }
  const slotOwner = new Int32Array(slots.length).fill(-1);
  /** the places of each waiting line, front first, and a timer for when the front is served */
  const queues: number[][] = [];
  slots.forEach((s, k) => {
    if (s.q === undefined) return;
    (queues[s.q] ??= [])[s.qi!] = k;
  });
  const queueTimer = queues.map((ks) => {
    const t = 6 + R() * 8;
    return slots[ks[0]].stopSide !== undefined ? 0.4 : t; // a bus line boards as soon as the first bus pulls in
  });
  const spans: Span[] = [];
  const deckY = STRIP.bridgeY + 0.4;
  for (const zc of [0, STRIP.tropicanaZ]) {
    for (const sz of [-1, 1]) spans.push({ axis: 'x', a: -20, b: 20, at: zc + sz * STRIP.bridgeZ + (R() - 0.5), y: deckY });
    for (const sx of [-1, 1]) spans.push({ axis: 'z', a: zc - 15, b: zc + 15, at: sx * STRIP.bridgeX + (R() - 0.5), y: deckY });
  }
  for (const br of SPAN_BRIDGES) spans.push({ axis: 'x', a: -SPAN_X, b: SPAN_X, at: br.z + (R() - 0.5) * 1.2, y: deckY });
  agents.forEach((a, i) => {
    if (a.mode !== 'bridge') return;
    a.span = spans[i % spans.length];
    a.dir = R() < 0.5 ? 1 : -1;
  });

  const WINDOW = 110;
  // ---- what a walker must not walk through: every street act (its body and its props, as circles of x, z, radius) and everybody standing still
  const actBlock: number[] = [];
  for (const p of b.crowd.performers) {
    if (Math.abs(p.x) < 11 || Math.abs(p.x) > 21) continue;
    const sn = Math.sin(p.facing);
    const cs = Math.cos(p.facing);
    // a point `sd` m to the act's left and `fw` m in front of them, in world x, z (the act's own frame faces +z)
    const at = (sd: number, fw: number, r: number) => actBlock.push(p.x + sd * cs + fw * sn, p.z - sd * sn + fw * cs, r);
    at(0, 0, p.kind === 'drummer' ? 0.7 : 0.55);
    if (p.kind === 'drummer') at(0.7, 0.3, 1.1); // the crate, the buckets and the tip bucket
    else if (p.kind === 'elvis' || p.kind === 'showgirl' || p.kind === 'robot' || p.kind === 'statue') at(0, p.kind === 'statue' ? 0.9 : 0.5, 0.95); // the tip bucket and the photo spot beside it
  }
  /** the people standing still near the camera this frame (x, z pairs) */
  const stillB = new Float32Array(N * 2);
  let nStill = 0;
  let sUp = 0;
  let sDn = 0;
  const WALK_R = 0.34;
  const smooth01 = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  /** How far a walker on lane x, going `dir` along z, has to swing sideways (sUp to +x, sDn to -x) to clear one blocker: the push eases in over the last few metres and out again after they pass. */
  const clear = (i: number, x: number, xs: number, z: number, dir: number, bx: number, bz: number, r: number) => {
    const u = (bz - z) * dir; // how far ahead of them (+) or behind (-)
    if (u > 3.6 || u < -1.8) return;
    const c = r + WALK_R;
    const lx = x - bx;
    if (Math.abs(lx) >= c) return;
    const w = u > 0.9 ? 1 - smooth01((u - 0.9) / 2.7) : u > -0.3 ? 1 : 1 - smooth01((-0.3 - u) / 1.5);
    // the side they are already swinging to (xs = where they are drawn), so somebody right on the line does not flip from side to side
    const ls = xs - bx;
    let sg = ls >= 0 ? 1 : -1;
    if (Math.abs(ls) < 0.05) sg = hash(i, 31) < 0.5 ? 1 : -1;
    let tx = bx + sg * c;
    // not out into the road or into the frontage: go the other way round
    if (Math.abs(tx) < SIDE_MIN - 0.3 || Math.abs(tx) > SIDE_MAX + 0.4) {
      sg = -sg;
      tx = bx + sg * c;
    }
    const push = (tx - x) * w;
    if (push > 0) sUp = Math.max(sUp, push);
    else sDn = Math.min(sDn, push);
  };
  /** the places more than 80 m from the Strip's middle (lines at show doors): the crowd runs while Lou is within sight of one of them */
  const offStrip = slots.filter((p) => Math.abs(p.x) >= 80);
  const OFF_R2 = 100 * 100;
  let seeded = false;
  const dummy = new THREE.Object3D();
  const NEAR2 = 20 * 20;
  const MID2 = 55 * 55;
  let camX = 0;
  let camY = 0;
  let camZ = 0;
  let nb = 0;
  let nightNow = 0;
  /** Draw person `i` at (x, y, z) facing `yaw`: into the near or far body, with their look, stride, pose, head turn and flinch. */
  const place = (i: number, a: Agent, x: number, y: number, z: number, yaw: number, walk: number, pose: number) => {
    const dx = x - camX;
    const dy = y - camY;
    const dz = z - camZ;
    const d2 = dx * dx + dy * dy + dz * dz;
    const L = d2 < CLOSE_M * CLOSE_M && close.n < CLOSE_MAX ? close : d2 < NEAR2 && near.n < NEAR_MAX ? near : d2 < MID2 ? midL : far;
    const k = L.n++;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.setScalar(a.scale);
    dummy.updateMatrix();
    L.mesh.setMatrixAt(k, dummy.matrix);
    const o = i * 12;
    (L.colA.array as Float32Array).set(look.subarray(o, o + 4), k * 4);
    (L.colB.array as Float32Array).set(look.subarray(o + 4, o + 8), k * 4);
    const downNow = a.down >= 0;
    const st = L.style.array as Float32Array;
    // the phone shows (in the right hand) when it is being used: looked at, filmed with, held up for a photo, at the ear
    st[k * 4] = look[o + 8] + (!downNow && (pose === POSE.phone || pose === POSE.film || pose === POSE.photo || pose === POSE.call) ? bit(OPT.phone) : 0);
    st[k * 4 + 1] = look[o + 9];
    st[k * 4 + 2] = downNow ? 0 : a.look;
    st[k * 4 + 3] = downNow ? (a.fwdFall ? 1 : 0) : a.startle;
    // children and what people carry (the shader grows a child's head, shows the prop's parts, and puts the partner on the right side)
    const ex = L.extra.array as Float32Array;
    ex[k * 4] = a.kid;
    ex[k * 4 + 1] = a.prop === PROP.parasol && nightNow > 0.35 ? PROP.none : a.prop; // nobody holds a parasol up in the dark
    ex[k * 4 + 2] = a.side;
    ex[k * 4 + 3] = nightNow; // how much like night it is: hoodies are more likely at night than in the heat of the day
    const an = L.anim.array as Float32Array;
    an[k * 4] = a.phase;
    an[k * 4 + 1] = downNow ? 0 : walk;
    an[k * 4 + 2] = downNow ? 20 + a.down : pose;
    an[k * 4 + 3] = ((i * 0.618) % 1) + fadeLevel(a.vis);
    dummy.position.set(x, y + 0.075, z);
    dummy.scale.setScalar(a.vis);
    dummy.updateMatrix();
    blobs.setMatrixAt(nb++, dummy.matrix);
  };

  /** Ease a person's visibility toward 1 (there) or 0 (gone) over about a second; nobody far from the camera is watched, so they just are. */
  const fade = (a: Agent, want: number, dt: number, d2: number) => {
    if (d2 > 60 * 60) a.vis = want;
    else if (a.vis < want) a.vis = Math.min(want, a.vis + dt * 1.1);
    else if (a.vis > want) a.vis = Math.max(want, a.vis - dt * 1.1);
  };

  // ---- reactions: look at Lou, step aside from a running cat or a car, flinch from a crash or a horn, get knocked down
  /** Knock person `i` down, pushed along (px, pz): they fall (on their back or onto hands and knees), lie a moment and get up. */
  const knockDown = (i: number, a: Agent, by: 'cat' | 'car', px: number, pz: number, power: number, yaw: number) => {
    const len = Math.hypot(px, pz) || 1;
    const nx = px / len;
    const nz = pz / len;
    a.knocks++;
    a.down = 0;
    a.yaw0 = yaw;
    a.fwdFall = hash(i, a.knocks + 11) < 0.4;
    a.knockYaw = a.fwdFall ? Math.atan2(nx, nz) : Math.atan2(-nx, -nz);
    a.vx = nx * power;
    a.vz = nz * power;
    a.moveT = 0;
    a.run = 0;
    a.startle = 0;
    a.look = 0;
    a.lookT = 0;
    viewer.knocks.push({ by, x: a.x, y: a.y, z: a.z });
    viewer.noises.push({ x: a.x, z: a.z, kind: 'thump' });
  };
  /** The shock of something loud at (x, z): everyone within earshot flinches and looks; the closest take a step back. */
  const noise = (n: { x: number; z: number; kind: 'crash' | 'horn' | 'thump' | 'blast' }) => {
    const reach = n.kind === 'crash' ? 24 : n.kind === 'horn' ? 15 : 7;
    for (let i = 0; i < N; i++) {
      const a = agents[i];
      if (a.vis < 0.5 || a.down >= 0) continue;
      const dx = a.x - n.x;
      const dz = a.z - n.z;
      const d2 = dx * dx + dz * dz;
      if (d2 > reach * reach) continue;
      const d = Math.sqrt(d2);
      const nearness = 1 - d / reach;
      a.startle = Math.max(a.startle, (n.kind === 'thump' ? 0.3 : 0.45) + 0.55 * nearness);
      a.lookX = n.x;
      a.lookZ = n.z;
      a.lookT = 2.2 + hash(i, 7) * 1.6;
      a.lookKind = 3;
      a.lookCool = 0;
      if (d < reach * 0.4 && a.moveT <= 0 && a.run === 0) {
        const f = (1.3 + nearness) / (d || 1);
        a.vx = dx * f;
        a.vz = dz * f;
        a.moveT = 0.28;
      }
    }
  };

  let catVx = 0;
  let catVz = 0;
  /** One person's reactions this frame, from where they are (x, z) facing `yaw`. */
  const react = (i: number, a: Agent, x: number, z: number, yaw: number, dt: number) => {
    if (a.lookT > 0) a.lookT -= dt;
    if (a.lookCool > 0) a.lookCool -= dt;
    if (a.startle > 0) a.startle = Math.max(0, a.startle - dt * 0.8);
    if (a.moveT > 0) {
      a.moveT -= dt;
      if (a.moveT <= 0) {
        // after a run, a walker goes on the way they were running
        if (a.run && a.mode === 'walk' && Math.abs(a.vz) > 0.5) a.dir = a.vz > 0 ? 1 : -1;
        a.run = 0;
        a.vx = 0;
        a.vz = 0;
      }
    }
    const cat = viewer.cat;
    const dxc = x - cat.x;
    const dzc = z - cat.z;
    const d2c = dxc * dxc + dzc * dzc;
    const dyc = cat.y - a.y;
    if (d2c < 36 && dyc > -2 && dyc < 2.4 && a.vis > 0.5) {
      // pounced on
      if (viewer.pounce && d2c < 1.5 && dyc > -0.6 && dyc < 1.6) {
        knockDown(i, a, 'cat', dxc, dzc, 5.5, yaw);
        return;
      }
      // a cat! look (some of them, for a couple of seconds, then not again for a while)
      if (a.lookT <= 0 && a.lookCool <= 0 && hash(i, 3) < 0.72) {
        a.lookT = 2 + hash(i, 4) * 2.2;
        a.lookCool = 6 + hash(i, 6) * 7;
        a.lookKind = 1;
      }
      if (a.lookT > 0 && a.lookKind === 1) {
        a.lookX = cat.x;
        a.lookZ = cat.z;
      }
      // a running cat coming straight at them: a hop out of the way
      if (d2c < 4 && a.moveT <= 0 && a.mode !== 'bridge' && catVx * dxc + catVz * dzc < 0) {
        const sp = Math.hypot(catVx, catVz);
        if (sp > 3) {
          // sideways to his line
          const px = -catVz / sp;
          const pz = catVx / sp;
          const sgn = px * dxc + pz * dzc >= 0 ? 1 : -1;
          a.vx = px * sgn * 2.6;
          a.vz = pz * sgn * 2.6;
          a.moveT = 0.4;
          a.startle = Math.max(a.startle, 0.4);
          a.lookT = 1.5;
          a.lookKind = 1;
          a.lookX = cat.x;
          a.lookZ = cat.z;
        }
      }
    }
    const car = viewer.car;
    if (car.on && Math.abs(car.speed) > 1.2 && a.vis > 0.5 && Math.abs(a.y - car.y) < 1.6) {
      const dxr = x - car.x;
      const dzr = z - car.z;
      if (dxr * dxr + dzr * dzr < 100) {
        const sn = Math.sin(car.yaw);
        const cs = Math.cos(car.yaw);
        const along = dxr * sn + dzr * cs;
        const lat = dxr * cs - dzr * sn;
        const ahead = along * Math.sign(car.speed);
        if (Math.abs(car.speed) > 4 && Math.abs(along) < car.hl + 0.45 && Math.abs(lat) < car.hw + 0.5) {
          // run down: thrown forward and a little to the side they were on
          knockDown(i, a, 'car', sn * car.speed + cs * lat * 1.6, cs * car.speed - sn * lat * 1.6, Math.min(9, Math.abs(car.speed) * 0.5), yaw);
          return;
        }
        const sp = Math.abs(car.speed);
        if (ahead > -1.5 && ahead < 8 + sp * 0.9 && Math.abs(lat) < 2.8 && a.mode !== 'bridge') {
          // a car coming at them: look and flinch; once it is close most get out of its way sideways, and the rest
          // (more of them the faster it is) freeze, so a fast car still bowls somebody over
          const close = ahead < 2.4 + sp * 0.42;
          a.startle = Math.max(a.startle, close ? 0.85 : 0.4);
          a.lookT = 1.5;
          a.lookKind = 2;
          a.lookX = car.x;
          a.lookZ = car.z;
          if (close && (sp < 4.5 || hash(i, 8) < 0.86)) {
            const sgn = Math.abs(lat) < 0.15 ? (hash(i, 9) < 0.5 ? 1 : -1) : lat > 0 ? 1 : -1;
            const v = 3.4 + sp * 0.24;
            a.vx = cs * sgn * v;
            a.vz = -sn * sgn * v;
            a.moveT = 0.5;
            a.run = sp > 6 ? 1 : 0;
          }
        }
      }
    }
    // the head: toward whatever they are looking at (up to about 70 degrees), else the idle glances
    let want = 0;
    if (a.lookT > 0) {
      want = THREE.MathUtils.clamp(wrapPi(Math.atan2(a.lookX - x, a.lookZ - z) - yaw), -1.25, 1.25);
      if (Math.abs(want) < 0.001) want = 0.001;
    }
    a.look += (want - a.look) * Math.min(1, dt * 7);
    if (a.lookT <= 0 && Math.abs(a.look) < 0.02) a.look = 0;
  };
  /** Carry out a step aside, a run or a knock-down slide. */
  const moveReact = (a: Agent, dt: number) => {
    if (a.vx === 0 && a.vz === 0) return;
    if (a.mode === 'walk') {
      const sx = a.x < 0 ? -1 : 1;
      a.x = sx * THREE.MathUtils.clamp(Math.abs(a.x + a.vx * dt), SIDE_MIN, SIDE_MAX);
      a.z += a.vz * dt;
    } else if (a.mode === 'stand') {
      a.ox += a.vx * dt;
      a.oz += a.vz * dt;
      const m = Math.hypot(a.ox, a.oz);
      if (m > 5) {
        a.ox *= 5 / m;
        a.oz *= 5 / m;
      }
    } else {
      const sp = a.span!;
      const p = (sp.axis === 'x' ? a.x : a.z) + (sp.axis === 'x' ? a.vx : a.vz) * dt;
      const q = THREE.MathUtils.clamp(p, sp.a, sp.b);
      if (sp.axis === 'x') a.x = q;
      else a.z = q;
    }
    if (a.down >= 0) {
      const damp = Math.max(0, 1 - dt * 3.5);
      a.vx *= damp;
      a.vz *= damp;
      if (Math.abs(a.vx) + Math.abs(a.vz) < 0.05) a.vx = a.vz = 0;
    }
  };
  /** Which way a person falling faces: turning from how they were facing to the fall's direction over the first moments. */
  const downYaw = (a: Agent) => a.yaw0 + wrapPi(a.knockYaw - a.yaw0) * THREE.MathUtils.smoothstep(a.down, 0, 0.3);
  /** The part of the day-to-day that every person shares: the clock on a knock-down, and a fall's slide. */
  const tickDown = (a: Agent, dt: number): boolean => {
    if (a.down < 0) return false;
    a.down += dt;
    if (a.down > DOWN_TIME) {
      a.down = -1;
      a.vx = a.vz = 0;
      a.startle = 0.3;
      a.lookCool = 0;
      a.lookT = 0;
      return false;
    }
    return true;
  };

  // ---- Lou's hustle ([B] near somebody in this crowd, main.ts): they stop, turn to him and answer in a speech bubble.
  // (The skinned tourists have their own; this makes the people in the crowd reachable too. Children and people on duty are not.)
  const speechTex = new Map<string, THREE.CanvasTexture>();
  const speechTexture = (text: string): THREE.CanvasTexture => {
    let tex = speechTex.get(text);
    if (tex) return tex;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 160;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = 'rgba(18, 22, 36, 0.94)';
    ctx.strokeStyle = '#ffd25a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(14, 14, 484, 108, 28);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(234, 120);
    ctx.lineTo(256, 150);
    ctx.lineTo(278, 120);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff5e0';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 68, 456);
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    speechTex.set(text, tex);
    return tex;
  };
  const bubbles = Array.from({ length: 4 }, () => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
    sprite.scale.set(2.3, 0.72, 1);
    sprite.visible = false;
    b.scene.add(sprite);
    return { sprite, owner: 0, t: 0 };
  });
  viewer.life.nearest = (x, z, r) => {
    let best = -1;
    let bd = r * r;
    for (let i = 0; i < N; i++) {
      const a = agents[i];
      if (a.vis < 0.8 || a.down >= 0 || a.isKid || a.kid > 0 || (a.mode === 'stand' && a.slot === undefined) || Math.abs(a.y - viewer.cat.y) > 2.2) continue;
      const dx = a.x - x;
      const dz = a.z - z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bd) {
        bd = d2;
        best = i;
      }
    }
    return best;
  };
  viewer.life.walkerNear = (x, z, r, out) => {
    const r2 = r * r;
    for (let i = 0; i < N; i++) {
      const a = agents[i];
      if (a.vis < 0.5) continue;
      const dx = a.x - x;
      const dz = a.z - z;
      if (dx * dx + dz * dz < r2) {
        if (out) {
          out.x = a.x;
          out.z = a.z;
        }
        return true;
      }
    }
    return false;
  };
  viewer.life.cooling = (i) => agents[i].hustled > 0;
  viewer.life.hasCamera = (i) => agents[i].prop === PROP.camera || agents[i].pose === POSE.photo || agents[i].pose === POSE.film;
  viewer.life.hustle = (i, text, secs) => {
    const a = agents[i];
    if (a.hustled <= 0) a.hustled = 18;
    a.pause = secs + 0.4;
    a.lookT = secs + 0.4;
    a.lookKind = 1;
    a.lookCool = 8;
    a.lookX = viewer.cat.x;
    a.lookZ = viewer.cat.z;
    const bub = bubbles.find((q) => q.t <= 0) ?? bubbles.reduce((p, q) => (q.t < p.t ? q : p));
    bub.sprite.material.map = speechTexture(text);
    bub.sprite.material.needsUpdate = true;
    bub.owner = i;
    bub.t = secs;
    bub.sprite.visible = true;
  };

  // The PR check puts the crowd back to how it was built before every view (`__game.resetSim`).
  b.onReset(() => {
    const agentHome = agents.map((a) => ({ ...a }));
    const drawsBuilt = draws;
    const queueHome = queueTimer.slice();
    const strollerHome = { pos: strollerPos.slice(), live: strollerLive.slice() };
    return () => {
      queueHome.forEach((v, i) => (queueTimer[i] = v));
      strollerPos.set(strollerHome.pos);
      strollerLive.set(strollerHome.live);
      strollerMesh.count = 0;
      for (const bub of bubbles) {
        bub.t = 0;
        bub.sprite.visible = false;
      }
      agents.forEach((a, i) => {
        for (const k of Object.keys(a)) if (!(k in agentHome[i])) delete (a as unknown as Record<string, unknown>)[k];
        Object.assign(a, agentHome[i]);
      });
      slotOwner.fill(-1);
      seeded = false;
      stream = rng(321);
      for (let i = 0; i < drawsBuilt; i++) stream();
      draws = drawsBuilt;
      viewer.noises.length = 0;
      viewer.knocks.length = 0;
    };
  });

  b.every((dt, t, night) => {
    const cam = viewer.cam;
    cm.time.value = t; // casino patrons share the material: keep their idle moving too
    // off the Strip only where somebody stands for a reason: the show doors at the Sphere and Dolby Live (crowdLife.ts)
    const on = (Math.abs(cam.x) < 80 || offStrip.some((p) => (p.x - cam.x) ** 2 + (p.z - cam.z) ** 2 < OFF_R2)) && cam.y < 110;
    for (const m of all) m.visible = on;
    if (!on) {
      viewer.noises.length = 0;
      for (const bub of bubbles) {
        bub.t = 0;
        bub.sprite.visible = false;
      }
      return;
    }
    camX = cam.x;
    camY = cam.y;
    camZ = cam.z;
    // the crosswalk signals run on the page clock (strip.ts)
    const nowS = performance.now() / 1000;
    // the middle Strip is the busiest stretch, and every sidewalk fills up after dark; even at noon it is never empty
    const mid = THREE.MathUtils.smoothstep(cam.z, -470, -400) * (1 - THREE.MathUtils.smoothstep(cam.z, 450, 520));
    const busy = THREE.MathUtils.clamp(0.5 + 0.2 * mid + 0.3 * night, 0, 1);
    // Low and Medium graphics field fewer people (the per-person update is what costs; viewer.crowdScale, graphicsTiers.ts)
    const scale = viewer.crowdScale;
    const nWalk = Math.round(N_WALK * Math.pow(busy, 1.5) * scale);
    // how crowded the places people stop are: the first few slots everywhere, more of them the busier it gets
    const standLevel = THREE.MathUtils.clamp((busy - 0.35) / 0.65, 0, 1) * scale;
    if (!seeded) {
      for (const a of agents) if (a.mode === 'walk') a.z = cam.z + (R() - 0.5) * 2 * WINDOW;
      for (const a of agents) if (a.mode === 'bridge' && a.span) a.x = a.span.a + R() * (a.span.b - a.span.a);
      seeded = true;
    }
    // phone screens light up after dark (a dim grey by day), staying under the bloom threshold
    cm.screen.value.setRGB(0.05 + 0.5 * night, 0.06 + 0.58 * night, 0.08 + 0.68 * night);
    catVx = viewer.catVel.x;
    catVz = viewer.catVel.z;
    for (const n of viewer.noises.splice(0)) noise(n);

    // ---- standers: claim free slots within 70 m, release far ones
    const standR2 = 70 * 70;
    for (let i = N_WALK; i < N_WALK + N_STAND; i++) {
      const a = agents[i];
      if (a.slot !== undefined) {
        const s = slots[a.slot];
        const dx = s.x - cam.x;
        const dz = s.z - cam.z;
        if (dx * dx + dz * dz > standR2 * 1.3 || s.busy > standLevel + 0.15) {
          slotOwner[a.slot] = -1;
          a.slot = undefined;
        }
      }
    }
    // the waiting lines: the front is served now and then (they step up to the cab and go), and everyone behind steps up
    for (let q = 0; q < queues.length; q++) {
      const ks = queues[q];
      // a bus-stop line only moves while a Deuce really stands at that stop (strip.ts lists them); a taxi line is served on a timer
      const front = slots[ks[0]];
      const busLine = front.stopSide !== undefined;
      const busHere = busLine && lifeSpots.busDwell.some((d) => d.side === front.stopSide && Math.abs(d.z - front.stopZ!) < 3);
      if (slotOwner[ks[0]] >= 0) {
        if (!busLine || busHere) queueTimer[q] -= dt;
        const a = agents[slotOwner[ks[0]]];
        if (queueTimer[q] <= 0 && a.down < 0 && a.vis > 0.9 && a.crossing === 0 && (!busLine || busHere)) {
          queueTimer[q] = busLine ? 0.9 + R() * 0.9 : 7 + R() * 9;
          const s = slots[ks[0]];
          slotOwner[ks[0]] = -1;
          a.slot = undefined;
          a.leave = 2; // walks on the way they face, and fades
          a.vx = Math.sin(s.yaw) * 1.5;
          a.vz = Math.cos(s.yaw) * 1.5;
          a.yaw = s.yaw;
          a.x = s.x + a.ox;
          a.z = s.z + a.oz;
          a.pose = 0;
        }
      } else if (queueTimer[q] < 3) queueTimer[q] = busLine ? 0.3 + R() * 0.5 : 3 + R() * 4;
      for (let m = 1; m < ks.length; m++) {
        const o = slotOwner[ks[m]];
        if (o < 0 || slotOwner[ks[m - 1]] >= 0) continue;
        const a = agents[o];
        if (a.down >= 0 || a.crossing !== 0) continue;
        // a step up the line: they keep where they stand and walk to the new place
        a.ox += slots[ks[m]].x - slots[ks[m - 1]].x;
        a.oz += slots[ks[m]].z - slots[ks[m - 1]].z;
        slotOwner[ks[m]] = -1;
        slotOwner[ks[m - 1]] = o;
        a.slot = ks[m - 1];
        a.tx = a.tz = 0;
      }
    }
    const standEnd = N_WALK + N_STAND;
    let free = N_WALK;
    for (let k = 0; k < slots.length; k++) {
      if (slotOwner[k] >= 0) continue;
      const s = slots[k];
      // a conversation or a photo is claimed whole, from its first place; a line fills from the front
      if (s.gStart !== undefined && s.gStart !== k) continue;
      if (s.qi !== undefined && s.qi > 0 && slotOwner[k - 1] < 0) continue;
      if (s.busy > standLevel) continue;
      const dx = s.x - cam.x;
      const dz = s.z - cam.z;
      if (dx * dx + dz * dz > standR2) continue;
      const size = s.gSize ?? 1;
      // enough people who are not holding a place and not still fading out of their last one
      let taken = false;
      for (let m = 0; m < size; m++) if (slotOwner[k + m] >= 0) taken = true;
      if (taken) continue;
      const who: number[] = [];
      while (free < standEnd && (agents[free].slot !== undefined || agents[free].vis > 0)) free++;
      for (let f = free; who.length < size && f < standEnd; f++) {
        if (agents[f].slot === undefined && agents[f].vis <= 0) who.push(f);
      }
      if (who.length < size) break;
      for (let m = 0; m < size; m++) {
        const i = who[m];
        const sk = slots[k + m];
        const a = agents[i];
        a.slot = k + m;
        slotOwner[k + m] = i;
        a.ox = a.oz = 0;
        a.vx = a.vz = 0;
        a.moveT = 0;
        a.yawOff = 0;
        a.yaw = sk.yaw;
        a.crossing = 0;
        a.cx = 0;
        a.leave = 0;
        a.tx = a.tz = 0;
        a.wait = 1 + R() * 5;
        a.down = -1;
        a.look = 0;
        a.lookT = 0;
        a.startle = 0;
        a.pause = 0;
        a.hustled = 0;
        // who they are here: a child, somebody in uniform, or an ordinary adult (a place for one kind re-rolls the look of another)
        if (sk.uni || sk.kid !== undefined) {
          look.set(sk.uni ? crowdLook(R, sk.uni) : kidLook(R), i * 12);
          a.isKid = true;
          a.kid = sk.kid ?? 0;
          const u = R();
          a.scale = sk.kid !== undefined ? kidScale(sk.kid) * (0.97 + u * 0.06) : adultScale(look[i * 12 + 8], u);
        } else if (a.isKid) {
          look.set(crowdLook(R), i * 12);
          a.isKid = false;
          a.kid = 0;
          a.scale = adultScale(look[i * 12 + 8], R());
        }
        a.prop = sk.prop ?? PROP.none;
        a.side = sk.side ?? 0;
        if (sk.pose !== undefined) {
          a.phone = sk.pose === POSE.phone || sk.pose === POSE.film;
          a.pose = sk.pose;
        } else {
          a.phone = R() < sk.phone * (0.3 + 0.7 * night);
          // filming the show (arm up), checking the phone, or hands in pockets
          a.pose = a.phone ? (sk.phone >= 0.45 ? 2 : 1) : R() < 0.3 ? 3 : 0;
        }
        // the right hand holds a cup or a cone: no phone in it
        if (a.prop === PROP.coffee || a.prop === PROP.iceCream) {
          if (a.pose === 1 || a.pose === 2) a.pose = 0;
        }
      }
    }

    close.n = 0;
    near.n = 0;
    midL.n = 0;
    far.n = 0;
    nb = 0;
    nightNow = night;
    strollerLive.fill(0);
    nStill = 0;
    for (let i = 0; i < N; i++) {
      const s = agents[i];
      if (s.mode !== 'stand' || s.slot === undefined || s.vis < 0.5 || s.crossing !== 0) continue;
      const sx = s.x - cam.x;
      const sz = s.z - cam.z;
      if (sx * sx + sz * sz > 45 * 45) continue;
      stillB[nStill * 2] = s.x;
      stillB[nStill * 2 + 1] = s.z;
      nStill++;
    }
    for (let i = 0; i < N; i++) {
      const a = agents[i];
      const dcx = a.x - cam.x;
      const dcz = a.z - cam.z;
      const d2cam = dcx * dcx + dcz * dcz;
      if (a.hustled > 0) a.hustled -= dt;
      if (a.mode === 'walk') {
        // a party (a family, friends, a tour group) comes and goes whole: its members follow their leader's place in the crowd
        const lead = a.lead >= 0 ? agents[a.lead] : null;
        // the walkers beyond the busy count fade out (and back in) instead of vanishing in place
        fade(a, (lead ? a.lead : i) < nWalk ? 1 : 0, dt, d2cam);
        const downNow = tickDown(a, dt);
        const running = a.run > 0;
        let moving: boolean;
        let hurry = false;
        if (!lead) {
          // on their own, or leading: stop for a moment when Lou hustles them
          if (a.pause > 0) a.pause -= dt;
          moving = !downNow && !running && a.pause <= 0;
          if (moving) a.z += a.dir * a.speed * dt;
          a.vNow = moving ? a.speed : 0;
          moveReact(a, dt);
          if (a.z - cam.z > WINDOW) a.z -= 2 * WINDOW;
          else if (cam.z - a.z > WINDOW) a.z += 2 * WINDOW;
        } else {
          // the place beside the leader (the leader's left and ahead, as they face); a step aside, a run or a fall takes them out of it
          // and they hurry back (a child darts about it all the time)
          a.dir = lead.dir;
          if (!downNow && !running && a.moveT <= 0) {
            let tx = a.gx * lead.dir;
            let tz = a.gz * lead.dir;
            if (a.dart > 0) {
              tx += 0.45 * a.dart * Math.sin(t * 0.9 + i * 2.3);
              tz += a.dart * Math.sin(t * 1.3 + i * 1.1);
            }
            const ex = tx - a.fx;
            const ez = tz - a.fz;
            const d = Math.hypot(ex, ez);
            if (d > 40) {
              a.fx = tx;
              a.fz = tz;
            } else if (d > 0.001) {
              const step = Math.min(d, Math.min(3.2, 0.5 + d * 3) * dt);
              a.fx += (ex / d) * step;
              a.fz += (ez / d) * step;
              hurry = d > 0.35;
            }
            a.x = lead.x + a.fx;
            a.z = lead.z + a.fz;
            a.x = Math.sign(a.x) * THREE.MathUtils.clamp(Math.abs(a.x), SIDE_MIN, SIDE_MAX);
          }
          moveReact(a, dt);
          a.fx = a.x - lead.x;
          a.fz = a.z - lead.z;
          moving = !downNow && !running && (lead.vNow > 0 || hurry);
          a.vNow = lead.vNow;
        }
        if (a.vis <= 0) continue;
        a.phase += dt * a.speed * (running ? 9 : 3.6) * (a.isKid ? 1.35 : 1) * (downNow ? 0 : 1);
        if (inStreet(a.z)) continue;
        // squeeze past the bridge elevator towers and escalator runs
        const nearRing = Math.abs(a.z) < 20 || Math.abs(a.z - STRIP.tropicanaZ) < 20;
        const cap = Math.min(nearRing ? 17.2 : 99, bridgePinch(a.z));
        const x = Math.sign(a.x) * Math.min(Math.abs(a.x), cap);
        // go round the street acts, their props and anybody standing in the way (smoothly, a few metres ahead), instead of through them
        let xd = x;
        let lean = 0;
        if (d2cam < 100 * 100 && !downNow && !running) {
          sUp = 0;
          sDn = 0;
          for (let k = 0; k < actBlock.length; k += 3) clear(i, x, x + a.avoid, a.z, a.dir, actBlock[k], actBlock[k + 1], actBlock[k + 2]);
          if (d2cam < 45 * 45) for (let k = 0; k < nStill; k++) clear(i, x, x + a.avoid, a.z, a.dir, stillB[k * 2], stillB[k * 2 + 1], 0.35);
          const prev = a.avoid;
          a.avoid += (sUp + sDn - a.avoid) * Math.min(1, dt * 4);
          if (Math.abs(a.avoid) < 0.002) a.avoid = 0;
          xd = Math.sign(x) * Math.min(Math.max(Math.abs(x + a.avoid), 12.2), cap);
          if (dt > 1e-4) lean = (a.avoid - prev) / dt;
        } else a.avoid = 0;
        let yaw: number;
        if (downNow) {
          yaw = downYaw(a);
          a.faceYaw = yaw;
        } else if (running) {
          yaw = Math.atan2(a.vx, a.vz);
          a.faceYaw = yaw;
        } else {
          // turning to face Lou while hustled, otherwise the way they walk
          const to = a.pause > 0 && !lead ? Math.atan2(viewer.cat.x - x, viewer.cat.z - a.z) : a.dir > 0 ? 0 : Math.PI;
          a.faceYaw += wrapPi(to - a.faceYaw) * Math.min(1, dt * 6);
          yaw = a.faceYaw;
        }
        // turn a little toward the way they are swinging
        if (!downNow && !running && lean !== 0) yaw += THREE.MathUtils.clamp(Math.atan2(lean, a.speed) * a.dir, -0.5, 0.5);
        if (!downNow && d2cam < 40 * 40) react(i, a, xd, a.z, yaw, dt);
        else if (downNow) a.look = 0;
        // phone users look down at it as they walk (more of them after dark); a party walks talking, hand in hand, pushing a stroller…
        const phonePose = a.phone && (night > 0.3 || i % 3 === 0) && !running ? POSE.phone : POSE.free;
        const pose = running ? POSE.free : a.wpose !== POSE.free ? a.wpose : phonePose;
        const base = 0.6 + a.speed * 0.32;
        const walk = running ? 1.9 : a.moveT > 0 ? Math.max(1.2, base) : !moving ? 0 : hurry ? Math.max(1.5, base) : a.dart > 0 ? Math.max(1.0, base) : base;
        place(i, a, xd, a.y, a.z, yaw, walk, pose);
        const si = strollerOf[i];
        if (si >= 0) {
          // the stroller rides ahead of its parent (it stays where it was while they are down)
          if (!downNow) {
            strollerPos[si * 3] = xd + Math.sin(yaw) * 0.92 * a.scale;
            strollerPos[si * 3 + 1] = a.z + Math.cos(yaw) * 0.92 * a.scale;
            strollerPos[si * 3 + 2] = yaw;
          }
          strollerLive[si] = a.vis;
        }
      } else if (a.mode === 'stand') {
        fade(a, a.slot === undefined ? 0 : 1, dt, d2cam);
        if (a.slot === undefined && a.vis <= 0) continue;
        const downNow = a.slot !== undefined && tickDown(a, dt);
        let yaw = a.yaw;
        let walk = 0;
        if (a.slot !== undefined) {
          const s = slots[a.slot];
          // (seated: the body is lowered onto the seat, a child's less than an adult's)
          a.y = s.y + (a.pose === POSE.sit ? 0.5 - 0.75 * a.scale : 0);
          // waiting at a crosswalk: when the walk signal comes up, most of them cross to the other side and wait there (or walk on)
          if (s.cw !== undefined && a.crossing === 0 && !downNow && a.vis > 0.9) {
            const ph = nowS + CROSSWALKS[s.cw].offset;
            const cycle = Math.floor(ph / 30);
            const cyc = ph - cycle * 30;
            if (cyc >= 22 && cyc < 24.2 && a.crossCycle !== cycle) {
              a.crossCycle = cycle;
              if (hash(i, cycle) < 0.72) {
                a.crossing = 1;
                a.crossWait = hash(i, cycle + 7) * 0.9;
                a.cxTo = -Math.sign(s.x) * (12.5 + 1.2 * hash(i, cycle + 3)) - s.x;
              }
            }
          }
          moveReact(a, dt);
          // a person knocked or stepped away from their spot walks back to it; a browser strolls round it
          const roam = s.roam ?? 0;
          if (a.crossing === 0 && roam > 0 && a.roamer && !downNow && a.moveT <= 0 && Math.abs(a.tx - a.ox) + Math.abs(a.tz - a.oz) < 0.05) {
            a.wait -= dt;
            if (a.wait <= 0) {
              const ang = R() * Math.PI * 2;
              const r = roam * (0.35 + 0.65 * R());
              a.tx = s.axis === 'z' ? 0 : Math.sin(ang) * r;
              a.tz = s.axis === 'x' ? 0 : Math.cos(ang) * r;
              if (s.axis === 'x') a.tx = (R() < 0.5 ? -1 : 1) * r;
              if (s.axis === 'z') a.tz = (R() < 0.5 ? -1 : 1) * r;
              a.wait = 2 + R() * 7;
            }
          }
          let back = false;
          let heading = 0;
          if (a.crossing === 1) {
            if (a.crossWait > 0) a.crossWait -= dt;
            else if (!downNow && a.moveT <= 0) {
              const left = a.cxTo - a.cx;
              // the walk signal gives them about eight seconds for 25 m: a brisk, hurried crossing
              const step = Math.min(Math.abs(left), (2.9 + 0.35 * a.speed) * dt);
              a.cx += Math.sign(left) * step;
              a.phase += dt * 9.5;
              walk = 1.8;
              heading = left > 0 ? Math.PI / 2 : -Math.PI / 2;
              back = true;
              if (Math.abs(a.cxTo - a.cx) < 0.05) {
                // across: take a free place to wait on this side if there is one, else walk on and melt into the crowd
                let k2 = -1;
                for (let k = 0; k < slots.length; k++) {
                  const o = slots[k];
                  if (o.cw !== s.cw || Math.sign(o.x) === Math.sign(s.x) || slotOwner[k] >= 0 || o.busy > standLevel) continue;
                  k2 = k;
                  break;
                }
                const ax = s.x + a.ox + a.cx;
                const az = s.z + a.oz;
                slotOwner[a.slot] = -1;
                a.crossing = 0;
                a.cx = 0;
                if (k2 >= 0) {
                  a.slot = k2;
                  slotOwner[k2] = i;
                  a.ox = ax - slots[k2].x;
                  a.oz = az - slots[k2].z;
                  a.tx = a.tz = 0;
                } else {
                  a.slot = undefined;
                  a.x = ax;
                  a.z = az;
                  a.leave = hash(i, 31) < 0.5 ? 1 : -1;
                }
                if (a.slot === undefined) {
                  place(i, a, a.x, a.y, a.z, a.leave > 0 ? 0 : Math.PI, 1.0, a.pose);
                  continue;
                }
              }
            }
          }
          if (a.crossing === 0 && !downNow && a.moveT <= 0) {
            const gx = a.tx - a.ox;
            const gz = a.tz - a.oz;
            const off = Math.hypot(gx, gz);
            if (off > 0.04) {
              const step = Math.min(off, 1.1 * dt);
              a.ox += (gx / off) * step;
              a.oz += (gz / off) * step;
              back = off > 0.15;
              heading = Math.atan2(gx, gz);
              if (back) a.phase += dt * 4.4;
              walk = back ? 0.9 : 0;
            }
          }
          const s2 = slots[a.slot];
          a.x = s2.x + a.ox + a.cx;
          a.z = s2.z + a.oz;
          // weight shifts and glances live in the shader; a slow turn of the whole body now and then
          const x = a.x;
          const z = a.z;
          let want = s2.yaw + Math.sin(t * 0.13 + i * 1.7) * 0.12;
          if (downNow) {
            yaw = downYaw(a);
            a.yaw = yaw;
          } else {
            if (back) want = heading;
            else {
              const w = a.lookT > 0 ? THREE.MathUtils.clamp(wrapPi(Math.atan2(a.lookX - x, a.lookZ - z) - s2.yaw), -2.4, 2.4) : 0;
              a.yawOff += (w - a.yawOff) * Math.min(1, dt * 2.5);
              want += a.yawOff;
            }
            a.yaw += wrapPi(want - a.yaw) * Math.min(1, dt * 7);
            yaw = a.yaw;
          }
          if (!downNow && d2cam < 40 * 40) react(i, a, x, z, yaw, dt);
          else if (downNow) a.look = 0;
        } else {
          a.down = -1; // let go of their spot: fading out where they stood (walking on, if they just crossed)
          if (a.leave === 2) {
            // served at the front of a line: a few steps the way they face, and gone
            a.x += a.vx * dt;
            a.z += a.vz * dt;
            a.phase += dt * a.speed * 3.6;
            walk = 0.6 + a.speed * 0.32;
            yaw = Math.atan2(a.vx, a.vz);
          } else if (a.leave !== 0) {
            a.z += a.leave * (0.9 + 0.3 * a.speed) * dt;
            a.phase += dt * a.speed * 3.6;
            walk = 0.6 + a.speed * 0.32;
            yaw = a.leave > 0 ? 0 : Math.PI;
          }
        }
        place(i, a, a.x, a.y, a.z, yaw, walk, a.pose);
      } else {
        const sp = a.span!;
        fade(a, busy * scale < 0.45 || d2cam > 120 * 120 ? 0 : 1, dt, d2cam);
        const downNow = tickDown(a, dt);
        let p = sp.axis === 'x' ? a.x : a.z;
        if (!downNow) p += a.dir * a.speed * dt;
        if (p > sp.b) p = sp.a;
        else if (p < sp.a) p = sp.b;
        if (sp.axis === 'x') {
          a.x = p;
          a.z = sp.at;
        } else {
          a.z = p;
          a.x = sp.at;
        }
        a.y = sp.y;
        moveReact(a, dt);
        if (!downNow) a.phase += dt * a.speed * 3.6;
        if (a.vis <= 0) continue;
        let yaw = sp.axis === 'x' ? (a.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : a.dir > 0 ? 0 : Math.PI;
        if (downNow) yaw = downYaw(a);
        if (!downNow && d2cam < 40 * 40) react(i, a, a.x, a.z, yaw, dt);
        else if (downNow) a.look = 0;
        place(i, a, a.x, a.y, a.z, yaw, 0.6 + a.speed * 0.32, 0);
      }
    }
    for (const L of [close, near, midL, far]) {
      L.mesh.count = L.n;
      L.mesh.instanceMatrix.needsUpdate = true;
      for (const at of [L.colA, L.colB, L.style, L.anim, L.extra]) {
        at.clearUpdateRanges();
        at.addUpdateRange(0, L.n * 4);
        at.needsUpdate = true;
      }
    }
    blobs.count = nb;
    blobs.instanceMatrix.needsUpdate = true;
    // the strollers (a grown-in scale while their parent fades in or out)
    let ns = 0;
    for (let k = 0; k < strollerOwners.length; k++) {
      const v = strollerLive[k];
      if (v <= 0) continue;
      dummy.position.set(strollerPos[k * 3], agents[strollerOwners[k]].y, strollerPos[k * 3 + 1]);
      dummy.rotation.set(0, strollerPos[k * 3 + 2], 0);
      dummy.scale.setScalar(THREE.MathUtils.smoothstep(v, 0.05, 0.9));
      dummy.updateMatrix();
      strollerMesh.setMatrixAt(ns, dummy.matrix);
      strollerMesh.setColorAt(ns, STROLLER_COL.set(strollerColors[k]));
      ns++;
    }
    strollerMesh.count = ns;
    strollerMesh.instanceMatrix.needsUpdate = true;
    if (strollerMesh.instanceColor && ns) strollerMesh.instanceColor.needsUpdate = true;

    // Lou's hustle on somebody in the crowd: their speech bubble
    for (const bub of bubbles) {
      if (bub.t <= 0) continue;
      bub.t -= dt;
      const a = agents[bub.owner];
      if (bub.t <= 0 || a.vis < 0.3) {
        bub.t = 0;
        bub.sprite.visible = false;
        continue;
      }
      bub.sprite.position.set(a.x, a.y + 2.32 * Math.max(0.9, a.scale), a.z);
    }
  });

  // dev hooks (the dev server and the PR-check build): find, knock down and inspect people
  if (import.meta.env.DEV || import.meta.env.MODE === 'check') {
    (window as unknown as { __streetCrowd: unknown }).__streetCrowd = {
      /** Everybody drawn within `r` m of (x, z): index, mode, position and state. */
      near: (x: number, z: number, r = 8) =>
        agents
          .map((a, i) => ({ i, mode: a.mode, x: +(a.x + a.avoid).toFixed(2), av: +a.avoid.toFixed(2), run: a.run, dart: +a.dart.toFixed(2), y: a.y, z: +a.z.toFixed(2), vis: +a.vis.toFixed(2), down: +a.down.toFixed(2), startle: +a.startle.toFixed(2), look: +a.look.toFixed(2), kid: +a.kid.toFixed(2), prop: a.prop, pose: a.mode === 'walk' ? a.wpose : a.pose, lead: a.lead, stroller: a.stroller }))
          .filter((o) => o.vis > 0.5 && Math.hypot(o.x - x, o.z - z) < r),
      /** The street acts' blocked circles (x, z, r) the walkers go round. */
      blockers: () => actBlock.slice(),
      /** Where the crowd thinks the camera is (x, z). */
      camAt: () => [viewer.cam.x, viewer.cam.z],
      /** The parties (leaders with their followers) and the people in places, as counts and the first few indexes. */
      life: () => {
        const parties = agents.filter((a) => a.mode === 'walk' && a.lead < 0 && agents.some((o) => o.lead === agents.indexOf(a)));
        const seated = agents.filter((a) => a.slot !== undefined && a.pose === POSE.sit).length;
        const queued = slots.filter((s, k) => s.q !== undefined && slotOwner[k] >= 0).length;
        const groups = slots.filter((s, k) => s.gStart === k && slotOwner[k] >= 0).length;
        return {
          parties: parties.length,
          kids: agents.filter((a) => a.kid > 0 && a.vis > 0.5).length,
          strollers: strollerMesh.count,
          seated,
          queued,
          groups,
          lifeSlots: slots.length - lifeBase,
          standing: agents.filter((a) => a.mode === 'stand' && a.slot !== undefined).length,
          uniforms: slots.filter((s) => s.uni).map((s) => [+s.x.toFixed(1), +s.z.toFixed(1)]),
          queues: queues.map((ks) => [+slots[ks[0]].x.toFixed(1), +slots[ks[0]].z.toFixed(1)]),
          /** each bus-stop line: its stop, how many stand in it, and the seconds of dwell left before the front boards */
          busLines: queues.flatMap((ks, q) => (slots[ks[0]].stopSide === undefined ? [] : [{ z: slots[ks[0]].stopZ, side: slots[ks[0]].stopSide, in: ks.filter((k) => slotOwner[k] >= 0).length, timer: +queueTimer[q].toFixed(1) }])),
        };
      },
      /** Put the camera's subject's party leader (or the person) at index `i` in view: where they are now. */
      where: (i: number) => ({ x: agents[i].x, y: agents[i].y, z: agents[i].z, dir: agents[i].dir, party: agents.filter((o) => o.lead === i).map((o) => agents.indexOf(o)) }),
      /** Knock person `i` down now, pushed along (px, pz); `fwd` picks the fall onto hands and knees. */
      knock: (i: number, px = 0, pz = 1, fwd = false) => {
        const a = agents[i];
        knockDown(i, a, 'cat', px, pz, 5, a.yaw);
        a.fwdFall = fwd;
        a.knockYaw = fwd ? Math.atan2(px, pz) : Math.atan2(-px, -pz);
        return { x: a.x, z: a.z };
      },
      count: () => ({ agents: N, drawn: [close.n + near.n, midL.n, far.n] }),
    };
  }
}
