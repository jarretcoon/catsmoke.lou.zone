/**
 * What a key is called on THIS keyboard. The game binds keys by position (KeyW is the key where W sits on a US keyboard), so on a
 * French (AZERTY) keyboard that same key is printed Z, and on Dvorak it is a comma. Pure (no DOM), so the unit check can run it.
 *
 * Two sources, both the keyboard's own words: Chrome and Edge's `navigator.keyboard.getLayoutMap()` (the whole layout, from the start),
 * and what the browser says a key typed (`event.key` for `event.code`), which every browser gives once a key is pressed.
 */

/** Chrome's KeyboardLayoutMap, cut down to what is read. */
export interface LayoutMapLike {
  get(code: string): string | undefined;
}

/** Key codes whose printed character is a letter or a mark (the others, Space or Shift or an arrow, are the same on every keyboard). */
const MARKS = new Set(['Backquote', 'Minus', 'Equal', 'Semicolon', 'Quote', 'Comma', 'Period', 'Slash']);

/** The label the layout prints for this key: a letter in capitals, a mark as it is; null for a key it does not say. */
export function layoutLabel(code: string, map: LayoutMapLike | null | undefined): string | null {
  if (!map || !(/^Key[A-Z]$/.test(code) || MARKS.has(code))) return null;
  const v = map.get(code);
  if (typeof v !== 'string' || [...v].length !== 1) return null; // a dead key or no answer
  return v.toUpperCase();
}

/** Does any letter key print something other than its US letter (AZERTY, QWERTZ, Dvorak, Colemak, Cyrillic...)? */
export function layoutDiffers(map: LayoutMapLike | null | undefined): boolean {
  if (!map) return false;
  for (let i = 0; i < 26; i++) {
    const letter = String.fromCharCode(65 + i);
    const printed = layoutLabel(`Key${letter}`, map);
    if (printed && printed !== letter) return true;
  }
  return false;
}

/** From a key press: what `event.key` says about `event.code`. Only a single letter or mark counts (not 'Dead', 'Process' or a digit); capitals either way. */
export function learnKey(code: string, key: string): string | null {
  if (!(/^Key[A-Z]$/.test(code) || MARKS.has(code))) return null;
  if ([...key].length !== 1 || /\s/.test(key) || /\d/.test(key)) return null;
  return key.toUpperCase();
}

/** A layout read from the keyboard API, with what has been learned from key presses laid over it. */
export function mergedLayout(api: LayoutMapLike | null | undefined, learned: ReadonlyMap<string, string>): LayoutMapLike {
  return { get: (code: string) => learned.get(code) ?? api?.get(code) };
}
