/**
 * Reading a controller: what it reports, turned into what the game wants. Pure (no DOM), so the unit check can run it.
 *
 *  - A pad that does not report the "standard" layout (a generic USB pad, an older or odd one) often puts its D-pad on an
 *    axis: a hat switch on axis 9 (eight positions) or two axes (6 and 7). `padPressed` reads those as the four D-pad
 *    buttons (12 to 15) the rest of the game already knows, so the menus, the vape tricks and the time-of-day keys work.
 *  - The left stick and the triggers are analog; a car should answer a half push with half a turn. `shapeStick` takes the
 *    dead zone out and softens the middle, `padPedals` is the analog version of driveModel's `pedals` (the one that
 *    works against the car's motion wins when gas and brake are both down).
 * The button numbers are the standard ones (src/gamepad.ts): 6 and 7 are the triggers, 12 to 15 the D-pad.
 */

/** A gamepad as the browser reports it, cut down to what is read (so a test can hand in a plain object). */
export interface PadLike {
  mapping: string;
  buttons: ReadonlyArray<{ pressed: boolean; value: number }>;
  axes: ReadonlyArray<number>;
}

export const PAD_UP = 12;
export const PAD_DOWN = 13;
export const PAD_LEFT = 14;
export const PAD_RIGHT = 15;

export interface Dirs {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

/**
 * A hat switch on one axis: eight positions at -1 + 2n/7 (n = 0 up, then clockwise: up-right, right, down-right, down,
 * down-left, left, up-left), and a resting value above 1 (1.29 or 3.29, whatever the driver says). A stick axis resting at
 * 0 sits between two positions, so it is never mistaken for one.
 */
export function hatDirs(v: number): Dirs {
  const none = { up: false, down: false, left: false, right: false };
  if (!Number.isFinite(v) || v < -1.05 || v > 1.05) return none;
  const f = (v + 1) * 3.5;
  const n = Math.round(f);
  if (Math.abs(f - n) > 0.15 || n < 0 || n > 7) return none;
  return {
    up: n === 7 || n === 0 || n === 1,
    right: n >= 1 && n <= 3,
    down: n >= 3 && n <= 5,
    left: n >= 5 && n <= 7,
  };
}

/** The D-pad on two axes (6 across, 7 down; -1 = left / up). */
export function axisDirs(x: number, y: number): Dirs {
  return { up: y < -0.5, down: y > 0.5, left: x < -0.5, right: x > 0.5 };
}

/** Does this pad put its D-pad on buttons 12 to 15 (the standard way)? */
export function hasDpadButtons(p: PadLike): boolean {
  return p.buttons.length >= 16;
}

/** The D-pad of a pad without the standard layout, from a hat on axis 9 or from axes 6 and 7; all four false when it has neither. */
export function dpadFromAxes(p: PadLike, axesOk = true): Dirs {
  const none = { up: false, down: false, left: false, right: false };
  if (p.axes.length > 9) {
    const h = hatDirs(p.axes[9]);
    if (h.up || h.down || h.left || h.right) return h;
  }
  if (axesOk && p.axes.length >= 8 && p.axes.length <= 9) return axisDirs(p.axes[6], p.axes[7]);
  return none;
}

/** Axes 6 and 7 can be a D-pad only if they rest at 0: a trigger or a throttle that rests at -1 would read as 'left and up' all the time. Look at the pad while nothing is held. */
export function axesRestAtZero(p: PadLike): boolean {
  return p.axes.length < 8 || (Math.abs(p.axes[6]) < 0.3 && Math.abs(p.axes[7]) < 0.3);
}

/** Which buttons are down. A pad without the standard layout also gets its D-pad (from axes) as buttons 12 to 15; `axesOk` is false for a pad whose axes 6 and 7 do not rest at 0. */
export function padPressed(p: PadLike, axesOk = true): boolean[] {
  const pressed = p.buttons.map((b) => b.pressed || b.value > 0.5);
  if (p.mapping !== 'standard' && !hasDpadButtons(p)) {
    while (pressed.length < 16) pressed.push(false);
    const d = dpadFromAxes(p, axesOk);
    pressed[PAD_UP] = pressed[PAD_UP] || d.up;
    pressed[PAD_DOWN] = pressed[PAD_DOWN] || d.down;
    pressed[PAD_LEFT] = pressed[PAD_LEFT] || d.left;
    pressed[PAD_RIGHT] = pressed[PAD_RIGHT] || d.right;
  }
  return pressed;
}

/** The pad reports the standard layout (the one src/gamepad.ts and the button labels are written for). */
export function isStandardPad(p: { mapping: string }): boolean {
  return p.mapping === 'standard';
}

/** A stick axis for steering: the dead zone out, the rest stretched to 0..1, a little soft in the middle (half a push is about a third of a turn). */
export function shapeStick(v: number, dead = 0.1): number {
  const a = Math.min(1, Math.max(0, (Math.abs(v) - dead) / (1 - dead)));
  return a === 0 ? 0 : Math.sign(v) * a ** 1.25;
}

/** A trigger as 0..1: its analog value when it has one (not a button that only says pressed), with a small dead zone. */
export function triggerValue(b: { pressed: boolean; value: number } | undefined, dead = 0.06): number {
  if (!b) return 0;
  if (b.value > dead) return Math.min(1, (b.value - dead) / (1 - dead));
  return b.pressed ? 1 : 0;
}

/** Gas and brake as -1..1 (positive = gas): the analog `pedals`. Both down: the one against the car's motion wins; stopped, they cancel. */
export function padPedals(gas: number, brake: number, forward: number): number {
  if (gas > 0.05 && brake > 0.05) return forward > 0.5 ? -brake : forward < -0.5 ? gas : 0;
  return gas - brake;
}
