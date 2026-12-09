// Rank B named places: the buildings of the real Boulevard that a generic look cannot stand in for. Pure data (which OSM name is which place, and the look
// it overrides the archetype with); the geometry each place adds is src/world/namedGeometry.ts. Every place here has reference photos in
// catsmoke-notes\mandalay-12-08\look\references (the folder is named in each comment) and stands where OpenStreetMap puts it.
//
// A hallmark does not replace the generator's building: the walls, roof and rooftop gear still come from `addBuilding`, with `look` laid over the archetype.
// What a hallmark adds is the part that makes it that place: a wall sign, a pole sign, a gable and a steeple.
import type { Area, Look } from './buildingGen.ts';

export type HallmarkId = 'pinball' | 'harley' | 'chapel' | 'diamond';

export interface Hallmark {
  id: HallmarkId;
  look: Partial<Look>;
}

/** The place an OSM area is, by name (the way's own tags: nothing is looked up by id, so a re-fetch of the data cannot lose a place). */
export function hallmarkOf(a: Area): Hallmark | null {
  const name = (a.tags.name ?? '').toLowerCase();
  if (a.k !== 'building' && a.k !== 'part') return null;
  // references\S12\pinball-hall-of-fame: a 14 m white slab of a front with PINBALL in red letters 28 m wide over a dark olive ground floor
  if (name === 'pinball hall of fame') return { id: 'pinball', look: { name: 'pinball-hall-of-fame', facade: 'panel', height: 14, heightFrom: 'estimate', wall: 0xe9e6dd, roof: 0xd9d7d0, lit: 0.05, gear: 2, plain: true } };
  // references\S12\las-vegas-harley-davidson: a pale grey-blue two-storey panel building, the Welcome-sign-shaped wall sign and the shield, gold letters in the yard
  if (name === 'las vegas harley-davidson') return { id: 'harley', look: { name: 'harley-davidson-dealer', facade: 'panel', height: 9.5, heightFrom: 'estimate', wall: 0xaeb8bc, roof: 0xcfd0cc, lit: 0.35, gear: 3 } };
  // references\S12\little-church-of-the-west-wedding-chapel: 1942, dark-stained board-and-batten, a steep gable and a shingled steeple, a log-post sign
  // the closed Diamond Inn Motel (look check 12-09, photos at abandonedonline.net and diamondinnlv.com): pink stucco, a teal fascia, an open upper walkway with a white rail and a stair, a carport, the pole sign, a chain-link fence round the lot
  if (name === 'diamond inn motel' || name === 'diamond inn') return { id: 'diamond', look: { name: 'diamond-inn-motel', facade: 'stucco', height: 6.8, heightFrom: 'estimate', wall: 0xd98f8a, roof: 0xb4aea2, lit: 0, gear: 2, boarded: true } };
  if (name === 'little church of the west wedding chapel' || name === 'little church of the west') {
    return { id: 'chapel', look: { name: 'little-church-of-the-west', facade: 'board', height: 3.0, heightFrom: 'estimate', wall: 0x7a5233, roof: 0x6d5a47, lit: 0, gear: 0, gable: true } };
  }
  return null;
}

/** A picture hung on a wall or a pole: drawn by buildingKit's sign painter from `art`, so the data stays free of canvases. */
export interface Sign {
  art: string;
  /** Centre, local metres; `y` is the bottom edge. */
  x: number;
  y: number;
  z: number;
  /** Unit horizontal normal: the side the picture reads from. */
  nx: number;
  nz: number;
  w: number;
  h: number;
  /** 2 draws the picture on both faces (a pole sign), 1 on the front only (a wall sign). */
  sides: 1 | 2;
  /** Night brightness of the picture (0 = unlit, 1+ = lit like a shop sign). */
  glow: number;
}
