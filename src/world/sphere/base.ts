import * as THREE from 'three';
import type { WorldBuilder } from '../builder';
import { SHELL, m, skinFromR } from './spec';

/**
 * The base the dome stands on: the pale grey wall under the skin (about 16 ft tall, nearly flush with the skin's lower ring) and the low apron
 * out to the building's OSM outline (285 ft; not when `paved`, the real-size map lays its own there). S1 builds the plain wall and its colliders so the dome is solid; S2 adds the panel joints, the doors,
 * the vents and the equipment yard.
 */
export function buildBase(b: WorldBuilder, cx: number, cz: number, paved = false, doors: ReadonlyArray<{ a: number; half: number; h: number }> = []): void {
  const wallR = m(SHELL.baseWallR);
  const apronR = m(SHELL.apronR);
  const h = m(SHELL.skinFromY);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x95979a, roughness: 0.9, metalness: 0.05 });
  const apronMat = new THREE.MeshStandardMaterial({ color: 0x4d4f52, roughness: 0.95, metalness: 0 });
  /** The wall between two bearings, from y0 up. */
  const piece = (from: number, to: number, y0: number): void => {
    // (a cylinder's angle starts at +z and turns the other way)
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(wallR, wallR, h - y0, Math.max(4, Math.round(((to - from) / (2 * Math.PI)) * 128)), 1, true, doors.length ? Math.PI / 2 - to : 0, to - from), wallMat);
    wall.position.set(cx, (h + y0) / 2, cz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    b.add(wall);
  };
  if (doors.length) {
    const cut = [...doors].sort((p, q) => p.a - q.a).map((d) => ({ from: d.a - Math.asin(d.half / wallR), to: d.a + Math.asin(d.half / wallR), h: d.h }));
    cut.forEach((d, i) => {
      piece(d.from, d.to, d.h);
      piece(d.to, i + 1 < cut.length ? cut[i + 1].from : cut[0].from + 2 * Math.PI, 0);
    });
  } else piece(0, 2 * Math.PI, 0);
  // the wall's top: from the skin's lower ring out to the wall's face, so no gap shows
  const top = new THREE.Mesh(new THREE.RingGeometry(m(skinFromR()) - 0.3, wallR, 128), wallMat);
  top.rotation.x = -Math.PI / 2;
  top.position.set(cx, h, cz);
  b.add(top);
  // the apron: a low pale slab out to the OSM outline
  if (!paved) {
    const apron = new THREE.Mesh(new THREE.RingGeometry(wallR, apronR, 128), apronMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(cx, 0.06, cz);
    apron.receiveShadow = true;
    b.add(apron);
  }
  // solid: 180 square blocks just inside the wall face (the colliders are axis-aligned boxes; 3 m blocks 2.5 m apart overlap all the way round)
  const N = 180;
  const half = 1.5;
  const rc = wallR - half * Math.SQRT2 + 0.02;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const x = cx + Math.cos(a) * rc;
    const z = cz + Math.sin(a) * rc;
    b.collider(x - half, x + half, z - half, z + half, 0, h + 0.4, true);
  }
  // and the core inside it, so nobody can slip through the ring's diagonal seams
  const core = wallR - 3.4;
  b.collider(cx - core, cx + core, cz - core * 0.7, cz + core * 0.7, 0, h + 0.4, true);
  b.collider(cx - core * 0.7, cx + core * 0.7, cz - core, cz + core, 0, h + 0.4, true);
}
