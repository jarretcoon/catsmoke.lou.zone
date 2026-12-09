// The three.js side of a generated tile (streaming PR 5a-3; plan section 8 "per generated tile"): the bytes of a tile become ONE mesh in a district.
//
//   tileDistrictInput(row, bytes, density, grid, kit)   the registry row for a tile: its id, bounds, version, what it will cost, and a build function
//   createTileKit()                                     the one material and the one window atlas EVERY tile shares: a tile adds one draw call and no texture
//
// The build is three steps the loader can spread over frames (decode; thin and make the arrays; make the mesh), then the host uploads and compiles
// as it does for any district (the atlas goes up once, with the first tile; the program is linked once). Nothing here is random and nothing reads
// the clock: a tile is a function of its bytes and its density (tileMesh.ts, tileShape.ts), so the same tile is the same mesh on every machine.
//
// What a tile looks like here is the probe's look and a placeholder for the real one: wall colour from a 256-entry palette in the vertex colours, a
// window atlas that repeats, flat roofs and roads. No collider, no light, no zone, nothing the cat can touch: scenery beyond the hero districts.
//
// Imported lazily (the facade's `import()`): a visit that never sets tile data never downloads it.

import * as THREE from 'three';
import type { DistrictBuilder } from './districtBuilder.ts';
import { decodeTile } from './pack.ts';
import type { DistrictInput } from './registry.ts';
import type { TileRow } from './rows.ts';
import { tileArrayBytes, tileArrayCounts, buildTileArrays } from './tileMesh.ts';
import { builtCounts, thinTile } from './tileShape.ts';
import type { BuiltDensity } from './tileShape.ts';
import { tileBounds, tileId, tileSize } from './tiles.ts';
import type { TileGrid } from './tiles.ts';

/** What every tile shares. Made once by whoever sets the tile data; `dispose` gives the material and the atlas back. */
export interface TileKit {
  readonly material: THREE.Material;
  dispose(): void;
}

/** A 256 pixel picture of a wall with 64 windows: one atlas for every tile in the valley (a quarter megabyte, one upload). */
export function makeWindowAtlas(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = '#c9c2b3';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#2b3a4a';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) g.fillRect(x * 32 + 6, y * 32 + 8, 20, 16);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 2;
  return t;
}

/** The shared material and atlas. A node test passes its own texture (there is no canvas there). */
export function createTileKit(atlas: THREE.Texture = makeWindowAtlas()): TileKit {
  const material = new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true, roughness: 0.9 });
  material.name = 'tile-kit';
  return {
    material,
    dispose() {
      material.dispose();
      atlas.dispose();
      const img = atlas.image as { width?: number; height?: number } | null;
      if (img && typeof img.width === 'number') img.width = img.height = 0; // give the pixels back now
    },
  };
}

/** The sliced build of one tile: decode, thin and make the arrays, make the mesh. Three steps, each well inside the loader's millisecond budget. */
function* buildTile(b: DistrictBuilder, bytes: Uint8Array, sizeM: number, density: BuiltDensity, kit: TileKit): Generator<string, void, void> {
  const decoded = decodeTile(bytes, sizeM);
  yield 'decode';
  const shape = thinTile(decoded, density);
  const a = buildTileArrays(shape.buildings, shape.roads);
  yield 'arrays';
  const geo = b.res.geometry(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(a.position, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(a.normal, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(a.uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(a.color, 3, true));
  geo.setIndex(new THREE.BufferAttribute(a.index, 1));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, b.res.shared(kit.material));
  mesh.name = `tile:${b.def.id}`;
  mesh.matrixAutoUpdate = false; // it never moves
  mesh.updateMatrix();
  b.add(mesh);
  yield 'mesh';
}

/**
 * The district for a tile: what `tileSource`'s `makeInput` returns. `bytes` is the tile's blob, `density` how much of it to build, `grid` the grid the
 * rows are in (the tile's size and place come from it). The estimate is what the loader counts against the resident cap while it builds.
 */
export function tileDistrictInput(row: TileRow, bytes: Uint8Array, density: BuiltDensity, grid: TileGrid, kit: TileKit): DistrictInput<DistrictBuilder> {
  const n = builtCounts(row.buildings, row.roads, density);
  const { vertices } = tileArrayCounts(n.buildings, n.roads);
  const sizeM = tileSize(grid, row.level);
  return {
    id: tileId(row.level, row.x, row.z),
    bounds: tileBounds(grid, row),
    version: row.version,
    estimate: { vertices, geometryMB: tileArrayBytes(n.buildings, n.roads) / 1048576, canvasMB: 0 },
    build: (b) => buildTile(b, bytes, sizeM, density, kit),
  };
}
