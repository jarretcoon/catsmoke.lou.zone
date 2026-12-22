// The inside of the Strat on the true-size map: a casino made for it (stratInterior.ts) in the base behind the tower, the way in through the round glass
// entrance at the tower's foot, past the middle shaft, and the lift in that shaft up to Level 108 in the pod (stratDeck.ts), with the SkyJump and the Big Shot
// (src/gameplay/insides.ts says where). Loaded only near it.
import { viewer } from '../world/builder';
import { STRAT } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import { placeOld } from '../gameplay/placed.ts';
import { makeTurn } from '../gameplay/turn.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { mat } from '../world/props';
import { AXIS, HIGH, LIFT, liftCabin, liftRide, makeLift, makeRides, runLift, stratDeck, stratShell } from '../world/stratDeck';
import { buildStrat } from '../world/stratInterior';
import { doorway, hall, kickTo } from './insideNorthKit.ts';
import { TOWER } from './heroStratFacts.ts';

/** The deck's own numbers: from the tower's axis, on the deck's floor. */
const UP = makeTurn({ from: [0, 0], to: [TOWER.x, TOWER.z], y: HIGH });
/** Under this height (metres) he is downstairs: the deck is not drawn, and the place has the casino's name. */
const UPSTAIRS = 120;

export function register(all: DistrictRegistry<DistrictBuilder>): string[] {
  const stone = mat(0xc9d0d6, 0.15);
  const lift = makeLift();
  const rides = makeRides();
  const door = AXIS.z + LIFT.door;
  const lobby = (x0: number, x1: number, lift_: boolean): Parameters<typeof hall>[1] => ({
    name: 'The Strat Lobby • Under the tower', x0, x1, z0: -3.4, z1: 4.6, h: 6, open: lift_ ? ['west', 'east', 'north'] : ['west', 'east'], floor: stone, wall: 0x6a7884, ceiling: 0x24303c, columns: lift_ ? undefined : 7, lamp: 0xd6e8ff,
  });
  // The tool puts one piece in one place; the deck is a second one, 263 m over the first and in the same district, so it is built after it.
  const registry = Object.assign(Object.create(all) as DistrictRegistry<DistrictBuilder>, {
    has: (id: string) => all.has(id),
    add: (def: Parameters<DistrictRegistry<DistrictBuilder>['add']>[0]) => all.add({ ...def, build: function* (b) {
      yield* def.build(b);
      yield* placeOld(b, { name: 'strat-pod', turn: UP, parts: [(o) => stratShell(o, rides)] });
      const zones = b.zones.length;
      yield* placeOld(b, { name: 'strat-108', turn: UP, parts: [(o) => stratDeck(o, lift, rides), (o) => liftCabin(o, lift, 0, LIFT.door, { half: 2.3, h: 4.35, color: 0x33445c }, { text: 'TO THE CASINO', sub: 'LEVEL 1' }), (o) => liftRide(o, lift, 0, LIFT.door, false)] });
      const deck = b.scene.children.at(-1)!;
      const names = b.zones.map((z, i) => ({ z, up: i >= zones, minX: z.minX, maxX: z.maxX }));
      b.every(() => {
        const up = viewer.cam.y > UPSTAIRS || viewer.cat.y > UPSTAIRS;
        deck.visible = up;
        for (const n of names) {
          // (a zone has no height: the names of the floor he is not on lie nowhere)
          const here = viewer.cat.y > UPSTAIRS === n.up;
          n.z.minX = here ? n.minX : Infinity;
          n.z.maxX = here ? n.maxX : -Infinity;
        }
      });
    } }),
  });
  return insideDistrict(registry, STRAT, [
    buildStrat,
    (b) => hall(b, lobby(-49.5, -23.2, false)),
    (b) => hall(b, lobby(-23.2, -16.4, true)),
    (b) => hall(b, lobby(-16.4, -6.5, false)),
    (b) => liftCabin(b, lift, AXIS.x, door, { half: 3.4, h: 6, color: 0x6a7884 }, { text: 'LEVEL 108', sub: 'OBSERVATION DECK  •  SKYJUMP  •  BIG SHOT' }),
    (b) => runLift(b, lift),
    (b) => liftRide(b, lift, AXIS.x, door, true),
    (b) => hall(b, { name: 'The Strat Lobby • The doors', x0: -6.5, x1: 0, z0: -3, z1: 3, h: 4.7, open: ['west', 'east'], floor: stone, wall: 0x9fb2c0, ceiling: 0xdfe6ec, lamp: 0xd6e8ff }),
    (b) => doorway(b, { side: 'east', at: 0, mid: 0, width: 5.2, h: 4.2, trim: 0xb0202c, sign: { text: 'THE STRAT', sub: 'CASINO', w: 5.4, bg: '#10182c', fg: '#ffffff' } }),
    kickTo(6, 0),
  ], { vertices: 185000, geometryMB: 14, canvasMB: 40 });
}
