// The landmarks of the valley: the casinos out in the neighborhoods, each a district of its own. A square's landmarks come and go with its file (keeper.ts), so nothing of them is
// downloaded before somebody is within two miles; they read the square's own streets, so nothing of them stands in a lane. Which outlines they take over: valleyIds.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictInput } from '../streaming/registry.ts';
import type { Lanes } from '../districts/laneClear.ts';
import { siteRow } from '../districts/rowKit.ts';
import type { Site } from '../districts/rowKit.ts';

/** What a file in places/ exports. `road`: the streets of its square. */
export interface Landmark {
  site(road: Lanes): Site;
}

/** By the square their middle is in (cells.ts). */
export const PLACES: Readonly<Record<string, readonly (() => Promise<Landmark>)[]>> = {
  'c-1_3': [() => import('./places/southPoint.ts')],
  'c0_-1': [() => import('./places/petHospital.ts')],
  'c-3_-1': [() => import('./places/teslaWest.ts')],
  'c1_-2': [() => import('./places/teslaEast.ts')],
  'c1_-1': [() => import('./places/louHouse.ts')],
  'c-5_-2': [() => import('./places/redRock.ts')],
  'c2_3': [() => import('./places/greenValley.ts')],
  'c-1_0': [() => import('./places/orleans.ts')],
  'c-1_-1': [() => import('./places/goldCoast.ts'), () => import('./places/chinatown.ts')],
  'c-1_2': [() => import('./places/silverton.ts')],
  'c3_0': [() => import('./places/samsTown.ts')],
  'c2_-1': [() => import('./places/boulderStation.ts')],
  'c-4_1': [() => import('./places/durango.ts')],
  'c0_5': [() => import('./places/mResort.ts')],
  'c3_1': [() => import('./places/sunsetStation.ts')],
  'c-4_-2': [() => import('./places/suncoast.ts')],
  'c-3_-5': [() => import('./places/santaFeStation.ts')],
  'c-1_-7': [() => import('./places/aliante.ts')],
};

export const landmarksOf = (name: string): Promise<Landmark[]> => Promise.all((PLACES[name] ?? []).map((get) => get()));

export function landmarkRows(places: readonly Landmark[], road: Lanes): DistrictInput<DistrictBuilder>[] {
  return places.map((p) => {
    const s = p.site(road);
    const row = siteRow(s);
    return {
      ...row,
      build: function* (b: DistrictBuilder) {
        yield* road.ready(s.site.x0, s.site.x1, s.site.z0, s.site.z1);
        const made = row.build(b);
        if (made) yield* made;
        yield* road.keepClear(b);
      },
    };
  });
}
