// People of a district who stay where they are, on their feet or on a seat: the crowd's own bodies in one instanced draw, gone when nobody is near enough to
// tell. Up close they have the full body (world/closePeople.ts), and they are people like the ones who walk by: Lou begs from them, poses for them, bowls
// them over, and a car sends them flying; then they go back to where they stood.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { viewer } from '../world/builder.ts';
import { adultScale, bit, CrowdBatch, crowdMaterial, OPT, POSE } from '../humanKit.ts';
import { closePeople } from '../world/closePeople.ts';
import { NEAR_ONLY_LAYER, yawMatrix } from '../world/lifeMath.ts';
import { walkersOf } from '../world/walkerLife.ts';
import { keptCanvas, sharedPicture } from '../world/sharedPicture.ts';

/** In the district's own numbers: the feet, and the way they look (0 is south). */
export interface Still {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pose: number;
  /** crowdLook's 12 numbers. */
  look: number[];
  seed: number;
  /** How tall, 0 to 1 among grown people; left out for somebody on a seat, which is made for one size. */
  tall?: number;
}

/** How far from the group they are still drawn (m). */
const SEEN = 150;
/** This near the group (m) Lou or his car may be about to meet somebody. */
const MEETS = 16;
/** Running out of the way, and lying down (the crowd shader's numbers, districtLife.ts). */
const RUN = 1.7;
const DOWN = 20;
/** The poses with a phone in the hand. */
const PHONES: readonly number[] = [POSE.phone, POSE.film, POSE.photo, POSE.call];

function shadePicture(): THREE.CanvasTexture {
  const c = keptCanvas(64, 64);
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const soft = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  soft.addColorStop(0, 'rgba(0,0,0,0.5)');
  soft.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = soft;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

export function stillPeople(b: DistrictBuilder, name: string, list: readonly Still[]): THREE.InstancedMesh {
  const n = list.length;
  const crowd = new CrowdBatch(1, n);
  const { mesh } = crowd;
  const at = mesh.instanceMatrix.array as Float32Array;
  const size = Float32Array.from(list, (p) => (p.tall === undefined ? 1 : adultScale(p.look[8], p.tall)));
  const phone = Uint8Array.from(list, (p) => (PHONES.includes(p.pose) ? 1 : 0));
  const looks = list.map((p, i) => (phone[i] && !(p.look[8] & bit(OPT.phone)) ? p.look.map((v, k) => (k === 8 ? v + bit(OPT.phone) : v)) : p.look));
  /** As they are when nothing is the matter. */
  const settle = (i: number): void => {
    const p = list[i];
    yawMatrix(at, i, p.x, p.y, p.z, p.yaw, size[i]);
    crowd.setLook(i, looks[i]);
    crowd.setAnim(i, 0, 0, p.pose, p.seed);
  };
  for (let i = 0; i < n; i++) settle(i);
  mesh.count = n;
  crowd.touch(n);
  b.res.shared(crowdMaterial().mat);
  b.res.geometry(mesh.geometry);
  mesh.name = name;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.layers.set(NEAR_ONLY_LAYER);
  mesh.userData.dynamic = true;
  mesh.visible = false;
  // (they step aside a few metres at most)
  mesh.computeBoundingSphere();
  mesh.boundingSphere!.radius += 4;
  b.root.add(mesh);
  closePeople.add(crowd, 1);

  // a soft shadow under everybody on their feet
  const feet = list.flatMap((p, i) => (p.tall === undefined ? [] : [i]));
  const shade = feet.length ? new THREE.InstancedMesh(b.res.geometry(new THREE.PlaneGeometry(0.85, 0.85).rotateX(-Math.PI / 2)), b.res.material(new THREE.MeshBasicMaterial({ map: sharedPicture(b.res, 'still people', shadePicture), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), feet.length) : null;
  const slot = new Map(feet.map((i, k) => [i, k]));
  const under = (i: number, x: number, z: number): void => yawMatrix(shade!.instanceMatrix.array as Float32Array, slot.get(i)!, x, list[i].y + 0.03, z, 0, 1);
  if (shade) {
    for (const i of feet) under(i, list[i].x, list[i].z);
    shade.name = `${name} shade`;
    shade.castShadow = shade.receiveShadow = false;
    shade.layers.set(NEAR_ONLY_LAYER);
    shade.userData.dynamic = true;
    shade.computeBoundingSphere();
    mesh.add(shade); // seen when they are
  }

  const mid = b.toWorld(list.reduce((a, p) => a + p.x / n, 0), 0, list.reduce((a, p) => a + p.z / n, 0));
  const { x: fx, y: fy, z: fz } = b.frame;
  const reach = Math.max(...list.map((p) => Math.hypot(p.x + fx - mid.x, p.z + fz - mid.z)));
  const life = walkersOf(b, n, phone, size, (i) => i);
  /** Whoever is not as `settle` puts them. */
  const stirred = new Set<number>();
  b.every((dt, t) => {
    mesh.visible = Math.hypot(viewer.cam.x - mid.x, viewer.cam.z - mid.z) < SEEN + reach;
    if (!mesh.visible) return;
    life.begin(dt);
    const near = Math.hypot(viewer.cat.x - mid.x, viewer.cat.z - mid.z) < reach + MEETS;
    if (near || stirred.size || viewer.noises.length) {
      let anew = false;
      list.forEach((p, i) => {
        const [x, y, z] = [p.x + fx, p.y + fy, p.z + fz];
        const turn = life.note(i, x, y, z, 1);
        const toLou = wrap(Math.atan2(viewer.cat.x - x, viewer.cat.z - z) - p.yaw);
        // on a seat they turn their head to him and no more
        const hurt = p.tall === undefined ? null : life.react(i, x, y, z, p.yaw + toLou * turn, dt);
        if (!hurt && !turn) {
          if (stirred.delete(i)) {
            settle(i);
            if (shade && p.tall !== undefined) under(i, p.x, p.z);
            anew = true;
          }
          return;
        }
        stirred.add(i);
        anew = true;
        crowd.setLook(i, looks[i]);
        if (p.tall === undefined) {
          crowd.setReact(i, Math.max(-1.1, Math.min(1.1, toLou)) * turn, 0);
          return;
        }
        const down = !!hurt && hurt.down >= 0;
        const px = (hurt ? hurt.x : x) - fx;
        const pz = (hurt ? hurt.z : z) - fz;
        yawMatrix(at, i, px, p.y, pz, hurt ? hurt.yaw : p.yaw + toLou * turn, size[i]);
        if (hurt) crowd.setReact(i, hurt.look, down ? (hurt.forward ? 1 : 0) : hurt.startle, down && phone[i] ? bit(OPT.phone) : 0);
        crowd.setAnim(i, hurt?.run ? t * 11 : 0, hurt?.run ? RUN : 0, down ? DOWN + hurt!.down : hurt?.run || (turn > 0.5 && !phone[i]) ? POSE.free : p.pose, p.seed);
        if (shade) under(i, px, pz);
      });
      if (anew) {
        crowd.touch(n);
        if (shade) shade.instanceMatrix.needsUpdate = true;
      }
    }
    life.end(dt);
  });
  return mesh;
}
