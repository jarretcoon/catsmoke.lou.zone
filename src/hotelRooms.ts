// The hotel rooms Lou can rent, each where it would really be: a box high up in the real tower, its window through the real wall, so what he sees from it is the Strip
// itself. A room is an inside like the casinos' (openings.ts takes its space out of the tower while it is loaded), but nobody walks in from the street: the front desk
// sends him up (stay.ts), and only then is it built. The furniture is world/hotelRoom.ts.
//
// Pure data and rules (node reads it in checks/unit/hotelrooms.test.mjs).

import type { Space } from './gameplay/carve.ts';
import type { Inside } from './gameplay/openings.ts';
import { HOMES } from './homes.ts';
import { makeTurn, type Quarter, type Turn } from './turn.ts';

export interface RoomLook {
  /** The wall behind the bed, the others, the carpet and its pattern, the bed's runner and cushions, wood, metal. */
  accent: number;
  wall: number;
  carpet: string;
  weave: string;
  runner: number;
  wood: number;
  metal: number;
}
export interface HotelRoom {
  id: string;
  hotel: string;
  /** What the front desk calls it. */
  name: string;
  say: string;
  /** Dollars a night, resort fee and all. */
  price: number;
  /** The catalog of the desk in its lobby (walkinFixtures.ts `deskCatalog`), or where a check-in machine stands: x, z, and the way it looks. */
  desk?: string;
  kiosk?: readonly [x: number, z: number, yaw: number];
  /** Where he comes out when he goes down: before the hotel's door, and which way he looks. */
  out: readonly [x: number, z: number, yaw: number];
  /** The middle of its window, world metres; which way it looks (0 south, 1 east, 2 north, 3 west); its floor over the street. */
  at: readonly [x: number, z: number];
  looks: Quarter;
  floor: number;
  /** Across the window, and from the window to the door. */
  w: number;
  d: number;
  /** A terrace this deep outside the window. */
  terrace?: number;
  look: RoomLook;
}
export const ROOM_H = 2.8;

export const HOTEL_ROOMS: readonly HotelRoom[] = [
  {
    id: 'room-linq', hotel: 'The LINQ', name: 'High Roller View King', say: 'The big wheel fills the window.', price: 79, desk: 'desk-linq-hotel', out: [50.4, -289.7, -Math.PI / 2],
    at: [216.6, -424], looks: 1, floor: 42, w: 5, d: 9, look: { accent: 0x1f5a68, wall: 0xe9e6df, carpet: '#4a4f58', weave: '#2fb6c4', runner: 0xf08a2c, wood: 0x8a6a4a, metal: 0xb8bec4 },
  },
  {
    id: 'room-flamingo', hotel: 'Flamingo', name: 'Fab Strip View King', say: 'Pink, and proud of it, right across from Caesars.', price: 95, kiosk: [9.75, -98.75, Math.PI], out: [6.4, -102, -Math.PI / 2],
    at: [47.6, -166], looks: 3, floor: 55, w: 5, d: 9, look: { accent: 0xe0578f, wall: 0xf5ecec, carpet: '#5a4a52', weave: '#ff8fc0', runner: 0xff5fa8, wood: 0xf0eae2, metal: 0xd9b36a },
  },
  {
    id: 'room-paris', hotel: 'Paris Las Vegas', name: 'Eiffel Tower View King', say: 'The tower, the fountains and a sliver of a guitar.', price: 129, kiosk: [31.75, 286.5, Math.PI], out: [26, 284, -Math.PI / 2],
    at: [140.8, 216], looks: 3, floor: 76, w: 5.2, d: 9.6, look: { accent: 0x1d2f55, wall: 0xf0e8d8, carpet: '#2c3a5c', weave: '#c9a24a', runner: 0x9c2333, wood: 0x5a3622, metal: 0xc9a24a },
  },
  {
    id: 'room-mandalay', hotel: 'Mandalay Bay', name: 'Resort King, Airport Side', say: 'Planes land right past the glass all day.', price: 119, desk: 'desk-mandalay-bay', out: [-162.8, 2512.5, Math.PI / 2],
    at: [-181.4, 2500], looks: 1, floor: 95, w: 5.4, d: 9.4, look: { accent: 0x2f5a50, wall: 0xece4d4, carpet: '#5a5040', weave: '#a88c54', runner: 0x2f8a7a, wood: 0x6a4a30, metal: 0xb89a5a },
  },
  {
    id: 'room-bellagio', hotel: 'Bellagio', name: 'Fountain View King', say: 'The front row, from the 24th floor.', price: 289, desk: 'desk-bellagio', out: [-255.8, 323, Math.PI / 2],
    at: [-323, 229], looks: 1, floor: 80, w: 5.8, d: 10, look: { accent: 0x4a4470, wall: 0xf1ead9, carpet: '#6a5f50', weave: '#cbb27a', runner: 0x6a5fa0, wood: 0x4a3020, metal: 0xcaa65c },
  },
  {
    id: 'room-cosmo', hotel: 'The Cosmopolitan', name: 'Terrace Suite', say: 'A terrace of its own over the fountains. No jumping up on the rail.', price: 449, kiosk: [-67.75, 573, Math.PI], out: [-62.8, 570, Math.PI / 2],
    at: [-128, 500.2], looks: 2, floor: 118, w: 7.6, d: 11, terrace: 2.4, look: { accent: 0x2a2430, wall: 0xe6e2dc, carpet: '#3a3440', weave: '#8a5aa8', runner: 0x8a3aa0, wood: 0x2e2622, metal: 0xc2c6cc },
  },
];
/** Those and the homes he can buy (homes.ts). */
export const ALL_ROOMS: readonly HotelRoom[] = [...HOTEL_ROOMS, ...HOMES.filter((h) => !h.walkIn)];
export const roomOf = (id: string): HotelRoom | undefined => ALL_ROOMS.find((r) => r.id === id);
/** The rooms a front desk rents, by its catalog. */
export const roomsAt = (catalog: string): HotelRoom[] => HOTEL_ROOMS.filter((r) => r.desk === catalog || `kiosk-${r.id}` === catalog);

export const turnOf = (r: HotelRoom): Turn => makeTurn({ from: [0, 0], to: r.at, quarter: r.looks, y: r.floor });
/** A place in the room, world metres: `u` across (to the right of somebody who looks out), `into` from the window towards the door. */
export function inRoom(r: HotelRoom, u: number, into: number): [x: number, z: number] {
  return turnOf(r).at(-u, -into);
}

/** Its space: past the glass as far as the tower's wall can stand in front of it, and the terrace. */
export function spaceOf(r: HotelRoom): Space {
  const q = turnOf(r).rect({ minX: -r.w / 2 - 0.15, maxX: r.w / 2 + 0.15, minZ: -r.d - 0.15, maxZ: 0.5 + (r.terrace ?? 0) });
  return { x0: q.minX, x1: q.maxX, z0: q.minZ, z1: q.maxZ, y0: r.floor - 0.35, y1: r.floor + ROOM_H + 0.4 };
}
export const ROOM_ROWS: readonly (Inside & { turn: Turn; bounds: { minX: number; maxX: number; minZ: number; maxZ: number } })[] = ALL_ROOMS.map((r) => {
  const s = spaceOf(r);
  // (under the open sky, as far as the light and the view go: a wall of glass is what the room is for)
  return { id: r.id, rooms: [s], outdoors: true, turn: turnOf(r), bounds: { minX: s.x0, maxX: s.x1, minZ: s.z0, maxZ: s.z1 } };
});
/**
 * The check-in machines that stand by themselves. They are in the list of insides, with no room of their own, because some stand in a hotel's hall: its rooms are taken out of
 * whatever else is there (gameplay/openings.ts), and they took the machine along.
 */
export const KIOSK_ROWS: readonly (Inside & { of: HotelRoom; turn: Turn; bounds: { minX: number; maxX: number; minZ: number; maxZ: number } })[] = ALL_ROOMS.filter((r) => r.kiosk).map((r) => {
  const [x, z, yaw] = r.kiosk!, quarter = ((Math.round(yaw / (Math.PI / 2)) + 4) % 4) as 0 | 1 | 2 | 3;
  return { id: `checkin-${r.id}`, of: r, rooms: [], turn: makeTurn({ from: [0, 0], to: [x, z], quarter }), bounds: { minX: x - 0.6, maxX: x + 0.6, minZ: z - 0.6, maxZ: z + 0.6 } };
});
/** The room somebody at this place is in. */
export function roomHolding(x: number, y: number, z: number): HotelRoom | undefined {
  return ALL_ROOMS.find((r) => {
    const s = spaceOf(r);
    return x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && y > s.y0 && y < s.y1;
  });
}

/** A key: which room, and until when (ms since 1970). */
export interface RoomKey {
  id: string;
  until: number;
}
export const NIGHT = 24 * 3600e3;
/** Nights on top of what he has left of that room. */
export function addNights(keys: readonly RoomKey[], id: string, nights: number, now: number): RoomKey[] {
  const had = keys.find((k) => k.id === id && k.until > now);
  return [...keys.filter((k) => k.id !== id && k.until > now), { id, until: (had?.until ?? now) + nights * NIGHT }];
}
export const holds = (keys: readonly RoomKey[], id: string, now: number): boolean => keys.some((k) => k.id === id && k.until > now);
/** What a save has: only keys to rooms there are, and none for longer than a year. */
export function readKeys(v: unknown, now: number): RoomKey[] {
  if (!Array.isArray(v)) return [];
  const out: RoomKey[] = [];
  for (const k of v as Partial<RoomKey>[]) if (k && typeof k.id === 'string' && HOTEL_ROOMS.some((r) => r.id === k.id) && Number.isFinite(k.until) && k.until! > now && !out.some((o) => o.id === k.id)) out.push({ id: k.id, until: Math.min(k.until!, now + 365 * NIGHT) });
  return out;
}
