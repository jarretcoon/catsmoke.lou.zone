// `?map=real`: a casino floor has no view, and yet the renderer is handed the whole Strip behind its walls: three quarters of what a frame draws there.
// Here the room itself is asked what it hides. Every few frames its walls, floors and ceilings (what is solid and stands still) are drawn very small into a
// picture twice as wide as the screen. Where that picture is filled, nothing behind it can be seen. No hole in it where the camera looks: only the room is
// drawn. A hole, such as the door to the street: only the districts that stand behind the hole.
//
// It is wrong only towards drawing: what is see-through, moves or comes in copies counts as a hole, and so does everything while the picture is old, was
// taken elsewhere or does not reach as far as the camera has turned. The shadow map still gets everything (farView.ts): the roof keeps the sun out.

import * as THREE from 'three';
import { districtParts, isDoorway } from '../streaming/partCull.ts';
import type { Room, Sight } from '../streaming/partCull.ts';
import { boxIn, Counted, holeIn, viewIn } from './sightMath.ts';
import type { Rect } from './sightMath.ts';

const W = 256;
const H = 144;
/** How much wider than the screen the small picture is. */
const WIDER = 2;
/** A pixel is a hole when more than this of it is open (of 255: four samples a pixel). */
const OPEN = 96;
/** Pixels around a hole that count as one too. */
const EDGE = 3;
/** Frames between two pictures: while the camera goes about, and while it is still. */
const OFTEN = 2;
const SELDOM = 12;
/** A picture is no good any more this far (m) from where it was taken, or this many frames later. */
const MOVED_M = 0.7;
const OLD = 40;
/** This near a doorway (m) everything is drawn: with every step through it, more comes into view around its frame than the last picture knows of. */
const AT_DOOR_M = 0.8;
/** Room around a district's box (m): what moves in it may have gone this far since it was last measured. */
const MOVES_M = 12;
const STANDS_M = 0.05;

interface Look {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  tan: THREE.Vector2;
  frame: number;
  room: Room | null;
}
const newLook = (): Look => ({ position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), tan: new THREE.Vector2(1, 1), frame: -Infinity, room: null });

const quat = new THREE.Quaternion();
const turning = new THREE.Matrix4();
const rows = new Float64Array(9);
const view: Rect = { x0: 0, y0: 0, x1: 0, y1: 0 };
const place: Rect = { x0: 0, y0: 0, x1: 0, y1: 0 };
const axes = new Float64Array(9);
const ends = new Float64Array(6);
const clearColor = new THREE.Color();

/** What stands for one of the room's meshes in the small picture: its shape, where it is now. */
interface Stand {
  of: THREE.Mesh;
  by: THREE.Mesh;
}

export class IndoorSight implements Sight {
  /** False: everything is drawn as if there were no rooms (the timing scripts switch it). */
  on = true;
  /** For the timing scripts: small pictures taken, and how the last frame went: 'out' (in no room, or not known), 'shut' (nothing but the room) or 'door'. */
  readonly stats = { looks: 0, now: 'out' as 'out' | 'shut' | 'door' };
  /** The room this point is in, when it is there (main.ts). */
  roomAt: (p: THREE.Vector3) => Room | null = () => null;

  /** For the script that compares the two: frames drawn one at a time count as live too. */
  always = false;
  private live = false;
  private frame = 0;
  private busy = false;
  private seen = newLook();
  private next = newLook();
  private readonly holes = new Counted(W, H);
  private readonly pixels = new Uint8Array(W * H * 4);
  private target: THREE.WebGLRenderTarget | null = null;
  private readonly camera = new THREE.PerspectiveCamera(90, W / H, 0.1, 600);
  private readonly small = new THREE.Scene();
  private stands: Stand[] = [];
  private standsOf: Room | null = null;
  private doors: THREE.Box3[] = [];
  private standsAge = Infinity;
  private readonly plain = [THREE.FrontSide, THREE.BackSide, THREE.DoubleSide].map((side) => new THREE.MeshBasicMaterial({ side, fog: false, toneMapped: false }));

  constructor() {
    this.small.matrixWorldAutoUpdate = false;
    this.camera.layers.enableAll();
  }

  /** Before a frame is drawn: takes another small picture when it is time to. `live`: the frame is part of the running game; any other is drawn whole. */
  look(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, live: boolean): void {
    this.live = live || this.always;
    if (!this.live) return;
    this.frame++;
    const room = this.on ? this.roomAt(camera.position) : null;
    if (!room) {
      this.stats.now = 'out';
      this.seen.room = this.next.room = null;
      if (this.standsOf) this.forget();
      return;
    }
    if (this.busy) return;
    const last = this.seen;
    const still = last.room === room && last.position.distanceToSquared(camera.position) < 0.0004 && Math.abs(last.quaternion.dot(camera.quaternion)) > 0.999995;
    if (last.room === room && this.frame - last.frame < (still ? SELDOM : OFTEN)) return;
    this.take(renderer, camera, room);
  }

  /** What `camera` cannot see for the walls of the room it is in, as a question to ask of a district's box (and whether anything in it moves). Null: nothing is known to be hidden. */
  behind(camera: THREE.PerspectiveCamera): ((box: THREE.Box3, moves: boolean) => boolean) | null {
    const s = this.seen;
    this.stats.now = 'out';
    if (!this.on || !this.live || !s.room || this.frame - s.frame > OLD || s.position.distanceToSquared(camera.position) > MOVED_M * MOVED_M) return null;
    if (this.doors.some((d) => d.containsPoint(camera.position))) return null;
    const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const e = turning.makeRotationFromQuaternion(quat.copy(s.quaternion).invert().multiply(camera.quaternion)).elements;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) rows[r * 3 + c] = e[c * 4 + r];
    if (!viewIn(rows, tanY * camera.aspect, tanY, s.tan.x, s.tan.y, view)) return null;
    if (!holeIn(this.holes, view, EDGE)) {
      this.stats.now = 'shut';
      return () => true;
    }
    this.stats.now = 'door';
    const m = turning.makeRotationFromQuaternion(s.quaternion).elements;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) axes[r * 3 + c] = m[r * 4 + c];
    const { x, y, z } = camera.position;
    const { x0, x1, y0, y1 } = view;
    return ({ min, max }, moves) => {
      const more = moves ? MOVES_M : STANDS_M;
      ends[0] = min.x - more;
      ends[1] = min.y - more;
      ends[2] = min.z - more;
      ends[3] = max.x + more;
      ends[4] = max.y + more;
      ends[5] = max.z + more;
      if (!boxIn(axes, x, y, z, ends, s.tan.x, s.tan.y, place)) return true;
      place.x0 = Math.max(place.x0, x0);
      place.x1 = Math.min(place.x1, x1);
      place.y0 = Math.max(place.y0, y0);
      place.y1 = Math.min(place.y1, y1);
      return place.x0 > place.x1 || place.y0 > place.y1 || !holeIn(this.holes, place, EDGE);
    };
  }

  /** The room the camera was in when the last picture was taken: it is always drawn. */
  get room(): Room | null {
    return this.seen.room;
  }

  /** Draws one picture of nothing, so that the shader is there before the first room is. */
  prime(renderer: THREE.WebGLRenderer): void {
    const g = new THREE.BoxGeometry();
    this.small.children = this.plain.map((m) => new THREE.Mesh(g, m));
    this.draw(renderer);
    this.small.children = [];
    g.dispose();
  }

  dispose(): void {
    this.forget();
    this.target?.dispose();
    this.target = null;
    for (const m of this.plain) m.dispose();
  }

  private forget(): void {
    this.stands = [];
    this.standsOf = null;
    this.standsAge = Infinity;
    this.small.children = [];
  }

  /** The room's solid, standing meshes. */
  private gather(room: Room): void {
    if (this.standsOf === room && ++this.standsAge < 20) return;
    const known = new Map(this.standsOf === room ? this.stands.map((s) => [s.of, s]) : []);
    this.stands = [];
    if (this.standsOf !== room) this.doors = room.spaces.filter(isDoorway).map((s) => s.clone().expandByScalar(AT_DOOR_M));
    this.standsOf = room;
    this.standsAge = 0;
    room.mount.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || (m as THREE.InstancedMesh).isInstancedMesh || o.userData.dynamic || Array.isArray(m.material)) return;
      const { transparent, alphaTest, alphaHash, depthWrite, depthTest, colorWrite, side, visible } = m.material;
      if (transparent || alphaTest > 0 || alphaHash || !depthWrite || !depthTest || !colorWrite || !visible) return;
      const old = known.get(m);
      if (old) return void this.stands.push(old);
      const by = new THREE.Mesh(m.geometry, this.plain[side === THREE.FrontSide ? 0 : side === THREE.BackSide ? 1 : 2]);
      by.matrixAutoUpdate = false;
      by.matrixWorld = m.matrixWorld;
      this.stands.push({ of: m, by });
    });
  }

  private take(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, room: Room): void {
    this.gather(room);
    const shown: THREE.Object3D[] = [];
    for (const { of, by } of this.stands) {
      let v = true;
      for (let o: THREE.Object3D | null = of; o && v; o = o === room.mount ? null : o.parent) v = o.visible;
      if (v && of.geometry === by.geometry) shown.push(by);
    }
    this.small.children = shown;
    const to = this.next;
    const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    to.tan.set(tanY * camera.aspect * WIDER, tanY * WIDER);
    to.position.copy(camera.position);
    to.quaternion.copy(camera.quaternion);
    to.frame = this.frame;
    to.room = room;
    const c = this.camera;
    c.position.copy(camera.position);
    c.quaternion.copy(camera.quaternion);
    c.near = camera.near;
    c.fov = THREE.MathUtils.radToDeg(2 * Math.atan(to.tan.y));
    c.aspect = to.tan.x / to.tan.y;
    c.updateProjectionMatrix();
    c.updateMatrixWorld(true);
    this.draw(renderer);
    this.small.children = [];
    this.stats.looks++;
    this.busy = true;
    renderer.readRenderTargetPixelsAsync(this.target!, 0, 0, W, H, this.pixels).then(
      () => {
        this.busy = false;
        if (!to.room || this.standsOf !== to.room) return; // he has gone out, or on into another room
        this.holes.take((i) => this.pixels[i * 4 + 3] < 255 - OPEN);
        [this.seen, this.next] = [this.next, this.seen];
      },
      () => {
        this.on = false; // this browser cannot: everything is drawn, as before
        this.busy = false;
      },
    );
  }

  private draw(renderer: THREE.WebGLRenderer): void {
    this.target ??= new THREE.WebGLRenderTarget(W, H, { samples: 4, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const { autoClear } = renderer;
    const shadows = renderer.shadowMap.autoUpdate;
    const was = renderer.getRenderTarget();
    renderer.getClearColor(clearColor);
    const alpha = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);
    renderer.autoClear = true;
    renderer.shadowMap.autoUpdate = false;
    try {
      renderer.setRenderTarget(this.target);
      renderer.render(this.small, this.camera);
    } finally {
      renderer.setRenderTarget(was);
      renderer.setClearColor(clearColor, alpha);
      renderer.autoClear = autoClear;
      renderer.shadowMap.autoUpdate = shadows;
    }
  }
}

/** The one the game has (farView.ts asks it, main.ts tells it where the rooms are). */
export const indoorSight = new IndoorSight();
districtParts.sight = indoorSight;
