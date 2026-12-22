/**
 * Key remapping, done at the edge: the game keeps reading the default key codes everywhere (main.ts, the phone, the HUD
 * buttons and the controller all press "KeyG" to ride), and this module rewrites the code of a real (trusted) key press
 * before anything else sees it. So a remapped key works exactly like the original, with no changes to the places that
 * read keys, and the synthetic keys the touch buttons and the controller dispatch (isTrusted = false) pass straight
 * through untouched.
 *
 *   physical key  ->  default code of the action it is bound to  (or "Unbound" when the action moved away from it)
 *
 * It also keeps the "[G]" and <kbd>G</kbd> hints in the game's text in step with the bindings.
 * Installed as a side effect of importing it, so its capture listener is the first on window.
 */

import { layoutDiffers, layoutLabel, learnKey, mergedLayout, type LayoutMapLike } from './layoutLabel';

export interface ActionDef {
  id: string;
  label: string;
  group: 'Move' | 'Do' | 'Menus';
  /** The default key code (what the rest of the game reads). */
  code: string;
  /** Other physical keys that also count as this action by default (right Shift sprints too). */
  alts?: string[];
  /** Still remapped while a menu or the phone is open (opening and closing them). */
  ui?: boolean;
}

export const ACTIONS: readonly ActionDef[] = [
  { id: 'forward', label: 'Walk forward', group: 'Move', code: 'KeyW' },
  { id: 'back', label: 'Walk back', group: 'Move', code: 'KeyS' },
  { id: 'left', label: 'Walk left', group: 'Move', code: 'KeyA' },
  { id: 'right', label: 'Walk right', group: 'Move', code: 'KeyD' },
  { id: 'sprint', label: 'Sprint', group: 'Move', code: 'ShiftLeft', alts: ['ShiftRight'] },
  { id: 'jump', label: 'Jump (handbrake in a car)', group: 'Move', code: 'Space' },
  { id: 'smoke', label: 'Smoke, or hold to rip a vape', group: 'Do', code: 'KeyE' },
  { id: 'device', label: 'Switch cig / vape', group: 'Do', code: 'KeyV' },
  { id: 'trick1', label: 'Vape trick: O-rings', group: 'Do', code: 'Digit1' },
  { id: 'trick2', label: 'Vape trick: French inhale', group: 'Do', code: 'Digit2' },
  { id: 'trick3', label: 'Vape trick: ghost', group: 'Do', code: 'Digit3' },
  { id: 'trick4', label: 'Vape trick: tornado', group: 'Do', code: 'Digit4' },
  { id: 'beg', label: 'Beg, or pose for a photo', group: 'Do', code: 'KeyB' },
  { id: 'steal', label: 'Steal cigs', group: 'Do', code: 'KeyQ' },
  { id: 'dance', label: 'Dance', group: 'Do', code: 'KeyX' },
  { id: 'ride', label: 'Ride, sit, get up, jack a car', group: 'Do', code: 'KeyG' },
  { id: 'use', label: 'Gamble, shop, eat, missions', group: 'Do', code: 'KeyF' },
  { id: 'pounce', label: 'Pounce, or skip a ride', group: 'Do', code: 'KeyC' },
  { id: 'flop', label: 'Flop', group: 'Do', code: 'KeyZ' },
  { id: 'honk', label: 'Honk (in a car)', group: 'Do', code: 'KeyH' },
  { id: 'phone', label: "Lou's phone", group: 'Menus', code: 'KeyP', ui: true },
  { id: 'goals', label: 'Hustle goals', group: 'Menus', code: 'KeyJ' },
  { id: 'legend', label: 'Strip Legend', group: 'Menus', code: 'KeyL' },
  { id: 'describe', label: 'Describe my surroundings', group: 'Menus', code: 'KeyY' },
  { id: 'help', label: 'Controls help', group: 'Menus', code: 'Slash', ui: true },
  { id: 'time', label: 'Time of day', group: 'Menus', code: 'KeyT' },
  { id: 'map', label: 'Minimap size', group: 'Menus', code: 'KeyM' },
  { id: 'sound', label: 'Background sound', group: 'Menus', code: 'KeyN' },
  { id: 'hints', label: 'Key hints strip', group: 'Menus', code: 'KeyK' },
  { id: 'reset', label: 'Back to the fountains', group: 'Menus', code: 'KeyR' },
];

const BY_ID = new Map(ACTIONS.map((a) => [a.id, a]));
const BY_DEFAULT = new Map(ACTIONS.map((a) => [a.code, a]));
/** What a key reads as when its action moved to another key: nothing the game listens to. */
const UNBOUND = 'Unbound';
const STORE = 'smoking-cat-sim.keys.v1';

/** Keys the game and the browser need for themselves. */
export function reservedKey(code: string): string | null {
  if (code === 'Escape') return 'Esc is the menu key';
  if (code === 'Enter' || code === 'NumpadEnter') return 'Enter confirms things';
  if (code === 'Tab' || code === 'Backspace') return `${codeLabel(code)} is used to move around menus`;
  if (/^(Control|Alt|Meta|OS)(Left|Right)$/.test(code) || code === 'ContextMenu') return 'That one is used by the browser';
  if (/^F\d{1,2}$/.test(code)) return 'Function keys are used by the browser';
  if (code === 'CapsLock' || code === 'NumLock' || code === 'ScrollLock' || code === 'Pause' || code === 'PrintScreen' || code === 'Unidentified' || code === '' || code === UNBOUND) return "That key can't be used";
  return null;
}

const NAMES: Record<string, string> = {
  Space: 'Space',
  ShiftLeft: 'Shift',
  ShiftRight: 'Right Shift',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Slash: '/',
  Period: '.',
  Comma: ',',
  Semicolon: ';',
  Quote: "'",
  BracketLeft: 'Bracket L',
  BracketRight: 'Bracket R',
  Backslash: 'Backslash',
  IntlBackslash: 'Backslash',
  Minus: '-',
  Equal: '=',
  Backquote: '`',
  Insert: 'Insert',
  Delete: 'Delete',
  Home: 'Home',
  End: 'End',
  PageUp: 'Page Up',
  PageDown: 'Page Down',
  NumpadAdd: 'Num +',
  NumpadSubtract: 'Num -',
  NumpadMultiply: 'Num *',
  NumpadDivide: 'Num /',
  NumpadDecimal: 'Num .',
};

/** The keyboard's own layout (Chrome and Edge give it whole; every browser gives a key's letter once it is pressed): AZERTY prints Z where the game says W. */
let apiLayout: LayoutMapLike | null = null;
const learned = new Map<string, string>();
let layout: LayoutMapLike | null = null;
/** Does this keyboard print other letters than the US ones? Then the hints are rewritten even with every key at its default. */
let layoutOn = false;

/** What a key is called on screen. */
export function codeLabel(code: string): string {
  const printed = layoutLabel(code, layout);
  if (printed && (/^Key[A-Z]$/.test(code) || NAMES[code]?.length === 1)) return printed;
  if (NAMES[code]) return NAMES[code];
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  const np = /^Numpad(\d)$/.exec(code);
  if (np) return `Num ${np[1]}`;
  return code.replace(/([a-z])([A-Z])/g, '$1 $2');
}

// ---------------------------------------------------------------- bindings
/** action id -> the physical key code now bound to it (every action has one; the codes are all different). */
let bound: Record<string, string> = defaults();
/** physical code -> the default code the game should see instead (empty while every key is the default). */
let phys = new Map<string, string>();
/** The same, for the actions that keep working while a menu is open. */
let physUi = new Map<string, string>();
const listeners = new Set<() => void>();

function defaults(): Record<string, string> {
  return Object.fromEntries(ACTIONS.map((a) => [a.id, a.code]));
}

function rebuild(): void {
  phys = new Map();
  physUi = new Map();
  const taken = new Set(Object.values(bound));
  for (const a of ACTIONS) {
    const now = bound[a.id];
    if (now === a.code) continue;
    phys.set(now, a.code);
    if (a.ui) physUi.set(now, a.code);
  }
  // A default key whose action moved away (and that no other action took over) does nothing any more.
  for (const a of ACTIONS) {
    if (bound[a.id] === a.code) continue;
    for (const d of [a.code, ...(a.alts ?? [])]) {
      if (!taken.has(d) && !phys.has(d)) {
        phys.set(d, UNBOUND);
        if (a.ui) physUi.set(d, UNBOUND);
      }
    }
  }
}

function persist(): void {
  try {
    const custom = Object.fromEntries(ACTIONS.filter((a) => bound[a.id] !== a.code).map((a) => [a.id, bound[a.id]]));
    if (Object.keys(custom).length) localStorage.setItem(STORE, JSON.stringify(custom));
    else localStorage.removeItem(STORE);
  } catch {
    /* blocked storage: the bindings last for this visit */
  }
}

function load(): void {
  let raw: unknown = null;
  try {
    const s = localStorage.getItem(STORE);
    raw = s ? JSON.parse(s) : null;
  } catch {
    raw = null;
  }
  const next: Record<string, string> = {};
  const used = new Set<string>();
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    // A saved set must stay one-to-one: the first claim on a key wins, anything odd falls back to the default.
    for (const a of ACTIONS) {
      const c = (raw as Record<string, unknown>)[a.id];
      if (typeof c === 'string' && /^[A-Za-z0-9]{1,16}$/.test(c) && !reservedKey(c) && !used.has(c)) {
        next[a.id] = c;
        used.add(c);
      }
    }
  }
  for (const a of ACTIONS) {
    if (!next[a.id] && !used.has(a.code)) {
      next[a.id] = a.code;
      used.add(a.code);
    }
  }
  // An action whose own key was taken by another action's saved choice gets one of the keys nobody uses.
  for (const a of ACTIONS) {
    if (next[a.id]) continue;
    const spare = ACTIONS.map((x) => x.code).find((c) => !used.has(c));
    next[a.id] = spare ?? a.code;
    used.add(next[a.id]);
  }
  bound = next;
  rebuild();
}

export const keyFor = (id: string): string => bound[id] ?? BY_ID.get(id)?.code ?? '';
export const labelFor = (id: string): string => codeLabel(keyFor(id));
export const isCustom = (): boolean => ACTIONS.some((a) => bound[a.id] !== a.code);
/** Do the hints in the game's text need rewriting: a key moved, or the keyboard prints other letters than the ones the text was written with? */
const hintsRewritten = (): boolean => isCustom() || layoutOn;
export const isRebound = (id: string): boolean => !!BY_ID.has(id) && bound[id] !== BY_ID.get(id)!.code;
export function onKeymapChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function changed(): void {
  rebuild();
  persist();
  retitle();
  syncHints();
  for (const fn of listeners) fn();
}

export interface BindResult {
  ok: boolean;
  /** The other action that had this key and now has the old one. */
  swapped?: ActionDef;
  why?: string;
}

/** Put `code` on an action. If another action had it, the two swap keys, so nothing is ever left without one. */
export function bindKey(id: string, code: string): BindResult {
  const a = BY_ID.get(id);
  if (!a) return { ok: false, why: 'Unknown action' };
  const why = reservedKey(code);
  if (why) return { ok: false, why };
  const old = bound[id];
  if (code === old) return { ok: true };
  const other = ACTIONS.find((o) => o.id !== id && bound[o.id] === code);
  bound[id] = code;
  if (other) bound[other.id] = old;
  changed();
  return { ok: true, swapped: other };
}

export function resetKey(id: string): void {
  const a = BY_ID.get(id);
  if (!a || bound[id] === a.code) return;
  const other = ACTIONS.find((o) => o.id !== id && bound[o.id] === a.code);
  const old = bound[id];
  bound[id] = a.code;
  if (other) bound[other.id] = old; // its key goes back where this one came from
  changed();
}

export function resetAllKeys(): void {
  bound = defaults();
  changed();
}

// ---------------------------------------------------------------- the event rewrite
const held = new Map<string, string>(); // physical code -> what it was turned into, until it comes back up
type Listen = { done: (code: string) => void; cancel: () => void; refuse: (why: string, code: string) => void };
let listening: Listen | null = null;

/** Wait for the next real key press (the remap dialog's "Change"). Esc cancels. */
export function listenForKey(l: Listen): void {
  listening = l;
}
export function stopListening(): void {
  listening = null;
}
export const isListening = (): boolean => listening !== null;

/** True while something other than the game owns the keys: the title card, the intro, photo mode, a menu or a shop. */
function suspended(): boolean {
  const title = document.getElementById('title-screen');
  if (title && !title.hidden) return true;
  if (document.querySelector('.intro:not([hidden])')) return true;
  if (document.getElementById('game-root')?.classList.contains('is-photo')) return true;
  return !!document.querySelector('dialog[open], :popover-open');
}

function shadow(e: KeyboardEvent, code: string): void {
  const key = code === 'Space' ? ' ' : code.startsWith('Key') ? (e.shiftKey ? code.slice(3) : code.slice(3).toLowerCase()) : code.startsWith('Digit') ? code.slice(5) : code === UNBOUND ? 'Unidentified' : e.key;
  try {
    Object.defineProperty(e, 'code', { value: code, configurable: true });
    Object.defineProperty(e, 'key', { value: key, configurable: true });
  } catch {
    /* a browser that won't let an event be changed keeps the physical key */
  }
}

function typing(t: EventTarget | null): boolean {
  return t instanceof HTMLInputElement || t instanceof HTMLSelectElement || t instanceof HTMLTextAreaElement || (t instanceof HTMLElement && t.isContentEditable);
}

function onKey(e: KeyboardEvent): void {
  if (!e.isTrusted) return; // the touch buttons and the controller press default codes already
  // What this key is printed as on this keyboard (a Z where the game says W): read before the key is rewritten below.
  if (e.type === 'keydown' && !e.ctrlKey && !e.altKey && !e.metaKey) {
    const l = learnKey(e.code, e.key);
    if (l && learned.get(e.code) !== l) {
      const shown = codeLabel(e.code);
      learned.set(e.code, l);
      layout ??= mergedLayout(apiLayout, learned);
      if (codeLabel(e.code) !== shown) layoutChanged(); // only a key that prints something new redraws the hints (a US keyboard never does)
    }
  }
  if (listening && e.type === 'keydown') {
    const l = listening;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.code === 'Escape') {
      listening = null;
      l.cancel();
    } else if (e.code === 'Tab' || e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Backspace' || reservedKey(e.code)) {
      l.refuse(reservedKey(e.code) ?? 'That key is used to move around menus', e.code);
    } else {
      listening = null;
      l.done(e.code);
    }
    return;
  }
  const physical = e.code;
  if (e.type === 'keyup') {
    const to = held.get(physical);
    held.delete(physical);
    if (to !== undefined && to !== physical) shadow(e, to);
    return;
  }
  let to = held.get(physical);
  if (to === undefined || !e.repeat) {
    to = undefined;
    if (phys.size && !e.ctrlKey && !e.altKey && !e.metaKey && !typing(e.target)) {
      const table = suspended() ? physUi : phys;
      to = table.get(physical);
    }
    if (to === undefined) held.delete(physical);
    else held.set(physical, to);
  }
  if (to !== undefined && to !== physical) shadow(e, to);
}

/** The labels, hints and key table follow the keyboard's layout once it is known (or changes). */
function layoutChanged(): void {
  layout = mergedLayout(apiLayout, learned);
  layoutOn = layoutDiffers(layout);
  retitle();
  syncHints();
  for (const fn of listeners) fn();
}

function watchLayout(): void {
  const kb = (navigator as Navigator & { keyboard?: { getLayoutMap?: () => Promise<LayoutMapLike>; addEventListener?: (type: string, fn: () => void) => void } }).keyboard;
  if (!kb?.getLayoutMap) return; // Firefox and Safari do not offer it: the letters are learned from key presses instead (onKey)
  const read = () => {
    kb.getLayoutMap!().then(
      (m) => {
        apiLayout = m;
        layoutChanged();
      },
      () => {},
    );
  };
  read();
  kb.addEventListener?.('layoutchange', read);
}

function install(): void {
  load();
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', onKey, true);
  window.addEventListener('blur', () => held.clear());
  // After first paint, once the game's own elements exist.
  const start = () => {
    retitle();
    syncHints();
    watchLayout();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
}

// ---------------------------------------------------------------- hints in the game's text
const TOKEN = /\[([A-Z0-9])\]/g;
const SKIP = '#photo-bar, .photo-help, [data-nokm], script, style, textarea, input';
const srcText = new WeakMap<Text, { src: string; out: string }>();
let hintObserver: MutationObserver | null = null;

/** The default key code a hint letter stands for ("G" -> KeyG, "Space" -> Space) when an action uses it. */
function defaultCodeOf(text: string): string | null {
  const t = text.trim();
  let code: string | null = null;
  if (/^[A-Z]$/.test(t)) code = `Key${t}`;
  else if (/^\d$/.test(t)) code = `Digit${t}`;
  else if (t === 'Space') code = 'Space';
  else if (t === 'Shift') code = 'ShiftLeft';
  else if (t === '/') code = 'Slash';
  return code && BY_DEFAULT.has(code) ? code : null;
}

/** The label a hint should show for the key the game's text calls `code` (its default). */
export function hintLabel(code: string): string {
  const a = BY_DEFAULT.get(code);
  return a ? codeLabel(bound[a.id]) : codeLabel(code);
}

/** "<kbd>" for a "[G]" in game text; marked with the default key so it can be updated when the bindings change. */
export function kbdHtml(letter: string): string {
  const code = defaultCodeOf(letter);
  if (!code || !hintsRewritten()) return `<kbd>${letter}</kbd>`;
  return `<kbd data-kc="${code}">${hintLabel(code)}</kbd>`;
}

function rewriteKbd(el: HTMLElement): void {
  if (el.closest(SKIP)) return;
  const code = el.dataset.kc ?? defaultCodeOf(el.textContent ?? '');
  if (!code) return;
  if (el.dataset.kc !== code) el.dataset.kc = code;
  const label = hintLabel(code);
  if (el.textContent !== label) el.textContent = label;
}

/**
 * An element's text as the game wrote it, with the "[W]" hints still the default letters. The sweep below rewrites hints in place (so a screen reader
 * hears the real key), and the HUD, which draws its own <kbd> chips from the same text, must start from the original: from "[Z]" it would read the
 * key where Z sits on a US keyboard.
 */
export function sourceText(el: Element): string {
  let out = '';
  for (const c of el.childNodes) {
    if (c.nodeType === Node.TEXT_NODE) {
      const t = c as Text;
      const rec = srcText.get(t);
      out += rec && rec.out === t.data ? rec.src : t.data;
    } else out += c.textContent ?? '';
  }
  return out;
}

function rewriteText(n: Text): void {
  if (!n.data.includes('[')) {
    srcText.delete(n);
    return;
  }
  const rec = srcText.get(n);
  const src = rec && rec.out === n.data ? rec.src : n.data;
  const out = src.replace(TOKEN, (m, k: string) => {
    const code = defaultCodeOf(k);
    return code ? `[${hintLabel(code)}]` : m;
  });
  srcText.set(n, { src, out });
  if (out !== n.data) n.data = out;
}

function sweep(root: Node): void {
  if (root.nodeType === Node.TEXT_NODE) {
    const p = (root as Text).parentElement;
    if (p && !p.closest(SKIP) && !p.closest('kbd')) rewriteText(root as Text);
    return;
  }
  if (!(root instanceof Element)) return;
  if (root.closest(SKIP)) return;
  if (root instanceof HTMLElement && root.tagName === 'KBD') rewriteKbd(root);
  for (const k of root.querySelectorAll<HTMLElement>('kbd')) rewriteKbd(k);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n as Text;
    if (t.data.includes('[') || srcText.has(t)) sweep(t);
  }
}

/** The dialog's own key table shows the real keys; it opts out. */
function syncHints(): void {
  const custom = hintsRewritten();
  if (!hintObserver && !custom && !document.querySelector('kbd[data-kc]')) return;
  if (!hintObserver) {
    hintObserver = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === 'characterData') sweep(r.target);
        else for (const n of r.addedNodes) sweep(n);
      }
    });
  }
  hintObserver.disconnect();
  sweep(document.body);
  hintObserver.takeRecords();
  if (custom) hintObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
  else hintObserver = null;
}

function retitle(): void {
  const k = labelFor('hints');
  for (const el of document.querySelectorAll<HTMLElement>('.kh-close')) {
    el.title = `Hide key hints (${k})`;
    el.setAttribute('aria-label', `Hide key hints (${k})`);
  }
}

install();
