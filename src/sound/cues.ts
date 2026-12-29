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

/** A point the sound can be handed to fill in (a THREE.Vector3 fits). */
export interface TransitPoint {
  x: number;
  y: number;
  z: number;
  set(x: number, y: number, z: number): unknown;
}

/** A Deuce bus: where it is (transit.ts hears it come to rest and pull away). */
export interface TransitBus {
  mesh: { position: { x: number; z: number } };
}

/** Anything Lou can ride (the world's own list): transit.ts rings the bell of the trams among them. */
export interface TransitRide {
  kind: string;
  canBoard?(): { ok: boolean };
  boardPoint(out: TransitPoint): unknown;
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
  /** The news helicopter (newsHeli.ts), while it is about. */
  newsHeli: null as { position: { x: number; y: number; z: number } } | null,
  /** The Deuce's buses and everything Lou can ride (main.ts hands over the world's live lists once it is built). */
  transitBuses: [] as readonly TransitBus[],
  transitRides: [] as readonly TransitRide[],
};
