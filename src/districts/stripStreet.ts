// The street furniture of the true-size Boulevard (MAP-FIRST, 12-21): the dark green bollards with two white bands that line the Strip's curbs, the black
// rail at the corners that have footbridges (so people use them), the concrete walk behind the curb, green street-name signs on the signal mast arms, and shrubs in the planted medians.
// Placement is worked out from the generator's own surfaces; all coordinates below are district-local unless they say world.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { adopt } from './s1Welcome.ts';
import type { Parts } from '../world/buildingGen.ts';
import { addDesertPlant } from '../world/desertPlants.ts';
import { desertLeaves } from './desertLeaves.ts';
import * as R from '../world/realScale.ts';
import { atABridge } from './stripStreetPlan.ts';
import type { Blade, Lamp, Shrub } from './stripStreetPlan.ts';
import { OUT } from './stripClip.ts';
import type { CurbSpot } from './stripClip.ts';
import type { Stripe } from './stripCrossings.ts';

/** The bollards are the county's, along its part of the Strip: north of Sahara Avenue, in the city, the curbs are bare. */
const BOLLARDS_END_Z = -3010;
/** Where a cross street goes up over the freeway or the Boulevard it has a guard wall along its edge (roadgen/raised.ts), and none of them. */
const BOLLARDS_UP_TO = 1;

/** The medians' planting: shrubs, agaves and bunch grass, all in one mesh. */
export function plantBeds(b: DistrictBuilder, shrubs: readonly Shrub[]): void {
  const beds: Parts = new Map();
  for (const s of shrubs) addDesertPlant(beds, 'plants', s.x, s.y, s.z, s.r * 1.25, s.seed);
  desertLeaves(b, shrubs.map((s) => ({ ...s, r: s.r * 1.25 })));
  const bed = beds.get('plants');
  if (!bed) return;
  const g = b.res.geometry(new THREE.BufferGeometry());
  for (const [name, list, size] of [['position', bed.pos, 3], ['normal', bed.nrm, 3], ['uv', bed.uv, 2], ['color', bed.col, 3]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  g.setIndex(bed.idx);
  const m = new THREE.Mesh(g, b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })));
  m.receiveShadow = true;
  b.add(m);
}

/** Builds the lot into `b`, a kind of thing a step. `spots` from curbSpots; (ox, oz) is the district's origin in world metres. */
export function* plantStreet(b: DistrictBuilder, spots: readonly CurbSpot[], signs: readonly Blade[], shrubs: readonly Shrub[], posts: readonly Lamp[], stripes: readonly Stripe[], ox: number, oz: number): Generator<string, void, void> {
  const std = (o: THREE.MeshStandardMaterialParameters) => b.res.material(new THREE.MeshStandardMaterial(o));
  const post = std({ color: 0x17302a, roughness: 0.55, metalness: 0.45 });
  const band = std({ color: 0xe8ecef, roughness: 0.4, emissive: 0xbfd4ff, emissiveIntensity: 0.02 });
  const iron = std({ color: 0x141518, roughness: 0.6, metalness: 0.5 });
  const mg = new Merger();

  const rail = spots.map((s) => atABridge(s.x, s.z, ox, oz));
  // the concrete walk behind the curb, a hair above the road's level (no step for Lou; the generator's curb face makes the lip)
  const walk = std({ color: 0xb9b0a4, roughness: 0.92 });
  const at: number[] = [];
  spots.forEach((s, i) => {
    const t = spots[i + 1];
    if (!t || t.run !== s.run || t.k !== s.k + 1 || !s.w || !t.w) return;
    const corner = (q: CurbSpot, d: number) => [q.x + q.nx * d, q.y + 0.02, q.z + q.nz * d];
    const [a, b0, c, e] = [corner(s, -OUT), corner(s, s.w - OUT), corner(t, t.w - OUT), corner(t, -OUT)];
    // wound so that the face looks up
    const up = (b0[2] - a[2]) * (c[0] - a[0]) - (b0[0] - a[0]) * (c[2] - a[2]) > 0;
    at.push(...(up ? [...a, ...b0, ...c, ...a, ...c, ...e] : [...a, ...c, ...b0, ...a, ...e, ...c]));
  });
  if (at.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.computeVertexNormals();
    mg.add(g, walk, false);
  }
  yield 'street walks';

  const stand = (s: CurbSpot, i: number): void => {
    const next = spots[i + 1];
    if (!s.post) return;
    if (rail[i]) {
      const joined = next && next.post && rail[i + 1] && next.run === s.run && next.k === s.k + 1;
      mg.box(iron, s.x, s.y + 0.56, s.z, 0.07, 1.12, 0.07);
      if (!joined) return;
      const dx = next.x - s.x;
      const dz = next.z - s.z;
      const len = Math.hypot(dx, dz);
      const yaw = Math.atan2(dx, dz);
      for (const h of [1.06, 0.22]) mg.box(iron, s.x + dx / 2, s.y + h, s.z + dz / 2, 0.05, 0.06, len, yaw);
      for (let q = 1; q < 6; q++) mg.box(iron, s.x + (dx * q) / 6, s.y + 0.64, s.z + (dz * q) / 6, 0.025, 0.84, 0.025, yaw);
      // one box for a panel that runs nearly along x or z, two small ones for a slanted one, so that it is still a thin wall
      if (Math.min(Math.abs(dx), Math.abs(dz)) < 0.2) b.collider(Math.min(s.x, next.x) - 0.08, Math.max(s.x, next.x) + 0.08, Math.min(s.z, next.z) - 0.08, Math.max(s.z, next.z) + 0.08, s.y, s.y + 1.1, true);
      else for (const f of [0.25, 0.75]) b.collider(s.x + dx * f - 0.3, s.x + dx * f + 0.3, s.z + dz * f - 0.3, s.z + dz * f + 0.3, s.y, s.y + 1.1, true);
      return;
    }
    if (s.k % 2 || s.z + oz < BOLLARDS_END_Z || s.y > BOLLARDS_UP_TO) return;
    const body = new THREE.CylinderGeometry(0.11, 0.125, 1.0, 6);
    mg.at(post, body, s.x, s.y + 0.5, s.z);
    for (const h of [0.72, 0.86]) mg.at(band, new THREE.CylinderGeometry(0.119, 0.119, 0.06, 6, 1, true), s.x, s.y + h, s.z);
    b.collider(s.x - 0.13, s.x + 0.13, s.z - 0.13, s.z + 0.13, s.y, s.y + 1.0, true);
  };
  for (let i = 0; i < spots.length; i++) {
    stand(spots[i], i);
    if (i % 100 === 99) yield 'street posts';
  }

  yield 'street posts';

  // street lamps: a tapered grey pole, an arm that sweeps up and over, and the flat head the light comes from
  const zinc = std({ color: 0x8b9299, roughness: 0.45, metalness: 0.65 });
  let up = 0;
  for (const lamp of posts) {
    const [x, y, z] = lamp.at;
    const [hx, hy, hz] = lamp.head;
    const p = (f: number, up: number) => new THREE.Vector3(x + (hx - x) * f, y + up, z + (hz - z) * f);
    const h = lamp.height;
    mg.beam(zinc, p(0, 0), p(0, h - 1.3), 0.17, 8, 0.1);
    mg.beam(zinc, p(0, h - 1.3), p(0.14, h - 0.55), 0.1, 6, 0.085);
    mg.beam(zinc, p(0.14, h - 0.55), p(0.45, h - 0.18), 0.085, 6, 0.07);
    mg.beam(zinc, p(0.45, h - 0.18), p(0.95, h - 0.33), 0.07, 6, 0.06);
    mg.box(zinc, hx, hy + 0.14, hz, 0.42, 0.16, 0.85, Math.atan2(hx - x, hz - z));
    mg.box(zinc, x, y + 0.2, z, 0.5, 0.4, 0.5);
    if (lamp.solid) b.collider(x - 0.17, x + 0.17, z - 0.17, z + 0.17, y, y + h, true);
    if (++up % 16 === 0) yield 'street lamps';
  }

  yield 'street lamps';

  paintStripes(b, mg, stripes, ox, oz);

  const faces = new Map<string, THREE.Material>();
  for (const sign of signs) {
    let m = faces.get(sign.name);
    if (!m) faces.set(sign.name, (m = std({ map: nameTexture(b, sign.name), roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0 })));
    const yaw = Math.atan2(sign.face[0], sign.face[1]);
    for (const turn of [0, Math.PI]) {
      // both sides read the right way round
      const g = new THREE.PlaneGeometry(sign.w, 0.56);
      mg.at(m, g, sign.x + (turn ? -1 : 1) * sign.face[0] * 0.02, sign.y, sign.z + (turn ? -1 : 1) * sign.face[1] * 0.02, yaw + turn);
    }
  }

  yield 'street names';

  plantBeds(b, shrubs);
  yield 'street shrubs';

  const meshes = yield* mg.flushing(b);
  for (const mesh of meshes) mesh.castShadow = false;
  adopt(b, meshes);
  b.nightGlow(band, 0.02, 0.7); // reflective tape catches headlights
}

/** The crosswalks' bars and the stop lines, a finger above the asphalt. */
export function paintStripes(b: DistrictBuilder, mg: Merger, stripes: readonly Stripe[], ox: number, oz: number): void {
  const paint = b.res.material(new THREE.MeshStandardMaterial({ color: 0xdcdcd6, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  for (const s of stripes) {
    const y = R.y(s.x + ox, s.z + oz) + 0.012 + (s.y ?? 0);
    if (s.rise) mg.at(paint, new THREE.BoxGeometry(s.w, 0.012, s.len ?? 0.55).rotateZ(Math.atan(s.rise)), s.x, y, s.z, s.yaw);
    else mg.box(paint, s.x, y, s.z, s.w, 0.012, s.len ?? 0.55, s.yaw);
  }
}

/** A green blade with the street's name in white, as wide as it is read. */
function nameTexture(b: DistrictBuilder, name: string): THREE.Texture {
  const canvas = b.res.canvas(512, 120);
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = '#0b6b43';
  g.fillRect(0, 0, 512, 120);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 6;
  g.strokeRect(6, 6, 500, 108);
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 66px Arial, sans-serif';
  g.fillText(name, 256, 64, 470);
  const t = b.res.texture(new THREE.CanvasTexture(canvas));
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
