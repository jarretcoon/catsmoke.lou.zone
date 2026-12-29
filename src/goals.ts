import type { GameState } from './state';
import { swagFor } from './cosmetics';
import { NEON_SIGNS } from './neonTrail.ts';
import { STRAY_CATS } from './strayTrail.ts';
import { goalPossible, isRealMap } from './realMap/places.ts';
import { claimLegend, legacyMult, legendGoals, legendUnlocked, nextLegendGoal, unlockLegend, type LegendGoal } from './legend';

export interface GoalDef {
  id: string;
  title: string;
  hint: string;
  reward: number;
  done: (s: GameState) => boolean;
}

/** Ordered roughly as a progression so the HUD tracker always shows a sensible next step. */
export const GOALS: GoalDef[] = [
  { id: 'first-tip', title: 'First Hustle', hint: 'Get a cash tip from a tourist [B]', reward: 10, done: (s) => s.stats.tipsEarned > 0 },
  { id: 'chain', title: 'Chain Smoker', hint: 'Finish 5 cigarettes', reward: 15, done: (s) => s.stats.cigsSmoked >= 5 },
  { id: 'deuce', title: 'Upper Deck', hint: 'Ride The Deuce double-decker [G]', reward: 15, done: (s) => s.stats.deuceRides >= 1 },
  { id: 'five-finger', title: 'Five-Finger Discount', hint: 'Steal smokes 8 times [Q]', reward: 25, done: (s) => s.stats.steals >= 8 },
  { id: 'clouds', title: 'Cloud Chaser', hint: 'Get 3 tourists to cheer your vape clouds (the Neon Mod is at ABC Stores)', reward: 25, done: (s) => s.stats.cloudsCheered >= 3 },
  { id: 'photo', title: 'Say Cheese', hint: 'Pose for 3 tourist photos [B near cameras]', reward: 20, done: (s) => s.stats.photoOps >= 3 },
  { id: 'carton', title: 'Bulk Buyer', hint: 'Buy a full carton at ABC Stores', reward: 20, done: (s) => s.stats.cartonsBought >= 1 },
  { id: 'card-sharp', title: 'Card Sharp', hint: 'Win a hand of blackjack', reward: 30, done: (s) => s.stats.blackjackWins >= 1 },
  { id: 'shooter', title: 'Hot Shooter', hint: 'Win a craps bet', reward: 30, done: (s) => s.stats.crapsWins >= 1 },
  { id: 'escape', title: 'Ghost of the Casino Floor', hint: 'Shake off a security guard who is chasing you', reward: 40, done: (s) => s.stats.escapes >= 1 },
  { id: 'gondola', title: 'O Sole Meow', hint: 'Ride a Venetian gondola [G]', reward: 30, done: (s) => s.stats.gondolaRides >= 1 },
  { id: 'high-roller', title: 'Top of the Wheel', hint: 'Ride the High Roller at the end of the LINQ Promenade', reward: 40, done: (s) => s.stats.highRollerRides >= 1 },
  { id: 'drip', title: 'Dripped Out', hint: 'Reach 4 Swag at the Forum Shops boutique', reward: 50, done: (s) => swagFor(s.cosmetics.equipped) >= 4 },
  { id: 'sit', title: 'Take a Load Off', hint: 'Sit on 5 different benches, loungers or pool edges [G]', reward: 25, done: (s) => s.stats.seatsVisited.length >= 5 },
  { id: 'cab', title: 'Kitty Cab', hint: 'Steal a taxi [G] and get a fare there on time', reward: 40, done: (s) => s.stats.cabFares >= 1 },
  { id: 'delivery', title: 'Dinner Is Served', hint: 'Sign on to DoorCat on his phone [P] and bring somebody an order', reward: 40, done: (s) => s.stats.deliveries > s.stats.ordersEaten },
  { id: 'tourist', title: 'Seen It All', hint: 'Visit 12 different spots on the Strip', reward: 60, done: (s) => s.stats.zonesVisited.length >= 12 },
  { id: 'neon', title: 'Neon Trail', hint: `Read all ${NEON_SIGNS} old neon signs in the middle of the Boulevard, from the Strat to past Fremont Street [F]`, reward: 150, done: (s) => s.stats.signsFound.length >= NEON_SIGNS },
  { id: 'strays', title: 'Street Family', hint: `Say hello to all ${STRAY_CATS} street cats [F]. The first one sits by the Welcome sign, and each knows where the next one is`, reward: 200, done: (s) => s.stats.straysMet.length >= STRAY_CATS },
  { id: 'vip', title: 'Behind the Velvet Rope', hint: 'Get into the Cosmopolitan VIP lounge', reward: 100, done: (s) => s.vip },
  { id: 'bankroll', title: 'Whale', hint: 'Hold $2,000 cash at once', reward: 250, done: (s) => s.cash >= 2000 },
];

/** What the end-game tells the rest of the game (src/legend.ts). */
export interface GoalHooks {
  /** The last hustle goal is done: the Legend goals start (and the reward screen opens). */
  unlocked(bonus: { cash: number; points: number }): void;
  /** One or more Legend goal rungs were finished. */
  legend(done: LegendGoal[]): void;
}

export class GoalTracker {
  private readonly listEl = document.getElementById('goals-list') as HTMLOListElement;
  private readonly trackerEl = document.getElementById('goal-tracker') as HTMLElement;
  constructor(
    private readonly onComplete: (goal: GoalDef, cash: number) => void,
    private readonly hooks?: GoalHooks
  ) {}

  /** Returns true if any goal completed this call (caller saves). */
  check(state: GameState): boolean {
    let changed = false;
    for (const g of GOALS) {
      if (state.goalsDone.includes(g.id)) continue;
      if (g.done(state)) {
        state.goalsDone.push(g.id);
        const cash = Math.round(g.reward * legacyMult(state));
        state.cash += cash;
        changed = true;
        this.onComplete(g, cash);
      }
    }
    if (!legendUnlocked(state) && GOALS.every((g) => state.goalsDone.includes(g.id) || !goalPossible(g.id, location.search))) {
      const bonus = unlockLegend(state);
      changed = true;
      this.hooks?.unlocked(bonus);
    }
    if (legendUnlocked(state)) {
      const done = claimLegend(state);
      if (done.length) {
        changed = true;
        this.hooks?.legend(done);
      }
    }
    if (changed) this.render(state);
    return changed;
  }

  render(state: GameState): void {
    const left = GOALS.filter((g) => !state.goalsDone.includes(g.id));
    const next = left.find((g) => goalPossible(g.id, location.search));
    const legend = legendUnlocked(state);
    const lg = legend ? nextLegendGoal(state) : null;
    this.trackerEl.textContent = next
      ? `Next goal: ${next.title} — ${next.hint} (+$${next.reward})`
      : lg
        ? `Legend goal: ${lg.title} (+$${lg.cash}, +${lg.points.toLocaleString()} Degen Points) [L]`
        : left.length
          ? 'Every goal on this map is done.'
          : 'All hustle goals complete. You own this Strip.';
    const rows = GOALS.map((g) => {
      const li = document.createElement('li');
      const done = state.goalsDone.includes(g.id);
      li.className = done ? 'goal goal--done' : 'goal';
      const t = document.createElement('strong');
      t.textContent = `${done ? '✓ ' : ''}${g.title}`;
      const h = document.createElement('span');
      h.textContent = done || goalPossible(g.id, location.search) ? `${g.hint} • +$${g.reward}` : `${g.hint} • ${isRealMap(location.search) ? 'not on this map yet' : 'only on the real-size Strip'}`;
      li.append(t, h);
      return li;
    });
    if (legend) {
      for (const g of legendGoals(state)) {
        const li = document.createElement('li');
        li.className = 'goal goal--legend';
        const t = document.createElement('strong');
        t.textContent = `${g.icon} ${g.title}`;
        const h = document.createElement('span');
        h.textContent = `${g.have.toLocaleString()} / ${g.target.toLocaleString()} • +$${g.cash}, +${g.points.toLocaleString()} Degen Points`;
        li.append(t, h);
        rows.push(li);
      }
    }
    this.listEl.replaceChildren(...rows);
  }
}
