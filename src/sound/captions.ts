/**
 * Captions for the sounds: a line of text, low on the screen, for each sound that really plays (a door, a horn, a crash,
 * a splash, a jackpot, the music changing, a show starting). It is for players who cannot hear the game, or play with the
 * sound down on a train. Off until the player turns it on in the menu (the Captions button); nothing is shown for a
 * sound that was not made (Sound Off, a hidden tab, before the first touch), because the cue is raised by the audio bus
 * itself only when it plays (bus.cue). The same cue is not repeated within a second and a half, and three lines at most.
 */
import { isCaptionsOn, onVolumeChange, setCaptionsOn } from '../audioPrefs';
import { bus } from './bus';

/** Every sound that has a caption, and what it says. */
export const CAPTIONS = {
  door: '[Door]',
  carDoor: '[Car door]',
  splash: '[Splash]',
  horn: '[Car horn]',
  truckHorn: '[Truck horn]',
  cartBeep: '[Beep beep]',
  backup: '[Reverse alarm]',
  driveSiren: '[Siren]',
  crash: '[Crash]',
  jackpot: '[Jackpot bells]',
  cash: '[Cash]',
  meow: '[Lou meows]',
  thunder: '[Thunder]',
  busted: '[Busted: the siren and the whistle]',
  siren: '[Sirens closing in]',
  helicopter: '[Helicopter overhead]',
  starsUp: '[Wanted level up: a rising alert]',
  escaped: '[You shook them: a relieved chime]',
  cheer: '[A tourist whoops]',
  applause: '[Tourists cheer and clap]',
  cough: '[A cough]',
  rideBooked: '[Ride booked: a soft blip]',
  rideArrived: '[Your ride is here: a chime]',
  rideDone: '[Ride over: a falling chime]',
  rideNope: '[No ride: a low double blip]',
  rideHum: '[The hum of the ride]',
  airBrake: '[Air brakes hiss]',
  tramBell: '[Tram bell]',
  busBell: '[Bus bell]',
  steal: '[A sneaky swipe]',
  puff: '[A puff of smoke]',
  rip: '[A big rip]',
  fountains: '[The fountains roar]',
  fireworks: '[Fireworks boom]',
  sphereShow: '[The Sphere show: wind and rumble]',
  'music:day': '[Soft lounge music]',
  'music:night': '[Night-time synth music]',
  'music:inside': '[Smoky jazz]',
  'music:radio': '[The car radio]',
} as const;

export type CueName = keyof typeof CAPTIONS;

/** How long a caption stays up, and how soon the same one may come again (milliseconds). */
const SHOW_FOR = 3200;
const SAME_CUE_GAP = 1500;
const MAX_LINES = 3;

export class Captions {
  private box: HTMLElement | null = null;
  private last = new Map<CueName, number>();

  constructor() {
    if (typeof document === 'undefined') return;
    bus.onCue((name) => this.show(name));
    const btn = document.getElementById('btn-captions');
    if (btn) {
      const paint = () => {
        btn.textContent = isCaptionsOn() ? 'Captions: On' : 'Captions: Off';
        btn.setAttribute('aria-pressed', String(isCaptionsOn()));
      };
      paint();
      btn.addEventListener('click', () => setCaptionsOn(!isCaptionsOn()));
      onVolumeChange(() => {
        paint();
        if (!isCaptionsOn()) this.box?.replaceChildren();
      });
    }
  }

  /** The lines on screen now (for the tests). */
  get lines(): string[] {
    return this.box ? [...this.box.children].map((c) => c.textContent ?? '') : [];
  }

  private show(name: CueName): void {
    if (!isCaptionsOn()) return;
    const text = CAPTIONS[name];
    const now = performance.now();
    if (now - (this.last.get(name) ?? -1e9) < SAME_CUE_GAP) return;
    this.last.set(name, now);
    const box = this.ensureBox();
    const line = document.createElement('div');
    line.textContent = text;
    line.style.cssText = 'background:rgba(10,10,14,0.78);color:#fff;font:600 clamp(0.85rem,2.4vw,1.05rem)/1.25 system-ui,sans-serif;padding:0.28rem 0.7rem;border-radius:0.5rem;text-align:center;text-shadow:0 1px 2px #000;max-width:90vw';
    box.append(line);
    while (box.childElementCount > MAX_LINES) box.firstElementChild?.remove();
    setTimeout(() => line.remove(), SHOW_FOR);
  }

  private ensureBox(): HTMLElement {
    if (this.box) return this.box;
    const box = document.createElement('div');
    box.id = 'sound-captions';
    box.setAttribute('role', 'log');
    box.setAttribute('aria-live', 'polite');
    box.style.cssText = 'position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 18%);transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:0.25rem;z-index:40;pointer-events:none';
    document.body.append(box);
    this.box = box;
    return box;
  }
}
