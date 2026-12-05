/**
 * Numbers the rest of the game publishes for the sound to read, so world code never has to import audio. The
 * fountain show writes its strength here every frame (westSide.ts); the sound reads it (water.ts, music.ts).
 */
/** A van or cruiser in the chase: what it is, what it is doing, and where (chaos.ts publishes these; chase.ts voices them). */
export interface ChaseSource {
  kind: 'van' | 'cop';
  state: 'drive' | 'parked' | 'leave' | 'taken';
  group: { position: { x: number; y: number; z: number } };
}

export const cues = {
  /** 0 when the Bellagio fountains are resting, up to 1 at the full show. */
  fountainShow: 0,
  /** How loud the fountain show is where Lou stands, 0 (out of earshot or Background off) up to about 1 (water.ts). The music dips for it. */
  showHeard: 0,
  /** 1 while Lou is in the Sphere's bowl during its show, else 0 (audio.ts: the wind roar). The music dips for it. */
  sphereShow: 0,
  /** The vans and cruisers of the chase (chaos.ts, every frame). */
  chaseVehicles: [] as readonly ChaseSource[],
  /** The helicopter, or null while there is none. */
  chaseHeli: null as { position: { x: number; y: number; z: number } } | null,
};
