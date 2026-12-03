/**
 * The end-game: what there is to do after every hustle goal is done. Pure data and rules, no DOM (legendUi.ts is the
 * screen; goals.ts runs the check).
 *
 *  - Endless Legend goals: ten families (smoke, tips, steals, rides…), each a ladder with no top rung. The first
 *    rung of a family asks for a little, every rung after asks for more and pays more. Progress counts from the moment
 *    the hustle goals were finished, so there is always something new in front of him, never a pile of free rewards.
 *  - Degen Points are a sink as well as a score: the rank is what he has earned in total, and what he can spend is
 *    earned − spent. Five Legend perks are worth buying (each one is wired into the game where it says it is).
 *  - A new run starts the Strip over (cash, smokes, swag, goals) but keeps his perks and adds to his legacy, which
 *    raises what goals and Legend goals pay.
 */
import type { GameState } from './state';

/** In `goalsDone` once every hustle goal is finished and the Legend goals are running. */
export const LEGEND_ID = 'strip-legend';

/** What finishing the last hustle goal pays on top of its own reward. */
export const LEGEND_BONUS = { cash: 500, points: 1000 };

/** Goal payouts grow by a quarter for every run he has finished before (up to eight). */
export const legacyMult = (s: GameState): number => 1 + 0.25 * Math.min(8, s.legacy);

interface Family {
  id: string;
  icon: string;
  title: (n: number) => string;
  value: (s: GameState) => number;
  /** The first rung's target. */
  base: number;
  /** Per-rung payout, times (rung + 1). */
  cash: number;
  points: number;
}

const n = (v: number) => v.toLocaleString();

const FAMILIES: Family[] = [
  { id: 'smokes', icon: '🚬', title: (t) => `Smoke ${n(t)} cigarettes`, value: (s) => s.stats.cigsSmoked, base: 10, cash: 20, points: 150 },
  { id: 'tips', icon: '💵', title: (t) => `Hustle $${n(t)} in tips`, value: (s) => s.stats.tipsEarned, base: 100, cash: 40, points: 200 },
  { id: 'steals', icon: '🫳', title: (t) => `Steal smokes ${n(t)} times`, value: (s) => s.stats.steals + s.stats.casinoSteals, base: 8, cash: 30, points: 150 },
  { id: 'rides', icon: '🚌', title: (t) => `Take ${n(t)} rides (Deuce, High Roller, gondola)`, value: (s) => s.stats.deuceRides + s.stats.highRollerRides + s.stats.gondolaRides, base: 3, cash: 30, points: 200 },
  { id: 'sits', icon: '🪑', title: (t) => `Sit down ${n(t)} times`, value: (s) => s.stats.seatsTaken, base: 5, cash: 15, points: 100 },
  { id: 'burgers', icon: '🍔', title: (t) => `Finish ${n(t)} burgers`, value: (s) => s.stats.burgersEaten, base: 3, cash: 25, points: 150 },
  { id: 'clouds', icon: '☁️', title: (t) => `Get ${n(t)} cheers for your vape clouds`, value: (s) => s.stats.cloudsCheered, base: 5, cash: 30, points: 200 },
  { id: 'casino', icon: '🎰', title: (t) => `Win $${n(t)} at the tables and slots`, value: (s) => s.stats.casinoWon, base: 500, cash: 50, points: 250 },
  { id: 'escapes', icon: '🚨', title: (t) => `Shake off the law ${n(t)} times`, value: (s) => s.stats.escapes + s.stats.wantedEscapes, base: 3, cash: 40, points: 250 },
  { id: 'smash', icon: '💥', title: (t) => `Knock over or smash ${n(t)} things`, value: (s) => s.stats.knockdowns + s.stats.propsSmashed, base: 10, cash: 20, points: 150 },
];

/** How much a rung asks for: doubling, a little steeper each time, rounded to two figures. Never ends. */
export function tierTarget(base: number, tier: number): number {
  const raw = base * 2 ** tier * (1 + 0.25 * tier);
  const step = 10 ** Math.max(0, Math.floor(Math.log10(raw)) - 1);
  return Math.max(base, Math.round(raw / step) * step);
}

export interface LegendGoal {
  family: string;
  icon: string;
  title: string;
  tier: number;
  target: number;
  have: number;
  cash: number;
  points: number;
  done: boolean;
}

/** The rung he is on in every family. */
export function legendGoals(s: GameState): LegendGoal[] {
  return FAMILIES.map((f) => {
    const tier = s.legend[f.id] ?? 0;
    const target = tierTarget(f.base, tier);
    const raw = Math.max(0, f.value(s) - (s.legendBase[f.id] ?? 0));
    return {
      family: f.id,
      icon: f.icon,
      title: f.title(target),
      tier,
      target,
      have: Math.min(raw, target),
      cash: Math.round(f.cash * (tier + 1) * legacyMult(s)),
      points: f.points * (tier + 1),
      done: raw >= target,
    };
  });
}

/** The one to put in the HUD tracker: the rung he is closest to finishing. */
export function nextLegendGoal(s: GameState): LegendGoal {
  const all = legendGoals(s);
  return all.reduce((best, g) => (g.have / g.target > best.have / best.target ? g : best), all[0]);
}

export const legendUnlocked = (s: GameState): boolean => s.goalsDone.includes(LEGEND_ID);

/** The hustle goals are done: start counting every family from here, and pay the bonus. */
export function unlockLegend(s: GameState): { cash: number; points: number } {
  s.goalsDone.push(LEGEND_ID);
  s.legend = {};
  s.legendBase = {};
  for (const f of FAMILIES) s.legendBase[f.id] = f.value(s);
  const cash = Math.round(LEGEND_BONUS.cash * legacyMult(s));
  s.cash += cash;
  s.stats.degenPoints += LEGEND_BONUS.points;
  return { cash, points: LEGEND_BONUS.points };
}

/** Pay out every rung that has been reached (a family can finish more than one at once). Returns what finished. */
export function claimLegend(s: GameState): LegendGoal[] {
  const out: LegendGoal[] = [];
  for (let guard = 0; guard < 200; guard++) {
    const hit = legendGoals(s).filter((g) => g.done);
    if (!hit.length) break;
    for (const g of hit) {
      s.legend[g.family] = g.tier + 1;
      s.cash += g.cash;
      s.stats.degenPoints += g.points;
      out.push(g);
    }
  }
  return out;
}

// ---------------------------------------------------------------- Degen Points sink: perks
export interface Perk {
  id: string;
  icon: string;
  name: string;
  desc: string;
  cost: number;
}

export const PERKS: Perk[] = [
  { id: 'silver-tongue', icon: '🪙', name: 'Silver Tongue', desc: 'Tourists tip 25% more.', cost: 1000 },
  { id: 'iron-lungs', icon: '🫁', name: 'Iron Lungs', desc: 'Cigarettes burn 30% slower.', cost: 1500 },
  { id: 'zoomies', icon: '⚡', name: 'Zoomies', desc: 'Walk and sprint 10% faster.', cost: 2500 },
  { id: 'cloud-whale', icon: '☁️', name: 'Cloud Whale', desc: 'Every vape rip is 25% bigger.', cost: 3500 },
  { id: 'good-lawyer', icon: '⚖️', name: 'Good Lawyer', desc: 'Fines, bail and confiscated smokes are halved.', cost: 5000 },
];

export const hasPerk = (s: GameState, id: string): boolean => s.perks.includes(id);

/** Degen Points he can spend: earned in total, minus what he already spent. */
export const dpBalance = (s: GameState): number => Math.max(0, Math.floor(s.stats.degenPoints) - s.stats.degenSpent);

export function buyPerk(s: GameState, id: string): { ok: boolean; msg: string } {
  const p = PERKS.find((x) => x.id === id);
  if (!p) return { ok: false, msg: 'No such perk.' };
  if (hasPerk(s, id)) return { ok: false, msg: `${p.name} is already yours.` };
  const have = dpBalance(s);
  if (have < p.cost) return { ok: false, msg: `${p.name} costs ${n(p.cost)} Degen Points. You have ${n(have)}. Go cause some trouble.` };
  s.stats.degenSpent += p.cost;
  s.perks.push(id);
  return { ok: true, msg: `${p.icon} ${p.name}: ${p.desc}` };
}
