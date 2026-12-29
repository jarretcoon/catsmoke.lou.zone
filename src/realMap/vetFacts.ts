// The Paradise Pet Hospital, 1060 East Flamingo Road, a mile and three quarters east of the Boulevard: where its rooms lie in the building, its door, and where Lou comes to
// (src/realMap/vet.ts). Pure numbers: the front (metro/places/petHospital.ts), the rooms (districts/petHospitalRoom.ts), the game and the tests all read them. The room's own numbers
// are metres from its middle: x east, z south (Flamingo Road).

export const VET_ID = 'inside-pet-hospital';
/** The building (way/615298643): its middle, half its front, half its depth, and the way the front looks, south and a hair west. */
export const HOUSE = { x: 2859.15, z: -23.55, half: 8.85, deep: 13.06, yaw: -0.0379 } as const;
/** The tower with the paw over the door stands this far out of the front; the door is in its face, `u` along the front. */
export const TOWER = { u0: -1.1, u1: 3.9, out: 0.55 } as const;
export const ENTRY = { u: 1.4, half: 1.05, h: 2.45 } as const;

/** The rooms' middle, in world metres. */
export const VET_AT = [2859.15, -23.4] as const;
export const HALL = { x0: -7.5, x1: 7.5, z0: -11.9, z1: 12, h: 4.2 } as const;
/** The ceiling behind the lobby. */
export const LID = 3;
/** The doors: the middle, half the width; `front` is the outer face of the building there. */
export const DOOR = { x: 0.88, half: ENTRY.half, front: 13.5, h: ENTRY.h } as const;

/** The wall behind the lobby and its two ways through: to the first exam room, and to the passage. */
export const LOBBY_WALL = { z0: 3, z1: 3.2, exam: [-2.5, -1.3], hall: [0.2, 1.8], h: 2.3 } as const;
/** The passage between the exam rooms, and the way into the second one. */
export const PASSAGE = { x0: 0, x1: 2, wall: 0.2, exam: [0.3, 1.5] } as const;
/** The wall before the big room at the back, open where the passage comes in. */
export const BACK_WALL = { z0: -2.8, z1: -2.6, h: 2.5 } as const;

/** A spot of the rooms in world metres. */
export const inVet = (x: number, z: number): readonly [number, number] => [VET_AT[0] + x, VET_AT[1] + z];
/** His bed at the back, where he comes to, looking at the passage. */
export const BED = { x: 4.3, z: -7.6, yaw: -0.6 } as const;
/** The front desk, where the bill lies: he stands before it. */
export const DESK = { x: -3.6, z: 7.7 } as const;
/** On the walk before the doors: where he is let out when there is no room to be shown, and where a game saved in there goes on. */
export const WALK = { x: 0.3, z: 16.2, yaw: 0 } as const;
