// The Deuce on `?map=real`: the buses themselves (the old map's gold double-decker) and Lou's ride on one. Where they drive, stop and stand is the
// traffic's (src/streaming/trafficSim.ts, drawn by src/world/realTraffic.ts, which reads the list in trafficCalls). They wait far away until it does.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bakeGroup } from '../meshBake';
import type { Rideable } from '../rides';
import type { WorldBuilder } from '../world/builder';
import { ABOVE_POOLS } from '../world/drawOrder.ts';
import { deuceBus } from '../world/props';
import { DEUCE_LIVERY, type DeuceState } from '../world/strip';
import { BUS_AWAY, trafficCalls } from '../world/trafficCalls';
import { DEUCE_STOPS_REAL, type DeuceStop } from './deuceStops.ts';

/** How many run near Lou at a time. */
const BUSES = 4;

/** The two doors standing open (curb side, -x): for each the lit way in, a step, and its leaves folded out. */
function openDoor(): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const c = new THREE.Color();
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, hex: number): void => {
    const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed();
    pos.push(...g.getAttribute('position').array);
    nor.push(...g.getAttribute('normal').array);
    c.setHex(hex);
    for (let i = 0; i < g.getAttribute('position').count; i++) col.push(c.r, c.g, c.b);
    g.dispose();
  };
  for (const mid of [5.4, 0.375]) {
    box(0.02, 1.6, 0.98, -1.33, 1.22, mid, 0xe8c98e); // the light inside
    box(0.03, 0.42, 0.9, -1.335, 0.63, mid, 0x3c3f44); // the step up
    for (const side of [-1, 1]) {
      box(0.44, 1.66, 0.04, -1.53, 1.22, mid + side * 0.53, 0x17181b);
      box(0.3, 1.3, 0.05, -1.53, 1.3, mid + side * 0.53, 0x566874);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

export function buildDeuces(b: WorldBuilder): DeuceState[] {
  const doorGeo = openDoor();
  const doorMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  // one bus is baked, the others are copies that share its geometry
  const first = deuceBus(DEUCE_LIVERY);
  bakeGroup(first.group, (m) => !!m.userData.keep);
  // the few bright strips go with the biggest piece of the body, and the wheels leave the shadow to the body above them: fewer draws, nothing to see
  const baked = (first.group.children as THREE.Mesh[]).filter((m) => !m.userData.keep && (m.material as THREE.MeshStandardMaterial).vertexColors);
  baked.sort((p, q) => q.geometry.getAttribute('position').count - p.geometry.getAttribute('position').count);
  const strips = baked.length > 1 && baked[baked.length - 1].geometry.getAttribute('position').count < 300 ? baked[baked.length - 1] : null;
  const both = strips && mergeGeometries([baked[0].geometry, strips.geometry], false);
  if (strips && both) {
    baked[0].geometry = both;
    both.computeBoundingSphere();
    first.group.remove(strips);
  }
  for (const w of first.wheels) w.castShadow = false;
  const parts = first.wheels.map((w) => first.group.children.indexOf(w));
  const buses: DeuceState[] = [];
  for (let i = 0; i < BUSES; i++) {
    const mesh = i ? (first.group.clone() as THREE.Group) : first.group;
    const door = new THREE.Mesh(doorGeo, doorMat);
    door.name = 'deuce-door';
    door.visible = false;
    mesh.add(door);
    mesh.traverse((o) => (o.renderOrder = ABOVE_POOLS)); // over the street lamps' glow (drawOrder.ts)
    mesh.rotation.order = 'YXZ';
    mesh.position.set(BUS_AWAY, 0, BUS_AWAY + i * 100);
    mesh.visible = false;
    b.scene.add(mesh);
    const bus: DeuceState = {
      mesh,
      laneX: BUS_AWAY,
      dir: 1,
      speed: 0,
      stopTimer: 0,
      lastStop: NaN,
      wheels: parts.map((k) => mesh.children[k] as THREE.Mesh),
      deckOffset: first.deckOffset,
      halfLen: 6.3,
      swing: 0,
      door,
      atStop: -1,
      rejoin: () => {
        bus.driven = false; // realTraffic.ts takes it off the road, and one drives in again out of sight
      },
    };
    buses.push(bus);
    b.rideables.push(ride(bus, i));
  }
  trafficCalls.buses = buses;
  trafficCalls.stops = DEUCE_STOPS_REAL;
  return buses;
}

function ride(bus: DeuceState, i: number): Rideable {
  const p = bus.mesh.position;
  /** The stop he gets off at with [C]: the next one, or one further on that he picked with [Tab]. */
  let pick: DeuceStop | null = null;
  const ahead = (s: DeuceStop): number => (s.side === -bus.dir ? (s.z - p.z) * bus.dir : -1);
  /** The nearest stop more than `past` metres ahead. */
  const next = (past = 6): DeuceStop | null => {
    let best: DeuceStop | null = null;
    for (const s of DEUCE_STOPS_REAL) if (ahead(s) > past && (!best || ahead(s) < ahead(best))) best = s;
    return best;
  };
  const offAt = (): DeuceStop | null => (pick && ahead(pick) > 6 ? pick : next());
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Tab' || !bus.ridden || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    const at = offAt();
    pick = (at && next(ahead(at) + 1)) ?? next();
  });
  return {
    id: `deuce-${i}`,
    kind: 'deuce',
    label: 'The Deuce',
    boardRadius: 7.5,
    boardPoint: (out) => out.copy(p),
    seat: (out) => out.copy(bus.deckOffset).applyEuler(bus.mesh.rotation).add(p),
    yaw: () => bus.mesh.rotation.y,
    // out by the front door, on the curb's side; from another lane he gets across to the curb
    exitPoint: (out) => out.set(-(3.3 + bus.swing * 3.5), 0.3, 5).applyAxisAngle(THREE.Object3D.DEFAULT_UP, bus.mesh.rotation.y).add(p),
    canBoard: () => (bus.driven ? { ok: false, reason: 'That Deuce is off its route. Lou parked it.' } : { ok: true }),
    onBoard: () => {
      pick = null;
      bus.ridden = true;
    },
    onExit: () => {
      bus.ridden = false;
    },
    wantsExit: () => !!bus.ended,
    skipTo: () => offAt(),
    exitMessage: () => (bus.ended ? 'End of the line. Everybody off, kitty.' : undefined),
    boardPrompt: 'Press [G] to hop on THE DEUCE (metallic-gold double-decker, runs 24/7)',
    ridingPrompt: 'Riding THE DEUCE upper deck — [E] smoke • [F] take the wheel • [G] hop off',
    status: () => {
      if (bus.stopTimer > 0) return 'Doors open — [G] to hop off here';
      const n = next();
      const to = offAt();
      return n ? `Next stop: ${n.name} • [C] skips to ${to!.name}, [Tab] another stop` : 'Next stop: end of the line';
    },
  };
}
