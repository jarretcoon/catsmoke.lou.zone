/**
 * How many milliseconds of a frame the city may be built in. A share of what the rest of the game works in one always (a slow machine draws few frames, and a fixed few
 * milliseconds in each would leave a resort missing for minutes), and more when the frame has time to spare: a screen that shows 30 pictures a second leaves the game idle for
 * half of each.
 *
 * The time to spare is the beat of the screen less what the rest of the game needs. The beat is what the quicker frames of the last while took, never more than BEAT_MOST_MS.
 * Nothing here follows the last frame's own time: it did, and one long frame earned a bigger budget, which made the next one long as well. A game that needs 12 ms on a screen
 * with 60 pictures a second stayed at 30 for as long as there was something to build.
 */
export interface Pace {
  /** Building gets this share of the rest of the game's time in any case, and the least milliseconds. */
  share: number;
  leastMs: number;
}

const KEEP = 40;
const BEAT_MOST_MS = 34;
/** Left for the browser itself. */
const BROWSER_MS = 2;
/** The part of the time to spare that is used: the rest takes up a step that runs over. */
const USED = 0.65;
const MOST_MS = 100;

export class BuildPace {
  private readonly took: number[] = [];
  private others = 0;

  /** Once a frame: how long the last one took from its start to this one's, the milliseconds the game worked in it, and how many of those were building. */
  budget(frameMs: number, workMs: number, buildMs: number, pace: Pace): number {
    if (!(frameMs > 0)) return pace.leastMs; // (the PR check's clock stands still)
    this.took.push(frameMs);
    if (this.took.length > KEEP) this.took.shift();
    const rest = Math.max(0, workMs - buildMs);
    this.others = Math.max(rest, this.others * 0.9 + rest * 0.1); // up at once, down slowly
    const sure = Math.max(pace.leastMs, this.others * pace.share);
    if (this.took.length < KEEP / 4) return Math.min(MOST_MS, sure);
    const beat = Math.min(BEAT_MOST_MS, [...this.took].sort((a, b) => a - b)[Math.floor(this.took.length / 4)]);
    return Math.min(MOST_MS, Math.max(sure, (beat - this.others - BROWSER_MS) * USED));
  }
}
