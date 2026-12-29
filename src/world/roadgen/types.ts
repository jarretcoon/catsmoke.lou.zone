// Shared types of the road generator (S0 PR 1). Erasable TypeScript syntax only (no enums, namespaces or parameter properties),
// so node 24 can run these files straight from the unit tests. Everything the generator returns is plain data (typed arrays and
// records), never a three.js object: a district build is a pure function of its inputs (rebuild rule 2).

/** [x, z] in the world frame, metres, doubles. x grows east, z grows south. */
export type XZ = [number, number];

/** The one thing the generator needs from the frame: ground height. Call sites pass realScale's y; tests pass slopes. */
export interface Ground {
  y(x: number, z: number): number;
}

/** A way as the OSM tool writes it into a chunk (scripts/osm-frame.mjs). */
export interface ChunkWay {
  id: number;
  k: 'road' | 'rail';
  cls: string;
  tags: Record<string, string>;
  nodes: number[];
  pts: XZ[];
}

/** A tagged node (signal, crossing, exit) as the tool writes it. */
export interface ChunkNode {
  id: number;
  x: number;
  z: number;
  tags: Record<string, string>;
}

export interface Chunk {
  _license: string;
  _source: unknown;
  cell: { e: number; n: number; miles: number };
  frame?: unknown;
  bounds: [number, number, number, number];
  ways: ChunkWay[];
  nodes: ChunkNode[];
}

/** One input set of chunks. A way may be carried by exactly one chunk of exactly one set (one way, one owner). */
export interface ChunkSet {
  id: string;
  chunks: Chunk[];
}

export type Rect = [number, number, number, number];

/** Primitive ids of roads-study.md section 3. P18 (monorail) and P19 (Loop portal) are not in S0. */
export type Prim = 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6' | 'P7' | 'P8' | 'P9' | 'P10' | 'P11' | 'P12' | 'P13' | 'P14' | 'P15' | 'P16' | 'P17' | 'P20';

/** A mesh part: geometry in district-local float32 space. UVs are arc length and lateral offset (metres), never world position. */
export interface MeshPart {
  id: string;
  entity: string;
  material: string;
  positions: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
}

/** What something in the world is, for the systems that consume the generator. `role` is declared for every entity: decor never collides, solid has a collider, road is a drivable or walkable surface. */
export interface Entity {
  id: string;
  kind: string;
  prim: Prim;
  role: 'road' | 'rail' | 'decor' | 'solid';
  way?: number;
  [key: string]: unknown;
}

/** A collider always points at a part that is drawn: nothing invisible blocks the player. */
export interface Collider {
  id: string;
  entity: string;
  part: string;
  shape: 'mesh' | 'box';
  box?: [number, number, number, number, number, number];
}

/**
 * What a road is where it has left the ground, in world metres, for whoever drives or walks there.
 * `floors`: four corners a time, right and left edge at one place, then left and right further on, x, z and y each (12 numbers).
 * `walls`: ax, az, bx, bz, half the thickness, then the heights it starts and ends at, at a and at b (9 numbers).
 */
export interface Raised {
  floors: number[];
  walls: number[];
}

export interface District {
  id: string;
  seed: number;
  origin: { x: number; z: number };
  /** The rectangle its ways were cut to, in world metres. */
  cut?: Rect;
  parts: MeshPart[];
  entities: Entity[];
  colliders: Collider[];
  raised: Raised;
  /** Seeded dressing only (rule 3): the one place the seed may reach. Road, rail and bridge geometry never reads it. */
  dressing: Record<string, number[]>;
  /** Way ids that were cut by the district rectangle. */
  stats: { ways: number; pieces: number; vertices: number; triangles: number };
}

export interface BuildInput {
  id: string;
  sets: ChunkSet[];
  /** The district rectangle in world metres; ways are cut at its edge. Omit to build every way whole. */
  cut?: Rect;
  ground: Ground;
  /** District origin in world metres (doubles); geometry is stored relative to it. Defaults to the cut's centre or the first point. */
  origin?: { x: number; z: number };
  seed?: number;
  /** False: without the freeways' exit signs, where the caller stands its own (src/districts/exitSignPlan.ts). */
  signs?: boolean;
}
