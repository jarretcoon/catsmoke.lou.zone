/**
 * The player's sound settings, kept in localStorage like brightness.ts: the master volume (one slider in the menu,
 * 0-100%, in front of every sound the game makes) and the Sound on/off switch (the background sound's own switch
 * lives in ambience.ts). Every audio module reads getVolumeGain() when it makes its output and listens with
 * onVolumeChange(), so a change is heard at once.
 */
const VOLUME_KEY = 'smoking-cat-sim.volume';
const SOUND_KEY = 'smoking-cat-sim.sound';

const clamp = (v: number) => Math.min(1, Math.max(0, v));

let volume = (() => {
  try {
    const v = parseFloat(localStorage.getItem(VOLUME_KEY) ?? '');
    if (Number.isFinite(v)) return clamp(v);
  } catch {
    /* storage blocked: the default */
  }
  return 1;
})();

const listeners = new Set<() => void>();

/** The slider's value, 0-1. */
export function getVolume(): number {
  return volume;
}

/** The gain to apply for it: squared, so the slider feels even (loudness is not linear in gain). */
export function getVolumeGain(): number {
  return volume * volume;
}

export function setVolume(v: number): void {
  if (!Number.isFinite(v)) return;
  volume = clamp(v);
  try {
    if (volume >= 0.995) localStorage.removeItem(VOLUME_KEY);
    else localStorage.setItem(VOLUME_KEY, volume.toFixed(2));
  } catch {
    /* storage blocked: keep it for this session */
  }
  for (const fn of listeners) fn();
}

/** Called whenever the volume changes (from any slider). Returns an unsubscribe function. */
export function onVolumeChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Was the Sound switch left on last time (the default)? */
export function soundWasOn(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function saveSoundOn(on: boolean): void {
  try {
    if (on) localStorage.removeItem(SOUND_KEY);
    else localStorage.setItem(SOUND_KEY, 'off');
  } catch {
    /* storage blocked: keep it for this session */
  }
}

/** A labelled range slider ("Volume 100%") for the menu, placed before `anchor`; double-click resets it. */
export function mountVolumeSlider(anchor?: Element | null): HTMLLabelElement {
  const label = document.createElement('label');
  label.className = 'action-btn brightness-control';
  label.title = 'Volume (double-click to reset)';
  label.style.display = 'flex';
  label.style.width = 'fit-content';
  label.style.alignItems = 'center';
  label.style.gap = '0.6rem';
  label.style.margin = '0 0 0.7rem';
  const text = document.createElement('span');
  text.style.whiteSpace = 'nowrap';
  text.style.minWidth = '8.5em';
  const input = document.createElement('input');
  input.type = 'range';
  input.min = '0';
  input.max = '1';
  input.step = '0.05';
  input.setAttribute('aria-label', 'Volume');
  input.style.width = '9rem';
  input.style.accentColor = '#ffd36e';
  const show = () => {
    input.value = String(volume);
    text.textContent = `Volume ${Math.round(volume * 100)}%`;
  };
  show();
  input.addEventListener('input', () => setVolume(parseFloat(input.value)));
  label.addEventListener('dblclick', () => setVolume(1));
  onVolumeChange(show);
  label.append(text, input);
  anchor?.before(label);
  return label;
}
