import { deviceClass, loadSeconds } from './loading';
import { StatsCollector, hardwareBands, reportingAllowed, type Mode } from './statsCollect';

// Anonymous game stats (README "Stats"). A report is a handful of coarse fields, sent with sendBeacon to
// /api/stats (worker/index.ts writes it to Cloudflare Analytics Engine) when the tab is hidden or closed, and
// at most every 5 minutes while playing. No IDs, cookies, storage, user agents or fingerprints: nothing here
// can tie two reports to the same person. Do Not Track / Global Privacy Control = nothing is sent, and a browser driven
// by a test tool (navigator.webdriver) sends nothing unless asked with ?stats=1, so the numbers are real players'.
// Never throws and never logs: if /api/stats isn't there (vite dev, the PR check), the reports just go nowhere.
// Schema s2 (statsCollect.ts counts, worker/index.ts lays them out): the frame-time histogram, seconds by mode, miles, a few
// counts and menus used, and one coarse hardware line in a visit's first report.

/** Set by vite.config.ts: the commit the build came from (short sha), else the build time. */
declare const __GAME_VERSION__: string;

/** The hardware line (screen, memory and core bands, graphics maker) in a visit's first report. One switch: false and it is neither read nor sent (README "Stats" and public/privacy.html name it). */
const HARDWARE_BANDS = true;

export interface StatsSource {
  started: () => boolean;
  quality: () => string;
  /** `auto`, or the level the player pinned. */
  qualityChoice: () => string;
  zone: () => string;
  goalsDone: () => readonly string[];
  missionsDone: () => readonly string[];
  /** The mission in progress ('' for none). */
  mission: () => string;
  /** What Lou is doing now: on foot, driving, inside an interior, or in a menu or the phone. */
  mode: () => Mode;
  /** Where Lou is (his car, when driving), in metres: x and z. Called every frame: returns an object that already exists (no `{ x, z }` made on the spot). */
  position: () => { x: number; z: number };
  /** In a car right now (called every frame: a flag, nothing looked up). */
  driving: () => boolean;
  /** Wanted level now (0 to 5). */
  stars: () => number;
  /** The game's own lifetime counters (the save's play statistics, plus the cosmetics owned): read, never written. */
  counters: () => Readonly<Record<string, number>>;
  /** The cosmetics Lou has on. */
  wearing: () => readonly string[];
  /** Menus open right now, and settings changed from their defaults, as feature tokens (statsCollect.ts FEAT_TOKENS). */
  features: () => readonly string[];
}

const ENDPOINT = `${import.meta.env.BASE_URL}api/stats`;
const TIMED_REPORT_MS = 5 * 60 * 1000;

function enabled(): boolean {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };
  const w = window as Window & { doNotTrack?: string };
  // The rules are statsCollect.ts reportingAllowed (and, for load pings and crash reports, the same ones in public/boot.js): Do Not Track and Global
  // Privacy Control send nothing; ?stats=0 sends nothing; a dev server, the PR-check build and a browser driven by a test tool (Playwright, Puppeteer,
  // Selenium: navigator.webdriver) stay quiet unless asked (?stats=1), so they never pollute the numbers.
  return reportingAllowed({
    dnt: n.doNotTrack === '1' || w.doNotTrack === '1' || n.msDoNotTrack === '1',
    gpc: n.globalPrivacyControl === true,
    beacon: typeof n.sendBeacon === 'function',
    force: new URLSearchParams(location.search).get('stats'),
    quietBuild: import.meta.env.DEV || import.meta.env.MODE === 'check',
    webdriver: n.webdriver === true,
  });
}

/** labels[i] for the first edge above v (labels has one more entry than edges: the last is "above them all"). */
function bucket(v: number, edges: number[], labels: string[]): string {
  const i = edges.findIndex((e) => v < e);
  return labels[i < 0 ? labels.length - 1 : i];
}

function loadBucket(): string {
  const s = loadSeconds();
  if (s === null) return 'loading';
  return bucket(s, [3, 6, 10, 20, 40], ['0-3s', '3-6s', '6-10s', '10-20s', '20-40s', '40s+']);
}

function fpsBucket(samples: number[]): string {
  if (!samples.length) return 'none';
  const sorted = [...samples].sort((a, b) => a - b);
  return bucket(sorted[sorted.length >> 1], [20, 30, 45, 58, 90], ['<20', '20-30', '30-45', '45-58', '58-90', '90+']);
}

function lengthBucket(playSeconds: number, started: boolean): string {
  if (!started && playSeconds === 0) return 'title';
  return bucket(playSeconds / 60, [1, 5, 15, 30, 60], ['0-1m', '1-5m', '5-15m', '15-30m', '30-60m', '60m+']);
}

/** The hardware bands of this machine (coarse: statsCollect.ts hardwareBands), or '' when the switch is off. */
function hardwareLine(): string {
  if (!HARDWARE_BANDS) return '';
  try {
    const gpu = (window as unknown as { __catCtx?: () => { gpu?: string } }).__catCtx?.().gpu ?? 'other';
    const n = navigator as Navigator & { deviceMemory?: number };
    return hardwareBands({ screenWidth: screen.width, memoryGb: n.deviceMemory, cores: navigator.hardwareConcurrency, gpu });
  } catch {
    return '';
  }
}

/** The collector of the running visit; `statsNote` before `startStats` (or with stats off) is a no-op. */
let collector: StatsCollector | null = null;

/** Count one thing the game does (a menu opened, an item bought): `kind` and `key` are checked against statsCollect.ts's fixed lists. Never throws. */
export function statsNote(kind: 'feat' | 'ev', key: string, n = 1): void {
  try {
    collector?.note(kind, key, n);
  } catch {
    /* stats must never break the game */
  }
}

export function startStats(src: StatsSource): void {
  try {
    if (!enabled()) return;
  } catch {
    return;
  }
  const device = deviceClass();
  const col = new StatsCollector('');
  collector = col;
  let hwSent = false;
  let seq = 0;
  let sentAt = performance.now();
  let everSent = false;
  let playTotal = 0; // seconds played (game started, tab visible) this page visit
  let playSince = 0; // ... since the last report
  let zoneTime = new Map<string, number>();
  let fps: number[] = [];
  let goalsSeen = new Set(src.goalsDone());
  let missionsSeen = new Set(src.missionsDone());
  col.counters(src.counters()); // the baseline: what the save already holds is not this visit's

  const fresh = (list: readonly string[], seen: Set<string>): { ids: string[]; seen: Set<string> } => {
    if (list.length < seen.size) seen = new Set(); // a new game started: count its completions afresh
    const ids = list.filter((id) => !seen.has(id));
    for (const id of ids) seen.add(id);
    return { ids, seen };
  };

  const send = (why: 'hide' | 'exit' | 'timer') => {
    try {
      const goals = fresh(src.goalsDone(), goalsSeen);
      const missions = fresh(src.missionsDone(), missionsSeen);
      goalsSeen = goals.seen;
      missionsSeen = missions.seen;
      // After the first report, only send when something happened since the last one.
      if (everSent && playSince < 1 && !goals.ids.length && !missions.ids.length) return;
      const zones = [...zoneTime].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([z]) => z.slice(0, 48));
      col.counters(src.counters());
      col.wearing(src.wearing());
      col.quality(src.quality(), src.qualityChoice());
      if (!hwSent) {
        hwSent = true;
        col.setHardware(hardwareLine());
      }
      const win = col.snapshot();
      const report = {
        s: 2,
        ver: __GAME_VERSION__,
        dev: device,
        q: src.quality(),
        load: loadBucket(),
        fps: fpsBucket(fps),
        len: lengthBucket(playTotal, src.started()),
        zones,
        missions: missions.ids.slice(0, 12),
        goals: goals.ids.slice(0, 12),
        seq: Math.min(999, ++seq),
        why,
        play: Math.round(playSince / 6) / 10,
        started: src.started(),
        ...win,
        last: src.zone().slice(0, 48),
        lm: src.mission(),
      };
      everSent = true;
      sentAt = performance.now();
      playSince = 0;
      zoneTime = new Map();
      fps = [];
      navigator.sendBeacon(ENDPOINT, JSON.stringify(report));
    } catch {
      /* stats must never break the game */
    }
  };

  // Frame rate: one sample per second of play, and every frame's length in the six buckets (an extra rAF callback costs nothing measurable).
  let frames = 0;
  let frameStart = performance.now();
  let lastFrame = 0;
  const countFrame = (now: number) => {
    frames++;
    const playing = src.started() && !document.hidden;
    if (playing && lastFrame > 0) {
      const p = src.position();
      col.frame(now - lastFrame, p.x, p.z, src.driving());
    }
    lastFrame = playing ? now : 0;
    if (now - frameStart >= 1000) {
      if (playing && fps.length < 600) fps.push((frames * 1000) / (now - frameStart));
      frames = 0;
      frameStart = now;
    }
    requestAnimationFrame(countFrame);
  };
  requestAnimationFrame(countFrame);

  // Where Lou spends his time, and how long the game is played: sampled every 2 s while visible.
  window.setInterval(() => {
    try {
      if (document.hidden || !src.started()) return;
      playTotal += 2;
      playSince += 2;
      const z = src.zone();
      if (z) zoneTime.set(z, (zoneTime.get(z) ?? 0) + 2);
      col.tick(src.mode(), 2);
      col.wantedNow(src.stars());
      col.quality(src.quality(), src.qualityChoice()); // looked at here, not only when a report goes out, so a step down and back up between two reports is still two steps
      if (performance.now() - sentAt >= TIMED_REPORT_MS) send('timer');
    } catch {
      /* ignore */
    }
  }, 2000);

  // Menus open and settings changed, a gamepad or a touch screen in use: looked at twice a second while playing (a menu open for less than that is not a use).
  window.setInterval(() => {
    try {
      if (document.hidden || !src.started()) return;
      for (const token of src.features()) col.note('feat', token);
      const pads = navigator.getGamepads?.() ?? [];
      for (const p of pads) {
        if (p && (p.buttons.some((b) => b.pressed) || p.axes.some((a) => Math.abs(a) > 0.5))) col.note('feat', 'pad');
      }
    } catch {
      /* ignore */
    }
  }, 500);
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'touch') col.note('feat', 'touch');
    },
    { passive: true, capture: true }
  );

  document.addEventListener('visibilitychange', () => {
    col.gap();
    lastFrame = 0;
    if (document.visibilityState === 'hidden') send('hide');
  });
  window.addEventListener('pagehide', () => send('exit'));
}
