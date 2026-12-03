/**
 * The Strip Legend screen: the reward when the last hustle goal is done, and (any time after, [L] or the pause
 * menu) his run so far, the endless Legend goals, the Degen Points perk shop and "new run".
 * One modal <dialog>, so it works on a keyboard (Tab, Enter, Esc), touch (taps) and a pad (the pad's menu
 * navigation moves between its buttons, A presses, B closes) with nothing special.
 */
import type { SoundFX } from './audio';
import { rankFor } from './chaos';
import { GOALS } from './goals';
import { buyPerk, dpBalance, hasPerk, legacyMult, legendGoals, legendUnlocked, PERKS } from './legend';
import { MISSIONS } from './missions';
import type { GameState } from './state';

export interface LegendHooks {
  state(): GameState;
  save(): void;
  toast(msg: string, ms?: number): void;
  /** Cash and Degen Points on the HUD changed. */
  refresh(): void;
  /** Start the Strip over, keeping perks and legacy (main.ts). */
  newRun(): void;
  /** Nothing else is on screen or in the way, so a reward can pop up now. */
  canShow(): boolean;
}

const n = (v: number) => Math.round(v).toLocaleString();

export class LegendUi {
  private readonly dialog = document.getElementById('legend-dialog') as HTMLDialogElement;
  private reward: { cash: number; points: number } | null = null;
  /** A reward waiting for a quiet moment (he is in a casino, a car, the phone…). */
  private pending: { cash: number; points: number } | null = null;
  private confirming = false;
  private status = '';

  constructor(
    private readonly sfx: SoundFX,
    private readonly hooks: LegendHooks
  ) {
    this.dialog.addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('[data-act]');
      if (b) this.act(b.dataset.act!, b.dataset.id);
      else if (!('closedBy' in HTMLDialogElement.prototype) && e.target === this.dialog) this.dialog.close();
    });
    this.dialog.addEventListener('close', () => {
      this.confirming = false;
      this.reward = null;
    });
  }

  isOpen(): boolean {
    return this.dialog.open;
  }

  /** The last hustle goal just finished: show the reward as soon as nothing else is in the way. */
  celebrate(bonus: { cash: number; points: number }): void {
    this.pending = bonus;
  }

  /** Called every frame: opens a waiting reward once it is a good moment. */
  update(): void {
    if (this.pending && !this.dialog.open && this.hooks.canShow()) {
      const r = this.pending;
      this.pending = null;
      this.sfx.playJackpot();
      this.open(r);
    }
  }

  open(reward?: { cash: number; points: number }): void {
    this.reward = reward ?? null;
    this.confirming = false;
    this.status = '';
    this.render();
    if (!this.dialog.open) this.dialog.showModal();
    // Start at the top, on the title: a screen reader reads it out, Tab goes on to the first perk, and the dialog
    // doesn't scroll down to a button at the bottom.
    this.dialog.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
    this.dialog.scrollTop = 0;
  }

  toggle(): void {
    if (this.dialog.open) this.dialog.close();
    else this.open();
  }

  private act(act: string, id?: string): void {
    const s = this.hooks.state();
    if (act === 'close') {
      this.dialog.close();
      return;
    }
    if (act === 'buy' && id) {
      const res = buyPerk(s, id);
      this.status = res.msg;
      if (res.ok) {
        this.sfx.playCash();
        this.hooks.save();
        this.hooks.refresh();
        this.hooks.toast(res.msg, 3600);
      } else this.sfx.playBusted();
      this.confirming = false;
      this.render();
      // keep the keyboard / pad on the thing he just pressed
      this.dialog.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus();
      return;
    }
    if (act === 'new') {
      if (!this.confirming) {
        this.confirming = true;
        this.status = 'A new run puts cash, smokes, swag, goals and missions back to zero. Your perks stay, and every finished run adds 25% to what goals pay. Press New run again to go.';
        this.render();
        this.dialog.querySelector<HTMLElement>('[data-act="new"]')?.focus();
        return;
      }
      this.dialog.close();
      this.hooks.newRun();
    }
  }

  private render(): void {
    const s = this.hooks.state();
    const rank = rankFor(s.stats.degenPoints);
    const hustle = GOALS.filter((g) => s.goalsDone.includes(g.id)).length;
    const unlocked = legendUnlocked(s);
    const stat = (k: string, v: string) => `<div class="legend-stat"><span>${k}</span><strong>${v}</strong></div>`;
    const stats = [
      stat('Cash', `$${n(s.cash)}`),
      stat('Degen Points', `${n(s.stats.degenPoints)}`),
      stat('Rank', rank.name),
      stat('Hustle goals', `${hustle} / ${GOALS.length}`),
      stat('Missions', `${s.stats.missionsDone.length} / ${MISSIONS.length}`),
      stat('Spots seen', n(s.stats.zonesVisited.length)),
      stat('Smokes', n(s.stats.cigsSmoked)),
      stat('Tips hustled', `$${n(s.stats.tipsEarned)}`),
    ].join('');
    const goals = unlocked
      ? legendGoals(s)
          .map(
            (g) => `<li class="legend-goal">
            <span class="legend-goal-icon" aria-hidden="true">${g.icon}</span>
            <span class="legend-goal-text"><strong>${g.title}</strong><span>Rung ${g.tier + 1} · +$${n(g.cash)}, +${n(g.points)} Degen Points</span></span>
            <span class="legend-goal-bar" role="progressbar" aria-label="${g.title}" aria-valuemin="0" aria-valuemax="${g.target}" aria-valuenow="${g.have}"><i style="width:${Math.min(100, (100 * g.have) / g.target)}%"></i></span>
            <span class="legend-goal-count">${n(g.have)} / ${n(g.target)}</span>
          </li>`
          )
          .join('')
      : `<li class="legend-goal legend-goal--locked"><span class="legend-goal-text"><strong>Finish every hustle goal to start these</strong><span>${GOALS.length - hustle} to go. They never run out: every rung asks for more and pays more.</span></span></li>`;
    const have = dpBalance(s);
    const perks = PERKS.map((p, i) => {
      const owned = hasPerk(s, p.id);
      const afford = have >= p.cost;
      return `<button type="button" class="abc-card legend-perk${owned ? ' legend-perk--owned' : ''}${!owned && !afford ? ' legend-perk--far' : ''}"${i === 0 ? ' data-pad-first' : ''} data-act="buy" data-id="${p.id}" aria-label="${p.name}. ${p.desc} ${owned ? 'Owned.' : `${n(p.cost)} Degen Points.`}">
        <span class="legend-perk-icon" aria-hidden="true">${p.icon}</span><strong>${p.name}</strong><span>${p.desc}</span><em>${owned ? 'Owned' : `${n(p.cost)} DP`}</em></button>`;
    }).join('');
    const banner = this.reward
      ? `<p class="legend-banner">Every hustle goal done. <b>+$${n(this.reward.cash)}</b> and <b>+${n(this.reward.points)} Degen Points</b> on top. The Legend goals are running now, and they never run out.</p>`
      : '';
    this.dialog.innerHTML = `
      <div class="casino-header">
        <div>
          <h1 id="legend-title" tabindex="-1">${this.reward ? '🏆 Strip Legend' : 'Strip Legend'}</h1>
          <p class="casino-sub">Run ${s.legacy + 1}${s.legacy ? ` · goals pay +${Math.round((legacyMult(s) - 1) * 100)}%` : ''} · ${rank.name}${rank.next ? ` → ${n(rank.next)}` : ''}</p>
        </div>
        <div class="casino-bank-wrap">
          <span class="stat-label">Degen Points to spend</span>
          <strong class="casino-bank">${n(have)}</strong>
        </div>
      </div>
      ${banner}
      <h2 class="abc-subheading">Your run</h2>
      <div class="legend-stats">${stats}</div>
      <h2 class="abc-subheading">Legend goals</h2>
      <ul class="legend-goals">${goals}</ul>
      <h2 class="abc-subheading">Perks (spend Degen Points)</h2>
      <div class="abc-grid legend-perks">${perks}</div>
      <p class="casino-result" aria-live="polite">${this.status}</p>
      <div class="casino-footer legend-footer">
        <button type="button" class="action-btn action-btn--danger" data-act="new">${this.confirming ? 'Press again: start a new run' : 'New run…'}</button>
        <button type="button" class="action-btn action-btn--primary" data-act="close">Keep hustling <kbd>Esc</kbd></button>
      </div>`;
  }
}
