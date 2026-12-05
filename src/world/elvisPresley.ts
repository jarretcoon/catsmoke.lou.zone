import * as THREE from 'three';
import { looksUsable } from './usable';
import { eventParkingCatalog, fixtureSpot } from './walkinFixtures';
import type { WorldBuilder } from './builder';
import { CROSS_ROAD_GLOW, layRoad, pathTraffic, stripEnd, stripSidePhase, type LaneLayout, type P, type Phase, type TrafficPath } from './crossRoadKit';
import { mat } from './props';
import { letters } from './signKit';
import { Merger, palmInto } from './southKit';
import { CROSSWALKS, crosswalkPhase, ELVIS_PRESLEY_Z, STRIP } from './strip';
import { FB } from './fontainebleauInterior';
import { fontainebleauSign, streetBlade } from './stripSigns';
import { decor } from './usable';

/**
 * Elvis Presley Blvd (OSM way "Elvis Presley Boulevard"; map data © OpenStreetMap contributors): the street
 * that meets the Boulevard opposite Circus Circus's main entrance and runs east between the Fontainebleau
 * (north: its podium and tower stop short of it) and the old Riviera site (south: the Giant Gift Shop and the
 * Diamond Lot, the LVCC's event parking) to the West Hall's forecourt, where the game stops it.
 *
 * It is the east leg of an offset four-way: the Circus Circus drive is the west leg, 10 m north of it (strip.ts draws that stub at
 * CROSSWALKS[..].roadZ; OSM offsets the two legs as well), the Boulevard's crosswalk sits on the east road's south leg, and the signals are the Boulevard's own
 * (the 'Circus Circus main entrance' entry).
 */

const CURB = STRIP.curb;
const EP_Z = ELVIS_PRESLEY_Z;
const FB_FACE = FB.CZ1 + 0.65; // the Fontainebleau walk-in's south wall (fontainebleauInterior.ts; casinos.ts draws it 1.2 m thick, so its face is CZ1 + 0.6): its name and service doors go on it, 4 m north of the road's sidewalk
const END = 99; // the West Hall forecourt starts just past here
const LOT_X = 63; // the Diamond Lot's event entrance
const NAME = 'Circus Circus main entrance';
const LANES: LaneLayout = { each: 2, laneW: 2.9, median: 'paint', medianW: 0.6 };

const sidePhase = (): ((t: number) => Phase) => stripSidePhase(CROSSWALKS.find((c) => c.name === NAME)!.offset);
const stripPhase = (): ((t: number) => Phase) => {
  const off = CROSSWALKS.find((c) => c.name === NAME)!.offset;
  return (t) => crosswalkPhase(t, off);
};
const stopOf = (): [number, number] => CROSSWALKS.find((c) => c.name === NAME)!.stop!;

function sign(b: WorldBuilder, text: string, w: number, h: number, x: number, y: number, z: number, rot: number, o: Parameters<typeof letters>[4]): void {
  b.add(letters(b, text, w, h, o), x, y, z, rot);
}

export function buildElvisPresleyBlvd(b: WorldBuilder): void {
  const mg = new Merger();
  const paths: TrafficPath[] = [];
  const pts: P[] = [
    [CURB, EP_Z],
    [END, EP_Z],
  ];
  const road = layRoad(b, mg, {
    name: 'Elvis Presley Blvd',
    pts,
    lanes: LANES,
    walk: [2.0, 1.6],
    // the Diamond Lot's entrance: no kerb or sidewalk on the south side over its apron
    gaps: [[LOT_X - CURB - 5, LOT_X - CURB + 5, 1]],
    lights: { every: 26, first: 20 },
    glow: CROSS_ROAD_GLOW,
    zone: 'Elvis Presley Blvd',
    mapLabel: 'Elvis Presley Blvd',
  });
  paths.push(...stripEnd(b, mg, { sgn: 1, pts, road, stripPhase: stripPhase(), sidePhase: sidePhase(), stop: stopOf(), blade: 'Las Vegas Blvd S', counts: [3, 2, 3, 2] }));

  const steel = mat(0x8a8f94, 0.4, 0.6);
  const concrete = mat(0xb8ad9c, 0.85);
  const dark = mat(0x2a2c30, 0.55, 0.3);

  // ---- the end of the road: the West Hall forecourt starts here (bollards and a planter wall across both lanes)
  for (let z = EP_Z - 7.6; z <= EP_Z + 7.61; z += 1.9) mg.box(steel, END + 0.3, 0.55, z, 0.3, 1.1, 0.3);
  mg.box(concrete, END + 1.5, 0.3, EP_Z - 6.9, 2.0, 0.6, 2.2, 0, true);
  mg.box(concrete, END + 1.5, 0.3, EP_Z + 6.9, 2.0, 0.6, 2.2, 0, true);
  b.collider(END, END + 0.6, EP_Z - 8.2, EP_Z + 8.2, 0, 1.1);
  sign(b, 'LVCC WEST HALL • EVENT ACCESS ONLY', 7.4, 0.8, END - 0.3, 2.4, EP_Z, -Math.PI / 2, { style: 'sans', fill: '#ffffff', bg: '#1d2a4a', scale: 0.62 });
  for (const dz of [-3.9, 3.9]) mg.box(steel, END - 0.3, 1.2, EP_Z + dz, 0.12, 2.4, 0.12);

  // ---- the Diamond Lot's event entrance (south side): a ticket booth, the sign, a stop bar and the arrows
  const booth = mat(0xe9e6df, 0.55);
  b.box(LOT_X + 3.6, 0, EP_Z + 10.2, 1.7, 2.5, 2.1, booth, true);
  looksUsable('boxoffice', LOT_X + 1.6, EP_Z + 10.2); // the event-parking booth, window on its west face
  fixtureSpot(b, { catalog: eventParkingCatalog(), label: 'Diamond Lot Event Parking', hint: 'an event pass, a hi-vis vest', x: LOT_X + 3.6, z: EP_Z + 10.2, radius: 3.2 });
  mg.box(dark, LOT_X + 3.6, 2.62, EP_Z + 10.2, 2.4, 0.24, 2.8, 0, true);
  mg.box(mat(0x16324f, 0.4, 0.4), LOT_X + 2.74, 1.55, EP_Z + 10.2, 0.06, 0.9, 1.3);
  sign(b, 'DIAMOND LOT • EVENT PARKING', 6.6, 0.9, LOT_X - 4.4, 3.4, EP_Z + 7.9, Math.PI, { style: 'sans', fill: '#ffffff', bg: '#0b3a7a', scale: 0.62 });
  for (const dx of [-6.9, -1.9]) mg.box(steel, LOT_X + dx, 1.7, EP_Z + 7.9, 0.12, 3.4, 0.12);

  // ---- the street name on a post at the Strip corner, and an Elvis working his own street's corner
  const pole = mat(0x2a2d32, 0.5, 0.5);
  mg.box(pole, 19.5, 2.2, EP_Z - 8.6, 0.14, 4.4, 0.14);
  b.add(streetBlade(b, 'Elvis Presley Blvd', 3.4), 19.5, 3.9, EP_Z - 8.6, -Math.PI / 2); // faces the Boulevard's east sidewalk
  b.crowd.performers.push({ kind: 'elvis', x: 16.4, z: EP_Z - 12.6, facing: -Math.PI / 2 });

  // ---- the Fontainebleau's south face (north side): its name, the service doors
  b.add(fontainebleauSign(b, 12, 2.2), 38, 10.9, FB_FACE, 0); // above the upper blue band (northStrip.ts)
  for (const x of [32.8, 43.2]) {
    mg.box(dark, x, 1.7, FB_FACE - 0.01, 5.2, 3.4, 0.1);
    decor('door', x, FB_FACE + 1.5, 'Fontainebleau service and delivery doors: back of house, not a way in');
  }
  sign(b, 'SERVICE • DELIVERIES', 4.4, 0.7, 38, 3.2, FB_FACE - 0.01, 0, { style: 'sans', fill: '#ffffff', bg: '#20262e', scale: 0.62 });
  for (const x of [26, 49, 58, 70, 82, 92]) palmInto(mg, x, EP_Z - 8.8, 7.4, 735 + x, 0);

  // ---- the Giant Gift Shop's north wall (south side), seen from the street
  sign(b, 'LAS VEGAS GIANT GIFT SHOP', 6.6, 1.0, 23.7, 6.8, EP_Z + 8.75, Math.PI, { style: 'sans', fill: '#0c1a3a', bg: '#ffd24d', scale: 0.62 });
  sign(b, 'T-SHIRTS • HATS • SHOT GLASSES', 6.6, 0.55, 23.7, 5.5, EP_Z + 8.75, Math.PI, { style: 'sans', fill: '#ffffff', bg: '#0c1a3a', scale: 0.7 });

  // ---- people on both sidewalks
  b.crowd.tourists.push(
    { pts: [[20, EP_Z - 7.2], [56, EP_Z - 7.2]], prop: 'camera' },
    { pts: [[72, EP_Z - 7.2], [28, EP_Z - 7.2]], prop: 'yard-drink' },
    { pts: [[18, EP_Z + 7.1], [56, EP_Z + 7.1]], prop: 'bag' }
  );
  b.zone('Elvis Presley Blvd & Las Vegas Blvd', 12, 40, EP_Z - 11, EP_Z + 11);
  mg.flush(b);
  pathTraffic(b, paths, [58, EP_Z], 150, 735);
}
