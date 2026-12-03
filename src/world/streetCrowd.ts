import * as THREE from 'three';
import { bit, bodyGeometry, crowdBody, crowdLook, crowdMaterial, OPT } from '../humanKit';
import { viewer, type WorldBuilder } from './builder';
import { CROSSWALKS, STRIP } from './strip';
import { bridgePinch, SPAN_BRIDGES, SPAN_X } from './stripBridges';
import { rng } from './textures';

/**
 * The Boulevard's sidewalk crowd, all instanced (4 draw calls for everyone, whatever the count):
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
 * - phones: walkers look down at theirs, and at the shows people hold them up to film (the screen a small
 *   cool glow after dark);
 * - they notice things (the `viewer` object carries Lou, the player's car and queued noises from main.ts): people
 *   within ~6 m turn their head (standers, their whole body) to look at Lou for a couple of seconds, hop out of the
 *   way of a running cat, flinch and look at a crash, a horn or someone going down, step aside from a car coming at
 *   them (the rest freeze, so a fast car still bowls somebody over), and get knocked down by Lou's pounce or the car:
 *   they fall on their back or onto hands and knees, lie there, sit or push up and walk on (the fall is the crowd
 *   shader's pose 20 + seconds, see humanKit.ts). Every knock-down is queued in `viewer.knocks` for main.ts to score;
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
}
interface Slot {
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
  // the Deuce shelters
  for (const st of deuceStops) {
    for (let i = 0; i < 3; i++) slots.push({ x: st.side * (STRIP.curb + 2.0 + R() * 0.8), y: 0, z: st.z - 3.5 + i * 1.4 + R() * 0.4, yaw: st.side > 0 ? -Math.PI / 2 : Math.PI / 2, busy: i === 0 ? 0 : crowdy(), phone: 0.5 });
  }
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
  const N_WALK = 300;
  const N_STAND = 130;
  const N_BRIDGE = 33;
  const N = N_WALK + N_STAND + N_BRIDGE;

  // ---- geometry: humanKit's crowd body (every outfit option, switched per person in the shader), two levels of detail
  const cm = crowdMaterial();
  const baseNear = bodyGeometry(crowdBody(0));
  const baseMid = bodyGeometry(crowdBody(1));
  const baseFar = bodyGeometry(crowdBody(2));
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
    const l: Lod = { mesh: null!, colA: attr('iColA'), colB: attr('iColB'), style: attr('iStyle'), anim: attr('iAnim'), n: 0 };
    l.mesh = new THREE.InstancedMesh(g, cm.mat, cap);
    return l;
  };
  // the near body for the people within ~20 m of the camera (at most NEAR_MAX of them), a mid one to ~55 m, a light one beyond
  const NEAR_MAX = 90;
  const near = lod(baseNear, NEAR_MAX);
  const midL = lod(baseMid, N);
  const far = lod(baseFar, N);
  const blobs = new THREE.InstancedMesh(blob, new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), N);
  const all = [near.mesh, midL.mesh, far.mesh, blobs];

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
      scale: 0.92 + R() * 0.14,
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
    });
    look.set(crowdLook(R), i * 12);
    // everyone carries a phone in the geometry; it only shows (in the right hand) while they use it
  }
  for (const m of all) {
    m.frustumCulled = false;
    m.castShadow = false;
    m.receiveShadow = m !== blobs;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    b.scene.add(m);
  }

  const slots = standSlots(b, R, deuceStops);
  const slotOwner = new Int32Array(slots.length).fill(-1);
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
  let seeded = false;
  const dummy = new THREE.Object3D();
  const NEAR2 = 20 * 20;
  const MID2 = 55 * 55;
  let camX = 0;
  let camY = 0;
  let camZ = 0;
  let nb = 0;
  // Cross streets under the bridges: no sidewalk to walk on there
  const inStreet = (z: number) => Math.abs(z) < 11 || Math.abs(z - STRIP.tropicanaZ) < 11 || z < STRIP.north + 6 || z > 885;
  /** Draw person `i` at (x, y, z) facing `yaw`: into the near or far body, with their look, stride, pose, head turn and flinch. */
  const place = (i: number, a: Agent, x: number, y: number, z: number, yaw: number, walk: number, pose: number) => {
    const dx = x - camX;
    const dy = y - camY;
    const dz = z - camZ;
    const d2 = dx * dx + dy * dy + dz * dz;
    const L = d2 < NEAR2 && near.n < NEAR_MAX ? near : d2 < MID2 ? midL : far;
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
    st[k * 4] = look[o + 8] + (!downNow && (pose === 1 || pose === 2) ? bit(OPT.phone) : 0);
    st[k * 4 + 1] = look[o + 9];
    st[k * 4 + 2] = downNow ? 0 : a.look;
    st[k * 4 + 3] = downNow ? (a.fwdFall ? 1 : 0) : a.startle;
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
  const noise = (n: { x: number; z: number; kind: 'crash' | 'horn' | 'thump' }) => {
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

  // The PR check puts the crowd back to how it was built before every view (`__game.resetSim`).
  b.onReset(() => {
    const agentHome = agents.map((a) => ({ ...a }));
    const drawsBuilt = draws;
    return () => {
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
    const on = Math.abs(cam.x) < 80 && cam.y < 110;
    for (const m of all) m.visible = on;
    if (!on) {
      viewer.noises.length = 0;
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
    let free = N_WALK;
    for (let k = 0; k < slots.length; k++) {
      if (slotOwner[k] >= 0) continue;
      const s = slots[k];
      if (s.busy > standLevel) continue;
      const dx = s.x - cam.x;
      const dz = s.z - cam.z;
      if (dx * dx + dz * dz > standR2) continue;
      // someone not holding a slot and not still fading out of their last one
      while (free < N_WALK + N_STAND && (agents[free].slot !== undefined || agents[free].vis > 0)) free++;
      if (free >= N_WALK + N_STAND) break;
      const a = agents[free];
      a.slot = k;
      slotOwner[k] = free;
      a.ox = a.oz = 0;
      a.vx = a.vz = 0;
      a.moveT = 0;
      a.yawOff = 0;
      a.yaw = s.yaw;
      a.crossing = 0;
      a.cx = 0;
      a.leave = 0;
      a.tx = a.tz = 0;
      a.wait = 1 + R() * 5;
      a.down = -1;
      a.look = 0;
      a.lookT = 0;
      a.startle = 0;
      a.phone = R() < s.phone * (0.3 + 0.7 * night);
      // filming the show (arm up), checking the phone, or hands in pockets
      a.pose = a.phone ? (s.phone >= 0.45 ? 2 : 1) : R() < 0.3 ? 3 : 0;
    }

    near.n = 0;
    midL.n = 0;
    far.n = 0;
    nb = 0;
    for (let i = 0; i < N; i++) {
      const a = agents[i];
      const dcx = a.x - cam.x;
      const dcz = a.z - cam.z;
      const d2cam = dcx * dcx + dcz * dcz;
      if (a.mode === 'walk') {
        // the walkers beyond the busy count fade out (and back in) instead of vanishing in place
        fade(a, i < nWalk ? 1 : 0, dt, d2cam);
        const downNow = tickDown(a, dt);
        const running = a.run > 0;
        if (!downNow && !running) a.z += a.dir * a.speed * dt;
        moveReact(a, dt);
        if (a.z - cam.z > WINDOW) a.z -= 2 * WINDOW;
        else if (cam.z - a.z > WINDOW) a.z += 2 * WINDOW;
        if (a.vis <= 0) continue;
        a.phase += dt * a.speed * (running ? 9 : 3.6) * (downNow ? 0 : 1);
        if (inStreet(a.z)) continue;
        // squeeze past the bridge elevator towers and escalator runs
        const nearRing = Math.abs(a.z) < 20 || Math.abs(a.z - STRIP.tropicanaZ) < 20;
        const x = Math.sign(a.x) * Math.min(Math.abs(a.x), nearRing ? 17.2 : 99, bridgePinch(a.z));
        let yaw = a.dir > 0 ? 0 : Math.PI;
        if (downNow) yaw = downYaw(a);
        else if (running) yaw = Math.atan2(a.vx, a.vz);
        if (!downNow && d2cam < 40 * 40) react(i, a, x, a.z, yaw, dt);
        else if (downNow) a.look = 0;
        // phone users look down at it as they walk (more of them after dark)
        const pose = a.phone && (night > 0.3 || i % 3 === 0) && !running ? 1 : 0;
        const walk = running ? 1.9 : a.moveT > 0 ? Math.max(1.2, 0.6 + a.speed * 0.32) : 0.6 + a.speed * 0.32;
        place(i, a, x, a.y, a.z, yaw, walk, pose);
      } else if (a.mode === 'stand') {
        fade(a, a.slot === undefined ? 0 : 1, dt, d2cam);
        if (a.slot === undefined && a.vis <= 0) continue;
        const downNow = a.slot !== undefined && tickDown(a, dt);
        let yaw = a.yaw;
        let walk = 0;
        if (a.slot !== undefined) {
          const s = slots[a.slot];
          a.y = s.y;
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
          if (a.leave !== 0) {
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
    for (const L of [near, midL, far]) {
      L.mesh.count = L.n;
      L.mesh.instanceMatrix.needsUpdate = true;
      for (const at of [L.colA, L.colB, L.style, L.anim]) {
        at.clearUpdateRanges();
        at.addUpdateRange(0, L.n * 4);
        at.needsUpdate = true;
      }
    }
    blobs.count = nb;
    blobs.instanceMatrix.needsUpdate = true;
  });

  // dev hooks (the dev server and the PR-check build): find, knock down and inspect people
  if (import.meta.env.DEV || import.meta.env.MODE === 'check') {
    (window as unknown as { __streetCrowd: unknown }).__streetCrowd = {
      /** Everybody drawn within `r` m of (x, z): index, mode, position and state. */
      near: (x: number, z: number, r = 8) =>
        agents
          .map((a, i) => ({ i, mode: a.mode, x: +a.x.toFixed(2), y: a.y, z: +a.z.toFixed(2), vis: +a.vis.toFixed(2), down: +a.down.toFixed(2), startle: +a.startle.toFixed(2), look: +a.look.toFixed(2) }))
          .filter((o) => o.vis > 0.5 && Math.hypot(o.x - x, o.z - z) < r),
      /** Knock person `i` down now, pushed along (px, pz); `fwd` picks the fall onto hands and knees. */
      knock: (i: number, px = 0, pz = 1, fwd = false) => {
        const a = agents[i];
        knockDown(i, a, 'cat', px, pz, 5, a.yaw);
        a.fwdFall = fwd;
        a.knockYaw = fwd ? Math.atan2(px, pz) : Math.atan2(-px, -pz);
        return { x: a.x, z: a.z };
      },
      count: () => ({ agents: N, drawn: [near.n, midL.n, far.n] }),
    };
  }
}
