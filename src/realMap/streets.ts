// `?map=real`: what stands in the old map's place. The mountains, a desert floor under the districts (their own pavement lies on it), and a car to
// take beside each named place. It answers for the old Strip's vehicles (src/world/strip.ts): the traffic is the road tiles' own, and it drives the buses too.

import * as THREE from 'three';
import { bakeGroup } from '../meshBake';
import { openFloor } from '../world/airportTunnel.ts';
import { buildMountains } from '../world/backdrop';
import { addGroundDetail } from '../world/groundDetail';
import { viewer, type WorldBuilder } from '../world/builder';
import type { StripResult, TrafficCar } from '../world/strip';
import { lifeMode } from '../world/lifeMath.ts';
import { parkedAircraft } from '../world/parkedAircraft.ts';
import { trafficCalls } from '../world/trafficCalls';
import { car as buildCar, type CarKind } from '../world/props';
import { SIGN_X, SIGN_Z } from '../realScale.ts';
import { BAGGAGE_AT, TOUR_PAD } from './airportHallFacts.ts';
import { buildDeuces } from './deuce.ts';
import { buildShuttle } from './shuttle.ts';
import { REAL_PLACES } from './places.ts';
import { sky } from './airSpace.ts';
import { addValley, valleyFrame } from './valley.ts';

/** Where the car that stands ready for him is the new Tesla Roadster, and its paint: at the Welcome sign, where a new game starts, and in front of a few hotels. */
const ROADSTERS: Readonly<Record<string, number>> = { sign: 0xeef0f2, cosmopolitan: 0x16171b, bellagio: 0xeef0f2, wynn: 0x9c1218, strat: 0xb9bec6, fremont: 0xeef0f2, townsquare: 0x16171b };
const PAINT: ReadonlyArray<readonly [CarKind, number]> = [['sedan', 0x8a1c1c], ['taxi', 0xf4c430], ['suv', 0x1d1f24], ['sport', 0xc4161c], ['pickup', 0xf2f2f0], ['sedan', 0xe8e8ea]];

export function buildRealStreets(b: WorldBuilder): StripResult {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000, 120, 120), addValley(addGroundDetail(new THREE.MeshStandardMaterial({ color: 0xb09e7c, roughness: 1, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 60 }), { kind: 'dirt' })));
  floor.name = 'real-floor'; // (in 500 m squares: as two triangles 37 miles across its depth was so rough that it showed through the ground 9 cm over it)
  openFloor(floor.geometry, SIGN_X, SIGN_Z); // the ramps down into the airport tunnel
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(SIGN_X, -0.09, SIGN_Z); // just under the districts' sand (-0.08); Lou stands at 0, so any lower and he floats over it
  floor.renderOrder = -1; // (and before them, with room in depth: buildingKit's GROUND_FLOOR_UNITS)
  floor.receiveShadow = true;
  b.scene.add(floor);
  b.every((dt, _t, night) => valleyFrame(dt, night));
  buildMountains(b);

  // the plane over the Strip, once he comes to the terminal it leaves from (stripFlight.ts)
  let flight = false;
  b.every(() => {
    if (flight || Math.hypot(viewer.cat.x - BAGGAGE_AT[0], viewer.cat.z - BAGGAGE_AT[1]) > 140) return;
    flight = true;
    void import('./stripFlight.ts').then((m) => m.addStripFlight(b));
  });

  // the helicopter tour, once he comes near its base (heliTour.ts)
  let tour = false;
  b.every(() => {
    if (tour || Math.hypot(viewer.cat.x - TOUR_PAD.x, viewer.cat.z - TOUR_PAD.z) > 220) return;
    tour = true;
    void import('./heliTour.ts').then((m) => m.addHeliTour(b));
  });

  // the helicopters and planes he can take, and the car that flies, once he comes near one (flying.ts)
  const roadsters: Array<{ x: number; z: number }> = [];
  let wings = false;
  b.every(() => {
    if (wings) return;
    for (const a of [...(sky.want ? [viewer.cat] : []), ...roadsters, ...parkedAircraft]) {
      if (Math.hypot(viewer.cat.x - a.x, viewer.cat.z - a.z) > 90) continue;
      wings = true;
      void import('./flying.ts').then((m) => m.addFlying(b));
      return;
    }
  });

  const cars: TrafficCar[] = REAL_PLACES.map((p, i) => {
    const flies = ROADSTERS[p.id];
    if (flies !== undefined) roadsters.push({ x: p.car[0], z: p.car[1] });
    const [kind, color] = flies !== undefined ? (['roadster', flies] as const) : PAINT[i % PAINT.length];
    const c = buildCar(kind, color);
    bakeGroup(c.group);
    c.group.position.set(p.car[0], 0, p.car[1]);
    c.group.rotation.y = Math.PI; // faces north
    b.scene.add(c.group);
    return { mesh: c.group, laneX: p.car[0], dir: -1, speed: 0, cruise: 0, halfLen: c.length / 2 + 0.3, axis: 'z', parked: true, empty: true, kind, color };
  });
  // nobody drives with `?life=off`: no buses, and no stops that nothing would come to
  const life = lifeMode(location.search) !== 'off';
  if (life) buildShuttle(b, cars);
  return {
    buses: life ? buildDeuces(b) : [],
    cars,
    // the drivers of the road tiles (world/realTraffic.ts)
    panic: (x, z) => trafficCalls.panic(x, z),
    honkNear: (x, z, r = 18) => trafficCalls.honkNear(x, z, r),
    setFarTraffic: (n) => {
      trafficCalls.far = n > 0;
    },
  };
}
