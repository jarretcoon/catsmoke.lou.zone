/**
 * What Lou's surroundings sound like, in one place: main.ts calls `soundscape.frame(...)` once a frame and this decides
 * the footsteps, take-off and landing, doors and the car door (steps.ts), the sound of the kind of place he is in (a
 * mall, a kitchen, the airport hall, the wind: places.ts), the water around him (water.ts), the music (music.ts) and the
 * chase (sirens, the helicopter: chase.ts), the crowd's cheers and coughs (crowd.ts) and the rideshare (chimes, the
 * hum of the cabin: rides.ts) and public transport (a bus's air brakes, the tram's bell: transit.ts).
 * The older one-shot effects live in audio.ts, the casino and street beds in ambience.ts, all on the shared engine in bus.ts.
 */
import { SoundFX } from '../audio';
import { bus } from './bus';
import { Captions } from './captions';
import { Chase } from './chase';
import { CrowdReact } from './crowd';
import { Music } from './music';
import { Places } from './places';
import { Rides } from './rides';
import { Steps } from './steps';
import { Transit } from './transit';
import { installUiSounds } from './ui';
import { eventBuffer, warmSounds } from './warm';
import { Water } from './water';
import type { WaterBox } from './water';

class Soundscape {
  readonly steps = new Steps();
  readonly places = new Places();
  readonly water = new Water();
  readonly music = new Music();
  readonly captions = new Captions();
  readonly chase = new Chase();
  readonly crowd = new CrowdReact();
  readonly rides = new Rides();
  readonly transit = new Transit();
  private zones: readonly WaterBox[] = [];
  private wasDriving = false;
  private quiet = 0;

  constructor() {
    installUiSounds();
    warmSounds();
  }

  /** The world's water zones (the live list: districts add to it as they build). */
  attachWorld(zones: readonly WaterBox[]): void {
    this.zones = zones;
  }

  /** Lou bounces out of the water: a plunge and a scatter of drops. */
  splash(): void {
    bus.play(eventBuffer('plunge', 0), { channel: 'sfx', gain: 0.55, rate: 0.95 + Math.random() * 0.1, cue: 'splash' });
  }

  /**
   * @param mode catMotion's mode: 'free' on foot, 'drive', 'ride', 'seat', 'rag', 'eat'
   * @param gaitPhase the walk cycle, 0..1 (catMotion.gaitPhase)
   * @param night 0 (day) to 1 (night)
   * @param fx the camera's forward direction on the ground (x, z): which way "left" and "right" are for the water
   */
  frame(dt: number, started: boolean, mode: string, grounded: boolean, vel: { x: number; y: number; z: number }, pos: { x: number; y: number; z: number }, zone: string, indoors: boolean, gaitPhase: number, night: number, fx: number, fz: number): void {
    this.music.feed(started, night, this.places); // before the early return: the music plays on in the menu
    if (dt <= 0 || !started || !bus.ctx) {
      this.chase.hold(); // the sirens do not play over a paused game
      this.rides.hold(); // nor the hum of a ride
      return; // the menu is open (dt 0), the title screen is up, or nothing has been touched yet
    }
    // A little quiet after the game begins, so the spawn teleport and the first frames make no door sound or thud.
    const live = this.quiet >= 1 && bus.audible;
    if (this.quiet < 1) this.quiet += dt;
    if (!live) {
      // muted, suspended or just starting: keep the trackers current without making any sound
      this.steps.frame(0, mode, true, 0, 0, 0, pos.x, pos.y, pos.z, zone, indoors, gaitPhase);
    } else {
      this.steps.frame(dt, mode, grounded, vel.x, vel.y, vel.z, pos.x, pos.y, pos.z, zone, indoors, gaitPhase);
      const driving = mode === 'drive';
      if (driving !== this.wasDriving) {
        this.wasDriving = driving;
        SoundFX.current?.playCarDoor(driving ? 0.12 : 0);
      }
    }
    this.places.frame(dt, zone, pos.y, indoors, this.steps.surface, night);
    bus.listen(pos.x, pos.y, pos.z, fx, fz);
    this.chase.frame(dt, pos.x, pos.y, pos.z, indoors);
    this.rides.frame(dt, mode);
    this.transit.frame(dt, pos.x, pos.z, fx, fz, indoors);
    this.water.frame(dt, this.zones, pos.x, pos.y, pos.z, indoors);
  }
}

export const soundscape = new Soundscape();
