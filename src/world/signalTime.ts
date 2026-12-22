// The clock of the traffic lights on the roads made from the map: one rule for the lamps (roadKit.ts), the cars (streaming/trafficSim.ts) and whoever
// crosses on foot. Pure, so it runs without a page.

/**
 * What a lamp serves. 0: the street's whole green. Where lanes only turn left they have an arrow of their own, and the oncoming lanes stand meanwhile. The
 * arrows of the two directions do not go together, because in a wide junction their paths cross: one direction has its arrow at the start of the green (1)
 * and the oncoming lanes start after it (2); the other has it at the end (3) and the oncoming lanes stop before it (4).
 */
export type Stage = 0 | 1 | 2 | 3 | 4;
export const STAGES = 5;

/** Seconds: each of the two streets has half the cycle. */
export const SIGNAL_CYCLE_S = 90;
export const YELLOW_S = 3;
const HALF = SIGNAL_CYCLE_S / 2;
const ARROW = 11;
/** All red before the other street goes. */
const CLEAR = 3;
const END = HALF - YELLOW_S - CLEAR;
/** When in the street's half each stage has its green. */
const FROM = [0, 0, ARROW + YELLOW_S + 1, END - ARROW, 0];
const TO = [END, ARROW, END, END, END - ARROW - YELLOW_S - 1];

/** 'g' | 'y' | 'r' for a street (0 the one nearer to east-west, 1 the other: roadgen/signals.ts) at time t. */
export function signalState(phase: 0 | 1, t: number, stage: Stage = 0): 'g' | 'y' | 'r' {
  const c = (((t + phase * HALF) % SIGNAL_CYCLE_S) + SIGNAL_CYCLE_S) % SIGNAL_CYCLE_S;
  if (c < FROM[stage] || c >= TO[stage] + YELLOW_S) return 'r';
  return c < TO[stage] ? 'g' : 'y';
}
