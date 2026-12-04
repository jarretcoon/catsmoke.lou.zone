/**
 * The controller's button map: which pad button does each of the game's actions. The pad presses the same keys the
 * keyboard does (src/gamepad.ts), so the map is a permutation: 13 buttons, 13 actions, and choosing a button that
 * another action holds swaps the two. Saved on this device. Nothing here touches the DOM or the pad itself.
 *
 * Fixed on purpose: both sticks, L3 (sprint), R3 (the vape-trick chord), Menu (pause), and in menus A presses and B backs
 * out (a menu has to stay reachable whatever the map says). The phone camera keeps its own buttons too.
 */

/** Which printed labels the controller's buttons carry (the standard mapping is by position: index 0 is the bottom button). */
export type PadLayout = 'xbox' | 'playstation' | 'switch';

export function detectLayout(id: string): PadLayout {
  if (/054c|dualshock|dualsense|playstation|ps[3-5]\b|wireless controller/i.test(id) && !/xbox/i.test(id)) return 'playstation';
  if (/057e|pro controller|joy-?con|switch/i.test(id)) return 'switch';
  return 'xbox';
}

/** The label a controller button carries on each kind of pad (the HUD's own letters are the Xbox ones). */
const PAD_LABELS: Record<PadLayout, Record<string, string>> = {
  xbox: {},
  playstation: { A: '✕', B: '○', X: '□', Y: '△', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2' },
  switch: { A: 'B', B: 'A', X: 'Y', Y: 'X', LB: 'L', RB: 'R', LT: 'ZL', RT: 'ZR' },
};
/** What a screen reader should say for a label that is a shape or a symbol. */
const SPOKEN: Record<string, string> = { '✕': 'Cross', '○': 'Circle', '□': 'Square', '△': 'Triangle', '⧉': 'View', '▲': 'D-pad up', '▼': 'D-pad down', '◀': 'D-pad left', '▶': 'D-pad right' };

/** The 13 buttons an action can sit on (indexes of the standard mapping), with the Xbox label and the HUD chip colour. */
export const PAD_BUTTONS: { i: number; xbox: string; css: string }[] = [
  { i: 0, xbox: 'A', css: 'a' },
  { i: 1, xbox: 'B', css: 'b' },
  { i: 2, xbox: 'X', css: 'x' },
  { i: 3, xbox: 'Y', css: 'y' },
  { i: 4, xbox: 'LB', css: 'sh' },
  { i: 5, xbox: 'RB', css: 'sh' },
  { i: 6, xbox: 'LT', css: 'sh' },
  { i: 7, xbox: 'RT', css: 'sh' },
  { i: 8, xbox: '⧉', css: 'sh' },
  { i: 12, xbox: '▲', css: 'sh' },
  { i: 13, xbox: '▼', css: 'sh' },
  { i: 14, xbox: '◀', css: 'sh' },
  { i: 15, xbox: '▶', css: 'sh' },
];
const BUTTON = new Map(PAD_BUTTONS.map((b) => [b.i, b]));

/** The keys the pad can press on foot, each with the button that presses it out of the box. */
const DEFAULTS: Record<string, number> = { Space: 0, KeyG: 1, KeyE: 2, KeyF: 3, KeyB: 4, KeyQ: 5, KeyC: 6, KeyX: 7, KeyV: 14, KeyZ: 15, KeyT: 12, KeyM: 13, KeyP: 8 };
export const PAD_CODES = Object.keys(DEFAULTS);

const STORE = 'smoking-cat-sim.padmap.v1';

function load(): Record<string, number> {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) ?? 'null') as Record<string, unknown> | null;
    if (!raw || typeof raw !== 'object') return { ...DEFAULTS };
    const out: Record<string, number> = {};
    const used = new Set<number>();
    for (const c of PAD_CODES) {
      const v = raw[c];
      if (typeof v !== 'number' || !BUTTON.has(v) || used.has(v)) return { ...DEFAULTS };
      out[c] = v;
      used.add(v);
    }
    return out;
  } catch {
    return { ...DEFAULTS };
  }
}

let map = load();
let byButton: Record<number, string> | null = null;
const listeners = new Set<() => void>();
let layout: PadLayout = 'xbox';
let present = false;

function changed(): void {
  byButton = null;
  try {
    if (isPadCustom()) localStorage.setItem(STORE, JSON.stringify(map));
    else localStorage.removeItem(STORE);
  } catch {
    // private mode: the map still works for this visit
  }
  for (const f of listeners) f();
}

export const onPadMapChange = (f: () => void): void => void listeners.add(f);

/** The button that presses this key. */
export const padButtonFor = (code: string): number => map[code] ?? DEFAULTS[code];

/** Button index to key code, for the pad loop. */
export function padKeysByButton(): Record<number, string> {
  if (!byButton) byButton = Object.fromEntries(PAD_CODES.map((c) => [map[c], c]));
  return byButton;
}

export const isPadCustom = (): boolean => PAD_CODES.some((c) => map[c] !== DEFAULTS[c]);

/** Put this key on that button; the key that held the button takes the one this key leaves. */
export function setPadButton(code: string, button: number): { swapped?: string } {
  if (!BUTTON.has(button) || !(code in DEFAULTS)) return {};
  const old = map[code];
  if (old === button) return {};
  const other = PAD_CODES.find((c) => map[c] === button);
  map[code] = button;
  if (other) map[other] = old;
  changed();
  return other ? { swapped: other } : {};
}

export function resetPadMap(): void {
  map = { ...DEFAULTS };
  changed();
}

// ---------------------------------------------------------------- how the buttons read
export function setPadLayout(l: PadLayout): void {
  if (l === layout) return;
  layout = l;
  for (const f of listeners) f();
}
export const getPadLayout = (): PadLayout => layout;

/** The label this kind of pad prints for an Xbox label ("RB" -> "R1" on a PlayStation pad). */
export const padLabel = (xbox: string): string => PAD_LABELS[layout][xbox] ?? xbox;

/** The chip for the button that presses a key: [label, chip colour]. */
export function padChip(code: string): [string, string] | null {
  const b = BUTTON.get(padButtonFor(code));
  return b ? [padLabel(b.xbox), b.css] : null;
}

/** The same for a key letter in game text ("[G]"); the horn in a car sits on the smoke button. */
export function padGlyph(letter: string): [string, string] | null {
  const code = letter === 'H' ? 'KeyE' : `Key${letter}`;
  return code in DEFAULTS ? padChip(code) : null;
}

/** The button's name for a screen reader. */
export function padSpoken(code: string): string {
  const b = BUTTON.get(padButtonFor(code));
  if (!b) return '';
  const l = padLabel(b.xbox);
  return SPOKEN[l] ?? `${l} button`;
}

// ---------------------------------------------------------------- waiting for a button press (the settings dialog)
export const setPadPresent = (on: boolean): void => void (present = on);
export const isPadPresent = (): boolean => present;

interface Listener {
  done(button: number): void;
  /** A button that can't be chosen (L3, R3, an unlisted one). */
  refuse(button: number): void;
  cancel(): void;
}
let listener: Listener | null = null;
let timer = 0;

/** The next pad button pressed goes to `done`; Menu or a quiet 10 seconds cancels. */
export function listenForPadButton(l: Listener): void {
  stopListeningPad();
  listener = l;
  timer = window.setTimeout(() => {
    const cur = listener;
    stopListeningPad();
    cur?.cancel();
  }, 10000);
}

export function stopListeningPad(): void {
  window.clearTimeout(timer);
  listener = null;
}

export const isListeningPad = (): boolean => listener !== null;

/** Called by the pad loop for each newly pressed button while listening. */
export function feedPadButton(button: number): void {
  const l = listener;
  if (!l) return;
  if (button === 9) {
    stopListeningPad();
    l.cancel();
  } else if (BUTTON.has(button)) {
    stopListeningPad();
    l.done(button);
  } else {
    l.refuse(button);
  }
}
