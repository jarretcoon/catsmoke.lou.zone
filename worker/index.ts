// catsmoke.lou.zone Worker. The game itself is static assets, served by Workers Static Assets without running
// this code: only /api/* (wrangler.jsonc, assets.run_worker_first) and addresses that are no file (notHere) reach it.
//
// POST /api/stats takes one anonymous report from src/stats.ts and writes it to the Analytics Engine dataset
// "catsmoke_stats" (created on the first write; PR previews use "catsmoke_stats_preview"). Without the STATS
// binding (e.g. a local `wrangler dev` with no Analytics Engine) reports are accepted and dropped.
// Every field is checked against what the game sends and clamped; anything unexpected is dropped. Nothing
// about the visitor is stored: no IP, no user agent, no IDs or cookies. Cloudflare's country code is the only
// thing added here.
//
// POST /api/load takes one tiny anonymous load ping from public/boot.js (a load started, reached Ready, or was left before Ready) and writes it to
// the dataset "catsmoke_loads" (PR previews: "catsmoke_loads_preview"); same rules.
//
// POST /api/error takes one anonymous crash report from public/boot.js (the game's own code threw, or it could not
// start) and writes it to the dataset "catsmoke_errors" (PR previews: "catsmoke_errors_preview"). Same rules as the
// stats: every field is checked against what boot.js sends and clamped, nothing about the visitor is stored (no IP, no
// user agent, no IDs), the message and frames are cut down to text the game itself wrote (README "Crash reports").
//
// Data point layout (keep in step with src/stats.ts, src/statsCollect.ts and the README's "Stats" section). Schema "s2" has all of s1's
// fields in the same places and adds blob17-20 and double4-20; a report with "s": 1 (a tab still open from before a deploy) writes the s1 point.
//   index1   device class: desktop | phone | tablet
//   blob1    report schema: "s1" | "s2"
//   blob2    game version (short commit sha, or the build time)
//   blob3    device class (same as index1, handy in GROUP BY)
//   blob4    graphics quality: low | medium | high | ultra
//   blob5    time to "Ready": 0-3s | 3-6s | 6-10s | 10-20s | 20-40s | 40s+ | loading (left before Ready)
//   blob6    typical frame rate while playing: <20 | 20-30 | 30-45 | 45-58 | 58-90 | 90+ | none
//   blob7    play time so far this visit: title (never started) | 0-1m | 1-5m | 5-15m | 15-30m | 30-60m | 60m+
//   blob8-10 the three zones Lou spent the most time in since the last report (or "")
//   blob11   missions finished since the last report (comma list of mission ids)
//   blob12   goals finished since the last report (comma list of goal ids)
//   blob13   country (ISO code from Cloudflare, "XX" if unknown)
//   blob14   site: live (catsmoke.lou.zone) | preview
//   blob15   why it was sent: hide (tab hidden) | exit (page closed) | timer (every 5 min of play)
//   blob16   got past the title screen: yes | no
//   double1  1 (one report: count reports with SUM(_sample_interval * double1))
//   double2  minutes played since the last report (0-30, tenths)
//   double3  report number within the visit (1 = the visit's first report: counts visits)
// s2 only:
//   blob17   hardware line, in the visit's first report only: scr=S|M|L|XL;mem=2|4|8|?;cpu=1-4|5-8|9-16|17+;gpu=<maker> (else "")
//   blob18   features used since the last report, comma list from a fixed list (menus opened, map, sound, mouselook, invert, pad, touch, q-pinned,
//            quality-changed) and wear:<cosmetic id> for what he had on when it changed (src/statsCollect.ts FEAT_TOKENS)
//   blob19   event counts since the last report, "key:n" comma list from a fixed list (steals, begs, shop, interiors, knockdowns, props, smokes, rides, seats)
//   blob20   where he was when it was sent: "<zone>|<mission in progress>" ("" for none)
//   double4-9    frames drawn while playing, by frame time: <=17 ms, 17-25, 25-34, 34-50, 50-100, >100 (count them with SUM(_sample_interval * double))
//   double10-11  Auto-quality steps down, steps up
//   double12-15  seconds on foot, driving, inside an interior, in a menu or the phone
//   double16-17  miles walked, miles driven (0.01 steps)
//   double18-20  cars taken, busted, highest wanted level reached (0-5)

import { EV_KEYS, FEAT_TOKENS, HW_RE, MAX_FEAT, WEAR_ID } from '../src/statsCollect.ts';

interface AnalyticsEngineDataset {
  writeDataPoint(point: { blobs?: string[]; doubles?: number[]; indexes?: string[] }): void;
}
interface Fetcher {
  fetch(request: Request): Promise<Response>;
}
interface Env {
  STATS?: AnalyticsEngineDataset;
  ERRORS?: AnalyticsEngineDataset;
  LOADS?: AnalyticsEngineDataset;
  ASSETS: Fetcher;
}

// An s2 stats report with every list full is close to 2 KB (stats-s2.test.mjs builds one), so the old 2 KB left nothing to spare: the limit is for noise, not for a real report.
const MAX_BODY = 4096;
const LIVE_HOST = 'catsmoke.lou.zone';

const ENUMS = {
  dev: ['desktop', 'phone', 'tablet'],
  q: ['low', 'medium', 'high', 'ultra'],
  load: ['0-3s', '3-6s', '6-10s', '10-20s', '20-40s', '40s+', 'loading'],
  fps: ['<20', '20-30', '30-45', '45-58', '58-90', '90+', 'none'],
  len: ['title', '0-1m', '1-5m', '5-15m', '15-30m', '30-60m', '60m+'],
  why: ['hide', 'exit', 'timer'],
} as const;

// Crash reports (public/boot.js). kind: js = an uncaught error, promise = an unhandled rejection, frame = a frame of the
// game loop that threw (caught and logged), fatal = the "can't start" card (f says which).
const ERROR_ENUMS = {
  k: ['js', 'promise', 'frame', 'fatal'],
  f: ['files', 'webgl', 'old', 'model', 'crash'],
  phase: ['boot', 'loading', 'title', 'playing'],
  br: ['chrome', 'edge', 'firefox', 'safari', 'other'],
  os: ['windows', 'mac', 'ios', 'android', 'chromeos', 'linux', 'other'],
  gpu: ['nvidia', 'amd', 'intel', 'apple', 'qualcomm', 'arm', 'software', 'other'],
} as const;

const pick = (v: unknown, allowed: readonly string[]): string => (typeof v === 'string' && allowed.includes(v) ? v : '');

/** A message: web addresses cut to their path, e-mail-like text gone, control characters gone, 200 characters at most. */
function errorMessage(v: unknown): string {
  if (typeof v !== 'string') return '';
  return v
    .replace(/https?:\/\/[^\s'")]+/g, (u) => /^https?:\/\/[^/]+(\/[^?#]*)/.exec(u)?.[1] ?? '')
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[address]')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200);
}

const FRAME = /^\/(?:assets|src)\/[A-Za-z0-9._/-]{1,80}:\d{1,7}:\d{1,7}$/;

/** "/assets/index-abc.js:12:345", or "" for anything else. */
function errorFrame(v: unknown): string {
  return typeof v === 'string' && FRAME.test(v) ? v : '';
}

/** Up to three frames joined by " < ", each one checked. */
function errorStack(v: unknown): string {
  if (typeof v !== 'string') return '';
  return v.split(' < ').slice(0, 3).map(errorFrame).filter(Boolean).join(' < ');
}

/** Zone names are the game's own place names: letters, digits, spaces and a little punctuation, 48 chars at most. */
function zoneName(v: unknown): string {
  if (typeof v !== 'string') return '';
  const s = v.replace(/[^\p{L}\p{N} .,'’&()•:/+-]/gu, '').replace(/\s+/g, ' ').trim();
  return s.slice(0, 48);
}

/** Mission and goal ids: lowercase-with-dashes, at most 12 of them. */
function idList(v: unknown): string {
  if (!Array.isArray(v)) return '';
  const ids = v.filter((x): x is string => typeof x === 'string' && /^[a-z0-9-]{1,32}$/.test(x));
  return [...new Set(ids)].slice(0, 12).join(',');
}

function num(v: unknown, min: number, max: number): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : 0;
  return Math.min(max, Math.max(min, n));
}

async function readSmallBody(request: Request): Promise<string | null> {
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > MAX_BODY || !request.body) return declared > MAX_BODY ? null : '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let o = 0;
  for (const c of chunks) {
    all.set(c, o);
    o += c.byteLength;
  }
  return new TextDecoder().decode(all);
}

async function handleStats(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
  const text = await readSmallBody(request);
  if (text === null) return new Response(null, { status: 413 });
  let r: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object');
    r = parsed as Record<string, unknown>;
  } catch {
    return new Response(null, { status: 400 });
  }
  if (r.s !== 1 && r.s !== 2) return new Response(null, { status: 400 });
  const s2 = r.s === 2;

  const dev = pick(r.dev, ENUMS.dev);
  const version = typeof r.ver === 'string' && /^[0-9a-z]{4,16}$/i.test(r.ver) ? r.ver.toLowerCase() : '';
  const zones = Array.isArray(r.zones) ? r.zones.slice(0, 3).map(zoneName) : [];
  while (zones.length < 3) zones.push('');
  const country = (request as Request & { cf?: { country?: unknown } }).cf?.country;
  const host = new URL(request.url).hostname;

  env.STATS?.writeDataPoint({
    indexes: [dev || 'unknown'],
    blobs: [
      s2 ? 's2' : 's1',
      version,
      dev,
      pick(r.q, ENUMS.q),
      pick(r.load, ENUMS.load),
      pick(r.fps, ENUMS.fps),
      pick(r.len, ENUMS.len),
      ...zones,
      idList(r.missions),
      idList(r.goals),
      typeof country === 'string' && /^[A-Z0-9]{2}$/.test(country) ? country : 'XX',
      host === LIVE_HOST ? 'live' : 'preview',
      pick(r.why, ENUMS.why),
      r.started === true ? 'yes' : 'no',
      ...(s2 ? [hardwareLine(r.hw), featureList(r.feat), eventList(r.ev), whereItEnded(r.last, r.lm)] : []),
    ],
    doubles: [1, Math.round(num(r.play, 0, 30) * 10) / 10, Math.round(num(r.seq, 1, 999)), ...(s2 ? s2Numbers(r) : [])],
  });
  return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
}

// ---- schema s2 (src/statsCollect.ts makes these; every one is checked against a fixed list or clamped here) ----
const hardwareLine = (v: unknown): string => (typeof v === 'string' && HW_RE.test(v) ? v : '');

function featureList(v: unknown): string {
  if (!Array.isArray(v)) return '';
  const ok = v.filter((x): x is string => typeof x === 'string' && ((FEAT_TOKENS as readonly string[]).includes(x) || (x.startsWith('wear:') && WEAR_ID.test(x.slice(5)))));
  return [...new Set(ok)].slice(0, MAX_FEAT).join(',');
}

function eventList(v: unknown): string {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  return EV_KEYS.map((k) => [k, Math.round(num(o[k], 0, 99))] as const)
    .filter(([, n]) => n > 0)
    .map(([k, n]) => `${k}:${n}`)
    .join(',');
}

const missionId = (v: unknown): string => (typeof v === 'string' && /^[a-z0-9-]{1,32}$/.test(v) ? v : '');
const whereItEnded = (zone: unknown, mission: unknown): string => {
  const z = zoneName(zone);
  const m = missionId(mission);
  return z || m ? `${z}|${m}` : '';
};

/** Doubles 4 to 20 of an s2 point: six frame-time counts, quality steps, seconds by mode, miles, cars, busted, peak wanted level. */
function s2Numbers(r: Record<string, unknown>): number[] {
  const list = (v: unknown, n: number): unknown[] => (Array.isArray(v) ? v : []).concat(Array(n).fill(0)).slice(0, n);
  const fh = list(r.fh, 6).map((x) => Math.round(num(x, 0, 1e6)));
  const t = list(r.t, 4).map((x) => Math.round(num(x, 0, 3600)));
  const mi = list(r.mi, 2).map((x) => Math.round(num(x, 0, 99) * 100) / 100);
  return [...fh, Math.round(num(r.qd, 0, 20)), Math.round(num(r.qu, 0, 20)), ...t, ...mi, Math.round(num(r.cars, 0, 99)), Math.round(num(r.busted, 0, 99)), Math.round(num(r.stars, 0, 5))];
}

// Crash report data point (public/boot.js crashReport; README "Crash reports"):
//   index1   kind: js | promise | frame | fatal:<card> (files, webgl, old, model, crash)
//   blob1    schema "e1"; blob2 game version; blob3 kind; blob4 card kind (fatal only)
//   blob5    message (web addresses cut to their path, 200 chars); blob6 where (/assets/file.js:line:col); blob7 up to 3 frames
//   blob8    device class; blob9 graphics quality; blob10 phase: boot | loading | title | playing
//   blob11   browser family; blob12 system family; blob13 graphics card maker (nvidia, amd, intel, apple, ...)
//   blob14   country (ISO code from Cloudflare, "XX" if unknown); blob15 site: live | preview
//   double1  1 (count with SUM(_sample_interval * double1))
// The country is the one extra the Worker adds itself (Cloudflare knows it; the page never sends it): CRASH_COUNTRY false stores "XX". The other
// extras (version, device, graphics setting, phase, frames) are switches in public/boot.js (EXTRAS): off there and they arrive empty.
const CRASH_COUNTRY = true;
async function handleError(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
  const text = await readSmallBody(request);
  if (text === null) return new Response(null, { status: 413 });
  let r: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object');
    r = parsed as Record<string, unknown>;
  } catch {
    return new Response(null, { status: 400 });
  }
  if (r.s !== 1) return new Response(null, { status: 400 });
  const kind = pick(r.k, ERROR_ENUMS.k);
  if (!kind) return new Response(null, { status: 400 });
  // Cloudflare's own Web Analytics beacon failing (a blocker, Private Relay, a blip) is not the game: accepted and dropped (public/boot.js drops it first)
  if (/beacon\.min\.js|cloudflareinsights/i.test(`${String(r.msg ?? '')} ${String(r.src ?? '')} ${String(r.stack ?? '')}`)) return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });

  const version = typeof r.ver === 'string' && /^[0-9a-z]{4,16}$/i.test(r.ver) ? r.ver.toLowerCase() : '';
  const country = (request as Request & { cf?: { country?: unknown } }).cf?.country;
  const host = new URL(request.url).hostname;
  const fatal = kind === 'fatal' ? pick(r.f, ERROR_ENUMS.f) : '';

  env.ERRORS?.writeDataPoint({
    indexes: [fatal ? `fatal:${fatal}` : kind],
    blobs: [
      'e1',
      version,
      kind,
      fatal,
      errorMessage(r.msg),
      errorFrame(r.src),
      errorStack(r.stack),
      pick(r.dev, ENUMS.dev),
      pick(r.q, ENUMS.q),
      pick(r.phase, ERROR_ENUMS.phase),
      pick(r.br, ERROR_ENUMS.br),
      pick(r.os, ERROR_ENUMS.os),
      pick(r.gpu, ERROR_ENUMS.gpu),
      CRASH_COUNTRY && typeof country === 'string' && /^[A-Z0-9]{2}$/.test(country) ? country : 'XX',
      host === LIVE_HOST ? 'live' : 'preview',
    ],
    doubles: [1],
  });
  return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
}

// Load pings (public/boot.js loadPing; README "Load counts"): one tiny anonymous ping when a load of the page starts, one when it reaches Ready (or shows
// the "can't start" card: failed, or the "keeps closing" card: loop) and one when it is left before any of those, so the loads a phone killed (it says nothing as it dies) are the starts that sent
// none of the other three. Same rules as the
// crash reports: every field is checked against what boot.js sends, nothing about the visitor is stored (no IP, no user agent, no IDs).
//   index1   event: start | ready | failed | left | loop (the "keeps closing" card was shown instead of starting the game)
//   blob1    schema "l1"; blob2 game version; blob3 event; blob4 device class; blob5 browser family; blob6 system family
//   blob7    time since the link: 0-3s | 3-6s | 6-10s | 10-20s | 20-40s | 40s+ ("" for a start)
//   blob8    country (ISO code from Cloudflare, "XX" if unknown: LOAD_COUNTRY false stores "XX"); blob9 site: live | preview
//   double1  1 (count with SUM(_sample_interval * double1))
const LOAD_COUNTRY = true;
const LOAD_EVENTS = ['start', 'ready', 'failed', 'left', 'loop'] as const;
const LOAD_TIMES = ['0-3s', '3-6s', '6-10s', '10-20s', '20-40s', '40s+'] as const;
async function handleLoad(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
  const text = await readSmallBody(request);
  if (text === null) return new Response(null, { status: 413 });
  let r: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object');
    r = parsed as Record<string, unknown>;
  } catch {
    return new Response(null, { status: 400 });
  }
  const ev = pick(r.ev, LOAD_EVENTS);
  if (r.s !== 1 || !ev) return new Response(null, { status: 400 });
  const version = typeof r.ver === 'string' && /^[0-9a-z]{4,16}$/i.test(r.ver) ? r.ver.toLowerCase() : '';
  const country = (request as Request & { cf?: { country?: unknown } }).cf?.country;
  const host = new URL(request.url).hostname;
  env.LOADS?.writeDataPoint({
    indexes: [ev],
    blobs: [
      'l1',
      version,
      ev,
      pick(r.dev, ENUMS.dev),
      pick(r.br, ERROR_ENUMS.br),
      pick(r.os, ERROR_ENUMS.os),
      ev === 'start' || ev === 'loop' ? '' : pick(r.t, LOAD_TIMES),
      LOAD_COUNTRY && typeof country === 'string' && /^[A-Z0-9]{2}$/.test(country) ? country : 'XX',
      host === LIVE_HOST ? 'live' : 'preview',
    ],
    doubles: [1],
  });
  return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
}

/**
 * An address that is no file (wrangler.jsonc, assets.not_found_handling "none"): the 404 page, and nobody keeps the answer. Served by the assets themselves
 * it carried the hashed files' "keep this for a year" (public/_headers goes by the path, not by whether the file is there), so a page that asked for a new
 * file while a deploy was still spreading got a "not found" that its browser never asked about again.
 */
async function notHere(request: Request, env: Env): Promise<Response> {
  const page = await env.ASSETS.fetch(new Request(new URL('/404', request.url)));
  const headers = new Headers(page.headers);
  headers.set('Cache-Control', 'no-store');
  headers.delete('ETag');
  return new Response(request.method === 'HEAD' ? null : page.body, { status: 404, headers });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/stats') return handleStats(request, env);
    if (pathname === '/api/error') return handleError(request, env);
    if (pathname === '/api/load') return handleLoad(request, env);
    if (pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
    return notHere(request, env);
  },
};
