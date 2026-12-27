// Puts the inside of Allegiant Stadium together (insideStadium.district.ts): what is drawn, in steps; then what runs: the ground under Lou, the seat he takes,
// the lights, the crowd, the boards and the hundred yards.
import * as THREE from 'three';
import type { Rideable } from '../rides';
import type { TouristRoute } from '../npcs';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { viewer } from '../world/builder';
import type { Zone } from '../world/builder';
import { footing, stoppers } from '../world/sphere/inside/field.ts';
import { CONCOURSE, DEG, HALLS, LEVEL, STADIUM_AT, STADIUM_YAW, bearing, coreR, depthAt, hallFront, inHall, outOf, radiusAt, shellR, toLocal, toWorld } from '../realMap/stadiumFacts.ts';
import { SEAT, TIERS, TOP, TORCH_AT, endOf, freeSeat, legroom, solidFrom } from '../realMap/stadiumBowl.ts';
import type { Seat } from '../realMap/stadiumBowl.ts';
import { GOAL_LINE, RUN, createTouchdown, togo } from '../realMap/touchdown.ts';
import { GAME, buildBoards } from './stadiumBoards.ts';
import type { Show } from './stadiumBoards.ts';
import { finishLeds } from './ledBoards.ts';
import { buildField } from './stadiumField.ts';
import { buildFittings, buildRoof, buildShell } from './stadiumHalls.ts';
import { Sheeting, TORCH } from './stadiumShell.ts';
import { buildCrowd, buildStands, placed } from './stadiumStands.ts';
import type { V3 } from './stadiumStands.ts';

const TAU = Math.PI * 2;
/** When they last paid for a touchdown (seconds of the game's clock), and his best run: kept while the building is away. */
const paid = { at: -Infinity };
const best = { secs: Infinity };
/** How long the stadium is beside itself after one, and how often a wave goes round by itself. */
const CHEER = 11;
const WAVE = { every: 80, round: 13 } as const;
const wait = (s: number): string => (s >= 60 ? `${Math.floor(s / 60)}:${String(Math.ceil(s % 60) % 60).padStart(2, '0')} min` : `${Math.ceil(s)} s`);

/** Tongues of light at the head of the torch, moving a little. */
function flame(b: DistrictBuilder): (time: number) => void {
  const h = new Sheeting();
  const tongue = (x: number, z: number, r: number, tall: number, hue: V3, tip: V3): void => {
    const n = 7;
    const rows = [[0, 0.75], [0.25, 1], [0.6, 0.55], [1, 0]] as const;
    for (let j = 1; j < rows.length; j++) for (let i = 0; i < n; i++) {
      const at = (e: number, [u, k]: readonly [number, number]): number => {
        const a = (e / n) * TAU;
        const c: V3 = [hue[0] + (tip[0] - hue[0]) * u, hue[1] + (tip[1] - hue[1]) * u, hue[2] + (tip[2] - hue[2]) * u];
        return h.at([x + Math.cos(a) * r * k + u * u * 0.5, u * tall, z + Math.sin(a) * r * k], [0, 1, 0], 0, 0, c);
      };
      h.quad(at(i + 1, rows[j - 1]), at(i, rows[j - 1]), at(i, rows[j]), at(i + 1, rows[j]));
    }
  };
  tongue(0, 0, 1.15, 7.2, [1, 0.62, 0.16], [1, 0.2, 0.03]);
  for (let i = 0; i < 6; i++) tongue(Math.cos(i * 1.05) * 1.25, Math.sin(i * 1.05) * 1.25, 0.7, 3.2 + (i % 3) * 1.1, [1, 0.72, 0.24], [1, 0.26, 0.04]);
  const g = h.geometry();
  const o = new THREE.Mesh(b.res.geometry(g), b.res.material(new THREE.MeshBasicMaterial({ vertexColors: true })));
  o.name = 'stadium flame';
  const m4 = placed(b);
  o.position.set(-0.5, LEVEL.club + TORCH.h * 0.46, TORCH_AT.z).applyMatrix4(m4);
  o.rotation.y = STADIUM_YAW;
  b.root.add(o);
  return (time) => o.scale.set(1 + 0.06 * Math.sin(time * 5.3), 0.92 + 0.11 * Math.sin(time * 7.1) + 0.07 * Math.sin(time * 12.7), 1 + 0.06 * Math.sin(time * 6.1 + 1));
}

/** Silver, black and white paper out of the roof after a touchdown. */
function confetti(b: DistrictBuilder): (since: number | null) => void {
  const N = 420;
  const h = new Sheeting();
  h.flat([-0.14, -0.09, 0], [0.14, -0.09, 0], [0.14, 0.09, 0], [-0.14, 0.09, 0], [1, 1, 1]);
  const o = new THREE.InstancedMesh(b.res.geometry(h.geometry()), b.res.material(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })), N);
  o.name = 'stadium confetti';
  o.frustumCulled = false;
  o.visible = false;
  b.res.onDispose(() => o.dispose());
  const c = new THREE.Color();
  for (let i = 0; i < N; i++) o.setColorAt(i, c.set(['#c9ced6', '#1a1b1f', '#ffffff', '#8f969f'][i % 4]));
  b.root.add(o);
  const [m4, one, e, s] = [placed(b), new THREE.Matrix4(), new THREE.Euler(), new THREE.Quaternion()];
  const [p, unit] = [new THREE.Vector3(), new THREE.Vector3(1, 1, 1)];
  return (since) => {
    o.visible = since !== null && since < CHEER + 6;
    if (!o.visible || since === null) return;
    for (let i = 0; i < N; i++) {
      const late = (i % 60) * 0.06;
      const t = Math.max(0, since - late);
      const y = 42 - t * (2.7 + (i % 7) * 0.24);
      p.set((((i * 7.31) % 1) - 0.5) * 2 * 30 + (((i * 37) % 61) - 30) + Math.sin(t * 1.7 + i) * 0.7, y, ((i * 53) % 121) - 60 + Math.cos(t * 1.3 + i) * 0.7);
      e.set(t * 3 + i, t * 2.1 + i * 2, 0);
      one.compose(p, s.setFromEuler(e), y > 0.1 && since > late ? unit : new THREE.Vector3(0, 0, 0)).premultiply(m4);
      o.setMatrixAt(i, one);
    }
    o.instanceMatrix.needsUpdate = true;
  };
}

export function* buildStadium(b: DistrictBuilder): Generator<string> {
  const f = b.frame;
  yield* buildShell(b);
  yield* buildField(b);
  yield* buildStands(b);
  const roof = yield* buildRoof(b);
  const fittings = yield* buildFittings(b);
  const boards = yield* buildBoards(b, fittings.screens);
  const crowd = yield* buildCrowd(b, b.root);
  const burn = flame(b);
  const paper = confetti(b);
  yield* finishLeds(b); // (the letters go up with it)
  yield 'stadium flame';

  // ---- people on the concourse, in the lobby and in the club
  const props = ['none', 'yard-drink', 'bag', 'camera', 'none'] as const;
  let nth = 0;
  const walk = (y: number, pts: ReadonlyArray<readonly [number, number]>): TouristRoute => ({ y: f.y + y, prop: props[nth++ % props.length], pts: pts.map(([x, z]) => toWorld(x, z)) });
  const arc = (deg: number, s: number): readonly [number, number] => outOf(deg * DEG, radiusAt(deg * DEG, s));
  for (const [a, s, d] of [[40, 29, 9], [56, 37, 8], [74, 30, 7], [100, 37, 10], [122, 29, 8], [140, 37, 7], [172, 30, 9], [190, 37, 8], [226, 30, 9], [246, 37, 8], [262, 29, 7], [294, 37, 9], [312, 30, 8], [330, 37, 7]] as const)
    b.crowd.tourists.push(walk(LEVEL.concourse, [arc(a, s), arc(a + d, s + (s < 33 ? 0.6 : -0.6)), arc(a + d / 2, s < 33 ? 27 : 38.6)]));
  b.crowd.tourists.push(walk(LEVEL.concourse, [[-6, -92], [4, -101], [-9, -111]]), walk(LEVEL.concourse, [[9, -112], [3, -96], [11, -100]]), walk(LEVEL.concourse, [[-23, -95], [-22.5, -108], [-23.5, -101]]));
  b.crowd.tourists.push(walk(LEVEL.club, [[-20.5, -106], [-24, -128], [-30, -112]]), walk(LEVEL.club, [[24, -108], [31, -118], [23, -127]]), walk(LEVEL.club, [[-7, -106], [8, -105], [1, -103]]), walk(LEVEL.club, [[12, -127], [2, -132], [-8, -128]]));

  // ---- the name of where he is
  const strips: Zone[] = [];
  {
    const first = b.zones.length;
    const [cx, cz] = [STADIUM_AT[0] - f.x, STADIUM_AT[1] - f.z];
    const n = 16;
    const rim: Array<readonly [number, number]> = Array.from({ length: 180 }, (_, i) => outOf((i / 180) * TAU, shellR((i / 180) * TAU) - 4)).map(([x, z]) => {
      const [wx, wz] = toWorld(x, z);
      return [wx - STADIUM_AT[0], wz - STADIUM_AT[1]];
    });
    const reach = Math.max(...rim.map((p) => p[1]));
    for (let i = 0; i < n; i++) {
      const [z0, z1] = [-reach + (2 * reach * i) / n, -reach + (2 * reach * (i + 1)) / n];
      const xs = rim.filter(([, z]) => z > z0 - 4 && z < z1 + 4).map(([x]) => x);
      const w = Math.min(Math.max(...xs), -Math.min(...xs));
      b.zone('Allegiant Stadium • Concourse', cx - w, cx + w, cz + z0, cz + z1);
    }
    strips.push(...b.zones.slice(first));
  }

  // ---- the ground, the camera's walls, the light on Lou
  const solid = solidFrom(STADIUM_AT);
  const box = (): ReturnType<DistrictBuilder['collider']> => b.collider(0, 0, 0, 0, -10000, -10000, true);
  const ground = footing(STADIUM_AT[0], STADIUM_AT[1], f.y, box, solid, 420);
  const stop = stoppers(STADIUM_AT[0], STADIUM_AT[1], f.y, box, solid);
  const key = b.light(0xffffff, 0, 30, 0, 0, 0);
  const fill = b.light(0xffffff, 0, 24, 0, 0, 0);

  // ---- a seat for him: any that is free
  let near: Seat | null = null;
  let taken: Seat | null = null;
  const at = (x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 => {
    const [wx, wz] = toWorld(x, z);
    return out.set(wx, f.y + y, wz);
  };
  const back = (q: Seat, d: number): [number, number] => [q.x + Math.sin(q.t) * d, q.z - Math.cos(q.t) * d];
  const [look, focus] = [new THREE.Vector3(), new THREE.Vector3()];
  const tierName = ['Lower bowl', 'Club level', 'Upper deck'];
  b.rideables.push({
    id: 'stadium-seat',
    kind: 'seat',
    label: 'Stadium seat',
    byF: true,
    casual: true,
    getUpOnMove: true,
    boardRadius: 1.15,
    boardPoint: (out) => (near ? at(near.x, near.y, near.z, out).setY(viewer.cat.y) : out.set(0, -1e6, 0)),
    seat: (out) => (taken ? at(...((([x, z]) => [x, taken.y + SEAT.h + 0.02, z]) (back(taken, 0.02)) as [number, number, number]), out) : out.copy(viewer.cat)),
    yaw: () => (taken ? STADIUM_YAW - taken.t : 0),
    exitPoint: (out) => {
      if (!taken) return out.copy(viewer.cat);
      const [x, z] = legroom(taken);
      return at(x, taken.y + 0.03, z, out);
    },
    canBoard: () => ({ ok: !!near }),
    onBoard: () => {
      taken = near;
      crowd.clear(taken);
    },
    onExit: () => {
      taken = null;
      crowd.clear(null);
    },
    get boardPrompt() {
      return `Press [F] to take a seat${near ? ` (${tierName[near.row.tier.id - 1]}, row ${near.row.k + 1})` : ''}`;
    },
    ridingPrompt: '[F] or walk to get up',
    boardMessage: 'Lou takes a seat. It is still warm.',
    exitMessage: () => 'Lou gets up. Any empty seat will have him back.',
    stateText: 'Watching the field',
    status: () => `Home ${GAME.home}, guest ${GAME.guest}. The field is open to cats.`,
    view: () => {
      if (!taken) return null;
      at(-taken.x * 0.12, 9, -taken.z * 0.12, look);
      focus.copy(look);
      const [wx, wz] = toWorld(taken.x, taken.z);
      return { yaw: Math.atan2(wx - look.x, wz - look.z) + 0.42, pitch: 0.46, dist: 2.1, look, free: true, fov: 74, focus };
    },
  } as Rideable);

  // ---- what of it is seen from where
  const always = /halls|concourse|door glass|shell/;
  const parts = b.root.children.map((o) => ({ o, deep: !always.test(o.name) && /^(tier|stadium)/.test(o.name) }));
  const game = createTouchdown(paid);
  const cam = new THREE.Vector3();
  let show: Show = { kind: 'game' };
  let until = 0;
  let cheerFrom = -Infinity;
  let waveFrom = -Infinity;
  let nextWave = 0;
  let name = '';
  const tell = (text: string, more: Partial<(typeof viewer.wins)[number]> = {}): void => void viewer.wins.push({ text, ...more });
  b.every((_dt, time, night) => {
    const [x, z] = toLocal(viewer.cat.x, viewer.cat.z);
    const y = viewer.cat.y - f.y;
    const [t, r] = [bearing(x, z), Math.hypot(x, z)];
    const s = depthAt(t, r);
    const near0 = r < shellR(t) + 6 && y < TOP + 2 && !viewer.car.on;
    const inside = near0 && (r < coreR(t) + 0.5 || (y > LEVEL.club - 1 && r < shellR(t) - 2) || HALLS.some((h) => {
      const [d, c] = inHall(h, x, z);
      return d > 0 && d < hallFront(h) && Math.abs(c) < h.half;
    }));
    if (near0) ground.follow(viewer.cat.x, viewer.cat.y, viewer.cat.z);
    else ground.rest();
    stop.aim(viewer.cat, viewer.cam, inside);

    // from the street only the halls show, through their doors, and from the north the whole bowl, through the glass
    const [cx, cz] = toLocal(viewer.cam.x, viewer.cam.z);
    const [ct, cr] = [bearing(cx, cz), Math.hypot(cx, cz)];
    const camIn = cr < coreR(ct) + 1 || inside;
    const all = camIn || (Math.abs(ct) < 75 * DEG && cr < 420);
    for (const q of parts) if (q.deep) q.o.visible = all;

    // ---- the name, by where he stands
    const onGrass = s < 0 && y < 0.8;
    const now = onGrass ? 'Allegiant Stadium • Field' : y > LEVEL.club - 1 && Math.abs(t) < 27 * DEG && s > endOf(TIERS[1]) ? 'Allegiant Stadium • Torch Club' : s > CONCOURSE.s0 - 0.5 && y < LEVEL.concourse + 1 ? 'Allegiant Stadium • Concourse' : 'Allegiant Stadium • Bowl';
    if (now !== name) {
      name = now;
      for (const q of strips) q.name = now;
    }

    // ---- the hundred yards
    const play = inside || game.run ? game.step(time, x, z, onGrass && !viewer.riding) : null;
    if (play?.kind === 'start') tell(`Lou is off. ${Math.round((GOAL_LINE * 2) / 0.9144)} yards to the ${play.to > 0 ? 'south' : 'north'} end zone. Stay in bounds.`);
    else if (play?.kind === 'out') {
      tell(`Out of bounds at the ${play.yard}. Back to an end zone to try again.`);
      show = { kind: 'word', top: 'OUT OF BOUNDS', low: `AT THE ${play.yard} YARD LINE. GOOD HUSTLE.` };
      until = time + 6;
    } else if (play?.kind === 'late') {
      tell(`${RUN.secs} seconds are up at the ${play.yard}. Start again from an end zone.`);
      show = { kind: 'word', top: 'DELAY OF NAP', low: `TIME RAN OUT AT THE ${play.yard}` };
      until = time + 6;
    } else if (play?.kind === 'score') {
      best.secs = Math.min(best.secs, play.secs);
      show = { kind: 'score', secs: play.secs, pay: play.pay, best: best.secs };
      until = time + CHEER;
      cheerFrom = time;
      GAME.home = GAME.home > 92 ? 7 : GAME.home + 7;
      if (play.pay) tell(`Touchdown, Lou! ${play.secs.toFixed(1)} seconds. +$${RUN.cash} and a very loud room.`, { cash: RUN.cash, degen: [RUN.degen, 'Touchdown, Lou'], cheer: 3 });
      else tell(`Touchdown again! ${play.secs.toFixed(1)} seconds. The next bonus is in ${wait(play.wait)}.`, { cheer: 3 });
    }
    if (game.run) show = { kind: 'run', togo: togo(z, game.run.to), secs: time - game.run.since, to: game.run.to };
    else if (show.kind === 'run' || (show.kind !== 'game' && time > until)) show = { kind: 'game' };
    boards.update(time, show, all);

    // ---- the crowd: up after a touchdown; else a wave now and then
    if (!nextWave) nextWave = time + 25;
    if (time > nextWave) {
      waveFrom = time;
      nextWave = time + WAVE.every;
    }
    const since = time - cheerFrom;
    const cheer = since < CHEER ? Math.min(1, (CHEER - since) / 2) : game.run && Math.floor(time * 0.8) % 3 === 0 ? 0.35 : 0;
    const w = (time - waveFrom) / WAVE.round;
    if (all) {
      cam.set(viewer.cam.x - f.x, viewer.cam.y - f.y, viewer.cam.z - f.z);
      crowd.update(cam, time, 0.92 - 0.2 * night, cheer, w < 1 && !cheer ? w * TAU : null);
      paper(since < CHEER + 6 ? since : null);
      burn(time);
      roof.night(night);
    }
    if (!taken) near = inside && s > TIERS[0].s0 - 0.5 ? freeSeat(x, y, z, 1.1) : null;

    // ---- Lou in the light of where he is
    const bowl = inside && (s < CONCOURSE.s0 - 0.5 || y > LEVEL.club - 1);
    const [bx, bz] = toWorld(x + Math.sin(t) * -3, z + Math.cos(t) * 3);
    key.position.set(bx, viewer.cat.y + 3.6, bz);
    key.color.setRGB(1, 0.97, 0.92);
    key.intensity = inside ? (onGrass ? 11 - 4 * night : bowl ? 13 : 16) : 0;
    fill.position.set(viewer.cat.x * 2 - bx, viewer.cat.y + 3, viewer.cat.z * 2 - bz);
    fill.color.setRGB(0.92, 0.95, 1);
    fill.intensity = inside ? (onGrass ? 6 - 2 * night : 7) : 0;
  });
  yield 'stadium runs';
}
