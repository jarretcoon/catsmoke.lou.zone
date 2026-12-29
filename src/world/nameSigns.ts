// The names on the ordinary buildings: the map knows what more than eight hundred of them are called, and each gets a sign on the wall that faces its
// street. A motel gets a pole sign out by the road too. Where a sign goes and what it says is worked out here; nameSignsPaint.ts draws them.
import { hash32, lin } from './buildingGen.ts';
import type { Area, Look, Ring } from './buildingGen.ts';

export type SignKind = 'board' | 'letters' | 'neon' | 'script' | 'pole' | 'door';
/** What a shop sells: which menu its door opens (sideShopCatalogs.ts). */
export type SideKind = 'diner' | 'burger' | 'taco' | 'chicken' | 'sub' | 'pizza' | 'noodle' | 'coffee' | 'corner' | 'liquor' | 'smoke' | 'gifts' | 'sweets' | 'thrift' | 'motel' | 'chapel';

export interface NameSign {
  kind: SignKind;
  lines: string[];
  /** The board's colour (none behind letters), and the letters'. */
  bg: string;
  fg: string;
  font: number;
  /** The middle of its foot, local metres, the way it faces, and its size. */
  x: number;
  y: number;
  z: number;
  nx: number;
  nz: number;
  w: number;
  h: number;
  /** How thick the box behind it is (0: letters straight on the wall). A pole sign shows on both sides. */
  deep: number;
  /** A door: what is behind it, and whose it is. */
  sells?: SideKind | 'bar';
  shop?: string;
}

/** What a sign needs to know about the street, in the building's own local metres. */
export interface Surroundings {
  /** A traffic lane within `r`. */
  lane(x: number, z: number, r: number): boolean;
  /** Any asphalt within `r`. */
  paved(x: number, z: number, r: number): boolean;
  /** Inside a building other than this one. */
  built(x: number, z: number, self: string): boolean;
  /** This wall has a shop front of its own up to 4.7 m. */
  busy(x: number, z: number): boolean;
}

/** The colours people know a chain by; the name is written in plain letters. */
const CHAINS: [RegExp, string, string][] = [
  [/7-eleven/i, 'dedbd0', '0c7a4a'], [/mcdonald/i, 'c8102e', 'ffc72c'], [/starbucks/i, '00573f', 'ffffff'], [/walgreens/i, 'dedbd0', 'd1202f'], [/cvs/i, 'dedbd0', 'c8102e'], [/ampm/i, 'dedbd0', '2a4d9b'],
  [/denny/i, 'ffd100', 'c8102e'], [/ihop/i, '1658a6', 'ffffff'], [/chick-fil/i, 'dedbd0', 'd8153a'], [/chipotle/i, '5a2015', 'f3e9da'], [/subway/i, '00703c', 'ffd100'], [/circle k/i, 'd8232a', 'ffffff'],
  [/del taco/i, 'dedbd0', '1c7a3e'], [/jack in the box/i, 'c8102e', 'ffffff'], [/carl's jr/i, 'ffd100', 'c8102e'], [/burger king/i, 'f3e4cd', 'c8302b'], [/wendy/i, 'c8102e', 'ffffff'], [/taco bell/i, '4a1f7a', 'ffffff'],
  [/chevron/i, 'dedbd0', '1a5aa8'], [/shell/i, 'ffd100', 'c8102e'], [/arco/i, 'dedbd0', '1a4aa0'], [/rebel/i, 'c8102e', 'ffffff'], [/terrible/i, '1a2f6b', 'ffd100'], [/green valley/i, '1c6b3a', 'ffffff'], [/speedee/i, 'f6d21c', 'c8102e'],
  [/bank of america/i, 'dedbd0', 'b0122a'], [/nevada state bank/i, 'dedbd0', '1b4a7c'], [/wells fargo/i, 'b5121b', 'ffcd41'], [/chase/i, 'dedbd0', '1660a8'], [/fedex/i, 'dedbd0', '4d148c'], [/verizon/i, 'dedbd0', 'c8102e'], [/ross\b/i, 'dedbd0', '1b3f8b'],
  [/panera/i, '3f5b2a', 'f3e9da'], [/fatburger/i, 'ffd100', 'c8102e'], [/capriotti/i, 'b5121b', 'ffffff'], [/port of subs/i, '1a3f7c', 'ffffff'], [/roberto/i, 'ffd100', 'b5121b'], [/lo-lo/i, '1a1a1a', 'f0a020'], [/savers/i, 'd8232a', 'ffffff'],
];
const BOARDS: [string, string][] = [['ddd8c8', 'a81c1c'], ['ddd8c8', '1b3f7c'], ['a81c1c', 'fff6dc'], ['1b3f7c', 'fff6dc'], ['1f5b3a', 'fff6dc'], ['f2c230', '2a1a12'], ['2a2426', 'f2d9a0'], ['ddd8c8', '2a2426'], ['6b2a5c', 'fff6dc'], ['c65a1e', 'fff6dc']];
const NEONS = ['ff3b5c', '35d0ff', 'ffd23f', '5cff8a', 'ff7be0', 'ff8a2a'];
/** Channel letters: the first list on a light wall, the second on a dark one. */
const ON_LIGHT = ['a01a1a', '1b3f7c', '1f5b3a', '3a2a22', '20242a'];
const ON_DARK = ['ffffff', 'fff1cf', 'ffd98a'];

const NIGHT = /casino|saloon|tavern|\bbar\b|club|lounge|tattoo|liquor|pawn|smoke|vape|cannab|dispensary|marijuana|\bspa\b|cabaret|topless|speakeasy|billiard|brew|karaoke|arcade|jewel|slot|tarot|psychic/i;
/** Chains of hotels: letters on the wall, no neon. */
const CHAIN_HOTEL = /hilton|hampton|marriott|residence|courtyard|fairfield|la quinta|holiday|hyatt|candlewood|best western|days inn|super 8|comfort|extended stay|element|wyndham|suites/i;
/** Names that say nothing to somebody in the street. */
const DULL = /^(building|bldg\.?|tower|unit|block|wing|annex)\b|^[\W\d]+$|vacant|abandoned|under construction|demolished/i;

const SELLS: [RegExp, SideKind | 'bar'][] = [
  [/burger|mcdonald|wendy|jack in the box|carl's|dairy queen|farmer boys|whataburger|bbq|smoke bbq|steak|outback|grill/i, 'burger'],
  [/taco|taquer|roberto|arepa|burrito|chipotle|bajamar|tortas|cocina|casa (don|del)|comida|mexic|tamale|culichi|nacho/i, 'taco'],
  [/chick|wing|lo-lo/i, 'chicken'],
  [/subway|\bsubs?\b|capriotti|sandwich|panera/i, 'sub'],
  [/pizza|domino|\bpie\b/i, 'pizza'],
  [/thai|noodle|ramen|sushi|pho\b|chinese|panda|kung fu|india|everest|curry|turmeric|chow\b|aloha|roll/i, 'noodle'],
  [/starbucks|coffee|espresso|boba|dutch bros|dunkin/i, 'coffee'],
  [/bakery|cookie|candy|cream|custard|buns|donut|pastry/i, 'sweets'],
];
const SHOPS: Record<string, SideKind> = {
  convenience: 'corner', supermarket: 'corner', chemist: 'corner', variety_store: 'gifts', alcohol: 'liquor', tobacco: 'smoke', cannabis: 'smoke', 'e-cigarette': 'smoke', gift: 'gifts', toys: 'gifts', collector: 'gifts',
  bakery: 'sweets', confectionery: 'sweets', pastry: 'sweets', coffee: 'coffee', pawnbroker: 'thrift', antiques: 'thrift', second_hand: 'thrift', jewelry: 'thrift', music: 'thrift', books: 'thrift', Vintage: 'thrift',
};

/** The first of the names where one building has several. */
const firstName = (a: Area): string => (a.tags.name ?? '').split(/;|\s+[-–|]\s+/)[0].trim();

/** What Lou can buy in there, or null: a law office has a name and no counter. */
export function sells(a: Area): SideKind | 'bar' | null {
  const { shop = '', amenity = '', tourism = '' } = a.tags;
  const name = firstName(a);
  if (/chapel|wedding/i.test(name) && !/hospital|school|cemetery/i.test(name)) return 'chapel';
  if (/^(bar|pub|nightclub)$/.test(amenity)) return 'bar';
  if (shop) return SHOPS[shop] ?? null;
  if (amenity === 'fuel' || amenity === 'pharmacy') return 'corner';
  if (/^(motel|hotel|hostel)$/.test(tourism) && !/parking|garage|tower [ivx\d]+$|resort & casino|rio all|golden gate|hotel apache/i.test(name)) return 'motel'; // the front desk
  if (!/^(restaurant|fast_food|cafe|ice_cream|food_court)$/.test(amenity)) return null;
  return SELLS.find(([re]) => re.test(name))?.[1] ?? (amenity === 'cafe' ? 'coffee' : amenity === 'fast_food' ? 'burger' : 'diner');
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** What the sign says, in one line or two. */
export function signLines(name: string, tall = false): string[] {
  let s = name.replace(/\s*\([^)]*\)/g, '').split(/\s+[-–|]\s+|;/)[0].replace(/\s+/g, ' ').trim();
  if (/self parking|parking garage/i.test(s)) s = 'Self Parking';
  if (/valet/i.test(s) && /parking/i.test(s)) s = 'Valet Parking';
  if (s.length <= (tall ? 26 : 17)) return [s];
  // two lines, broken at the space nearest the middle
  let best = -1;
  for (let i = 0; i < s.length; i++) if (s[i] === ' ' && (best < 0 || Math.abs(i - s.length / 2) < Math.abs(best - s.length / 2))) best = i;
  return best < 0 ? [s] : [s.slice(0, best), s.slice(best + 1)];
}

/** How wide a line is for its height, near enough for every face used (capitals run wider). */
const aspect = (line: string): number => 0.5 + [...line].reduce((s, c) => s + (/[MW@&]/.test(c) ? 0.86 : /[A-Z0-9]/.test(c) ? 0.68 : /[ilI.,'’!:]/.test(c) ? 0.34 : 0.55), 0);

/** A wall on a parking lot counts as this much farther from the street, and one that looks out over open ground as twice that. */
const LOT_M = 70;

interface Face {
  mx: number;
  mz: number;
  nx: number;
  nz: number;
  len: number;
  /** Metres to the nearest traffic lane straight out of this wall (or to a lot, plus LOT_M; 2 * LOT_M: nothing in front of it at all). */
  street: number;
}

/** The walls with a street in front of them, best first. `o` winds as addWalls wants it: (dz, -dx) points out. */
function faces(o: Ring, id: string, near: Surroundings): Face[] {
  const out: Face[] = [];
  const longest = o.reduce((m, a, i) => Math.max(m, Math.hypot(o[(i + 1) % o.length][0] - a[0], o[(i + 1) % o.length][1] - a[1])), 0);
  for (let i = 0; i < o.length; i++) {
    const a = o[i], b = o[(i + 1) % o.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < Math.min(5, longest * 0.95)) continue;
    const nx = (b[1] - a[1]) / len, nz = -(b[0] - a[0]) / len;
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (near.lane(mx + nx * 0.6, mz + nz * 0.6, 0.1) || near.lane(mx + nx * 1.6, mz + nz * 1.6, 0)) continue; // a drive-through runs along this one
    let street = Infinity;
    let open = true;
    for (let d = 1.5; d < 70; d += 1.5) {
      const x = mx + nx * d, z = mz + nz * d;
      if (near.built(x, z, id)) {
        open = d > 40; // something stands in the way
        break;
      }
      if (near.lane(x, z, 0)) {
        street = d;
        break;
      }
      if (street === Infinity && near.paved(x, z, 0)) street = d + LOT_M;
    }
    if (street < Infinity || open) out.push({ mx, mz, nx, nz, len, street: Math.min(street, 2 * LOT_M) });
  }
  // a long wall is worth walking a little further for
  return out.sort((p, q) => p.street - Math.min(p.len, 30) * 0.6 - (q.street - Math.min(q.len, 30) * 0.6) || p.mx - q.mx || p.mz - q.mz);
}

/** The signs of one building; `o` is its outline in local metres, wound the way its walls were built. `door`: Lou may shop there (nobody else made it a door). */
export function nameSigns(a: Area, look: Look, o: Ring, near: Surroundings, door = true): NameSign[] {
  const name = a.tags.name ?? '';
  if (!name || DULL.test(name) || look.hallmark || look.boarded || look.name === 'house' || o.length < 3) return [];
  const every = faces(o, a.id, near);
  const list = every.filter((f) => f.street < 2 * LOT_M);
  if (!list.length) return [];
  const seed = hash32(`${a.id}/sign`);
  const pick = <T>(xs: readonly T[], k: number): T => xs[(seed >>> k) % xs.length];
  const chain = CHAINS.find(([re]) => re.test(name));
  const motel = look.name === 'motel' && /motel|\binn\b|lodge|motor/i.test(name) && !CHAIN_HOTEL.test(name);
  const chapel = /chapel|wedding/i.test(name);
  const night = !chain && (NIGHT.test(name) || /^(bar|nightclub|casino|stripclub|pub)$/.test(a.tags.amenity ?? ''));
  const civic = /hotel|motel|school|office|civic|medical|garage|warehouse|flex|hangar|apart|commercial|big-box|church/.test(look.name);
  const kind: SignKind = chapel ? 'script' : motel || (night && look.height < 9) ? 'neon' : civic && !chain ? 'letters' : 'board';
  const [r, g, b] = lin(look.wall);
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2;
  const board = pick(BOARDS, 4);
  const [bg, fg] = chain ? [chain[1], chain[2]] : kind === 'neon' ? ['17131f', pick(NEONS, 5)] : kind === 'script' ? ['e2dccf', pick(['b03a5b', '7a2f6b', '9a6a1a'], 5)] : kind === 'letters' ? ['', pick(light ? ON_LIGHT : ON_DARK, 5)] : board;
  const H = look.height;
  const tall = H > 9;
  // on a wall of windows letters cannot be read: there they stand on a panel in the wall's own colour, along the edge of the roof
  const panel = kind === 'letters' && /^(glass|panel)$/.test(look.facade) ? look.wall.toString(16).padStart(6, '0') : '';
  const lines = signLines(name, tall);
  const wide = Math.max(...lines.map(aspect));
  const out: NameSign[] = [];
  const add = (f: Face): void => {
    const room = f.len * (tall ? 0.7 : 0.84);
    let line = look.canopy ? 0.56 : tall ? clamp(H * 0.08, 0.9, 2.6) : clamp(0.7 + f.len * 0.025, 0.7, 1.35);
    if (look.canopy && lines.length > 1) line = 0.3;
    line = Math.min(line, room / wide);
    if (line < 0.22) return;
    if (panel) line = Math.min(line * 1.25, room / wide / 1.12);
    const h = line * lines.length * (panel ? 1.3 : kind === 'letters' ? 1 : 1.12);
    const w = Math.min(room, line * wide * (panel ? 1.12 : kind === 'letters' ? 1 : 1.06));
    const front = near.busy(f.mx, f.mz);
    // over the doors and awnings; on a low shop it stands up over the edge of the roof
    let y = look.canopy ? H - 0.35 - h / 2 : tall ? H - h - line * 0.55 : look.name === 'motel' ? H + 0.14 : Math.max(front ? 4.78 : Math.min(3.5, H - 0.2), H - h * 0.5 - 0.2);
    if (kind === 'letters' && !tall && look.name !== 'motel') y = Math.max(front ? 4.78 : 2.7, H - h - 0.45);
    if (panel) y = Math.max(front ? 4.78 : 2.7, H + 0.7 - h);
    const deep = look.canopy ? 0.06 : panel ? 0.55 : kind === 'letters' && look.name !== 'motel' ? 0 : look.name === 'motel' ? 1.56 : 0.5;
    const off = deep || (tall ? 0.42 : 0.36);
    out.push({ kind, lines, bg: panel || bg, fg, font: chain ? (seed % 2) * 2 : seed % 5, x: f.mx + f.nx * (off + 0.02), y, z: f.mz + f.nz * (off + 0.02), nx: f.nx, nz: f.nz, w, h, deep });
  };
  add(list[0]);
  const side = list.find((f) => f.street < LOT_M && f.nx * list[0].nx + f.nz * list[0].nz < 0.5 && f.len > 7);
  if (side) add(side);
  // one that stands by itself in the open has its name on the other sides, too
  const named = side ? [list[0], side] : [list[0]];
  if (panel && tall) for (const f of every) if (f.len > 12 && named.length < 4 && named.every((p) => p.nx * f.nx + p.nz * f.nz < 0.7)) named.push(f), add(f);
  const goods = door && !look.canopy && look.height > 2.7 ? sells(a) : null;
  if (goods && list[0].len > 3 && !near.lane(list[0].mx + list[0].nx * 1.2, list[0].mz + list[0].nz * 1.2, 0.8)) {
    // the way in: a lit glass door in the middle of the wall under the name
    const f = list[0], off = near.busy(f.mx, f.mz) ? 0.3 : 0.14;
    out.push({ kind: 'door', lines: ['OPEN'], bg: '3a3d42', fg: 'ff3b5c', font: 0, x: f.mx + f.nx * off, y: 0.03, z: f.mz + f.nz * off, nx: f.nx, nz: f.nz, w: 2.1, h: 2.6, deep: 0, sells: goods, shop: firstName(a) });
  }
  if ((motel || chapel) && list[0].street < LOT_M) {
    // no room for a pole: the same sign stands out from the wall, over people's heads
    const f = list[0];
    const blade: [number, number] = [f.mx + f.nx * 3.15 - f.nz * (f.len / 2 - 0.6), f.mz + f.nz * 3.15 + f.nx * (f.len / 2 - 0.6)];
    const foot = polePlace(f, a.id, near);
    const at = foot ?? (near.lane(blade[0], blade[1], 1.6) || near.built(blade[0], blade[1], a.id) ? null : blade);
    if (at) {
      const short = name.replace(/\s*\b(motel|inn( & suites)?|motor hotel|wedding chapel.*|motor lodge)\b.*$/i, '').trim() || name;
      // it stands square to the street, so it is read from a car on either side
      out.push({ kind: 'pole', lines: [...signLines(short), chapel ? '*CHAPEL' : /\binn\b/i.test(name) && !/motel/i.test(name) ? '*INN' : '*MOTEL'], bg: pick(['c8283c', '14707a', '1f3f8f', 'c65a1e', '6b2a7c'], 7), fg: pick(NEONS, 5), font: seed % 5, x: at[0], y: foot ? 2.9 : 3.3, z: at[1], nx: -f.nz, nz: f.nx, w: 2.9, h: 5.4, deep: foot ? 0.36 : 0 });
    }
  }
  return out;
}

/** Between the street and the wall, clear of the sidewalk: the first spot back from the road that holds a pole. */
function polePlace(f: Face, id: string, near: Surroundings): [number, number] | null {
  const tx = -f.nz, tz = f.nx;
  for (const s of [f.len / 2 - 1, 1 - f.len / 2, 0]) for (let d = f.street - 3; d > 2.6; d -= 0.6) {
    const x = f.mx + f.nx * d + tx * s, z = f.mz + f.nz * d + tz * s;
    if (!near.paved(x, z, 3.4) && !near.lane(x, z, 3.4) && ![[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(([u, v]) => near.built(x + u, z + v, ''))) return [x, z];
    if (near.built(x, z, id)) break;
  }
  return null;
}

export interface Cell {
  sign: NameSign;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Room for every sign on one picture `W` wide: rows of cells, tallest first. The same sign twice takes one cell. */
export function packSigns(signs: readonly NameSign[], W = 1024, line = 56): { cells: Map<NameSign, Cell>; H: number } {
  const keyOf = (s: NameSign): string => `${s.kind}|${s.lines.join('/')}|${s.bg}|${s.fg}|${s.font}|${Math.round((s.w / s.h) * 8)}`;
  const one = new Map<string, NameSign>();
  for (const s of signs) if (!one.has(keyOf(s))) one.set(keyOf(s), s);
  const sized = [...one.entries()].map(([key, sign]) => {
    const h = sign.kind === 'pole' ? 300 : sign.kind === 'door' ? 200 : Math.round(line * sign.lines.length * 1.12);
    const w = Math.round(h * (sign.w / sign.h));
    const k = Math.min(1, 500 / w); // a very long one is drawn smaller
    return { key, sign, w: Math.max(8, Math.round(w * k)), h: Math.max(8, Math.round(h * k)) };
  });
  sized.sort((p, q) => q.h - p.h || q.w - p.w || (p.key < q.key ? -1 : 1));
  const at = new Map<string, Cell>();
  let x = 2, y = 2, row = 0;
  for (const c of sized) {
    if (x + c.w + 4 > W) {
      x = 2;
      y += row + 4;
      row = 0;
    }
    at.set(c.key, { sign: c.sign, x, y, w: c.w, h: c.h });
    x += c.w + 4;
    row = Math.max(row, c.h);
  }
  const cells = new Map<NameSign, Cell>();
  for (const s of signs) cells.set(s, at.get(keyOf(s))!);
  return { cells, H: y + row + 2 };
}
