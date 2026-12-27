// Every helicopter, private jet and airliner that stands somewhere and can be taken (src/realMap/flying.ts flies them). The airport's districts put theirs
// here with where it stands in WORLD metres, and take them out again when they unload; the one Lou takes leaves its stand until the district loads again.
export type AircraftKind = 'heli' | 'jet' | 'liner';
export interface ParkedAircraft {
  readonly kind: AircraftKind;
  readonly x: number;
  readonly z: number;
  /** 0 looks towards +z. */
  readonly yaw: number;
  readonly scale: number;
  /** A helicopter's fleet (airportAircraft.ts `FLEETS`), a jet's trim colour, an airliner's airline (airliner.ts `LIVERIES`). */
  readonly paint: number;
  /** Takes it off its stand: what is drawn and what is solid. */
  hide(): void;
}

const all = new Set<ParkedAircraft>();
export const parkedAircraft: ReadonlySet<ParkedAircraft> = all;

/** The district `b` has these; they leave the list with it. */
export function parkAircraft(b: { res: { onDispose(fn: () => void): void } }, list: readonly ParkedAircraft[]): void {
  for (const a of list) all.add(a);
  b.res.onDispose(() => {
    for (const a of list) all.delete(a);
  });
}
/** Lou has it. */
export function takeAircraft(a: ParkedAircraft): void {
  a.hide();
  all.delete(a);
}
