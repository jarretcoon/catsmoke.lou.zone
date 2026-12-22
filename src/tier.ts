import type { Quality, QualityChoice } from './quality';

/**
 * What a load decides before the world builds (loader step 3, notes: loader-design.md section 1). Pure: no three.js, no DOM, so a test can
 * run every input through it. Nothing here changes what the game does: `decideTier` is the choice `GraphicsQuality` always made (the
 * pin from the URL or the menu, else the level Auto settled on last time, else the platform default), moved out of its constructor so the
 * loader can ask it first; `programKeys` says what the first view's shaders will be, and only for a desktop.
 */

const isQuality = (s: string | null | undefined): s is Quality => s === 'low' || s === 'medium' || s === 'high' || s === 'ultra';

export interface TierInputs {
  /** `?quality=` of this page load: a level, `auto`, or null (absent or not a level). */
  url: QualityChoice | null;
  /** The pin saved from the menu, as stored (anything that is not a level counts as no pin). */
  pin: string | null;
  /** The level Auto settled on last time (inside its 7 days), or null. */
  memory: Quality | null;
  /** A touch screen is the main pointer. */
  coarse: boolean;
  /** A test browser (`navigator.webdriver`) without `?autoq`: it keeps the starting level, so postcards stay comparable. */
  automated: boolean;
}

export interface TierDecision {
  choice: QualityChoice;
  level: Quality;
}

/** The order of authority: a pin (URL, else the menu's) > what Auto settled on last time > the platform default (`high` on a desktop, `medium` on touch). A pin is never overridden. */
export function decideTier(i: TierInputs): TierDecision {
  const pin = i.url ?? i.pin;
  if (isQuality(pin)) return { choice: pin, level: pin };
  const start: Quality = i.coarse ? 'medium' : 'high';
  return { choice: 'auto', level: (!i.automated && i.memory) || start };
}

export type Device = 'desktop' | 'phone' | 'tablet';

/** The point lights besides the pool: the cigarette's ember (`emberLight` in main.ts), made after the build. Every lit shader is keyed on how many point lights there are. */
export const EMBER_LIGHT = [0xff8a3c, 0.4, 1.5, 2.0] as const;
export const EMBER_LIGHTS = 1;

/**
 * What the first view's shaders depend on that is decided before the build ends. The program of a lit material is keyed on the
 * shadow switch, the point-light count, the fog and environment (set before the early compile runs) and whether the scene is drawn into the
 * composer's float target; this record is the part that comes from the quality level.
 */
export interface ProgramKeys {
  /** The scene is drawn into the composer's target (Medium and up), not to the screen (Low). */
  offscreen: boolean;
  /** Point lights that exist when the first frame is drawn and not yet when the build ends: stand-ins for them while compiling early. */
  emberLights: number;
}

/**
 * The early compile of the first view (compiling while the rest of the setup goes on, not after it) is for a desktop: a phone or a tablet keeps
 * today's order exactly, and so does Low (no shadows: its programs differ and nothing here is tuned for it). `?earlycompile=0` turns it off
 * on a desktop (to compare the two orders in one build).
 */
export function programKeys(device: Device, search: string, tier: { shadows: boolean; msaa: number }): ProgramKeys | null {
  if (device !== 'desktop') return null;
  if (new URLSearchParams(search).get('earlycompile') === '0') return null;
  if (!tier.shadows) return null;
  return { offscreen: tier.msaa > 0, emberLights: EMBER_LIGHTS };
}

export interface OpeningPose {
  position: [number, number, number];
  target: [number, number, number];
}

/**
 * Where the camera is for the first frame, from what the page knows before the camera exists: Lou's saved (or spawn) position and yaw. It is
 * the boom of `placeBoom` in main.ts at its resting length and pitch with nothing in the way; the real camera may sit a little nearer where a
 * wall is behind him, which changes what is in the view by a few objects, not which programs it needs. Only used to pick what to compile early.
 */
export function openingPose(position: readonly number[], yaw: number, resumed: boolean): OpeningPose {
  const camYaw = resumed ? yaw + Math.PI : Math.PI;
  const pitch = 0.26;
  const dist = 4.2;
  const h = Math.cos(pitch) * dist;
  const target: [number, number, number] = [position[0], position[1] + 0.8, position[2]];
  return {
    position: [target[0] + Math.sin(camYaw) * h, Math.max(0.4, target[1] + Math.sin(pitch) * dist), target[2] + Math.cos(camYaw) * h],
    target,
  };
}
