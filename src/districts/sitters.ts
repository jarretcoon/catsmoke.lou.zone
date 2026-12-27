// People who have sat down at a district's own seats.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { crowdLook, POSE } from '../humanKit.ts';
import { hashString, makeRng } from '../streaming/rng.ts';
import type { SeatSpot } from '../world/seats.ts';
import { stillPeople } from './stillPeople.ts';

/** Seats somebody on each spot `pick` says yes to (its place in the list, from north to south). Lou cannot take a seat that has somebody on it. */
export function sitters(b: DistrictBuilder, of: (s: SeatSpot) => boolean, pick: (i: number) => boolean): void {
  const guests = b.seats.filter(of).sort((p, q) => p.z - q.z || p.x - q.x).filter((_, i) => pick(i));
  if (!guests.length) return;
  const taken = new Set(guests.map((s) => s.id));
  for (const list of [b.seats, b.rideables] as { id?: string }[][]) for (let i = list.length - 1; i >= 0; i--) if (taken.has(list[i].id)) list.splice(i, 1);
  stillPeople(b, 'sitters', guests.map((s, i) => {
    const R = makeRng(hashString(`${b.def.id}|sitter|${i}`));
    // (the seated body is made for a seat 0.75 up)
    return { x: s.x - b.frame.x, y: s.y - b.frame.y + s.h - 0.75, z: s.z - b.frame.z, yaw: s.yaw, pose: POSE.sit, look: crowdLook(R), seed: R() };
  }));
}
