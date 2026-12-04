import * as THREE from 'three';

/**
 * Weather as a system, not a one-off: one shared state that the sky, the fog, the sun, the ground and the particles all
 * read, a setting the player controls, and an "auto" mode that runs the Mojave's real moods over the game's day.
 *
 *   clear   - the Vegas default: a few high streaks, a thin brown haze on the horizon.
 *   cloudy  - a deck of cumulus drifting over the Strip, a softer sun, longer shadows' worth of grey.
 *   dusty   - wind-blown desert dust: tan haze, the sun a pale disc, the far Strip fading out early.
 *   storm   - a monsoon night: dark overcast, rain, wet roads and lightning.
 *
 * Moods ease into each other over tens of seconds, never snap. `auto` mostly sits in clear, wanders into cloudy and
 * dusty, and only ever brews a storm after dark (a rare one), the way the real monsoon builds in the afternoon and
 * breaks at night. The PR check pins `clear` so its views stay the same run to run.
 */
export type WeatherMode = 'auto' | 'clear' | 'cloudy' | 'dusty' | 'storm';
export type WeatherMood = Exclude<WeatherMode, 'auto'>;
export const WEATHER_MODES: readonly WeatherMode[] = ['auto', 'clear', 'cloudy', 'dusty', 'storm'];
export const WEATHER_LABELS: Record<WeatherMode, string> = { auto: 'Auto', clear: 'Clear', cloudy: 'Cloudy', dusty: 'Dusty', storm: 'Storm' };

/** What the sky and the ground are doing right now (all 0..1 unless noted). */
export interface WeatherState {
  /** How much of the sky the cloud deck covers. */
  cloud: number;
  /** How grey and heavy the sky is (storm): darkens the light, flattens the colours. */
  overcast: number;
  /** Dust in the air: tan haze, short sight lines, a pale sun. */
  dust: number;
  /** Rain falling now. */
  rain: number;
  /** How wet the ground is (rises while it rains, dries slowly after). */
  wet: number;
  /** Lightning flash this frame. */
  lightning: number;
  /** Wind in metres per second, x east / y south. */
  wind: THREE.Vector2;
  /** Wind carried clouds: the sky's cloud offset, integrated so a gust never makes the clouds jump. */
  cloudOffset: THREE.Vector2;
  /** The mood the state is easing toward. */
  mood: WeatherMood;
}

interface Target {
  cloud: number;
  overcast: number;
  dust: number;
  rain: number;
  wind: number;
}
const TARGETS: Record<WeatherMood, Target> = {
  clear: { cloud: 0.1, overcast: 0, dust: 0.04, rain: 0, wind: 2.5 },
  cloudy: { cloud: 0.66, overcast: 0.28, dust: 0.05, rain: 0, wind: 5 },
  dusty: { cloud: 0.2, overcast: 0.08, dust: 0.85, rain: 0, wind: 11 },
  storm: { cloud: 1, overcast: 0.95, dust: 0.15, rain: 1, wind: 9 },
};

const KEY = 'smoking-cat-sim.weather';
/** The player asked their system for less motion: softer lightning, no heat shimmer. */
export const REDUCED_MOTION = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMode = (v: unknown): v is WeatherMode => typeof v === 'string' && (WEATHER_MODES as readonly string[]).includes(v);

export class Weather {
  readonly state: WeatherState = {
    cloud: TARGETS.clear.cloud,
    overcast: 0,
    dust: TARGETS.clear.dust,
    rain: 0,
    wet: 0,
    lightning: 0,
    wind: new THREE.Vector2(1.8, 0.8),
    cloudOffset: new THREE.Vector2(12, 4),
    mood: 'clear',
  };
  private mode: WeatherMode = 'auto';
  /** Seconds until auto picks its next mood. */
  private hold = 60;
  private windDir = 0.5;
  private gust = 0;
  private flashes: number[] = [];
  private nextStrike = 8;
  private readonly listeners = new Set<(m: WeatherMode) => void>();
  /** Called when a thunderclap should sound (seconds after the flash; 0 = right now, a near one). */
  onThunder: ((delay: number, loud: number) => void) | null = null;
  private rand = Math.random;

  constructor(opts: { pinned?: WeatherMood } = {}) {
    if (opts.pinned) {
      this.mode = opts.pinned;
      this.rand = (() => {
        let s = 20261203;
        return () => {
          s = (s * 16807) % 2147483647;
          return (s - 1) / 2147483646;
        };
      })();
      this.snapTo(opts.pinned);
      return;
    }
    try {
      const v = localStorage.getItem(KEY);
      if (isMode(v)) this.mode = v;
    } catch {
      /* storage blocked: auto */
    }
    this.snapTo(this.mode === 'auto' ? 'clear' : this.mode);
  }

  getMode(): WeatherMode {
    return this.mode;
  }

  /** The player's (or a test's) choice. A fixed mood starts blending in at once; `auto` keeps the current one and carries on from there. */
  setMode(m: WeatherMode, persist = true): void {
    this.mode = m;
    if (m !== 'auto') this.state.mood = m;
    else this.hold = 45;
    if (persist) {
      try {
        if (m === 'auto') localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, m);
      } catch {
        /* storage blocked: keep it for this session */
      }
    }
    for (const fn of this.listeners) fn(m);
  }

  onChange(fn: (m: WeatherMode) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Jump straight to a mood (no easing): the first frame, and dev shots. */
  snapTo(m: WeatherMood): void {
    const t = TARGETS[m];
    const s = this.state;
    s.mood = m;
    s.cloud = t.cloud;
    s.overcast = t.overcast;
    s.dust = t.dust;
    s.rain = t.rain;
    s.wet = m === 'storm' ? 1 : 0;
    s.lightning = 0;
    this.windDir = 0.5;
    s.wind.set(Math.cos(this.windDir), Math.sin(this.windDir)).multiplyScalar(t.wind);
  }

  /** `night` 0..1, `dayPhase` the game clock; call once a frame. */
  update(dt: number, night: number): void {
    dt = Math.min(dt, 0.25);
    const s = this.state;
    if (this.mode === 'auto') {
      this.hold -= dt;
      if (this.hold <= 0) this.pickAuto(night);
    }
    const t = TARGETS[s.mood];
    const k = (rate: number) => 1 - Math.exp(-dt * rate);
    // Weather builds slower than it clears: a front takes about a minute to arrive.
    const into = s.mood === 'storm' ? 0.03 : 0.045;
    s.cloud += (t.cloud - s.cloud) * k(into);
    s.overcast += (t.overcast - s.overcast) * k(into);
    s.dust += (t.dust - s.dust) * k(into * 0.8);
    // Rain starts only once the sky has closed in, and stops quickly when the storm breaks up.
    const rainTarget = s.mood === 'storm' && s.overcast > 0.55 ? 1 : 0;
    s.rain += (rainTarget - s.rain) * k(rainTarget > s.rain ? 0.06 : 0.1);
    // Roads soak up in ~30 s and take minutes to dry (the real desert dries in an hour; the game rushes).
    if (s.rain > 0.15) s.wet += (1 - s.wet) * k(0.05);
    else s.wet -= s.wet * k(0.012);
    s.wet = THREE.MathUtils.clamp(s.wet, 0, 1);

    // Wind: a steady mood speed with gusts, direction wandering slowly (west-to-east is the Strip's weather).
    this.gust += (this.rand() - 0.5) * dt * 0.8;
    this.gust = THREE.MathUtils.clamp(this.gust, -0.6, 0.9) * (1 - dt * 0.15);
    this.windDir += (this.rand() - 0.5) * dt * 0.05;
    const speed = t.wind * (1 + this.gust * 0.5);
    s.wind.set(Math.cos(this.windDir), Math.sin(this.windDir)).multiplyScalar(speed);
    // Clouds travel at the wind's pace (scaled to sky units), a little slower than the ground gusts.
    s.cloudOffset.x += s.wind.x * dt * 0.0016;
    s.cloudOffset.y += s.wind.y * dt * 0.0016;

    this.updateLightning(dt);
  }

  private pickAuto(night: number): void {
    const r = this.rand();
    let next: WeatherMood;
    const cur = this.state.mood;
    if (cur === 'storm') {
      next = 'cloudy'; // storms break up into cloud first
      this.hold = 40 + this.rand() * 40;
    } else if (night > 0.7 && r < 0.12) {
      next = 'storm';
      this.hold = 110 + this.rand() * 90;
    } else if (r < 0.62) {
      next = 'clear';
      this.hold = 120 + this.rand() * 180;
    } else if (r < 0.84) {
      next = 'cloudy';
      this.hold = 90 + this.rand() * 120;
    } else {
      next = 'dusty';
      this.hold = 80 + this.rand() * 100;
    }
    if (!ENABLED.has(next)) next = 'clear';
    this.state.mood = next;
  }

  private updateLightning(dt: number): void {
    const s = this.state;
    // A strike every 6-20 s while it storms hard; each is a double or triple flicker (a real return stroke flickers).
    if (s.mood === 'storm' && s.rain > 0.5) {
      this.nextStrike -= dt;
      if (this.nextStrike <= 0) {
        this.nextStrike = 6 + this.rand() * 14;
        // One flash, or two a fifth of a second apart (never more than three in a second, the photosensitivity limit); with
        // "reduce motion" on, one soft flash.
        const n = REDUCED_MOTION ? 1 : 1 + Math.floor(this.rand() * 2);
        let at = 0;
        for (let i = 0; i < n; i++) {
          this.flashes.push(at, (0.5 + this.rand() * 0.5) * (REDUCED_MOTION ? 0.4 : 1));
          at += 0.2 + this.rand() * 0.1;
        }
        const near = this.rand();
        // Sound travels at ~1 mile in 5 s: a close one cracks at once, a far one rumbles seconds after.
        this.onThunder?.(near < 0.3 ? 0.15 : 1.5 + near * 5, near < 0.3 ? 1 : 0.5 + (1 - near) * 0.4);
      }
    } else {
      this.nextStrike = Math.min(this.nextStrike, 4);
    }
    // flashes = [delay, strength, delay, strength...] counting down; each lasts ~0.09 s with a fast fall-off
    let flash = 0;
    for (let i = 0; i < this.flashes.length; i += 2) {
      this.flashes[i] -= dt;
      const age = -this.flashes[i];
      if (age >= 0) flash = Math.max(flash, this.flashes[i + 1] * Math.exp(-age * (REDUCED_MOTION ? 7 : 14)));
      if (age > 0.5) {
        this.flashes.splice(i, 2);
        i -= 2;
      }
    }
    s.lightning = Math.min(1, flash);
  }
}

/**
 * The moods auto may choose (a mood joins here when everything it needs is built: cloudy needs only the sky; dusty and
 * storm need the particles, the wet ground and the sound, all in place now).
 */
export const ENABLED = new Set<WeatherMood>(['clear', 'cloudy', 'dusty', 'storm']);

// ------------------------------------------------------------------------------------------------
// What the weather does to the scene's light and colour (called by vegasWorld's atmosphere pass)
// ------------------------------------------------------------------------------------------------

const GREY_TOP = new THREE.Color(0x6d7480);
const GREY_HORIZON = new THREE.Color(0xa3a9b1);
const DUST_TOP = new THREE.Color(0xa8946c);
const DUST_HORIZON = new THREE.Color(0xcfa86c);
const tmp = new THREE.Color();

function desaturate(c: THREE.Color, amount: number): void {
  const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  c.r += (l - c.r) * amount;
  c.g += (l - c.g) * amount;
  c.b += (l - c.b) * amount;
}

/** Grey the sky for overcast and storm, tint it tan for dust (`day` 0..1: the greys follow the time of day). */
export function applyWeatherSky(w: WeatherState, top: THREE.Color, horizon: THREE.Color, day: number): void {
  if (w.overcast > 0.001) {
    desaturate(top, w.overcast * 0.9);
    desaturate(horizon, w.overcast * 0.75);
    top.lerp(tmp.copy(GREY_TOP).multiplyScalar(0.2 + 0.8 * day), w.overcast * 0.45);
    horizon.lerp(tmp.copy(GREY_HORIZON).multiplyScalar(0.18 + 0.82 * day), w.overcast * 0.4);
  }
  if (w.dust > 0.001) {
    top.lerp(tmp.copy(DUST_TOP).multiplyScalar(0.1 + 0.9 * day), w.dust * 0.6);
    horizon.lerp(tmp.copy(DUST_HORIZON).multiplyScalar(0.14 + 0.86 * day), w.dust * 0.82);
  }
}

/**
 * The sun through the weather: passing cloud dims it in slow waves, overcast and dust take most of it away (the
 * sky's own diffuse light stays), lightning flashes light the whole street, dust and rain shorten the sight lines.
 * Runs after the clear-sky values are set each frame, so it only ever scales them.
 */
export function applyWeatherLight(w: WeatherState, t: number, sun: THREE.DirectionalLight, hemi: THREE.HemisphereLight, fog: THREE.FogExp2, scratch: THREE.Color): void {
  const wave = 0.5 + 0.25 * Math.sin(t * 0.11) + 0.25 * Math.sin(t * 0.047 + 1.3);
  const passing = 1 - w.cloud * 0.4 * (1 - wave);
  sun.intensity *= passing * (1 - 0.82 * w.overcast) * (1 - 0.38 * w.dust);
  if (w.dust > 0.001) sun.color.lerp(scratch.setHex(0xffd9a0), w.dust * 0.5);
  hemi.intensity *= 1 + 0.3 * w.overcast + 0.15 * w.dust;
  if (w.lightning > 0.001) {
    hemi.intensity += w.lightning * 2.4;
    sun.intensity += w.lightning * 1.1;
    sun.color.lerp(scratch.setHex(0xc9d4ff), Math.min(1, w.lightning));
  }
  fog.density *= 1 + w.dust * 4.2 + w.overcast * 0.4 + w.rain * 0.7;
}
