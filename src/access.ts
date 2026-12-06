/**
 * Display options for people who need them: text size, high contrast, colour-blind-safe colours, reduced
 * motion and, on a phone, which hand walks. They are set on <html> (data-text, data-contrast, data-cb, data-motion,
 * data-hand) and styled in style.css, and kept
 * in localStorage (with a try/catch: blocked storage just means they last for this visit).
 * Key remapping is in keymap.ts; the dialog that changes both is accessUi.ts.
 */

export type TextSize = 'normal' | 'large' | 'larger';

export interface AccessPrefs {
  text: TextSize;
  contrast: 'normal' | 'high';
  /** Blue and orange in place of green and red wherever colour carries a meaning. */
  colorSafe: boolean;
  /** "auto" follows the device's reduce-motion setting; "reduce" always calms the game. */
  motion: 'auto' | 'reduce';
  /** Touch only. "right" = the stick on the left and Jump and the buttons on the right (the right thumb does the buttons);
   *  "left" = the same layout mirrored, for a left hand. Nothing else moves. */
  hand: 'right' | 'left';
}

const STORE = 'smoking-cat-sim.access.v1';
const DEFAULTS: AccessPrefs = { text: 'normal', contrast: 'normal', colorSafe: false, motion: 'auto', hand: 'right' };
const media = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
const listeners = new Set<() => void>();

function load(): AccessPrefs {
  const p = { ...DEFAULTS };
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) ?? 'null') as Record<string, unknown> | null;
    if (raw && typeof raw === 'object') {
      if (raw.text === 'large' || raw.text === 'larger') p.text = raw.text;
      if (raw.contrast === 'high') p.contrast = 'high';
      if (raw.colorSafe === true) p.colorSafe = true;
      if (raw.motion === 'reduce') p.motion = 'reduce';
      if (raw.hand === 'left') p.hand = 'left';
    }
  } catch {
    /* blocked or unreadable storage: the defaults */
  }
  return p;
}

let prefs = load();

export const getAccess = (): AccessPrefs => ({ ...prefs });

/** True when the game should hold back shake, kicks, flicker and drift: the device asks for it, or he did. */
export function reduceMotion(): boolean {
  return prefs.motion === 'reduce' || !!media?.matches;
}

export function setAccess<K extends keyof AccessPrefs>(key: K, value: AccessPrefs[K]): void {
  prefs = { ...prefs, [key]: value };
  try {
    localStorage.setItem(STORE, JSON.stringify(prefs));
  } catch {
    /* blocked storage */
  }
  apply();
  for (const fn of listeners) fn();
}

export function resetAccess(): void {
  // "Reset display options" puts the looks back; which hand the touch buttons are laid out for is not a look, and a left-handed
  // player must not have the buttons jump to the other side under their thumb.
  prefs = { ...DEFAULTS, hand: prefs.hand };
  try {
    if (prefs.hand === 'left') localStorage.setItem(STORE, JSON.stringify(prefs));
    else localStorage.removeItem(STORE);
  } catch {
    /* blocked storage */
  }
  apply();
  for (const fn of listeners) fn();
}

export function onAccessChange(fn: () => void): void {
  listeners.add(fn);
}

function apply(): void {
  const d = document.documentElement.dataset;
  d.text = prefs.text;
  d.contrast = prefs.contrast;
  d.cb = prefs.colorSafe ? '1' : '0';
  d.motion = reduceMotion() ? 'reduce' : 'full';
  d.hand = prefs.hand;
}

apply();
media?.addEventListener?.('change', () => {
  apply();
  for (const fn of listeners) fn();
});
