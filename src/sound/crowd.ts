/**
 * The crowd's answer to Lou: tourists who cheer at his vape cloud or his dancing (a whoop for one, a patter of claps
 * for two, applause for three or more) and the ones who cough at the smoke. main.ts says how many reacted (the numbers
 * npcs.ts already returns); this picks the sound. The reaction lands a beat after the trick, the way people take a
 * moment to look up. Effects slider, no sound with Sound Off.
 */
import { bus } from './bus';
import type { CueName } from './captions';
import { eventBuffer } from './warm';

/** Levels of cheering: 0 one whoop, 1 two whoops and some claps, 2 applause. Each has two takes (events.ts: variant = level * 2 + take). */
const CHEER_CUES: CueName[] = ['cheer', 'applause', 'applause'];
/** How loud each level plays (the sounds are peak-normalised, so a crowd needs more gain to feel bigger than one voice). */
const CHEER_GAIN = [0.4, 0.55, 0.85];
export const COUGH_TAKES = 3;

export class CrowdReact {
  /** `cheers` tourists cheered (and tipped) and `coughs` coughed, just now. */
  react(cheers: number, coughs = 0): void {
    if (cheers > 0) {
      const level = Math.min(2, cheers - 1);
      const take = Math.random() < 0.5 ? 0 : 1;
      bus.play(eventBuffer('cheer', level * 2 + take), { channel: 'sfx', gain: CHEER_GAIN[level], delay: 0.3 + Math.random() * 0.15, cue: CHEER_CUES[level] });
    }
    if (coughs > 0) bus.play(eventBuffer('cough', Math.floor(Math.random() * COUGH_TAKES)), { channel: 'sfx', gain: 0.4, delay: 0.5 + Math.random() * 0.2, cue: 'cough' });
  }
}
