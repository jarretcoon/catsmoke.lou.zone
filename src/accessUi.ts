/**
 * The Accessibility & controls dialog: key remapping and the display options (text size, high contrast,
 * colour-blind-safe colours, reduced motion). One modal <dialog>, so it works with a keyboard (Tab, Enter, Esc), touch
 * (taps) and a controller (the pad's menu navigation moves between buttons, A presses, B backs out).
 * Remapping needs a keyboard to press the new key on, so a touch-only device gets a note instead of the key list.
 */
import { getAccess, onAccessChange, resetAccess, setAccess, type AccessPrefs } from './access';
import { isPadCustom, isPadPresent, listenForPadButton, onPadMapChange, PAD_CODES, padButtonFor, padChip, padSpoken, resetPadMap, setPadButton, stopListeningPad } from './padMap';
import { ACTIONS, bindKey, codeLabel, isCustom, isListening, isRebound, keyFor, listenForKey, onKeymapChange, resetAllKeys, resetKey, stopListening } from './keymap';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

interface Choice<T> {
  value: T;
  label: string;
}

const TEXT: Choice<AccessPrefs['text']>[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'large', label: 'Large' },
  { value: 'larger', label: 'Larger' },
];
const CONTRAST: Choice<AccessPrefs['contrast']>[] = [
  { value: 'normal', label: 'Standard' },
  { value: 'high', label: 'High' },
];
const COLORS: Choice<boolean>[] = [
  { value: false, label: 'Standard' },
  { value: true, label: 'Blue and orange' },
];
const MOTION: Choice<AccessPrefs['motion']>[] = [
  { value: 'auto', label: 'Follow my device' },
  { value: 'reduce', label: 'Reduce' },
];
const HAND: Choice<AccessPrefs['hand']>[] = [
  { value: 'right', label: 'Stick left, buttons right' },
  { value: 'left', label: 'Stick right, buttons left' },
];

export class AccessUi {
  private readonly dialog = document.getElementById('access-dialog') as HTMLDialogElement;
  private status = '';
  /** The action whose "Change" is waiting for a key press. */
  private listeningId: string | null = null;
  /** The key whose controller button "Change" is waiting for a pad press. */
  private listeningPad: string | null = null;
  private opener: HTMLElement | null = null;

  constructor(private readonly opts: { describe?: () => string } = {}) {
    this.dialog.addEventListener('click', (e) => {
      const el = e.target as Element;
      const pref = el.closest<HTMLElement>('[data-pref]');
      if (pref) return this.choose(pref.dataset.pref as keyof AccessPrefs, pref.dataset.val!);
      const b = el.closest<HTMLElement>('[data-act]');
      if (b) this.act(b.dataset.act!, b.dataset.id);
      else if (!('closedBy' in HTMLDialogElement.prototype) && e.target === this.dialog) this.dialog.close();
    });
    // Esc / the controller's B while a key is being waited for: stop waiting, keep the dialog.
    this.dialog.addEventListener('cancel', (e) => {
      if (this.listeningId || this.listeningPad) {
        e.preventDefault();
        if (this.listeningPad) this.cancelPad();
        else this.cancelListen();
      }
    });
    this.dialog.addEventListener('close', () => {
      this.cancelListen(false);
      this.cancelPad(false);
      this.opener?.focus?.({ preventScroll: true });
      this.opener = null;
    });
    // Keep the open dialog in step when something else changes the options (the device's own reduce-motion setting).
    onAccessChange(() => this.refresh());
    onKeymapChange(() => this.refresh());
    onPadMapChange(() => this.refresh());
  }

  isOpen(): boolean {
    return this.dialog.open;
  }

  open(): void {
    if (this.dialog.open) return;
    this.opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.status = '';
    this.render();
    this.dialog.showModal();
    // Start on the title: a screen reader reads it, Tab goes on to the first option, and the dialog stays at the top.
    this.dialog.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
    this.dialog.scrollTop = 0;
  }

  close(): void {
    if (this.dialog.open) this.dialog.close();
  }

  // ---------------------------------------------------------------- actions
  private choose(key: keyof AccessPrefs, raw: string): void {
    const value = key === 'colorSafe' ? raw === 'true' : raw;
    setAccess(key, value as never);
    const said: Record<string, string> = {
      text: `Text size ${raw}.`,
      contrast: raw === 'high' ? 'High contrast on.' : 'Standard contrast.',
      colorSafe: raw === 'true' ? 'Blue and orange colours on.' : 'Standard colours.',
      motion: raw === 'reduce' ? 'Reduced motion on.' : 'Motion follows your device.',
      hand: raw === 'left' ? 'Left-handed layout: the stick is on the right and the buttons are on the left.' : 'The stick is on the left and the buttons are on the right.',
    };
    this.say(said[key] ?? '');
  }

  private act(act: string, id?: string): void {
    if (act === 'close') return this.close();
    if (act === 'describe') return this.say(this.opts.describe?.() ?? '');
    if (act === 'change' && id) return this.listen(id);
    if (act === 'reset-one' && id) {
      resetKey(id);
      return this.say(`${this.name(id)} is back on ${codeLabel(keyFor(id))}.`);
    }
    if (act === 'reset-keys') {
      resetAllKeys();
      return this.say('Every key is back to its normal place.');
    }
    if (act === 'padchange' && id) return this.listenPad(id);
    if (act === 'reset-pad') {
      this.cancelPad(false);
      resetPadMap();
      return this.say('Every controller button is back to its normal place.');
    }
    if (act === 'reset-display') {
      resetAccess();
      return this.say('Display options are back to normal.');
    }
  }

  private name(id: string): string {
    return ACTIONS.find((a) => a.id === id)?.label ?? id;
  }

  private listen(id: string): void {
    this.cancelListen(false);
    this.listeningId = id;
    this.say(`Press the new key for "${this.name(id)}". Esc cancels.`);
    this.mark();
    listenForKey({
      done: (code) => {
        this.listeningId = null;
        const r = bindKey(id, code);
        const k = codeLabel(code);
        this.say(
          r.swapped ? `"${this.name(id)}" is now on ${k}. "${r.swapped.label}" had ${k}, so it moved to ${codeLabel(keyFor(r.swapped.id))}.` : `"${this.name(id)}" is now on ${k}.`
        );
        this.focusRow(id);
      },
      cancel: () => this.cancelListen(),
      refuse: (why) => this.say(`${why}. Press another key, or Esc to cancel.`),
    });
  }

  private cancelListen(announce = true): void {
    const id = this.listeningId;
    this.listeningId = null;
    stopListening();
    if (!announce) return;
    this.mark();
    if (id) {
      this.say(`Cancelled. "${this.name(id)}" stays on ${codeLabel(keyFor(id))}.`);
      this.focusRow(id);
    }
  }

  /** A keyboard action's name, by the key it presses out of the box (the pad presses those same keys). */
  private padName(code: string): string {
    return ACTIONS.find((a) => a.code === code)?.label ?? code;
  }

  private listenPad(code: string): void {
    this.cancelListen(false);
    this.cancelPad(false);
    if (!isPadPresent()) return this.say('No controller found. Connect one and press a button on it, then choose Change again.');
    this.listeningPad = code;
    this.say(`Press the new button for "${this.padName(code)}" on your controller. Menu cancels.`);
    this.markPad();
    listenForPadButton({
      done: (btn) => {
        this.listeningPad = null;
        const r = setPadButton(code, btn);
        const now = padSpoken(code);
        this.say(
          r.swapped
            ? `"${this.padName(code)}" is now on ${now}. "${this.padName(r.swapped)}" had it, so it moved to ${padSpoken(r.swapped)}.`
            : `"${this.padName(code)}" is now on ${now}.`
        );
        this.focusPad(code);
      },
      refuse: () => this.say('That button stays as it is: the sticks, L3, R3 and Menu are not for moving. Press another button, or Menu to cancel.'),
      cancel: () => {
        this.listeningPad = null;
        this.markPad();
        this.say(`Cancelled. "${this.padName(code)}" stays on ${padSpoken(code)}.`);
        this.focusPad(code);
      },
    });
  }

  private cancelPad(announce = true): void {
    const code = this.listeningPad;
    this.listeningPad = null;
    stopListeningPad();
    if (!announce) return;
    this.markPad();
    if (code) {
      this.say(`Cancelled. "${this.padName(code)}" stays on ${padSpoken(code)}.`);
      this.focusPad(code);
    }
  }

  private focusPad(code: string): void {
    this.dialog.querySelector<HTMLElement>(`[data-act="padchange"][data-id="${code}"]`)?.focus({ preventScroll: true });
  }

  private focusRow(id: string): void {
    this.dialog.querySelector<HTMLElement>(`[data-act="change"][data-id="${id}"]`)?.focus({ preventScroll: true });
  }

  private say(text: string): void {
    this.status = text;
    const el = this.dialog.querySelector('.access-status');
    if (el) el.textContent = text;
  }

  // ---------------------------------------------------------------- drawing
  private refresh(): void {
    if (this.dialog.open) this.render();
  }

  /** Waiting-for-a-key styling without redrawing (a redraw would drop the focused button). */
  private mark(): void {
    for (const row of this.dialog.querySelectorAll<HTMLElement>('.access-key')) {
      const on = row.dataset.id === this.listeningId;
      row.classList.toggle('is-listening', on);
      const b = row.querySelector<HTMLButtonElement>('[data-act="change"]');
      if (b) b.textContent = on ? 'Press a key…' : 'Change';
    }
  }

  /** Waiting-for-a-button styling for the controller rows. */
  private markPad(): void {
    for (const row of this.dialog.querySelectorAll<HTMLElement>('.access-pad')) {
      const on = row.dataset.id === this.listeningPad;
      row.classList.toggle('is-listening', on);
      const b = row.querySelector<HTMLButtonElement>('[data-act="padchange"]');
      if (b) b.textContent = on ? 'Press a button…' : 'Change';
    }
  }

  private seg<T extends string | boolean>(name: string, label: string, current: T, list: Choice<T>[], help: string): string {
    const id = `acc-${name}`;
    return `<div class="setting-row access-row">
      <span class="setting-name" id="${id}">${label}</span>
      <div class="seg" role="group" aria-labelledby="${id}" aria-describedby="${id}-help">
        ${list.map((c) => `<button type="button" data-pref="${name}" data-val="${c.value}" aria-pressed="${c.value === current}">${c.label}</button>`).join('')}
      </div>
      <p class="access-help" id="${id}-help">${help}</p>
    </div>`;
  }

  /** Redraw without losing the place: the focused button (a click just changed an option) and the scroll position. */
  private render(): void {
    const ae = this.dialog.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null;
    let sel: string | null = null;
    if (ae?.dataset.pref) sel = `[data-pref="${ae.dataset.pref}"][data-val="${ae.dataset.val}"]`;
    else if (ae?.dataset.act) sel = `[data-act="${ae.dataset.act}"]${ae.dataset.id ? `[data-id="${ae.dataset.id}"]` : ''}`;
    else if (ae?.tagName === 'H1') sel = 'h1';
    const top = this.dialog.scrollTop;
    this.draw();
    this.dialog.scrollTop = top;
    if (sel) {
      const again = this.dialog.querySelector<HTMLElement>(sel);
      // a button that just hid itself (Reset) hands the focus to the Change button next to it
      (again ?? this.dialog.querySelector<HTMLElement>(`[data-act="change"][data-id="${ae?.dataset.id}"]`))?.focus({ preventScroll: true });
    }
  }

  private draw(): void {
    const a = getAccess();
    const touchOnly = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
    const groups = (['Move', 'Do', 'Menus'] as const).map((g) => {
      const rows = ACTIONS.filter((x) => x.group === g)
        .map((x) => {
          const k = codeLabel(keyFor(x.id));
          return `<li class="access-key${this.listeningId === x.id ? ' is-listening' : ''}" data-id="${x.id}">
            <span class="access-key-name">${esc(x.label)}</span>
            <kbd data-nokm>${esc(k)}</kbd>
            <button type="button" class="action-btn" data-act="change" data-id="${x.id}" aria-label="Change the key for ${esc(x.label)}, now ${esc(k)}">${this.listeningId === x.id ? 'Press a key…' : 'Change'}</button>
            <button type="button" class="action-btn access-reset" data-act="reset-one" data-id="${x.id}" aria-label="Put ${esc(x.label)} back on ${esc(codeLabel(x.code))}"${isRebound(x.id) ? '' : ' hidden'}>Reset</button>
          </li>`;
        })
        .join('');
      return `<h3 class="access-group">${g === 'Do' ? 'Actions' : g === 'Menus' ? 'Menus and extras' : 'Moving'}</h3><ul class="access-keys">${rows}</ul>`;
    });
    const padRows = ACTIONS.filter((x) => PAD_CODES.includes(x.code))
      .map((x) => {
        const chip = padChip(x.code)?.[0] ?? '';
        const listening = this.listeningPad === x.code;
        return `<li class="access-key access-pad${listening ? ' is-listening' : ''}" data-id="${x.code}">
            <span class="access-key-name">${esc(x.label)}</span>
            <kbd data-nokm>${esc(chip)}</kbd>
            <button type="button" class="action-btn" data-act="padchange" data-id="${x.code}" aria-label="Change the controller button for ${esc(x.label)}, now ${esc(padSpoken(x.code))}">${listening ? 'Press a button…' : 'Change'}</button>
          </li>`;
      })
      .join('');
    this.dialog.setAttribute('data-nokm', '');
    this.dialog.innerHTML = `
      <div class="casino-header">
        <div>
          <h1 id="access-title" tabindex="-1">Accessibility &amp; controls</h1>
          <p class="casino-sub">Changes work right away and are remembered on this device.</p>
        </div>
      </div>
      <section class="access-sec" aria-labelledby="acc-around">
        <h2 id="acc-around">What is around Lou</h2>
        <p class="access-help">Says where Lou is, what is within reach, who is near, whether guards are after him, and the next goal. In the game, press <kbd data-nokm>${esc(codeLabel(keyFor('describe')))}</kbd> for the same.</p>
        <div class="casino-bet-row"><button type="button" class="action-btn action-btn--primary" data-act="describe">Describe my surroundings</button></div>
      </section>
      <section class="access-sec" aria-labelledby="acc-look">
        <h2 id="acc-look">How the game looks</h2>
        ${this.seg('text', 'Text size', a.text, TEXT, 'Makes the menus, the HUD and the prompts bigger.')}
        ${this.seg('contrast', 'Contrast', a.contrast, CONTRAST, 'Solid dark panels, white outlines and brighter text.')}
        ${this.seg('colorSafe', 'Colours', a.colorSafe, COLORS, 'Blue and orange instead of green and red. Guards on the map also change shape, and the heat meter says its number.')}
        ${this.seg('motion', 'Motion', a.motion, MOTION, 'Less screen shake, no field-of-view kicks, no flicker, a still title screen.')}
      </section>
      ${
        matchMedia('(pointer: coarse)').matches
          ? `<section class="access-sec" aria-labelledby="acc-touch">
        <h2 id="acc-touch">Touch buttons</h2>
        ${this.seg('hand', 'Layout', a.hand, HAND, 'Moves the walking stick, Jump, the big button and the small ones to the other side, for a left thumb. Dragging anywhere to look stays as it is.')}
      </section>`
          : ''
      }
      <section class="access-sec" aria-labelledby="acc-keys">
        <h2 id="acc-keys">Keyboard keys</h2>
        ${
          touchOnly
            ? '<p class="access-help">Changing keys needs a keyboard. The touch buttons already do whatever fits where Lou is.</p>'
            : `<p class="access-help">Choose Change, then press the new key. If another action already uses it, the two swap. Esc, Enter, Tab and Backspace stay as they are. The touch buttons and the controller keep working the same way.</p>
          ${groups.join('')}
          <div class="casino-bet-row"><button type="button" class="action-btn" data-act="reset-keys"${isCustom() ? '' : ' hidden'}>Put every key back</button></div>`
        }
      </section>
      <section class="access-sec" aria-labelledby="acc-pad">
        <h2 id="acc-pad">Controller buttons</h2>
        <p class="access-help">Choose Change, then press the new button on your controller. If another action already uses it, the two swap. Menu cancels. The sticks, L3 (run), R3 (vape tricks) and Menu stay put, and menus keep A to press and B to go back.${isPadPresent() ? '' : ' Connect a controller and press a button on it first.'}</p>
        <ul class="access-keys">${padRows}</ul>
        <div class="casino-bet-row"><button type="button" class="action-btn" data-act="reset-pad"${isPadCustom() ? '' : ' hidden'}>Put every button back</button></div>
      </section>
      <p class="access-status casino-result" role="status" aria-live="polite">${esc(this.status)}</p>
      <div class="casino-footer access-footer">
        <button type="button" class="action-btn" data-act="reset-display">Reset display options</button>
        <button type="button" class="action-btn action-btn--primary" data-act="close">Done <kbd data-nokm>Esc</kbd></button>
      </div>`;
  }
}
