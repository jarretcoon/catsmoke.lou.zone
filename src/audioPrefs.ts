/**
 * The player's sound settings, kept in localStorage like brightness.ts. Four things, all of them heard at once:
 * - Volume: the master slider, in front of every sound the game makes;
 * - Effects: the second slider, for everything that is not music (steps, clicks, cars, ambience, water);
 * - Music: the third, for the generative music bed (sound/music.ts);
 * - Sound on/off: a real mute, for the whole game (effects, background and music);
 * - Background on/off (the [N] key): the place sounds, the wind and the water, without touching the steps or clicks.
 * - Captions on/off: a line of text for each sound that plays (for players who cannot hear it), off by default.
 * Every audio module takes its output from `sound/bus.ts`, which reads these and listens with onVolumeChange().
 */
const VOLUME_KEY = 'smoking-cat-sim.volume';
const EFFECTS_KEY = 'smoking-cat-sim.effects';
const MUSIC_KEY = 'smoking-cat-sim.music';
const SOUND_KEY = 'smoking-cat-sim.sound';
const CAPTIONS_KEY = 'smoking-cat-sim.captions';
/** The background switch has been saved under this key since it began (ambience.ts), so a saved Off still means Off. */
const BACKGROUND_KEY = 'catsmoke.ambience';

const clamp = (v: number) => Math.min(1, Math.max(0, v));

function load(key: string, fallback: number): number {
  try {
    const v = parseFloat(localStorage.getItem(key) ?? '');
    if (Number.isFinite(v)) return clamp(v);
  } catch {
    /* storage blocked: the default */
  }
  return fallback;
}

function save(key: string, v: number, fallback: number): void {
  try {
    if (Math.abs(v - fallback) < 0.005) localStorage.removeItem(key);
    else localStorage.setItem(key, v.toFixed(2));
  } catch {
    /* storage blocked: keep it for this session */
  }
}

let volume = load(VOLUME_KEY, 1);
let effects = load(EFFECTS_KEY, 1);
/** The music starts a little under full: it is a bed, not the show. */
export const MUSIC_DEFAULT = 0.7;
let music = load(MUSIC_KEY, MUSIC_DEFAULT);
let soundOn = (() => {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
})();

let backgroundOn = (() => {
  try {
    return localStorage.getItem(BACKGROUND_KEY) !== 'off';
  } catch {
    return true;
  }
})();

let captionsOn = (() => {
  try {
    return localStorage.getItem(CAPTIONS_KEY) === 'on';
  } catch {
    return false;
  }
})();

const listeners = new Set<() => void>();
const notify = () => {
  for (const fn of listeners) fn();
};

/** The master slider's value, 0-1. */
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
  save(VOLUME_KEY, volume, 1);
  notify();
}

/** The Effects slider's value, 0-1. */
export function getEffects(): number {
  return effects;
}

export function getEffectsGain(): number {
  return effects * effects;
}

export function setEffects(v: number): void {
  if (!Number.isFinite(v)) return;
  effects = clamp(v);
  save(EFFECTS_KEY, effects, 1);
  notify();
}

/** The Music slider's value, 0-1. */
export function getMusic(): number {
  return music;
}

export function getMusicGain(): number {
  return music * music;
}

export function setMusic(v: number): void {
  if (!Number.isFinite(v)) return;
  music = clamp(v);
  save(MUSIC_KEY, music, MUSIC_DEFAULT);
  notify();
}

/** Called whenever a sound setting changes (from any slider or switch). Returns an unsubscribe function. */
export function onVolumeChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Are sound captions on (off until the player turns them on)? */
export function isCaptionsOn(): boolean {
  return captionsOn;
}

export function setCaptionsOn(on: boolean): void {
  if (captionsOn === on) return;
  captionsOn = on;
  try {
    if (on) localStorage.setItem(CAPTIONS_KEY, 'on');
    else localStorage.removeItem(CAPTIONS_KEY);
  } catch {
    /* private mode: just don't remember */
  }
  notify();
}

/** Is the background sound (places, wind, water, the airport's jets) on? */
export function isBackgroundOn(): boolean {
  return backgroundOn;
}

export function setBackgroundOn(on: boolean): void {
  if (backgroundOn === on) return;
  backgroundOn = on;
  try {
    localStorage.setItem(BACKGROUND_KEY, on ? 'on' : 'off');
  } catch {
    /* private mode: just don't remember */
  }
  notify();
}

/** Was the Sound switch left on last time (the default)? */
export function soundWasOn(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
}

/** Is the whole game's sound on right now? Off = every channel is muted. */
export function isSoundOn(): boolean {
  return soundOn;
}

export function setSoundOn(on: boolean): void {
  if (soundOn === on) return;
  soundOn = on;
  saveSoundOn(on);
  notify();
}

export function saveSoundOn(on: boolean): void {
  try {
    if (on) localStorage.removeItem(SOUND_KEY);
    else localStorage.setItem(SOUND_KEY, 'off');
  } catch {
    /* storage blocked: keep it for this session */
  }
}

interface SliderSpec {
  name: string;
  title: string;
  get: () => number;
  set: (v: number) => void;
  /** Where a double-click puts it back (the default). */
  reset: number;
}

/** A labelled range slider ("Volume 100%") for the menu, placed before `anchor`; double-click resets it. */
function mountSlider(spec: SliderSpec, anchor?: Element | null): HTMLLabelElement {
  const label = document.createElement('label');
  label.className = 'action-btn brightness-control';
  label.title = `${spec.title} (double-click to reset)`;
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
  input.setAttribute('aria-label', spec.name);
  input.style.width = '9rem';
  input.style.accentColor = '#ffd36e';
  const show = () => {
    input.value = String(spec.get());
    text.textContent = `${spec.name} ${Math.round(spec.get() * 100)}%`;
  };
  show();
  input.addEventListener('input', () => spec.set(parseFloat(input.value)));
  label.addEventListener('dblclick', () => spec.set(spec.reset));
  onVolumeChange(show);
  label.append(text, input);
  anchor?.before(label);
  return label;
}

/** The master slider ("Volume 100%"). */
export function mountVolumeSlider(anchor?: Element | null): HTMLLabelElement {
  return mountSlider({ name: 'Volume', title: 'Master volume', get: getVolume, set: setVolume, reset: 1 }, anchor);
}

/** The Effects slider: steps, clicks, cars, water and the background sound (not the music). */
export function mountEffectsSlider(anchor?: Element | null): HTMLLabelElement {
  return mountSlider({ name: 'Effects', title: 'Effects volume (steps, clicks, cars, water, background)', get: getEffects, set: setEffects, reset: 1 }, anchor);
}

/** The Music slider: the generative bed that follows Lou (it softens by itself in shops, calls and shows). */
export function mountMusicSlider(anchor?: Element | null): HTMLLabelElement {
  return mountSlider({ name: 'Music', title: 'Music volume', get: getMusic, set: setMusic, reset: MUSIC_DEFAULT }, anchor);
}
