// A builder moved to another place: runs a build function written for the compressed Strip (its origin on the Boulevard's centre line, its z in Strip
// metres) at a real position inside a district, without touching its code. Everything it adds goes into a group at (dx, dz), and the things the rest of the game
// reads in world metres (colliders, zones, lights, map markers) are shifted by the same amount on the way through.
//
// No rotation: colliders are axis-aligned boxes, so a turned group would draw one place and block another. A build that has to sit on a road at an angle
// (the Welcome sign on the Boulevard, which runs a degree or two off north) accepts the small error; `shiftedBy` says how big it is for the record.
//
// What it does not do: it does not make a hero-district builder work in a streamed district. Whatever the build function calls that the streamed builder refuses
// (`prop`, `pickup`, `seat`, `onReset`, `crowd`) it must be told not to call; the sign has an option for that.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';

export interface Shift {
  /** District-local metres the shifted origin sits at. */
  dx: number;
  dz: number;
  /** Height the shifted origin stands at (the Boulevard's planted median is 0.2 m above the carriageways). */
  dy?: number;
}

/** `b`, as seen by a build function whose coordinates are relative to (dx, dz) in district-local metres. */
export function shifted(b: DistrictBuilder, { dx, dz, dy = 0 }: Shift): DistrictBuilder {
  const sub = new THREE.Group();
  sub.name = `shifted:${dx.toFixed(1)},${dz.toFixed(1)}`;
  sub.position.set(dx, dy, dz);
  b.root.add(sub);
  const off = new THREE.Vector3(dx, dy, dz);
  const markers = {
    push(...ms: { x: number; z: number }[]): number {
      for (const m of ms) b.staticMarkers.push({ ...m, x: m.x + dx + b.frame.x, z: m.z + dz + b.frame.z } as never);
      return b.staticMarkers.length;
    },
  };
  const wrapped: Record<string, unknown> = {
    root: sub,
    collider: (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, wall?: boolean) => b.collider(x0 + dx, x1 + dx, z0 + dz, z1 + dz, y0 + dy, y1 + dy, wall),
    zone: (name: string, x0: number, x1: number, z0: number, z1: number) => b.zone(name, x0 + dx, x1 + dx, z0 + dz, z1 + dz),
    light: (color: number, intensity: number, distance: number, x: number, y: number, z: number, dayScale?: number) => b.light(color, intensity, distance, x + dx, y + dy, z + dz, dayScale),
    spot: (color: number, intensity: number, distance: number, from: THREE.Vector3, to: THREE.Vector3, angle: number, penumbra?: number, dayScale?: number) =>
      b.spot(color, intensity, distance, from.clone().add(off), to.clone().add(off), angle, penumbra, dayScale),
    staticMarkers: markers,
  };
  return new Proxy(b, {
    get(target, key, receiver) {
      if (typeof key === 'string' && key in wrapped) return wrapped[key];
      const v = Reflect.get(target, key, receiver);
      // methods run with `this` = the proxy, so the builder's own `box`, `floor` and `add` reach the shifted root and collider
      return typeof v === 'function' ? v.bind(receiver) : v;
    },
  });
}
