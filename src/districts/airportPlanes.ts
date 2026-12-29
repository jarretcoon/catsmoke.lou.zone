// The airliners on the true-size map (airport.district.ts): parked at the gates in the colours of the airline that flies from there (airliner.ts), and two in the
// air over the field, one landing and one taking off.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { airlinerGeometry, airlinerMaterial } from './airliner.ts';
import { parkLiners } from './airportParked.ts';
import type { Airliner, AirportData, Pt } from './airportPlan.ts';

export const parkAirliners = (b: DistrictBuilder, list: readonly Airliner[], origin: Pt): Generator<string, void, void> => parkLiners(b, origin, list.map((p) => ({ x: p.x, z: p.z, yaw: Math.atan2(p.dx, p.dz), scale: 1, paint: p.paint })));

const LOOP_S = 100;
/** One lands from the east on 26 and one leaves to the east from 08, over and over by the game's clock. */
export function flyAirliners(b: DistrictBuilder, runways: AirportData['runways'], origin: Pt): void {
  const east = runways.filter((r) => r.ends[0].startsWith('08'));
  if (east.length < 1) return;
  const m = b.res.material(airlinerMaterial());
  const planes = [airlinerGeometry(0), airlinerGeometry(1)].map((g) => {
    const mesh = new THREE.Mesh(b.res.geometry(g), m);
    mesh.name = 'airport/flight';
    mesh.userData.dynamic = true;
    mesh.rotation.order = 'YXZ';
    b.add(mesh);
    return mesh;
  });
  b.every((_dt, t) => {
    planes.forEach((mesh, i) => {
      const r = east[i % east.length];
      const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]);
      const [dx, dz] = [(r.b[0] - r.a[0]) / len, (r.b[1] - r.a[1]) / len];
      const u = ((t + i * 47) % LOOP_S) / LOOP_S;
      let s: number; // metres east of the west end
      let y = 0;
      let pitch = 0;
      const landing = i === 0;
      if (landing) {
        // down the glide from 2.4 km out, then roll to a walk
        if (u < 0.55) {
          s = len + 2400 - (u / 0.55) * 2700;
          y = Math.max(0, (s - (len - 300)) * 0.063);
          pitch = -0.03;
        } else {
          const k = (u - 0.55) / 0.45;
          s = len - 300 - (len - 500) * (1 - (1 - k) * (1 - k));
        }
      } else {
        const k = Math.max(0, (u - 0.2) / 0.8);
        s = 60 + k * k * (len + 3200);
        y = Math.max(0, (s - len * 0.6) * 0.14);
        pitch = y > 0 ? -0.14 : 0;
      }
      mesh.position.set(r.a[0] + dx * s - origin[0], y, r.a[1] + dz * s - origin[1]);
      mesh.rotation.y = Math.atan2(landing ? -dx : dx, landing ? -dz : dz);
      mesh.rotation.x = pitch;
    });
  });
}
