import { newBank, readBank, type Bank } from './bank.ts';
import { readMarkers, type Marker } from './casinoCredit.ts';
import { readCars, type OwnedCar } from './garage.ts';
import { readTickets, type Ticket } from './parking.ts';
import { readHomes } from './homes.ts';
import { readKeys, type RoomKey } from './hotelRooms.ts';
import { isRealMap, placeFor } from './realMap/places.ts';
import { type MigratedFrom, positionLimit, readMigratedFrom, readWorld, SAVE_KEY_PREVIEW } from './saveMigrate';
import { FLAVOR_COLORS, type VapeFlavor } from './smoke';
import type { TimePreset } from './vegasWorld';

export type CosmeticId = 'aviators' | 'fedora' | 'gold-chain' | 'bowtie' | 'top-hat' | 'diamond-collar' | 'trucker-hat' | 'lei' | 'cheap-shades' | 'bandana' | 'cowboy-hat';

export interface GameStats {
  cigsSmoked: number;
  vapeRips: number;
  tipsEarned: number;
  begs: number;
  steals: number;
  casinoSteals: number;
  busted: number;
  /** How many of his nine lives are gone, and what he owes the vet (vetCare.ts). */
  lives: number;
  vetOwed: number;
  escapes: number;
  deuceRides: number;
  highRollerRides: number;
  gondolaRides: number;
  casinoWon: number;
  casinoLost: number;
  biggestWin: number;
  blackjackWins: number;
  crapsWins: number;
  cloudsCheered: number;
  cartonsBought: number;
  photoOps: number;
  zonesVisited: string[];
  degenPoints: number;
  knockdowns: number;
  propsSmashed: number;
  wantedEscapes: number;
  maxStars: number;
  carsStolen: number;
  /** Fares he dropped off in a cab he took (src/cabFares.ts), and the most in a row. */
  cabFares: number;
  cabBest: number;
  /** Orders he took on for DoorCat (src/deliveries.ts) and what became of them: the stars they add up to, the most good ones in a row, the ones he ate. */
  deliveries: number;
  deliveryStars: number;
  deliveryBest: number;
  ordersEaten: number;
  /** Times somebody on the street got a phone out and filmed him (or what he left burning). */
  filmed: number;
  burgersEaten: number;
  tablesLost: number;
  vapeTricks: number;
  bigClouds: number;
  missionsDone: string[];
  /** Times he sat down on a bench, lounger, pool edge or steps (src/world/seats.ts), and which spots ("x,z" metres). */
  seatsTaken: number;
  seatsVisited: string[];
  /** The old neon signs on the Boulevard he has read (src/neonTrail.ts). */
  signsFound: string[];
  /** The other cats in town he has met (src/strayTrail.ts), and how often he caught Duke with his money. */
  straysMet: string[];
  dukeCaught: number;
  /** Degen Points spent on Legend perks (src/legend.ts). The rank is the total earned; what he can spend is earned − spent. */
  degenSpent: number;
}

/** A mission in progress, so a refresh (or the phone dying) doesn't lose it. */
export interface MissionSave {
  id: string;
  step: number;
  progress: number;
}

/**
 * Everything that persists between sessions. Plain JSON on purpose: the same object can be
 * POSTed to a Cloudflare Worker (KV / D1 / Durable Object) later without a schema change.
 */
export interface GameState {
  version: 1;
  cash: number;
  cigStash: number;
  cigBurn: number;
  isLit: boolean;
  deviceMode: 'cig' | 'vape';
  hasVapeMod: boolean;
  vapeJuice: number;
  vapeFlavor: VapeFlavor;
  vip: boolean;
  cosmetics: { owned: CosmeticId[]; equipped: CosmeticId[] };
  goalsDone: string[];
  /** Permanent upgrades + collectibles from ABC Stores. */
  upgrades: string[];
  collectibles: string[];
  timePreset: TimePreset;
  position: [number, number, number];
  yaw: number;
  stats: GameStats;
  /** Legend perks bought with Degen Points; they stay across new runs. */
  perks: string[];
  /** Endless Legend goals: how many tiers of each family he has finished, and the stat each started counting from. */
  legend: Record<string, number>;
  legendBase: Record<string, number>;
  /** How many finished runs came before this one (each adds to goal payouts). */
  legacy: number;
  mission: MissionSave | null;
  /** His account, cards and loans (bank.ts), and the cars he owns (garage.ts). */
  bank: Bank;
  cars: OwnedCar[];
  /** The hotel rooms he has a key to. */
  rooms: RoomKey[];
  /** The homes he owns, or is paying for. */
  homes: string[];
  /** Dollars bet in each casino, for its players card (comps.ts). */
  played: Record<string, number>;
  /** What he borrowed at casino cages and has not paid back (casinoCredit.ts). */
  markers: Marker[];
  /** Parking tickets on his own cars (parking.ts). */
  tickets: Ticket[];
  savedAt: number;
  /** 2 once the save has been moved to the real-size Strip (src/saveMigrate.ts); absent = the compressed map. */
  world?: 2;
  /** Where the save stood before it moved. */
  migratedFrom?: MigratedFrom;
}

export function defaultState(): GameState {
  return {
    version: 1,
    cash: 0,
    cigStash: 2,
    cigBurn: 100,
    isLit: true,
    deviceMode: 'cig',
    hasVapeMod: false, // the Neon Mod is bought at ABC Stores
    vapeJuice: 60,
    vapeFlavor: 'Blue Razz',
    vip: false,
    cosmetics: { owned: [], equipped: [] },
    goalsDone: [],
    upgrades: [],
    collectibles: [],
    timePreset: 'night',
    // The Welcome to Fabulous Las Vegas sign, 3:47 AM
    position: [1.5, 0.3, 919.6],
    yaw: Math.PI,
    stats: {
      cigsSmoked: 0,
      vapeRips: 0,
      tipsEarned: 0,
      begs: 0,
      steals: 0,
      casinoSteals: 0,
      busted: 0,
      lives: 0,
      vetOwed: 0,
      escapes: 0,
      deuceRides: 0,
      highRollerRides: 0,
      gondolaRides: 0,
      casinoWon: 0,
      casinoLost: 0,
      biggestWin: 0,
      blackjackWins: 0,
      crapsWins: 0,
      cloudsCheered: 0,
      cartonsBought: 0,
      photoOps: 0,
      zonesVisited: [],
      degenPoints: 0,
      knockdowns: 0,
      propsSmashed: 0,
      wantedEscapes: 0,
      maxStars: 0,
      carsStolen: 0,
      cabFares: 0,
      cabBest: 0,
      deliveries: 0,
      deliveryStars: 0,
      deliveryBest: 0,
      ordersEaten: 0,
      filmed: 0,
      burgersEaten: 0,
      tablesLost: 0,
      vapeTricks: 0,
      bigClouds: 0,
      missionsDone: [],
      seatsTaken: 0,
      seatsVisited: [],
      signsFound: [],
      straysMet: [],
      dukeCaught: 0,
      degenSpent: 0,
    },
    perks: [],
    legend: {},
    legendBase: {},
    legacy: 0,
    mission: null,
    bank: newBank(),
    cars: [],
    rooms: [],
    homes: [],
    played: {},
    markers: [],
    tickets: [],
    savedAt: 0,
  };
}

/** Pluggable persistence so a remote (Worker / game server) backend can slot in later. */
export interface SaveBackend {
  load(): GameState | null;
  save(state: GameState): void;
  clear(): void;
}

/** Each map keeps its own save (the real map's is marked as such: its positions reach farther), so the old map finds its game as it was left. */
const REAL = typeof location !== 'undefined' && isRealMap(location.search);
const OLD_KEY = 'smoking-cat-sim.save.v1';
const SAVE_KEY = REAL ? SAVE_KEY_PREVIEW : OLD_KEY;

let moved = false;
/** Whether this game was brought over from the old map just now. */
export const justMoved = (): boolean => moved;

/** A player's first visit to the real map: all he has comes along but where he stood and the mission he was in the middle of. The old save is only read. */
function moveIn(): GameState | null {
  const raw = localStorage.getItem(OLD_KEY);
  const state = raw ? migrate(JSON.parse(raw)) : null;
  if (!state) return null;
  const { lou, face } = placeFor('');
  moved = true;
  return { ...state, position: [lou[0], 0.3, lou[1]], yaw: face, mission: null, world: 2 };
}

export const localSaveBackend: SaveBackend = {
  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      const state = raw ? migrate(JSON.parse(raw)) : REAL ? moveIn() : null;
      // `&at=<place>` puts him there, whether he starts anew or continues
      if (REAL && state && new URLSearchParams(location.search).has('at')) {
        const { lou, face } = placeFor(location.search);
        state.position = [lou[0], 0.3, lou[1]];
        state.yaw = face;
      }
      return state;
    } catch {
      return null;
    }
  },
  save(state) {
    try {
      state.savedAt = Date.now();
      if (REAL) state.world = 2;
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {
      // Private mode / quota: the game keeps running without persistence.
    }
  },
  clear() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      /* ignore */
    }
  },
};

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const num = (v: unknown, fallback: number, min = -Infinity, max = Infinity): number => (finite(v) ? Math.min(max, Math.max(min, v)) : fallback);
const flag = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? (v as T) : fallback);
const ids = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && x.length < 64))].slice(0, 400) : []);
/** A plain { name: number } record (Legend tiers and baselines) with every key and value checked. */
const record = (v: unknown, min: number, max: number): Record<string, number> => {
  const out: Record<string, number> = {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  for (const [k, n] of Object.entries(v as Record<string, unknown>).slice(0, 64)) if (k.length < 40 && finite(n)) out[k] = Math.round(Math.min(max, Math.max(min, n)));
  return out;
};
const missionSave = (v: unknown): MissionSave | null => {
  if (!v || typeof v !== 'object') return null;
  const m = v as Record<string, unknown>;
  if (typeof m.id !== 'string' || m.id.length > 64 || !finite(m.step) || !finite(m.progress)) return null;
  return { id: m.id, step: Math.round(Math.min(50, Math.max(0, m.step))), progress: Math.min(1e9, Math.max(0, m.progress)) };
};
const FLAVORS = Object.keys(FLAVOR_COLORS) as VapeFlavor[];
const TIME_PRESETS: readonly TimePreset[] = ['day', 'sunset', 'night', 'auto'];

/**
 * Turn whatever is in storage into a GameState the game can trust: every field is checked for its type and range
 * and falls back to its default, so an old save, a hand-edited one or a half-written one can never crash the game
 * at start-up (a save with a null position used to leave the title screen on "Loading the Strip..." for good).
 * Returns null for something that isn't a save of this version at all.
 */
function migrate(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (r.version !== 1) return null;
  const base = defaultState();
  const rs = r.stats && typeof r.stats === 'object' ? (r.stats as Record<string, unknown>) : {};
  const stats: Record<string, number | string[]> = {};
  for (const [k, d] of Object.entries(base.stats)) stats[k] = Array.isArray(d) ? ids(rs[k]) : num(rs[k], d as number, 0, 1e12);
  const p = Array.isArray(r.position) ? r.position : [];
  // The map the save is on decides how far from the middle a position may be (1.5 km compressed, 120 km real).
  const world = readWorld(r.world);
  const lim = positionLimit(world);
  const moved = world === 2 ? readMigratedFrom(r.migratedFrom) : undefined;
  const where = finite(p[0]) && finite(p[1]) && finite(p[2]) && Math.abs(p[0]) < lim && Math.abs(p[2]) < lim && p[1] > -3 && p[1] < 300;
  const cos = r.cosmetics && typeof r.cosmetics === 'object' ? (r.cosmetics as Record<string, unknown>) : {};
  return {
    version: 1,
    cash: num(r.cash, 0, 0, 1e12),
    cigStash: Math.round(num(r.cigStash, base.cigStash, 0, 1e6)),
    cigBurn: num(r.cigBurn, base.cigBurn, 0, 100),
    isLit: flag(r.isLit, base.isLit),
    deviceMode: oneOf(r.deviceMode, ['cig', 'vape'] as const, 'cig'),
    hasVapeMod: flag(r.hasVapeMod, base.hasVapeMod),
    vapeJuice: num(r.vapeJuice, base.vapeJuice, 0, 100),
    vapeFlavor: oneOf(r.vapeFlavor, FLAVORS, base.vapeFlavor),
    vip: flag(r.vip, false),
    cosmetics: { owned: ids(cos.owned) as CosmeticId[], equipped: ids(cos.equipped) as CosmeticId[] },
    goalsDone: ids(r.goalsDone),
    upgrades: ids(r.upgrades),
    collectibles: ids(r.collectibles),
    timePreset: oneOf(r.timePreset, TIME_PRESETS, base.timePreset),
    position: where ? [p[0] as number, p[1] as number, p[2] as number] : base.position,
    yaw: num(r.yaw, base.yaw, -1000, 1000),
    stats: stats as unknown as GameStats,
    perks: ids(r.perks),
    legend: record(r.legend, 0, 999),
    legendBase: record(r.legendBase, 0, 1e12),
    legacy: Math.round(num(r.legacy, 0, 0, 99)),
    mission: missionSave(r.mission),
    bank: readBank(r.bank),
    cars: readCars(r.cars),
    rooms: readKeys(r.rooms, Date.now()),
    homes: readHomes(r.homes),
    played: record(r.played, 0, 1e9),
    markers: readMarkers(r.markers),
    tickets: readTickets(r.tickets, readCars(r.cars)),
    savedAt: num(r.savedAt, 0, 0),
    ...(world === 2 ? { world: 2 as const } : {}),
    ...(moved ? { migratedFrom: moved } : {}),
  };
}
