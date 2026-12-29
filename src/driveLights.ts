/**
 * Lights on the car Lou is driving: brake lamps that flare with the pedal and the handbrake, white reversing lamps, a dim glow on the
 * tail lamps after dark, and headlight beams on the road ahead at dusk and night. Three draw calls (brake, reverse, beams) while he
 * drives, none otherwise. Everything is additive, so it only ever adds light and never hides what is behind it.
 *
 * The lamps are found, not guessed: a body bakes its headlamps and tail lamps as quads into one lamp mesh (src/world/vehicles.ts),
 * and `lampSpots` reads them back, so the flare sits on the real lamp of a sedan, a sports car, a limo or a cruiser. A body that draws
 * its lamps another way (a cargo van, a shuttle, a cart) gets lamps at a sensible place from its size.
 */
import * as THREE from 'three';
import type { PlayerDriving } from './driving';
import type { TrafficCar } from './world/strip';
import { lampMeshOf, lampSpots, type LampSpot } from './world/vehicles';

interface Spots {
  head: LampSpot[];
  tail: LampSpot[];
  brake: LampSpot[];
}

interface Rig {
  group: THREE.Group;
  brake: THREE.Mesh;
  reverse: THREE.Mesh;
  beams: THREE.Mesh;
  /** The lamp geometry the rig was cut from (a car whose body is rebuilt gets a new rig). */
  source: THREE.BufferGeometry | null;
  /** The brake lamps' brightness, 0..1: they come on at once and let go over a tenth of a second. */
  level: number;
  /** 0 on its wheels, 1 in the air. */
  air: number;
  lamps: number;
}

const WARM = new THREE.Color(1, 0.93, 0.78);

let glowTex: THREE.CanvasTexture | null = null;
export function glowTexture(): THREE.CanvasTexture {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.3, 'rgba(255,255,255,0.6)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}

const additive = (extra: THREE.MeshBasicMaterialParameters): THREE.MeshBasicMaterial =>
  new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, ...extra });

/** A glow facing the back of the car at each spot, `sx` and `sy` times the lamp's own half size (plus `pad`), `dz` behind it. */
function glowQuads(spots: LampSpot[], sx: number, sy: number, pad: number, dz: number, inset = 1): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  for (const s of spots) {
    const x = s.x * inset;
    const w = s.w * sx + pad;
    const h = s.h * sy + pad;
    const z = s.z - dz;
    pos.push(x - w, s.y - h, z, x + w, s.y - h, z, x + w, s.y + h, z, x - w, s.y - h, z, x + w, s.y + h, z, x - w, s.y + h, z);
    uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** The points of one lamp's cone in `beamGeometry`: they come first, the pools on the road after them. */
const CONE_POINTS = 8 * 9;
/** Headlight beams: a faint cone from each headlamp, and a pool of light on the road ahead that fades with the distance. */
function beamGeometry(heads: LampSpot[]): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const v = (x: number, y: number, z: number, k: number) => {
    pos.push(x, y, z);
    col.push(WARM.r * k, WARM.g * k, WARM.b * k);
  };
  const RING = 8;
  for (const h of heads) {
    const side = Math.sign(h.x) || 1;
    // the cone: apex at the lamp, a ring 7 m on, a wide flat ring 22 m on (fading to nothing)
    const ring = (dz: number, cx: number, cy: number, rx: number, ry: number, k: number, i: number) => {
      const a = (i / RING) * Math.PI * 2;
      v(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, h.z + dz, k);
    };
    for (let i = 0; i < RING; i++) {
      const j = i + 1;
      // apex to the middle ring
      v(h.x, h.y, h.z + 0.08, 0.035);
      ring(7, h.x + side * 0.2, h.y * 0.9, 0.9, 0.45, 0.018, i);
      ring(7, h.x + side * 0.2, h.y * 0.9, 0.9, 0.45, 0.018, j);
      // the middle ring to the far one: two triangles a segment
      ring(7, h.x + side * 0.2, h.y * 0.9, 0.9, 0.45, 0.018, i);
      ring(22, h.x + side * 0.9, h.y * 0.5 + 0.1, 2.8, 1.25, 0, i);
      ring(22, h.x + side * 0.9, h.y * 0.5 + 0.1, 2.8, 1.25, 0, j);
      ring(7, h.x + side * 0.2, h.y * 0.9, 0.9, 0.45, 0.018, i);
      ring(22, h.x + side * 0.9, h.y * 0.5 + 0.1, 2.8, 1.25, 0, j);
      ring(7, h.x + side * 0.2, h.y * 0.9, 0.9, 0.45, 0.018, j);
    }
  }
  for (const h of heads) {
    // the pool: rows 0.2, 2.5, 9, 17 and 27 m ahead (nothing at either end) of four points, bright at the middle, nothing at the edges and the far end
    const rows = [
      [0.2, 1.0, 0],
      [2.5, 1.4, 0.11],
      [9, 2.2, 0.085],
      [17, 3.0, 0.04],
      [27, 3.8, 0],
    ];
    const lat = [
      [-1, 0],
      [-0.4, 1],
      [0.4, 1],
      [1, 0],
    ];
    const cx = h.x * 0.8;
    for (let r = 0; r < rows.length - 1; r++) {
      for (let c = 0; c < lat.length - 1; c++) {
        const p = (rr: number, cc: number) => {
          const [dz, half, k] = rows[rr];
          v(cx + lat[cc][0] * half, 0.12, h.z + dz, k * lat[cc][1]);
        };
        p(r, c);
        p(r + 1, c);
        p(r + 1, c + 1);
        p(r, c);
        p(r + 1, c + 1);
        p(r, c + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

export class DriveLights {
  private readonly rigs = new WeakMap<TrafficCar, Rig>();
  private cur: Rig | null = null;
  /** Dev hook: false hides every light (before / after shots). */
  enabled = true;
  private readonly brakeMat = additive({ map: glowTexture(), color: new THREE.Color(2.6, 0.2, 0.12), opacity: 0 });
  private readonly reverseMat = additive({ map: glowTexture(), color: new THREE.Color(2.2, 2.2, 2.0), opacity: 0 });
  private readonly beamMat = additive({ vertexColors: true, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

  /** One small mesh of each of the three draws, in the lights' own materials, for the shader warm-up (src/carEnterWarm.ts): a stolen car's lights are the first time they draw. */
  warmMeshes(): THREE.Mesh[] {
    const spot: LampSpot = { x: 0.7, y: 0.7, z: 2, w: 0.17, h: 0.06 };
    return [
      new THREE.Mesh(glowQuads([spot], 2.4, 3.2, 0.1, 0.04), this.brakeMat),
      new THREE.Mesh(glowQuads([spot], 0.6, 0.9, 0.05, 0.05, 0.55), this.reverseMat),
      new THREE.Mesh(beamGeometry([spot]), this.beamMat),
    ];
  }

  /** Where a body's lamps are: read from its baked lamp quads, or placed from its size when it has none. */
  private spotsFor(car: TrafficCar, mesh: THREE.Mesh | null, big: boolean): Spots {
    const found = mesh ? lampSpots(mesh) : { head: [], tail: [], brake: [] };
    const hw = big ? 1.0 : 0.72;
    const hl = car.halfLen;
    const y = big ? 1.0 : 0.72;
    if (found.head.length === 0) found.head = [-1, 1].map((s) => ({ x: s * hw, y, z: hl, w: 0.17, h: 0.06 }));
    if (found.tail.length === 0) found.tail = [-1, 1].map((s) => ({ x: s * hw, y: y + 0.08, z: -hl, w: 0.2, h: 0.06 }));
    return found;
  }

  private build(car: TrafficCar, big: boolean): Rig {
    const mesh = lampMeshOf(car.mesh);
    const s = this.spotsFor(car, mesh, big);
    const group = new THREE.Group();
    group.name = 'driveLights';
    // the brake flare: over each tail lamp and the high brake lamp
    const brake = new THREE.Mesh(glowQuads([...s.tail, ...s.brake], 2.4, 3.2, 0.1, 0.04), this.brakeMat);
    // the reversing lamps: small and white, on the inner half of each tail lamp
    const reverse = new THREE.Mesh(glowQuads(s.tail, 0.6, 0.9, 0.05, 0.05, 0.55), this.reverseMat);
    const beams = new THREE.Mesh(beamGeometry(s.head), this.beamMat);
    for (const m of [brake, reverse, beams]) {
      m.frustumCulled = false; // the glow reaches past the body's box
      m.visible = false;
      group.add(m);
    }
    return { group, brake, reverse, beams, source: mesh ? mesh.geometry : null, level: 0, air: 0, lamps: s.head.length };
  }

  update(dt: number, driving: PlayerDriving, night: number, sunset: number): void {
    const car = driving.car;
    if (!car || !driving.active || !this.enabled) {
      if (this.cur) this.cur.group.visible = false;
      this.cur = null;
      return;
    }
    const big = driving.spec.name === 'truck' || driving.spec.name === 'semi' || driving.spec.name === 'bus';
    let rig = this.rigs.get(car);
    const src = lampMeshOf(car.mesh)?.geometry ?? null;
    if (!rig || rig.source !== src) {
      rig?.group.removeFromParent();
      rig = this.build(car, big);
      this.rigs.set(car, rig);
    }
    if (rig !== this.cur) {
      if (this.cur) this.cur.group.visible = false;
      this.cur = rig;
    }
    if (rig.group.parent !== car.mesh) car.mesh.add(rig.group);
    rig.group.visible = true;

    const d = driving.d;
    const dark = THREE.MathUtils.clamp(night + sunset * 0.5, 0, 1);
    const braking = d.brakeAmt > 0.1 || d.handOn;
    rig.level += ((braking ? 1 : 0) - rig.level) * Math.min(1, dt * (braking ? 40 : 14));
    // a faint glow on the tail lamps after dark, a flare when the pedal is down (less washed in by daylight)
    const brakeA = Math.max(rig.level * (0.7 + 0.3 * dark), 0.22 * dark);
    this.brakeMat.opacity = brakeA;
    rig.brake.visible = brakeA > 0.02;
    const reversing = d.forward < -0.6;
    this.reverseMat.opacity = 0.6 + 0.4 * dark;
    rig.reverse.visible = reversing;
    // off the ground there is no road for the pool to lie on (it hung before the Roadster as a white wedge), and nothing near for the cones to show against
    const up = driving.craft !== null;
    rig.air += ((up ? 1 : 0) - rig.air) * Math.min(1, dt * 5);
    rig.beams.geometry.setDrawRange(0, rig.air > 0.5 ? rig.lamps * CONE_POINTS : Infinity);
    this.beamMat.opacity = 0.9 * dark * (1 - 0.7 * rig.air);
    rig.beams.visible = dark > 0.04;
  }
}
