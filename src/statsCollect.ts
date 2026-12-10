// The numbers a stats report is made of (README "Stats", schema s2). Pure: no DOM, no storage, no timers, so the test can drive it frame by frame.
// Everything lives in memory for the page visit and is handed over (and reset) by `snapshot()` when a report is sent. Nothing here can tie two
// reports to one person: counts, seconds and bands only, no ids, and the one hardware line goes in the visit's first report only.

/** Frame-time buckets in ms: <=17 (60 fps and up), 17-25, 25-34 (about 30 fps), 34-50, 50-100, >100 (a hitch). Counts add up across reports, so any percentile is exact over any set of them. */
export const FRAME_EDGES_MS = [17, 25, 34, 50, 100] as const;

/** The rules for sending anything at all (stats, and the same ones in public/boot.js for load pings and crash reports; stats-s2.test.mjs runs both through every case). */
export interface ReportingEnv {
  /** Do Not Track (any spelling) or Global Privacy Control. */
  dnt: boolean;
  gpc: boolean;
  /** The browser has sendBeacon. */
  beacon: boolean;
  /** The value of `?stats=` ('0', '1' or anything else, null when absent). */
  force: string | null;
  /** A dev server or the PR-check build. */
  quietBuild: boolean;
  /** `navigator.webdriver === true`: a browser driven by a test tool, not a player. */
  webdriver: boolean;
}
export function reportingAllowed(e: ReportingEnv): boolean {
  if (e.dnt || e.gpc || !e.beacon) return false;
  if (e.force === '0') return false;
  if (e.quietBuild || e.webdriver) return e.force === '1';
  return true;
}
export const MODES = ['foot', 'drive', 'interior', 'menu'] as const;
export type Mode = (typeof MODES)[number];

/** Counts of things done, from a fixed list (the worker checks the same list). */
export const EV_KEYS = ['steals', 'begs', 'shop', 'interiors', 'knockdowns', 'props', 'smokes', 'rides', 'seats'] as const;
/** Menus and settings used, input types and the quality mode, from a fixed list (`wear:<id>` for what Lou had on is the one open entry). */
export const FEAT_TOKENS = ['menu', 'shop', 'phone', 'legend', 'casino', 'bowling', 'food', 'access', 'map', 'goals', 'sound', 'mouselook', 'invert', 'quality-changed', 'q-pinned', 'pad', 'touch'] as const;
export const WEAR_ID = /^[a-z0-9-]{1,32}$/;
export const MAX_FEAT = 24;
export const MAX_WEAR = 6;
export const HW_RE = /^scr=(S|M|L|XL);mem=(2|4|8|\?);cpu=(1-4|5-8|9-16|17\+);gpu=(nvidia|amd|intel|apple|qualcomm|arm|software|other)$/;

const LEVELS = ['low', 'medium', 'high', 'ultra'];
const MILE_M = 1609.344;
/** A step of this many metres in one frame is a teleport or a ride jump, not walking. */
const JUMP_M = 50;

/** What the game's own saved counters are called, and how each becomes an event count (more than one can feed one). */
const EV_FROM: Record<(typeof EV_KEYS)[number], readonly string[]> = {
  steals: ['steals', 'casinoSteals'],
  begs: ['begs'],
  shop: ['cosmeticsOwned'],
  interiors: [],
  knockdowns: ['knockdowns'],
  props: ['propsSmashed'],
  smokes: ['cigsSmoked'],
  rides: ['deuceRides', 'highRollerRides', 'gondolaRides'],
  seats: ['seatsTaken'],
};

const sumOf = (c: Readonly<Record<string, number>>, keys: readonly string[]): number => keys.reduce((a, k) => a + (Number.isFinite(c[k]) ? c[k] : 0), 0);

/** The screen, memory and core bands and the graphics maker of this machine, coarse on purpose (3 to 8 values each). */
export function hardwareBands(i: { screenWidth: number; memoryGb: number | undefined; cores: number | undefined; gpu: string }): string {
  const scr = i.screenWidth >= 2560 ? 'XL' : i.screenWidth >= 1920 ? 'L' : i.screenWidth >= 1280 ? 'M' : 'S';
  const mem = i.memoryGb === undefined || !(i.memoryGb > 0) ? '?' : i.memoryGb <= 2 ? '2' : i.memoryGb <= 4 ? '4' : '8';
  const c = i.cores ?? 0;
  const cpu = c >= 17 ? '17+' : c >= 9 ? '9-16' : c >= 5 ? '5-8' : '1-4';
  const gpu = /^(nvidia|amd|intel|apple|qualcomm|arm|software)$/.test(i.gpu) ? i.gpu : 'other';
  return `scr=${scr};mem=${mem};cpu=${cpu};gpu=${gpu}`;
}

export interface StatsWindow {
  /** Frames drawn while playing, by the six frame-time buckets. */
  fh: number[];
  /** Auto-quality steps down and up since the last report. */
  qd: number;
  qu: number;
  /** Seconds on foot, driving, inside an interior, in a menu or the phone. */
  t: number[];
  /** Miles walked, miles driven (0.01 steps). */
  mi: number[];
  cars: number;
  busted: number;
  /** The highest wanted level (0 to 5) reached since the last report. */
  stars: number;
  /** The hardware line: in the visit's first report only. */
  hw?: string;
  feat: string[];
  ev: Record<string, number>;
}

export class StatsCollector {
  // The per-frame state is plain numbers and typed arrays made once: `frame()` runs every frame and allocates nothing.
  private fh = new Uint32Array(6);
  private t = [0, 0, 0, 0];
  private walked = 0;
  private driven = 0;
  private qd = 0;
  private qu = 0;
  private stars = 0;
  private feat = new Set<string>();
  private ev = new Map<string, number>();
  private cars = 0;
  private busted = 0;
  private base: Record<string, number> | null = null;
  private px = NaN;
  private pz = NaN;
  private lastMode: Mode | null = null;
  private lastLevel: string | null = null;
  private lastChoice: string | null = null;
  private pinned = false;
  private wear: string[] = [];
  private wearSent = '';
  private hwPending: string;

  constructor(hardware = '') {
    this.hwPending = hardware;
  }

  /** The hardware line for the visit's first report (anything that is not a valid line is dropped by the worker). */
  setHardware(line: string): void {
    this.hwPending = line;
  }

  /** One frame of play: how long it took, where Lou (or his car) is, and whether he is driving. Runs every frame: no allocation, no closure, no array method (stats-s2.test.mjs pins that). */
  frame(ms: number, x: number, z: number, driving: boolean): void {
    if (ms > 0 && ms < 10000) {
      // the six buckets of FRAME_EDGES_MS, as a chain of compares (a lookup through an array method would make a closure each frame)
      const i = ms < 17 ? 0 : ms < 25 ? 1 : ms < 34 ? 2 : ms < 50 ? 3 : ms < 100 ? 4 : 5;
      this.fh[i]++;
    }
    const dx = x - this.px;
    const dz = z - this.pz;
    const d = Math.sqrt(dx * dx + dz * dz); // NaN when either point is not known (after a gap): not less than the jump limit, so not counted
    if (d < JUMP_M) {
      if (driving) this.driven += d;
      else this.walked += d;
    }
    this.px = x;
    this.pz = z;
  }

  /** The page was hidden or paused: the next frame is not measured, and the step across the gap is not a walk. */
  gap(): void {
    this.px = NaN;
    this.pz = NaN;
  }

  /** Time passes in a mode (called every couple of seconds while playing). Entering an interior counts one. */
  tick(mode: Mode, seconds: number): void {
    this.t[MODES.indexOf(mode)] += seconds;
    if (mode === 'interior' && this.lastMode !== 'interior') this.ev.set('interiors', (this.ev.get('interiors') ?? 0) + 1);
    this.lastMode = mode;
  }

  note(kind: 'feat' | 'ev', key: string, n = 1): void {
    if (kind === 'feat') {
      if ((FEAT_TOKENS as readonly string[]).includes(key)) this.feat.add(key);
    } else if ((EV_KEYS as readonly string[]).includes(key)) this.ev.set(key, (this.ev.get(key) ?? 0) + n);
  }

  /** The quality level now, and the choice behind it (`auto` or a pinned level): Auto's own steps are counted, a pick from the menu is a feature. */
  quality(level: string, choice: string): void {
    if (this.lastChoice !== null && choice !== this.lastChoice) this.feat.add('quality-changed');
    else if (this.lastLevel !== null && level !== this.lastLevel && choice === 'auto') {
      if (LEVELS.indexOf(level) < LEVELS.indexOf(this.lastLevel)) this.qd++;
      else this.qu++;
    }
    this.lastLevel = level;
    this.lastChoice = choice;
    this.pinned = choice !== 'auto';
  }

  wantedNow(stars: number): void {
    if (stars > this.stars) this.stars = Math.min(5, Math.floor(stars));
  }

  wearing(ids: readonly string[]): void {
    this.wear = ids.filter((id) => WEAR_ID.test(id)).slice(0, MAX_WEAR);
  }

  /** The game's saved counters (lifetime): what changed since the last call is what happened. The first call is the baseline; a counter that went down is a new game. */
  counters(c: Readonly<Record<string, number>>): void {
    const cur: Record<string, number> = { carsStolen: sumOf(c, ['carsStolen']), busted: sumOf(c, ['busted']) };
    for (const k of EV_KEYS) if (EV_FROM[k].length) cur[k] = sumOf(c, EV_FROM[k]);
    if (this.base) {
      for (const k of Object.keys(cur)) {
        if (cur[k] < (this.base[k] ?? 0)) this.base[k] = 0; // a new game: count what it has done so far
        const d = cur[k] - (this.base[k] ?? 0);
        if (d <= 0) continue;
        if (k === 'carsStolen') this.cars += d;
        else if (k === 'busted') this.busted += d;
        else this.ev.set(k, (this.ev.get(k) ?? 0) + d);
      }
    }
    this.base = cur;
  }

  /** What happened since the last snapshot, and a fresh start. */
  snapshot(): StatsWindow {
    const feat = [...this.feat];
    if (this.pinned) feat.push('q-pinned');
    const wearKey = this.wear.join(',');
    if (wearKey !== this.wearSent && this.wear.length) {
      for (const id of this.wear) feat.push(`wear:${id}`);
      this.wearSent = wearKey;
    }
    const ev: Record<string, number> = {};
    for (const k of EV_KEYS) {
      const n = this.ev.get(k) ?? 0;
      if (n > 0) ev[k] = Math.min(99, n);
    }
    const out: StatsWindow = {
      fh: Array.from(this.fh, (n) => Math.min(1e6, n)),
      qd: Math.min(20, this.qd),
      qu: Math.min(20, this.qu),
      t: this.t.map((s) => Math.min(3600, Math.round(s))),
      mi: [this.walked, this.driven].map((d) => Math.min(99, Math.round((d / MILE_M) * 100) / 100)),
      cars: Math.min(99, this.cars),
      busted: Math.min(99, this.busted),
      stars: this.stars,
      feat: [...new Set(feat)].slice(0, MAX_FEAT),
      ev,
    };
    if (this.hwPending) {
      out.hw = this.hwPending;
      this.hwPending = '';
    }
    this.fh.fill(0);
    this.t = [0, 0, 0, 0];
    this.walked = this.driven = 0;
    this.qd = this.qu = this.cars = this.busted = this.stars = 0;
    this.feat = new Set();
    this.ev = new Map();
    return out;
  }
}
