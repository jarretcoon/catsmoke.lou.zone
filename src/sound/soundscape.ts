/**
 * What Lou's movement sounds like, in one place: main.ts calls `soundscape.frame(...)` once a frame and this decides
 * the footsteps, take-off and landing, doors and the car door. (The one-shot effects live in audio.ts, the place beds
 * in ambience.ts, both on the shared engine in bus.ts.)
 */
import { SoundFX } from '../audio';
import { bus } from './bus';
import { Steps } from './steps';
import { installUiSounds } from './ui';

class Soundscape {
  readonly steps = new Steps();
  private wasDriving = false;
  private quiet = 0;

  constructor() {
    installUiSounds();
  }

  /**
   * @param mode catMotion's mode: 'free' on foot, 'drive', 'ride', 'seat', 'rag', 'eat'
   * @param gaitPhase the walk cycle, 0..1 (catMotion.gaitPhase)
   */
  frame(dt: number, started: boolean, mode: string, grounded: boolean, vel: { x: number; y: number; z: number }, pos: { x: number; y: number; z: number }, zone: string, indoors: boolean, gaitPhase: number): void {
    if (dt <= 0 || !started || !bus.ctx) return; // the menu is open (dt 0), the title screen is up, or nothing has been touched yet
    // A little quiet after the game begins, so the spawn teleport and the first frames make no door sound or thud.
    if (this.quiet < 1) {
      this.quiet += dt;
      this.steps.frame(0, mode, true, 0, 0, 0, pos.x, pos.y, pos.z, zone, indoors, gaitPhase);
      return;
    }
    if (!bus.audible) {
      // muted or suspended: keep the trackers current without making any sound
      this.steps.frame(0, mode, true, 0, 0, 0, pos.x, pos.y, pos.z, zone, indoors, gaitPhase);
      return;
    }
    this.steps.frame(dt, mode, grounded, vel.x, vel.y, vel.z, pos.x, pos.y, pos.z, zone, indoors, gaitPhase);
    const driving = mode === 'drive';
    if (driving !== this.wasDriving) {
      this.wasDriving = driving;
      SoundFX.current?.playCarDoor(driving ? 0.12 : 0);
    }
  }
}

export const soundscape = new Soundscape();
