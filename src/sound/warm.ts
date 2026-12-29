/**
 * Draws the game's short sounds ahead of time, a little at a time, once the first touch has made the audio engine:
 * every footstep, the jump and landing, the doors, the menu clicks and the one-offs of the places. Each takes 2 to
 * 20 ms to compute; drawn on first use that is a dropped frame mid-game, drawn here it lands while the title screen
 * and the intro are up. (The looping beds are drawn off the main thread altogether: loopWorker.ts.)
 */
import { bus } from './bus';
import { renderEvent } from './events';
import type { EventKind } from './events';
import { stepKey } from './steps';
import { renderCarDoor, renderDoor, renderJump, renderShopBell, renderStep, renderThud, renderUi, STEP_VARIANTS, UI_KINDS } from './voices';
import type { Surface } from './voices';

const SURFACES_BY_USE: Surface[] = ['sidewalk', 'asphalt', 'tile', 'carpet', 'grass', 'metal', 'gravel'];
const EVENTS: Array<[EventKind, number]> = [
  ['murmur', 4],
  ['splash', 4],
  ['plunge', 1],
  ['clink', 4],
  ['clatter', 4],
  ['chime', 1],
  ['ding', 1],
  ['bubble', 4],
  ['squeak', 4],
  ['starUp', 5],
  ['escaped', 1],
  ['cheer', 6],
  ['cough', 3],
  ['ride', 5],
  ['transit', 5],
  ['tuning', 3],
  ['newsman', 6],
];

/** Bells and a plunge have nothing above a few kHz: drawn at a lower rate they cost half as much to compute. */
const EVENT_RATE: Partial<Record<EventKind, number>> = { chime: 22050, ding: 22050, plunge: 32000, starUp: 22050, escaped: 22050, cheer: 22050, cough: 22050, ride: 22050, transit: 22050, tuning: 22050, newsman: 22050 };

/** The buffer for a one-off of a place (drawn on first use if warm-up has not got to it yet). */
export function eventBuffer(name: EventKind, variant: number): AudioBuffer | null {
  return bus.buffer(`ev:${name}:${variant}`, (sr) => renderEvent(name, variant, sr), EVENT_RATE[name]);
}

export function warmSounds(): void {
  const draw = (key: string, make: (sr: number) => Float32Array) => bus.idle(() => void bus.buffer(key, make));
  for (const s of SURFACES_BY_USE) for (let v = 0; v < STEP_VARIANTS; v++) draw(stepKey(s, v), (sr) => renderStep(s, v, sr));
  draw('jump', renderJump);
  draw('thud', renderThud);
  draw('door:in', (sr) => renderDoor('in', sr));
  draw('door:out', (sr) => renderDoor('out', sr));
  draw('shopBell', renderShopBell);
  draw('carDoor', renderCarDoor);
  for (const k of UI_KINDS) draw(`ui:${k}`, (sr) => renderUi(k, sr));
  for (const [name, n] of EVENTS) for (let v = 0; v < n; v++) bus.idle(() => void eventBuffer(name, v));
}
