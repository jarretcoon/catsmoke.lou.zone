/**
 * Puts the inside of the Sphere together in a district of its own (src/districts/insideSphere.district.ts): the meshes, the ground under Lou, the doors, the
 * moving stairs, the seats he can take, the bars and desks, the robots, the show. Everything goes when the district does.
 */
import * as THREE from 'three';
import type { Rideable } from '../../../rides';
import type { DistrictBuilder } from '../../../streaming/districtBuilder.ts';
import type { Bounds } from '../../../streaming/tiles.ts';
import { viewer } from '../../builder';
import type { TouristRoute } from '../../../npcs';
import type { Zone } from '../../builder';
import { boxOfficeCatalog, fixtureSpot, sphereStoreCatalog } from '../../walkinFixtures';
import { buildBowl } from './bowl.ts';
import { footing, stoppers } from './field.ts';
import { floorMap } from './floorMap.ts';
import { BELT, buildFront, stepRows } from './front.ts';
import { buildGuests } from './guests.ts';
import { Draft, K, polar } from './kit.ts';
import { insideMaterial, lit } from './light.ts';
import { barCatalog } from './menus.ts';
import {
  BRIDGE, COUNTERS, DOORS, DOOR_H, ER, ET, FLIGHTS, PORTALS, R, ROBOTS, SEAT_H, STANDS, WALL_IN, WALL_OUT, Y, flightY, freeSeat, seatR, standEnd, toTS, toXZ,
} from './plan.ts';
import type { Seat } from './plan.ts';
import { buildRobots } from './robots.ts';
import { SHOW_NAME } from './scenes.ts';
import { createScreen, screenFrame, screenGeometry } from './screen.ts';
import { createShow } from './show.ts';
import { NAMES, buildSigns } from './signs.ts';
import { sphereInside } from './state.ts';
import { seenThrough, wedge } from './wedge.ts';
import type { Wedge } from './wedge.ts';

/** Check builds: `__sphereAt = seconds` holds the show there, for the photo checks. */
const debug = {
  get at(): number {
    return import.meta.env.DEV || import.meta.env.MODE === 'check' ? Number((window as unknown as { __sphereAt?: number }).__sphereAt ?? -1) : -1;
  },
};

export function* buildInside(b: DistrictBuilder, cx: number, cz: number, y0: number): Generator<string> {
  const f = b.frame;
  const group = new THREE.Group();
  group.name = 'sphere-inside';
  // the meshes' frame: x is -t, z is s (kit.ts)
  group.position.set(cx - f.x, y0 - f.y, cz - f.z);
  group.rotation.y = Math.atan2(ER[0], ER[1]);
  b.scene.add(group);
  const mat = b.res.material(insideMaterial());
  const peopleMat = b.res.material(insideMaterial(true));
  const geometry = <G extends THREE.BufferGeometry>(g: G): G => b.res.geometry(g);
  const put = (name: string, d: Draft): void => {
    const m = new THREE.Mesh(geometry(d.geometry()), mat);
    m.name = name;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    group.add(m);
  };

  yield* buildFront(put);
  const bowl = yield* buildBowl({ put, geometry, seatMat: mat, peopleMat, group });
  const signs = buildSigns(b);
  geometry(signs.mesh.geometry);
  group.add(signs.mesh);
  yield 'signs';
  const screen = createScreen(geometry(screenGeometry()), signs.title);
  for (const x of screen.meshes) {
    b.res.material(x.material as THREE.Material);
    group.add(x);
  }
  const frame = new Draft();
  frame.zone = 1;
  screenFrame(frame);
  put('screen frame', frame);
  yield 'screen';

  // ---- the moving stairs
  const rows = stepRows();
  const steps = new THREE.InstancedMesh(geometry(rows.geometry), mat, rows.count);
  steps.name = 'moving steps';
  steps.frustumCulled = false;
  steps.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  rows.place(0, steps);
  group.add(steps);
  const robots = buildRobots({ group, geometry, mat });
  yield 'robots';
  const guests = buildGuests(b, group);
  yield 'guests';
  const map = floorMap(b, cx, cz);

  // ---- the doors: pairs of glass leaves that slide away when somebody comes near
  const leafDraft = new Draft();
  const pane = 1.36;
  leafDraft.box(0, 0.04, 0, pane, 0.1, 0.05, 0, [0.2, 0.21, 0.24]);
  leafDraft.box(0, DOOR_H - 0.12, 0, pane, 0.1, 0.05, 0, [0.2, 0.21, 0.24]);
  for (const x of [-1, 1]) leafDraft.box(x * (pane / 2 - 0.03), 0.14, 0, 0.06, DOOR_H - 0.26, 0.05, 0, [0.2, 0.21, 0.24]);
  leafDraft.box(0, 1.02, 0, pane - 0.1, 0.05, 0.07, 0, [0.6, 0.8, 1], K.shine, 0.5);
  const leafGeo = geometry(leafDraft.geometry());
  const glassGeo = geometry(new THREE.PlaneGeometry(pane - 0.1, DOOR_H - 0.26).translate(0, DOOR_H / 2, 0));
  const glass = b.res.material(new THREE.MeshBasicMaterial({ color: 0x9fc8e8, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false }));
  const doors = DOORS.map((d) => {
    const g = new THREE.Group();
    const [t, s] = polar(WALL_IN + 0.35, d.phi);
    g.position.set(-t, 0, s);
    g.rotation.y = -d.phi;
    const leaves = Array.from({ length: 6 }, (_, i) => {
      const leaf = new THREE.Group();
      leaf.add(new THREE.Mesh(leafGeo, mat), new THREE.Mesh(glassGeo, glass));
      leaf.position.set((i - 2.5) * 1.4, 0, i % 2 ? 0.06 : 0);
      g.add(leaf);
      return leaf;
    });
    group.add(g);
    return { d, t, s, leaves, open: 0 };
  });

  // ---- what he can use
  const at = (phi: number, r: number, y: number): { x: number; y: number; z: number } => {
    const [t, s] = polar(r, phi);
    const [x, z] = toXZ(t, s);
    return { x: x + cx, y: y + y0, z: z + cz };
  };
  for (const c of COUNTERS) {
    const w = (c.w / 2 - 0.6) / c.r;
    const front = c.r - c.d / 2 - 0.3;
    const p = at(c.phi - w, front, c.y);
    const q = at(c.phi + w, front, c.y);
    const n = NAMES[c.id].name;
    const spot = { x: p.x, y: p.y, z: p.z, ex: q.x, ez: q.z, radius: 1.7 };
    if (c.id === 'box-office')
      fixtureSpot(b, {
        ...spot,
        catalog: boxOfficeCatalog('sphere-box-office', 'The Sphere Box Office', `The Sphere • 17,600 seats • tonight: ${SHOW_NAME}`, ['Sphere Ticket (Cat Section)', 'Any seat in the bowl, and the right to sit on the rail. Collectible.', 85], []),
        label: 'Sphere Box Office',
        hint: `tickets for ${SHOW_NAME}, posters`,
      });
    else if (c.id === 'store') fixtureSpot(b, { ...spot, catalog: sphereStoreCatalog(), label: 'The Sphere Store', hint: 'light-up wristband, snow globe, cap' });
    else fixtureSpot(b, { ...spot, kind: 'bar', catalog: barCatalog(c.id, n, NAMES[c.id].list), label: n, hint: NAMES[c.id].list.join(', ').toLowerCase() });
  }
  ROBOTS.forEach((p, i) => {
    const [x, z] = toXZ(p.t, p.s);
    b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(x + cx, p.y + y0, z + cz), radius: 3.1, label: 'Aura, the robot host', hint: 'ask it something', say: () => robots.say(i) });
  });

  // ---- people: the staff behind the counters, guests on the three open floors
  let nth = 0;
  const route = (y: number, pts: ReadonlyArray<readonly [number, number]>): TouristRoute => ({
    y: y + y0,
    prop: (['camera', 'none', 'yard-drink', 'none', 'bag'] as const)[nth++ % 5],
    pts: pts.map(([deg, r]) => {
      const q = at((deg * Math.PI) / 180, r, 0);
      return [q.x, q.z] as [number, number];
    }),
  });
  for (const r of [
    route(Y.l1, [[-30, 66], [-18, 63], [-8, 67]]), route(Y.l1, [[38, 69], [31, 66], [24, 69]]), route(Y.l1, [[4, 55], [16, 58], [2, 62]]), route(Y.l1, [[-4, 70], [-10, 56], [6, 52]]),
    route(Y.l2, [[-24, 52], [-10, 51], [-26, 56]]), route(Y.l2, [[36, 52], [32, 57], [40, 63]]), route(Y.l2, [[-34, 62], [-38, 55], [-30, 60]]), route(Y.l2, [[-3, 65.6], [4, 66.4], [-5, 66]]), route(Y.l2, [[60, 56], [52, 53], [64, 54]]),
    route(Y.l2, [[-62, 54], [-52, 56], [-58, 51]]), route(Y.l4, [[-58, 57], [-50, 55], [-64, 56]]), route(Y.l4, [[56, 57], [50, 55], [62, 56]]), route(Y.l6, [[-20, 61], [-34, 60], [-26, 64]]), route(Y.l6, [[24, 61], [36, 60], [30, 64]]),
  ]) b.crowd.tourists.push(r);

  // ---- the zone's name follows him from floor to floor
  const strips: Zone[] = [];
  const first = b.zones.length;
  const N = 12;
  for (let i = 0; i < N; i++) {
    const z0 = -WALL_IN + (i / N) * 2 * WALL_IN;
    const z1 = z0 + (2 * WALL_IN) / N;
    const w = Math.sqrt(Math.max(0, WALL_IN ** 2 - Math.max(Math.abs(z0), Math.abs(z1)) ** 2));
    if (w > 4) b.zone('Sphere Atrium', cx - f.x - w, cx - f.x + w, cz - f.z + z0, cz - f.z + z1);
  }
  strips.push(...b.zones.slice(first));

  // ---- the ground, and what stops the camera
  const ground = footing(cx, cz, y0, () => b.collider(0, 0, 0, 0, -10000, -10000, true));
  const stop = stoppers(cx, cz, y0, () => b.collider(0, 0, 0, 0, -10000, -10000, true));

  // ---- the light on Lou himself
  const key = b.light(0xffffff, 0, 30, 0, 0, 0);
  const fill = b.light(0xffffff, 0, 24, 0, 0, 0);

  const show = createShow(screen, debug);
  let taken: Seat | null = null;
  let near: Seat | null = null;
  const seat = seatRide();
  b.rideables.push(seat);

  function seatRide(): Rideable {
    const world = (phi: number, r: number, y: number, out: THREE.Vector3): THREE.Vector3 => {
      const p = at(phi, r, y);
      return out.set(p.x, p.y, p.z);
    };
    const look = new THREE.Vector3();
    const focus = new THREE.Vector3();
    return {
      id: 'sphere-seat',
      kind: 'seat',
      label: 'Sphere seat',
      byF: true,
      casual: true,
      getUpOnMove: true,
      boardRadius: 1.15,
      boardPoint: (out) => (near ? world(near.phi, near.r, near.y, out).setY(viewer.cat.y) : out.set(0, -1e6, 0)),
      seat: (out) => (taken ? world(taken.phi, taken.r + 0.02, taken.y + SEAT_H + 0.02, out) : out.copy(viewer.cat)),
      yaw: () => {
        const phi = taken?.phi ?? 0;
        const [x, z] = toXZ(-Math.sin(phi), -Math.cos(phi) - 0.35);
        return Math.atan2(x, z);
      },
      exitPoint: (out) => (taken ? world(taken.phi, seatR(taken.st, taken.k) - taken.st.depth * 0.45, taken.y + 0.03, out) : out.copy(viewer.cat)),
      canBoard: () => ({ ok: !!near }),
      onBoard: () => {
        taken = near;
        bowl.clear(taken);
        show.seat(true);
      },
      onExit: () => {
        taken = null;
        bowl.clear(null);
        show.seat(false);
      },
      get boardPrompt() {
        return `Press [F] to take a seat for ${SHOW_NAME}${near ? ` (${near.st.tier} level, row ${near.k + 1})` : ''}`;
      },
      ridingPrompt: '[F] or walk to get up',
      boardMessage: 'Lou takes his seat. The lights are going down.',
      exitMessage: () => 'Lou gets up. Any empty seat will have him back.',
      stateText: `Watching ${SHOW_NAME}`,
      status: () => show.status(),
      view: () => {
        if (!taken) return null;
        const t = lit.uTime.value;
        const sh = show.shake * 0.05;
        const [px, pz] = toXZ(Math.sin(taken.phi) * 6 + Math.sin(t * 37) * sh, -44);
        look.set(px + cx, y0 + 25 + Math.sin(t * 43) * sh, pz + cz);
        focus.copy(look);
        world(taken.phi, taken.r, taken.y, tmp);
        return { yaw: Math.atan2(tmp.x - look.x, tmp.z - look.z) + 0.5, pitch: 0.62, dist: 1.9, look, free: true, fov: 84, focus };
      },
    } as Rideable;
  }

  // ---- while Lou is deep inside, the rest of the city is not drawn
  const hidden = new Set<THREE.Object3D>();
  /** What came while the city was away: never drawn yet. It comes back a piece a frame, the nearest first, or the game would stand still while the card takes it all. */
  const fresh = new Set<THREE.Object3D>();
  const drawn = new WeakSet<THREE.Object3D>();
  let gone = false;
  const middle = new THREE.Vector3();
  const farTo = (o: THREE.Object3D): number => middle.setFromMatrixPosition(o.matrixWorld).distanceToSquared(viewer.cat);
  /** `views`: null = he is not deep inside, all of the city; else what he sees of it, through each way out in the picture (none: nothing). */
  const city = (views: readonly Wedge[] | null): void => {
    if (!views && !hidden.size) {
      gone = false;
      return;
    }
    let next: THREE.Object3D | null = null;
    for (const o of hidden) if (!o.parent) hidden.delete(o);
    for (const o of b.hostScene.children) {
      if (o === b.mount || !o.name.startsWith('district:')) continue;
      const want = !views || views.some((w) => seenThrough(w, o.userData.bounds as Bounds | undefined));
      if (hidden.has(o)) {
        if (!want) continue;
        if (fresh.has(o)) {
          if (!next || farTo(o) < farTo(next)) next = o;
          continue;
        }
        o.visible = true;
        hidden.delete(o);
      } else if (!want && o.visible) {
        o.visible = false;
        hidden.add(o);
        if (gone && !drawn.has(o)) fresh.add(o);
      }
      if (o.visible || !gone) drawn.add(o); // (not gone yet: it was in the picture before he came in)
    }
    if (next) {
      next.visible = true;
      hidden.delete(next);
      fresh.delete(next);
      drawn.add(next);
    }
    gone = !!views;
  };
  b.res.onDispose(() => {
    sphereInside.open = false;
    viewer.belt.set(0, 0, 0);
    for (const o of hidden) o.visible = true;
    map.dispose();
    show.dispose();
  });

  // from the street only the front rooms can be seen, through the doors; and the bowl only from inside
  const deep: THREE.Object3D[] = group.children.filter((o) => /^(stand|seats|persons|screen frame|galleries|rings|moving|aura)/.test(o.name));
  const bowlOnly = deep.filter((o) => /^(stand|seats|persons|screen)/.test(o.name)); // (the scenes themselves: show.ts)
  const crowd = deep.filter((o) => /^(seats|persons)/.test(o.name));
  const cam = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  // the ways out, as balls round them: when none is in the picture, the street is not drawn
  const mouths = [...DOORS.map((d) => ({ phi: d.phi, half: d.half, y: 1.4 })), { phi: BRIDGE.phi, half: BRIDGE.half, y: Y.l2 + 1.6 }].map((d) => {
    const p = at(d.phi, WALL_IN, d.y);
    const wide = (d.half + 0.6) / WALL_IN;
    return { ball: new THREE.Sphere(new THREE.Vector3(p.x, p.y, p.z), d.half + 3), low: d.y < 3, sides: [at(d.phi - wide, WALL_IN, 0), at(d.phi + wide, WALL_IN, 0)] as const };
  });
  /** Whether a camera in front of the stands can look through a portal into the bowl: it has to stand nearly in line with one, on its floor. */
  const seesBowl = (r: number, phi: number, y: number): boolean =>
    STANDS.some((st) => y > st.floor - 0.4 && y < st.floor + 5.6 && PORTALS.some((p) => Math.abs(Math.sin(phi - p) * r) < 1.8 + Math.max(0, r - st.back) * 0.55 && Math.cos(phi - p) > 0));
  let zoneName = '';
  b.every((dt, time) => {
    sphereInside.open = true;
    lit.uTime.value = time;
    cam.copy(viewer.cam);
    group.worldToLocal(cam);
    lit.uCam.value.copy(cam);
    const x = viewer.cat.x - cx;
    const y = viewer.cat.y - y0;
    const z = viewer.cat.z - cz;
    const [t, s] = toTS(x, z);
    const r = Math.hypot(t, s);
    const phi = Math.atan2(t, s);
    const inside = r < WALL_OUT && y > -2;
    if (r < WALL_OUT + 4 && !viewer.car.on) ground.follow(viewer.cat.x, viewer.cat.y, viewer.cat.z);
    else ground.rest();
    stop.aim(viewer.cat, viewer.cam, r < WALL_OUT + 2 && !viewer.car.on);

    const inBowl = inside && (r < 46.5 || STANDS.some((st) => r < standEnd(st) && r > st.r0 - 1 && y > st.y0 - 1 && y < st.y0 + st.rows * st.rise + 2 && Math.abs(phi) < 1.24));
    const camR = Math.hypot(cam.x, cam.z);
    const camPhi = Math.atan2(-cam.x, cam.z);
    const within = camR < WALL_IN && cam.y > -1;
    group.visible = camR < 170;
    for (const o of deep) o.visible = within;
    if (within && cam.y < Y.l2 - 0.5 && camR > 46) for (const o of bowlOnly) o.visible = false; // (the lobby has no way into the bowl)
    const low = cam.y < Y.l2 - 0.4;
    const front = within && !low && camR > R.back2;
    if (front && !inBowl && !seesBowl(camR, camPhi, cam.y)) for (const o of crowd) o.visible = false;
    guests.update(cam, within && (camR > R.lobbyIn || !inBowl), time);
    if (inside) map.at(y, inBowl ? STANDS.findIndex((st) => r < standEnd(st) && y > st.y0 - 1 && y < st.y0 + st.rows * st.rise + 1.4) : -1);
    const deepIn = inside && camR < WALL_IN && cam.y > 0 && cam.y < 76;
    const out = !deepIn || camR < 45 || cam.y > Y.l3 ? [] : mouths.filter((m) => m.low === low && viewer.frustum.intersectsSphere(m.ball));
    city(deepIn ? out.map((m) => wedge(viewer.cam, m.sides[0], m.sides[1])) : null);

    const name = inBowl ? 'Sphere Bowl' : y < 4 ? 'Sphere Lobby' : y < Y.l6 - 1 ? 'Sphere Atrium' : 'Sphere Gallery';
    if (name !== zoneName) {
      zoneName = name;
      for (const q of strips) q.name = name;
    }

    // the moving stairs carry him: up on the side nearer the hall, down on the other
    viewer.belt.set(0, 0, 0);
    if (inside && !viewer.car.on)
      for (const fl of FLIGHTS) {
        if (s < fl.s0 + 0.12 || s > fl.s1 - 0.12) continue;
        const fy = flightY(fl, t);
        if (fy === null || Math.abs(fy - y) > 0.45) continue;
        const dir = (s < (fl.s0 + fl.s1) / 2 ? 1 : -1) * Math.sign(fl.t1 - fl.t0);
        viewer.belt.set(ET[0] * dir * BELT, 0, ET[1] * dir * BELT);
      }
    if (camR > 45 && camR < 80) rows.place(time, steps);

    if (!taken) near = inBowl ? freeSeat(t, y, s, 1.1) : null;
    robots.update(dt, time, viewer.cat);
    for (const d of doors) {
      const want = Math.hypot(t - d.t, s - d.s) < 7 && y < 4 ? 1 : 0;
      d.open += Math.sign(want - d.open) * Math.min(Math.abs(want - d.open), dt * 1.6);
      const e = d.open * d.open * (3 - 2 * d.open);
      // three leaves a side: each slides out behind the one beyond it
      d.leaves.forEach((leaf, i) => {
        const side = i < 3 ? -1 : 1;
        const from = i < 3 ? 2 - i : i - 3;
        leaf.position.x = side * (0.7 + from * 1.4 + (2 - from) * 1.4 * e);
      });
    }
    show.update(dt, time, inBowl);
    if (!within || (cam.y < Y.l2 - 0.5 && camR > 46)) for (const x of screen.meshes) x.visible = false;
    bowl.nearest(cam);

    // Lou in the light of where he is
    const back = toXZ(-Math.sin(phi) * 3, -Math.cos(phi) * 3 - 2);
    if (inBowl) {
      key.position.set(viewer.cat.x + back[0], viewer.cat.y + 3.4, viewer.cat.z + back[1]);
      key.color.copy(show.light).addScalar(lit.uFlash.value * 0.8);
      key.intensity = 15;
      fill.position.set(viewer.cat.x - back[0] * 0.4, viewer.cat.y + 3, viewer.cat.z - back[1] * 0.4);
      fill.color.setRGB(1, 0.78, 0.55);
      fill.intensity = 2 + 16 * lit.uHouse.value;
    } else {
      key.position.set(viewer.cat.x - back[0] * 0.8, viewer.cat.y + 3.6, viewer.cat.z - back[1] * 0.8);
      key.color.setRGB(0.25, 0.6, 1);
      key.intensity = inside ? 24 : 0;
      fill.position.set(viewer.cat.x + back[0] * 0.6, viewer.cat.y + 3, viewer.cat.z + back[1] * 0.6);
      fill.color.setRGB(1, 0.82, 0.62);
      fill.intensity = inside ? 12 : 0;
    }
  });
}
