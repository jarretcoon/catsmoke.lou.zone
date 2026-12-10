/**
 * Mouse look settings: sensitivity (a multiplier on the turn per pixel, 1 = the game's own) and "invert vertical look", saved in localStorage.
 * Touch drags ignore both (a finger keeps its own tuning). mountLookSettings() builds the two small controls for the Settings menu.
 */
import { clampSens, LOOK_SENS_MAX, LOOK_SENS_MIN } from './gameCamera';

const KEY_SENS = 'smoking-cat-sim.look-sens';
const KEY_INVERT = 'smoking-cat-sim.look-invert';

let sens = (() => {
  try {
    const v = parseFloat(localStorage.getItem(KEY_SENS) ?? '');
    if (Number.isFinite(v)) return clampSens(v);
  } catch {
    /* storage blocked: use the default */
  }
  return 1;
})();
let invert = (() => {
  try {
    return localStorage.getItem(KEY_INVERT) === '1';
  } catch {
    return false;
  }
})();

const listeners = new Set<() => void>();

export const getLookSens = (): number => sens;
export const getLookInvert = (): boolean => invert;

export function setLookSens(v: number): void {
  if (!Number.isFinite(v)) return;
  sens = clampSens(v);
  try {
    if (Math.abs(sens - 1) < 0.005) localStorage.removeItem(KEY_SENS);
    else localStorage.setItem(KEY_SENS, sens.toFixed(2));
  } catch {
    /* storage blocked: keep it for this session */
  }
  for (const fn of listeners) fn();
}

export function setLookInvert(on: boolean): void {
  invert = on;
  try {
    if (on) localStorage.setItem(KEY_INVERT, '1');
    else localStorage.removeItem(KEY_INVERT);
  } catch {
    /* storage blocked: keep it for this session */
  }
  for (const fn of listeners) fn();
}

/** Two rows ("Mouse look 100%" slider, "Invert vertical look" box), placed just before `anchor` as direct children of the menu section (like the brightness row: the menu's CSS styles that). */
export function mountLookSettings(anchor?: Element | null): HTMLElement {
  const row = (): HTMLLabelElement => {
    const label = document.createElement('label');
    label.className = 'action-btn brightness-control look-settings';
    label.style.display = 'flex';
    label.style.width = 'fit-content';
    label.style.alignItems = 'center';
    label.style.gap = '0.6rem';
    label.style.margin = '0 0 0.7rem';
    return label;
  };
  const sensRow = row();
  sensRow.title = 'How far the view turns for a mouse drag (double-click to reset)';
  const text = document.createElement('span');
  text.style.whiteSpace = 'nowrap';
  text.style.minWidth = '8.5em';
  const input = document.createElement('input');
  input.type = 'range';
  input.min = String(LOOK_SENS_MIN);
  input.max = String(LOOK_SENS_MAX);
  input.step = '0.05';
  input.setAttribute('aria-label', 'Mouse look sensitivity');
  input.style.width = '9rem';
  input.style.accentColor = '#ffd36e';
  sensRow.append(text, input);
  const invRow = row();
  invRow.title = 'Drag up to look down instead of up';
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.setAttribute('aria-label', 'Invert vertical look');
  box.style.accentColor = '#ffd36e';
  const invText = document.createElement('span');
  invText.textContent = 'Invert vertical look';
  invRow.append(invText, box); // label left, box right: the same layout as the rows around it
  const show = () => {
    input.value = String(sens);
    text.textContent = `Mouse look ${Math.round(sens * 100)}%`;
    box.checked = invert;
  };
  show();
  input.addEventListener('input', () => setLookSens(parseFloat(input.value)));
  sensRow.addEventListener('dblclick', () => setLookSens(1));
  box.addEventListener('change', () => setLookInvert(box.checked));
  listeners.add(show);
  anchor?.before(sensRow, invRow);
  return sensRow;
}
