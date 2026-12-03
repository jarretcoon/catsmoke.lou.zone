import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { layRoad } from './crossRoadKit';
import { mat } from './props';
import { Merger, palmInto, v3 } from './southKit';
import { signBoard } from './westKit';
import { buildMandalayBeach } from './mandalayBeach';
import { buildMandalayConvention } from './mandalayConvention';
import { buildMandalayGate } from './mandalayGate';
import { buildLuxorTowers } from './luxorTowers';
import { buildMandalaySkybridge } from './mandalaySkybridge';
import { buildMandalayPlaceFront } from './mandalayPlaceFront';

/**
 * The Mandalay Bay district (x −165…−19, z 620…806): the beach (mandalayBeach.ts), Four Seasons Dr and its
 * rideshare pickup, and the resort's tower crown. Convention-centre side: mandalayConvention.ts.
 */
export function buildMandalayDistrict(b: WorldBuilder): void {
  buildMandalayBeach(b);
  buildMandalayConvention(b);
  buildMandalayGate(b);
  buildLuxorTowers(b);
  buildMandalaySkybridge(b);
  buildMandalayPlaceFront(b);
  const mg = new Merger();
  buildFourSeasonsDrive(b, mg);
  buildCrown(b, mg);
  mg.flush(b);
}

/**
 * Four Seasons Dr: the real mid-block crossing at z 716.2 (strip.ts has its crosswalk) gets its drive, a short
 * two-lane street along the Four Seasons' south wall to a turn-round by the beach club. It is the Four Seasons'
 * rideshare pickup (rideshareSpots.ts, 'fourseasons-drive').
 */
function buildFourSeasonsDrive(b: WorldBuilder, mg: Merger): void {
  const Z = 716.2;
  layRoad(b, mg, {
    name: 'Four Seasons Dr',
    pts: [
      [-19.8, Z],
      [-58, Z],
    ],
    lanes: { each: 1, laneW: 3.2, median: 'paint', medianW: 0.6 },
    walk: [1.8, 0], // heading west: left = south
    lights: { every: 14, first: 8, h: 7 },
    zone: 'Four Seasons Dr',
    mapLabel: 'Four Seasons Dr',
  });
  // the dead end: a planter, the road name and the way to the arena and the convention centre
  const stone = mat(0xe8dcc4, 0.7);
  mg.box(stone, -59.2, 0.4, Z, 1.8, 0.8, 7.6, 0, true);
  b.collider(-60.1, -58.3, Z - 3.8, Z + 3.8, 0, 0.8, true);
  palmInto(mg, -59.2, Z - 1.6, 5.6, 140);
  palmInto(mg, -59.2, Z + 1.6, 6.2, 141);
  signBoard(b, 'FOUR SEASONS DR', '#10141c', '#f4e9cf', 3.6, 0.6, -24, 3.1, Z - 3.9, Math.PI, 'DROP-OFF • RIDESHARE PICKUP', 0.1);
  mg.beam(mat(0x2d3238, 0.4, 0.6), v3(-24, 0, Z - 3.9), v3(-24, 2.8, Z - 3.9), 0.05, 6);
  b.zone('Four Seasons Dr', -58, -19, Z - 4, Z + 5);
}

/**
 * Tower crown details: a gold pinnacle at the tip of each wing of the Y, a lantern at the hub with its own
 * obstruction light, and a lit crown ring, so the gold glass has a recognisable top by day and night.
 */
function buildCrown(b: WorldBuilder, mg: Merger): void {
  const tcx = -66;
  const tcz = 671;
  const gold = new THREE.MeshStandardMaterial({ color: 0xd4a640, emissive: 0xffc04a, emissiveIntensity: 0.05, roughness: 0.3, metalness: 0.8 });
  b.nightGlow(gold, 0.05, 1.6);
  const angs = [Math.PI / 3 - 0.25, Math.PI - 0.25, (5 * Math.PI) / 3 - 0.25];
  for (const a of angs) {
    const x = tcx + Math.cos(a) * 14;
    const z = tcz + Math.sin(a) * 14;
    mg.add(new THREE.CylinderGeometry(0.5, 1.5, 1.4, 8).translate(x, 46.7, z), gold);
    mg.add(new THREE.ConeGeometry(1.0, 6.5, 8).translate(x, 51.1, z), gold);
    mg.beam(gold, v3(x, 54, z), v3(x, 57.5, z), 0.07, 5, 0.03);
  }
  // hub lantern: a stepped gold drum with a ring of lit panes
  mg.add(new THREE.CylinderGeometry(2.6, 3.0, 1.2, 12).translate(tcx, 46.6, tcz), gold);
  mg.add(new THREE.CylinderGeometry(1.8, 2.2, 2.6, 12).translate(tcx, 48.5, tcz), gold);
  mg.add(new THREE.ConeGeometry(1.8, 4, 12).translate(tcx, 51.8, tcz), gold);
  mg.beam(gold, v3(tcx, 53.8, tcz), v3(tcx, 58.5, tcz), 0.08, 5, 0.03);
}
