/**
 * Controller support (any "standard" gamepad: Xbox, PlayStation, Switch Pro, 8BitDo…). It presses the same keys
 * as the keyboard, so every action behaves exactly like its key.
 *
 *   Left stick   walk (all the way = sprint)        Right stick  camera
 *   A / ✕        jump                                B / ○        ride, hop off, bail (G)
 *   X / □        smoke; hold to rip a vape (E)       Y / △        gamble, shop, eat, VIP (F)
 *   LB           beg (B)                             RB           steal (Q)
 *   LT           pounce (C)                          RT           dance (X)
 *   D-pad        ← cig/vape  → flop  ↑ time of day  ↓ map size
 *   Vape tricks  hold R3 (press the right stick in) and use the D-pad: ↑ O-Rings  → French  ↓ Ghost  ← Tornado
 *   View/Select  Lou's phone (P)                     Menu/Start   pause menu
 *   Driving: left stick steers, RT gas, LT brake, A handbrake, B bail. Steering, gas and brake are analog: half a push is a gentle turn (src/padDrive.ts).
 *   A pad that does not report the standard layout is read as well as it can be: a D-pad on a hat or on axes 6 and 7 works (src/padRead.ts).
 *   Menus, shops, casino tables: D-pad / left stick moves, A presses, B backs out.
 *   The buttons above are the defaults: each action can be moved in Settings > Keys & display (src/padMap.ts).
 *
 * Polls only while a controller is connected. Under the hood: synthetic KeyboardEvents on window, which is
 * exactly what main.ts listens to.
 */
import { detectLayout, feedPadButton, isListeningPad, padKeysByButton, setPadPresent, stopListeningPad, type PadLayout } from './padMap';
import { setPadDrive } from './padDrive';
import { axesRestAtZero, isStandardPad, padPressed, shapeStick, triggerValue } from './padRead';

export { detectLayout, type PadLayout };

export interface PadHooks {
  started(): boolean;
  driving(): boolean;
  /** Lou is at the controls of a helicopter or a plane. */
  flying?(): boolean;
  orbit(dYaw: number, dPitch: number): void;
  openMenu(): void;
  /** The pad was used (true) or the keyboard / mouse took over again (false): swap the hints. */
  onActive(active: boolean, layout?: PadLayout): void;
}

const B = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, MENU: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
/** On foot every button does what src/padMap.ts says (the player can move them). */
const foot = (): Record<number, string> => padKeysByButton();
/** Holding R3 turns the D-pad into the four vape tricks (keys 1 to 4). */
const TRICK_PAD: Record<number, string> = { [B.UP]: 'Digit1', [B.RIGHT]: 'Digit2', [B.DOWN]: 'Digit3', [B.LEFT]: 'Digit4' };
/** In a car the triggers are gas and brake; handbrake, bail, horn, radio, map and phone follow the buttons the player chose. */
function carMap(): Record<number, string> {
  const m = padKeysByButton();
  const btn = (code: string) => +Object.keys(m).find((k) => m[+k] === code)!;
  // (gas, brake and steering are not keys here: they are analog, see padDrive)
  return { [btn('Space')]: 'Space', [btn('KeyG')]: 'KeyG', [btn('KeyE')]: 'KeyH', [btn('KeyM')]: 'KeyM', [btn('KeyP')]: 'KeyP', [btn('KeyQ')]: 'KeyQ' };
}

function key(type: 'keydown' | 'keyup', code: string): void {
  const k = code === 'Space' ? ' ' : code.startsWith('Key') ? code.slice(3).toLowerCase() : code;
  window.dispatchEvent(new KeyboardEvent(type, { code, key: k, bubbles: true, cancelable: true }));
}

/** A control's identity across a redraw: its data attributes when it has them (the settings dialog), else its tag and text. */
function sigOf(el: HTMLElement): string {
  const d = el.dataset;
  return d.pref || d.act ? `${d.pref ?? ''}|${d.val ?? ''}|${d.act ?? ''}|${d.id ?? ''}` : `${el.tagName}|${el.id}|${(el.textContent ?? '').trim().slice(0, 30)}`;
}

export class PadControls {
  private raf = 0;
  private last = 0;
  /** Keys this controller is holding down right now. */
  private held = new Set<string>();
  private prevButtons: boolean[] = [];
  /** Per controller id: do its axes 6 and 7 rest at zero (so they can be a D-pad)? Looked at the first time it is read. */
  private axesOk = new Map<string, boolean>();
  /** Controller ids already told about being non-standard. */
  private warned = new Set<string>();
  private navCooldown = 0;
  private active = false;
  /** The id of the controller whose layout the HUD is showing. */
  private shownId = '';
  /** Buttons that just worked a menu (closed it, pressed in it): the game ignores them until they're let go, or the
   *  B that closed the menu would also hop on a ride, and the View that put the phone away would take it out again. */
  private consumed = new Set<number>();
  private focused: HTMLElement | null = null;
  /** What the focused control is, so the same one can be found again after its dialog redraws. */
  private focusSig = '';

  constructor(private readonly hooks: PadHooks) {
    window.addEventListener('gamepadconnected', () => this.start());
    window.addEventListener('gamepaddisconnected', () => {
      if (!this.pad()) this.stop();
    });
    // Keyboard or mouse again: back to the keyboard hints.
    const human = () => this.setActive(false);
    window.addEventListener('keydown', (e) => e.isTrusted && human(), true);
    window.addEventListener('pointerdown', human, true);
    if (this.pad()) this.start();
  }

  private pad(): Gamepad | null {
    const pads = navigator.getGamepads?.() ?? [];
    let any: Gamepad | null = null;
    for (const p of pads) {
      if (!p || !p.connected) continue;
      if (p.mapping === 'standard') return p;
      any ??= p;
    }
    return any;
  }

  private start(): void {
    setPadPresent(true);
    if (this.raf) return;
    this.last = performance.now();
    const loop = (t: number) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (t - this.last) / 1000);
      this.last = t;
      this.poll(dt);
    };
    this.raf = requestAnimationFrame(loop);
  }

  private stop(): void {
    setPadPresent(false);
    stopListeningPad();
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.releaseAll();
    this.setActive(false);
  }

  private setActive(on: boolean): void {
    if (on === this.active) return;
    this.active = on;
    this.hooks.onActive(on, on ? detectLayout(this.pad()?.id ?? '') : undefined);
    this.shownId = on ? (this.pad()?.id ?? '') : '';
    if (!on) this.setFocus(null);
  }

  private hold(code: string, down: boolean): void {
    if (down === this.held.has(code)) return;
    if (down) this.held.add(code);
    else this.held.delete(code);
    key(down ? 'keydown' : 'keyup', code);
  }

  private releaseAll(): void {
    for (const c of [...this.held]) this.hold(c, false);
    setPadDrive(0, 0, 0);
  }

  private poll(dt: number): void {
    const p = this.pad();
    if (!p) return;
    if (!this.axesOk.has(p.id)) this.axesOk.set(p.id, axesRestAtZero(p));
    const pressed = padPressed(p, this.axesOk.get(p.id));
    const edge = (i: number) => !!pressed[i] && !this.prevButtons[i];
    for (const i of [...this.consumed]) if (!pressed[i]) this.consumed.delete(i);
    if (isListeningPad()) {
      // The settings dialog is waiting for the next button (Change on a controller button): it gets it, the game doesn't.
      this.releaseAll();
      pressed.forEach((on, i) => {
        if (!on) return;
        this.consumed.add(i);
        if (edge(i)) feedPadButton(i);
      });
      this.prevButtons = pressed;
      return;
    }
    const [lx = 0, ly = 0, rx = 0, ry = 0] = p.axes;
    const used = pressed.some(Boolean) || Math.hypot(lx, ly) > 0.3 || Math.hypot(rx, ry) > 0.3;
    if (used) {
      this.setActive(true);
      // A different controller picked up (an Xbox pad, then a DualSense): its buttons are labelled differently.
      if (p.id !== this.shownId) {
        this.shownId = p.id;
        this.hooks.onActive(true, detectLayout(p.id));
      }
    }
    if (document.hidden) {
      this.releaseAll();
      this.prevButtons = pressed;
      return;
    }

    const title = document.getElementById('title-screen');
    const intro = document.querySelector<HTMLElement>('.intro:not([hidden])');
    const dialog = document.querySelector<HTMLDialogElement>('dialog[open]');
    const popover = [...document.querySelectorAll<HTMLElement>(':popover-open')].pop() ?? null;

    if (intro) {
      this.releaseAll();
      if (edge(B.A)) intro.click();
      for (const i of [B.A, B.B, B.MENU]) if (edge(i)) this.consumed.add(i);
      if (edge(B.B) || edge(B.MENU)) key('keydown', 'Escape');
    } else if (title && !title.hidden && !dialog) {
      this.releaseAll();
      if (edge(B.A) || edge(B.MENU)) {
        this.consumed.add(B.A).add(B.MENU);
        const cont = document.getElementById('btn-continue') as HTMLButtonElement | null;
        const fresh = document.getElementById('btn-new-game') as HTMLButtonElement | null;
        const btn = cont && !cont.hidden && !cont.disabled ? cont : fresh && !fresh.disabled ? fresh : null;
        btn?.click();
      }
    } else if (dialog || popover) {
      // A shop, a casino table, the pause menu, the goals list: move between buttons, A presses, B backs out.
      this.releaseAll();
      const box = dialog ?? popover!;
      this.navigate(box, dt, lx, ly, pressed);
      for (const i of [B.A, B.B, B.MENU, B.VIEW]) if (edge(i)) this.consumed.add(i);
      if (edge(B.A)) this.press();
      if (edge(B.B) || (edge(B.MENU) && !dialog)) {
        // requestClose() = what Esc does (the shop's own close handlers run); close() where it's missing.
        const d = dialog as (HTMLDialogElement & { requestClose?: () => void }) | null;
        if (d && typeof d.requestClose === 'function') d.requestClose();
        else if (d) d.close();
        else popover?.hidePopover();
        this.setFocus(null);
      }
      if (edge(B.VIEW) && (popover?.id === 'goals-popover' || popover?.id === 'lou-phone')) popover.hidePopover();
    } else if (this.hooks.started()) {
      // Not the standard layout: a button may not be where its label says. Said once per controller, in the game (main.ts shows it).
      if (!isStandardPad(p) && !this.warned.has(p.id)) {
        this.warned.add(p.id);
        window.dispatchEvent(new CustomEvent('smokingcat:pad-nonstandard', { detail: { id: p.id } }));
      }
      this.play(dt, pressed, edge, lx, ly, rx, ry, triggerValue(p.buttons[B.RT]), triggerValue(p.buttons[B.LT]));
    }
    this.prevButtons = pressed;
  }

  private play(dt: number, pressed: boolean[], edge: (i: number) => boolean, lx: number, ly: number, rx: number, ry: number, rt: number, lt: number): void {
    if (edge(B.MENU)) {
      this.releaseAll();
      this.hooks.openMenu();
      return;
    }
    const car = this.hooks.driving();
    const fly = !car && !!this.hooks.flying?.(); // the stick flies it, half a push is half; the triggers go up and down
    const map = car ? carMap() : foot();
    const want = new Set<string>();
    const chord = !car && pressed[B.R3] && !this.consumed.has(B.R3);
    for (const [i, code] of Object.entries(map)) {
      if (pressed[+i] && !this.consumed.has(+i) && !(chord && +i in TRICK_PAD)) want.add(code);
    }
    if (chord) for (const [i, code] of Object.entries(TRICK_PAD)) if (pressed[+i]) want.add(code);
    // In a car the left stick steers and the triggers (or the stick up and down) are gas and brake: all analog, so half a push is half.
    // The stick's up and down need a bigger push (a thumb steering hard sideways drifts a little up or down).
    if (car) {
      const sy = shapeStick(ly, 0.35);
      setPadDrive(shapeStick(lx), Math.max(rt, Math.max(0, -sy)), Math.max(lt, Math.max(0, sy)));
    } else if (fly) setPadDrive(shapeStick(lx), rt, lt);
    else setPadDrive(0, 0, 0);
    // On foot the left stick is four keys (the game normalizes the diagonal); all the way out sprints.
    const dead = 0.38;
    if (!car && !fly && lx < -dead) want.add('KeyA');
    if (!car && !fly && lx > dead) want.add('KeyD');
    if (!car && ly < -dead) want.add('KeyW');
    if (!car && ly > dead) want.add('KeyS');
    if (!car && !fly && Math.hypot(lx, ly) > 0.92) want.add('ShiftLeft');
    if (pressed[B.L3]) want.add('ShiftLeft');
    for (const c of [...this.held]) if (!want.has(c)) this.hold(c, false);
    for (const c of want) this.hold(c, true);
    // Right stick: the camera, like dragging the mouse (a little curve for fine aim).
    const curve = (v: number) => {
      const a = Math.max(0, Math.abs(v) - 0.12) / 0.88;
      return Math.sign(v) * a * a;
    };
    const cx = curve(rx);
    const cy = curve(ry);
    if (cx || cy) this.hooks.orbit(-cx * dt * 3.2, cy * dt * 2.0);
  }

  // ---------------------------------------------------------------- menus
  private focusables(box: HTMLElement): HTMLElement[] {
    return [...box.querySelectorAll<HTMLElement>('button, a[href], input, select, [tabindex]:not([tabindex="-1"])')].filter((el) => {
      if ((el as HTMLButtonElement).disabled) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
  }

  private setFocus(el: HTMLElement | null): void {
    this.focused?.classList.remove('pad-focus');
    this.focused = el;
    if (!el) return;
    this.focusSig = sigOf(el);
    el.classList.add('pad-focus');
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest' });
  }

  private navigate(box: HTMLElement, dt: number, lx: number, ly: number, pressed: boolean[]): void {
    const list = this.focusables(box);
    if (!list.length) return;
    if (!this.focused || !list.includes(this.focused)) {
      // A dialog that redrew itself (a setting just changed) replaced the focused button with an identical new one: stay on
      // that one, not back at the top.
      const same = this.focused && !this.focused.isConnected ? list.find((el) => sigOf(el) === this.focusSig) : undefined;
      this.setFocus(same ?? list.find((el) => el.hasAttribute('data-pad-first')) ?? list[0]);
    }
    this.navCooldown -= dt;
    // A D-pad direction that just chose a button for an action (the settings dialog) doesn't also move the menu focus.
    const held = (i: number) => pressed[i] && !this.consumed.has(i);
    const dirX = held(B.LEFT) || lx < -0.5 ? -1 : held(B.RIGHT) || lx > 0.5 ? 1 : 0;
    const dirY = held(B.UP) || ly < -0.5 ? -1 : held(B.DOWN) || ly > 0.5 ? 1 : 0;
    if (!dirX && !dirY) {
      this.navCooldown = 0;
      return;
    }
    if (this.navCooldown > 0) return;
    this.navCooldown = 0.22;
    const cur = this.focused!;
    // A slider or a wager list: left / right change it.
    if (dirX && cur instanceof HTMLInputElement && cur.type === 'range') {
      if (dirX > 0) cur.stepUp();
      else cur.stepDown();
      cur.dispatchEvent(new Event('input', { bubbles: true }));
      cur.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    if (dirX && cur instanceof HTMLSelectElement) {
      // Skip options the game has switched off (VIP-only wagers before the VIP lounge).
      for (let i = cur.selectedIndex + dirX; i >= 0 && i < cur.options.length; i += dirX) {
        const o = cur.options[i];
        if (o.disabled || o.hidden) continue;
        cur.selectedIndex = i;
        cur.dispatchEvent(new Event('change', { bubbles: true }));
        break;
      }
      return;
    }
    // Otherwise the nearest control in that direction (rows and grids both work).
    const from = cur.getBoundingClientRect();
    const fx = from.left + from.width / 2;
    const fy = from.top + from.height / 2;
    let best: HTMLElement | null = null;
    let bestScore = Infinity;
    for (const el of list) {
      if (el === cur) continue;
      const r = el.getBoundingClientRect();
      const dx = r.left + r.width / 2 - fx;
      const dy = r.top + r.height / 2 - fy;
      const along = dirX ? dx * dirX : dy * dirY;
      if (along <= 4) continue;
      const across = dirX ? Math.abs(dy) : Math.abs(dx);
      // Sideways stays in its row (nothing to the right of the last button); up / down may drift between columns.
      if (dirX && across > Math.max(12, along * 0.6)) continue;
      const score = along + across * 2.5;
      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    }
    if (best) this.setFocus(best);
  }

  private press(): void {
    const el = this.focused;
    if (!el) return;
    if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) el.click();
    else if (el instanceof HTMLButtonElement || el.getAttribute('role') === 'button') el.click();
    else el.focus();
  }
}
