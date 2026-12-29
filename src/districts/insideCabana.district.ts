// What the Cabana Bar & Casino holds, in the Wynn's pool garden: the bar in the middle, a blackjack table and a roulette wheel under the ends of the tent, a few
// machines along the west side, a sofa. The pavilion is open on every side and stands 17 degrees askew, so all of it is turned with it (realMap/cabanaFacts.ts;
// the tent: heroCabana.district.ts). Loaded only near it.
import * as THREE from 'three';
import { CABANA } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ALONG, BAR, BLACKJACK, MACHINES, MIDDLE, ROULETTE, SOFA, TURN, at } from '../realMap/cabanaFacts.ts';
import type { WorldBuilder } from '../world/builder';
import { footprintBoxes } from '../world/buildingGen.ts';
import { R } from '../world/interiorAtlas';
import { Kit, blackjack, buildPeople, buildSlots, glowMat, roulette, rouletteWheels, slotBankSpots, vcMat } from '../world/interiorKit';
import type { PeopleLists, SlotPlacement, TableLook } from '../world/interiorKit';
import { lazyInterior } from '../world/themedKit';
import { gateOf, islandBar } from '../world/walkinKit';
import '../world/smallCasinoCatalogs';
import { kickTo } from './insideNorthKit.ts';

const NAME = 'Cabana Bar & Casino';
const RED = 0xb8302a;
const LOOK: TableLook = { felt: 0x1f7a6a, rail: 0x7a4a2a, wood: 0xe8dcc4, trim: 0xc9a24a, seat: RED, dealerShirt: 0xf6f2e8, dealerVest: RED };

/** A box of the tent's own directions, solid: p0..p1 along, q0..q1 across, `h` high. */
function solid(b: WorldBuilder, p0: number, p1: number, q0: number, q1: number, h: number, shut = true): void {
  for (const [x0, x1, z0, z1] of footprintBoxes({ o: [at(p0, q0), at(p1, q0), at(p1, q1), at(p0, q1)], h: [] })) b.collider(x0, x1, z0, z1, 0, h, shut);
}

const machines = (): SlotPlacement[] => MACHINES.qs.map((q, i) => {
  const [x, z] = at(MACHINES.p, q);
  return { x, z, rot: Math.atan2(ALONG[0], ALONG[1]), theme: [2, 5, 0, 7][i], style: i === 1 ? 'wheel' : 'video', accent: i % 2 ? 0xf0a83a : 0xe8503a, played: i === 2 };
});

function games(b: WorldBuilder): void {
  const spot = (p: number, q: number) => new THREE.Vector3(at(p, q)[0], 0, at(p, q)[1]);
  solid(b, BAR.p - BAR.w / 2, BAR.p + BAR.w / 2, BAR.q - BAR.d / 2, BAR.q + BAR.d / 2, 1.1);
  b.shopSpots.push({ kind: 'store', catalog: 'cb-bar', position: spot(BAR.p, BAR.q - BAR.d / 2 - 1.1), radius: 2.6, label: 'Cabana Bar • Wynn', hint: 'Frozen drinks between two swims' });
  b.shopSpots.push({ kind: 'store', catalog: 'cb-bar', position: spot(BAR.p, BAR.q + BAR.d / 2 + 1.1), radius: 2.6, label: 'Cabana Bar • Wynn', hint: 'Frozen drinks between two swims' });
  solid(b, BLACKJACK.p - 1.3, BLACKJACK.p + 1.3, BLACKJACK.q - 0.75, BLACKJACK.q + 0.75, 1);
  b.gamblingSpots.push({ id: 'cabana-blackjack', casinoName: NAME, gameType: 'blackjack', position: spot(BLACKJACK.p, BLACKJACK.q), label: 'Cabana Blackjack (wet paws welcome)' });
  solid(b, ROULETTE.p - 1.9, ROULETTE.p + 1.9, ROULETTE.q - 0.85, ROULETTE.q + 0.85, 1);
  b.gamblingSpots.push({ id: 'cabana-roulette', casinoName: NAME, gameType: 'roulette', position: spot(ROULETTE.p, ROULETTE.q), label: 'Cabana Roulette' });
  const qs = MACHINES.qs;
  solid(b, MACHINES.p - 0.56, MACHINES.p + 0.45, qs[0] - 0.6, qs[qs.length - 1] + 0.6, 2.2);
  slotBankSpots(b.gamblingSpots, NAME, 'Cabana Slots (the screens are turned out of the sun)', 'cabana-slots', machines());
  const [sx, sz] = at(...SOFA);
  solid(b, SOFA[0] - 0.45, SOFA[0] + 0.45, SOFA[1] - 1, SOFA[1] + 1, 0.45, false);
  for (const u of [-0.5, 0.5]) b.seat({ kind: 'chair', x: sx - ALONG[1] * u, y: 0, z: sz + ALONG[0] * u, h: 0.47, yaw: Math.atan2(-ALONG[0], -ALONG[1]), furniture: true, reach: 1.5 });
  b.zone('Cabana Bar • Wynn pools', MIDDLE[0] - 13, MIDDLE[0] + 13, MIDDLE[1] - 7, MIDDLE[1] + 7);
  b.crowd.tourists.push({ pts: [at(-9, -5.6), at(9.4, -5.7)], prop: 'yard-drink' });
}

function dressing(b: WorldBuilder): void {
  // open on every side: drawn from some way round it, not only through a door
  lazyInterior(b, 'interior:cabana-look', gateOf(MIDDLE[0] - 26, MIDDLE[0] + 26, MIDDLE[1] - 26, MIDDLE[1] + 26, 9, [{ side: 'north', at: MIDDLE[0], width: 50 }, { side: 'south', at: MIDDLE[0], width: 50 }]), (group) => {
    const k = new Kit();
    const ppl: PeopleLists = { seated: [], standing: [] };
    const mine: PeopleLists = { seated: [], standing: [] };
    k.at(MIDDLE[0], 0, MIDDLE[1], TURN, () => {
      islandBar(k, BAR.p, BAR.q, BAR.w, BAR.d, { top: 0xf0e6d2, front: 0xd8803a, trim: 0xe8dcc4, stool: RED, glow: 0xffd8a0, bartender: [0xf6f2e8, RED] }, mine, 71);
      // white boards on the bar's front, a brass rail at its foot
      for (const s of [-1, 1]) {
        const z = BAR.q + s * (BAR.d / 2 + 0.02);
        for (let i = 0; i < 9; i++) k.box(vcMat(0.6), 0xf6f0e2, BAR.p - BAR.w / 2 + 0.42 + i * 0.845, 0.55, z, 0.42, 0.9, 0.03);
        k.cyl(vcMat(0.3, 0.8), 0xc9a24a, BAR.p, 0.16, z + s * 0.16, 0.025, 0.025, BAR.w, 6, 0, 0, Math.PI / 2);
      }
      // lanterns under the roof, over the bar and over each table
      for (const [p, q, y] of [[-2.4, BAR.q, 3.2], [2.4, BAR.q, 3.2], [BLACKJACK.p, BLACKJACK.q, 2.75], [ROULETTE.p, ROULETTE.q, 2.75]] as const) {
        k.cyl(vcMat(0.4, 0.6), 0xc9a24a, p, y + 0.45, q, 0.015, 0.015, 0.7, 5);
        k.cyl(glowMat(), 0xffdca0, p, y, q, 0.2, 0.26, 0.42, 8);
        for (const e of [-0.23, 0.23]) k.cyl(vcMat(0.4, 0.6), 0xc9a24a, p, y + e, q, 0.29, 0.29, 0.04, 8);
      }
      // a white board with stripes behind the machines, so nobody looks at their backs from the garden
      const [q0, q1] = [MACHINES.qs[0] - 0.6, MACHINES.qs[MACHINES.qs.length - 1] + 0.6];
      k.box(vcMat(0.7), 0xf6f0e2, MACHINES.p - 0.5, 1.12, (q0 + q1) / 2, 0.08, 2.24, q1 - q0);
      for (let i = 0; i < 6; i++) k.box(vcMat(0.7), 0xd8803a, MACHINES.p - 0.55, 1.12, q0 + (i + 0.5) * ((q1 - q0) / 6), 0.03, 2.1, (q1 - q0) / 12);
      k.box(vcMat(0.7), RED, MACHINES.p - 0.5, 2.27, (q0 + q1) / 2, 0.14, 0.07, q1 - q0 + 0.1);
      // the sofa at the east end, striped, and a low table before it
      const [p, q] = SOFA;
      k.box(vcMat(0.85), 0xf4efe2, p + 0.02, 0.3, q, 0.84, 0.34, 2);
      for (let i = 0; i < 6; i++) k.box(vcMat(0.85), i % 2 ? 0xf4efe2 : 0x4a9ac8, p + 0.36, 0.66, q - 0.83 + i * 0.332, 0.18, 0.62, 0.33);
      k.cyl(vcMat(0.4), 0xe8dcc4, p - 1.15, 0.24, q, 0.3, 0.34, 0.46, 14);
      k.cyl(glowMat(), 0xe8703a, p - 1.1, 0.54, q + 0.1, 0.04, 0.03, 0.14, 7);
    });
    // (the bar's people are told in its own directions)
    for (const kind of ['seated', 'standing'] as const) for (const g of mine[kind]) {
      const [x, z] = at(g.x, g.z);
      ppl[kind].push({ ...g, x, z, rot: g.rot + TURN });
    }
    const wheels: Array<{ x: number; y: number; z: number }> = [];
    blackjack(k, ...at(BLACKJACK.p, BLACKJACK.q), TURN + BLACKJACK.turn, LOOK, ppl, 17, R.limit15);
    wheels.push(roulette(k, ...at(ROULETTE.p, ROULETTE.q), TURN + ROULETTE.turn, LOOK, ppl, 29, R.limit25));
    const list = machines();
    buildSlots(group, list, RED);
    for (const s of list) if (s.played) ppl.seated.push({ x: s.x + Math.sin(s.rot) * 0.86, z: s.z + Math.cos(s.rot) * 0.86, rot: s.rot + Math.PI, shirt: 0x5ab0c8 });
    k.flush(group);
    buildPeople(group, 'sit', ppl.seated);
    buildPeople(group, 'stand', ppl.standing);
    return [rouletteWheels(group, wheels)];
  });
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, CABANA, [games, dressing, kickTo(...at(0, -9))], { vertices: 42000, geometryMB: 3.5, canvasMB: 4 });
}
