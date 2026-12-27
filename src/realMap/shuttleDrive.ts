// How the airport shuttle is sent along its way (shuttle.ts): point after point, each before it reaches the last one, so it never stops between
// stops. Pure: the tests drive it with the traffic simulation itself (checks/unit/airport-shuttle.test.mjs).
import { SHUTTLE_ROUTES } from './shuttleRoutes.ts';
import type { ShuttleStop } from './shuttleStops.ts';

/** How near a point of its way it is sent on to the next, metres. */
const NEXT_M = 150;

/** What it needs of the car for hire. */
export interface Driven {
  guide(x: number, z: number, hx: number, hz: number): boolean;
  toGo(): number;
  there(): boolean;
}

export interface Drive {
  /** True once it stands at the far stop. Call it every frame. */
  follow(car: Driven, dt: number): boolean;
  metresLeft(car: Driven): number;
}

/** (`by`: other points than the ones that ship, for the script that chooses them.) */
export function driveWay(from: ShuttleStop, to: ShuttleStop, by: ReadonlyArray<readonly number[]> = SHUTTLE_ROUTES[`${from.id}-${to.id}`] ?? []): Drive {
  const way: ReadonlyArray<readonly [number, number, number, number]> = [...(by as ReadonlyArray<readonly [number, number, number, number]>), [to.x, to.z, ...to.heading]];
  let step = 0;
  /** Seconds until the point is asked for (again); below 0 when the car has it. */
  let ask = 0;
  return {
    follow(car, dt) {
      if (ask >= 0) ask -= dt;
      else if (step === way.length - 1) return car.there();
      else if (car.there() || car.toGo() < NEXT_M) {
        step++;
        ask = 0;
      }
      // no way from here yet (the road ahead is still loading): asked again in a second
      if (ask <= 0 && ask > -1) ask = car.guide(...way[step]) ? -1 : 1;
      return false;
    },
    metresLeft(car) {
      let m = car.toGo();
      for (let i = step + 1; i < way.length; i++) m += Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]);
      return m;
    },
  };
}
