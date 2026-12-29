/**
 * The black name stones round the Sphere and what their arrows say. The arrows are worked out from where things stand (they were written by hand once, and
 * two of them sent people the long way round).
 */
import { DOORS, FRONT } from './inside/plan.ts';

const TAU = Math.PI * 2;
/** A bearing from the building's middle, radians from east toward south, and how far out (m); a door in the wall when no distance is given. */
export interface Goal {
  readonly name: string;
  readonly a: number;
  readonly r?: number;
}
const door = (sign: string): Goal => ({ name: sign, a: FRONT + (DOORS.find((d) => d.sign === sign)?.phi ?? 0) });
export const WEST = door('WEST ENTRY');
export const MAIN = door('MAIN ENTRY');
export const PLAZA = door('PLAZA ENTRY');
/** The box office stands inside the plaza entry. */
const TICKETS: Goal = { ...PLAZA, name: 'BOX OFFICE' };
/** The open lots east and south; the corner where the cars set people down. */
const PARKING: Goal = { name: 'PARKING', a: 0.35 * Math.PI, r: 150 };
const DROP_OFF: Goal = { name: 'DROP OFF', a: -0.05 * Math.PI, r: 150 };

export interface Totem {
  readonly a: number;
  readonly r: number;
  readonly goals: readonly Goal[];
}
export const TOTEMS: readonly Totem[] = [
  { a: 1.235 * Math.PI, r: 87, goals: [WEST, MAIN, PARKING] },
  { a: 1.6 * Math.PI, r: 87, goals: [PLAZA, TICKETS, MAIN] },
  { a: 1.9 * Math.PI, r: 87, goals: [PLAZA, TICKETS, PARKING] },
  { a: 0.16 * Math.PI, r: 87, goals: [PLAZA, DROP_OFF, PARKING] },
  { a: 0.42 * Math.PI, r: 87, goals: [PLAZA, WEST, PARKING] },
  { a: 0.8 * Math.PI, r: 87, goals: [WEST, MAIN, PARKING] },
];

/** What the stone's outer face shows a person who stands before it and looks at the Sphere: on the inner face left and right, ahead and back change places. */
export function arrowTo(t: { readonly a: number; readonly r: number }, g: Goal, back = false): '↑' | '↓' | '←' | '→' {
  const turn = ((((g.a - t.a) % TAU) + TAU * 1.5) % TAU) - Math.PI; // the shorter way round: plus is to the left hand
  const r = g.r ?? 74;
  // seen from the stone: how far in toward the middle the goal lies, and how far to the side
  const ahead = t.r - Math.cos(turn) * r;
  const side = Math.sin(turn) * r;
  // round the wall one goes along it, whatever lies behind it
  const straight = g.r === undefined ? Math.abs(turn) < 0.16 : Math.abs(side) < Math.abs(ahead) && ahead < 0;
  if (straight) return (ahead > 0) !== back ? '↑' : '↓';
  return turn > 0 !== back ? '←' : '→';
}
