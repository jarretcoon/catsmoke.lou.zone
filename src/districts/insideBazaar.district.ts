// The Grand Bazaar Shops on the true-size map: the old map's tenants with their own fronts and counters, in the lane between the market's coloured roofs
// (heroHorseshoe.district.ts draws those). Outdoors; loaded only near it.
import { GRAND_BAZAAR } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { ShopAtlas, type SignSpec } from '../world/frontAtlas';
import { FrontCluster } from '../world/frontKit';
import '../world/bazaarCatalogs';
import '../world/frontageCatalogs';
import '../world/realShopCatalogs';
import { registerSigns, shopFront, type SFront } from '../world/midStripFront';

const A = new ShopAtlas('grandBazaar', 2048, 2048);
const sign = (text: string, fg: string, bg: string, style: SignSpec['style'], sub?: string): SignSpec => ({ text, sub, fg, bg, style, look: 'panel', w: 512, h: 96 });

/** Every front hangs on a wall of the market 4 m high, under its eave. `x` is the face it hangs on. */
type Stall = Pick<SFront, 'id' | 'facing' | 'plane' | 'a0' | 'a1' | 'wall' | 'trim' | 'sign' | 'win'> & { catalog: string; label: string; hint: string };
const STALLS: readonly Stall[] = [
  // the lane's west side, on the triangular block
  { id: 'puffvegas', facing: 'east', plane: -39.85, a0: 91.4, a1: 99, wall: 0x161a16, trim: 0x8be04a, sign: sign("PUFF VEGAS", '#b6ff5a', '#12180f', 'block'), win: 'shop', catalog: 'bazaar-puff', label: "Puff Vegas (Grand Bazaar)", hint: "smokes, vapes, a wall of lighters" },
  { id: 'itsugar', facing: 'east', plane: -39.85, a0: 99.2, a1: 106.6, wall: 0xff7ab4, trim: 0xffffff, sign: sign("IT'SUGAR", '#ffffff', '#ff2a8a', 'block'), win: 'candy', catalog: 'itsugar', label: "IT'SUGAR (Grand Bazaar)", hint: 'giant candy, gummy bears' },
  // its east side, on the ends of the three long blocks
  { id: 'benjerry', facing: 'west', plane: 44.9, a0: 87.9, a1: 91.6, wall: 0x2a6ad8, trim: 0x7ac943, sign: sign("BEN & JERRY'S", '#ffffff', '#2a6ad8', 'sans'), win: 'froyo', catalog: 'ben-jerrys', label: "Ben & Jerry's (Grand Bazaar)", hint: 'scoops, a shake' },
  { id: 'duck', facing: 'west', plane: 44.9, a0: 91.7, a1: 95.4, wall: 0xf6e6a8, trim: 0x0a3a6a, sign: sign('DUCK DONUTS', '#0a3a6a', '#ffd23a', 'sans'), win: 'sweets', catalog: 'duck-donuts', label: 'Duck Donuts (Grand Bazaar)', hint: 'warm made-to-order donuts' },
  { id: 'happylemon', facing: 'west', plane: 45.02, a0: 99.2, a1: 102.9, wall: 0xfff2a0, trim: 0x3a7a2a, sign: sign('HAPPY LEMON', '#3a2a00', '#ffe23a', 'sans'), win: 'cafe', catalog: 'happy-lemon', label: 'Happy Lemon (Grand Bazaar)', hint: 'cheese-foam tea' },
  { id: 'katanaya', facing: 'west', plane: 45.02, a0: 103.1, a1: 106.8, wall: 0x241a18, trim: 0xd81e2a, sign: sign('KATANAYA RAMEN', '#ffffff', '#141414', 'serif'), win: 'diner', catalog: 'katanaya', label: 'Katanaya Ramen (Grand Bazaar)', hint: 'tonkotsu ramen' },
  { id: 'fattuesday', facing: 'west', plane: 45.62, a0: 110.2, a1: 114, wall: 0x2a0a3a, trim: 0xffd24d, sign: sign('FAT TUESDAY', '#ffd24d', '#2a0a3a', 'block'), win: 'bar', catalog: 'fat-tuesday', label: 'Fat Tuesday (Grand Bazaar)', hint: 'frozen daiquiris (\u{1F379})' },
  { id: 'daves', facing: 'west', plane: 45.62, a0: 114.2, a1: 118, wall: 0xf4e4d0, trim: 0xe8202a, sign: sign("DAVE'S HOT CHICKEN", '#ffffff', '#e8202a', 'block'), win: 'chicken', catalog: 'daves-hot-chicken', label: "Dave's Hot Chicken (Grand Bazaar)", hint: 'Nashville hot tenders' },
  // the two-storey corners behind the market, on their Strip side
  { id: 'wahlburgers', facing: 'west', plane: 102.1, a0: 97.4, a1: 104.4, wall: 0x1e3a2a, trim: 0xf2ede4, sign: sign('WAHLBURGERS', '#ffffff', '#16613a', 'block'), win: 'diner', catalog: 'wahlburgers', label: 'Wahlburgers (Grand Bazaar)', hint: 'burgers, tots, spiked frappes' },
  { id: 'giordanos', facing: 'west', plane: 102.05, a0: 62.6, a1: 70.8, wall: 0x7a1418, trim: 0xf4efe6, sign: sign("GIORDANO'S", '#ffffff', '#a8141a', 'block'), win: 'pizza', catalog: 'giordanos', label: "Giordano's (Grand Bazaar)", hint: 'Chicago deep dish pizza' },
  { id: 'smellycat', facing: 'west', plane: 101.95, a0: 50.6, a1: 58.4, wall: 0x141414, trim: 0xffe14a, sign: sign("SMELLY CAT", '#ffe14a', '#141414', 'block'), win: 'bar', catalog: 'bazaar-smelly-cat', label: "Smelly Cat Karaoke (Grand Bazaar)", hint: "one song, one drink, no judges" },
  // the front on the Strip
  { id: 'sunglasshut', facing: 'west', plane: 7.1, a0: 101.9, a1: 106.9, wall: 0x1a1a1e, trim: 0xf0ede6, sign: sign("SUNGLASS HUT", '#ffffff', '#101014', 'sans'), win: 'jewelry', catalog: 'bazaar-sunglass', label: "Sunglass Hut (Grand Bazaar)", hint: "shades for every kind of sunburn" },
  { id: 'vivavegas', facing: 'west', plane: 7.42, a0: 107.3, a1: 112.7, wall: 0xc81e4e, trim: 0xffd23a, sign: sign("VIVA VEGAS GIFTS", '#ffffff', '#c81e4e', 'block'), win: 'shop', catalog: 'bazaar-viva', label: "Viva Vegas Gifts (Grand Bazaar)", hint: "shirts, magnets, snacks" },
  // the court: the beer garden across it, two kitchens on the near row
  { id: 'bottledblonde', facing: 'south', plane: 72.95, a0: 50.4, a1: 57.6, wall: 0x17171a, trim: 0xe8c46a, sign: sign("BOTTLED BLONDE", '#ffffff', '#17171a', 'serif'), win: 'pub', catalog: 'bazaar-blonde', label: "Bottled Blonde (Grand Bazaar)", hint: "beer garden, pizza, big screens" },
  { id: 'istanbul', facing: 'north', plane: 87.5, a0: 46.6, a1: 51.6, wall: 0x0f4a5a, trim: 0xf0c040, sign: sign("ISTANBUL", '#ffffff', '#0f4a5a', 'serif'), win: 'diner', catalog: 'bazaar-istanbul', label: "Istanbul Mediterranean (Grand Bazaar)", hint: "doner, gyro, falafel" },
  { id: 'dirtdog', facing: 'north', plane: 87.4, a0: 51.9, a1: 56.4, wall: 0x2a1c10, trim: 0xffc21a, sign: sign("DIRT DOG", '#ffc21a', '#1c1208', 'block'), win: 'chicken', catalog: 'bazaar-dirt-dog', label: "Dirt Dog (Grand Bazaar)", hint: "bacon-wrapped hot dogs" },
  // the south walk
  { id: 'fuelbar', facing: 'south', plane: 118.38, a0: 48, a1: 54, wall: 0x20100a, trim: 0xff6a1a, sign: sign("FUEL BAR", '#ff8a2a', '#180c06', 'block'), win: 'bar', catalog: 'bazaar-fuel', label: "Fuel Bar (Grand Bazaar)", hint: "flair bartenders, flying bottles" },
  { id: 'subway', facing: 'north', plane: 124.2, a0: 29.2, a1: 34.4, wall: 0xf2f0e6, trim: 0x0a7a3a, sign: sign("SUBWAY", '#ffe23a', '#0a7a3a', 'sans'), win: 'cafe', catalog: 'street-subway', label: "Subway (Grand Bazaar)", hint: "footlongs, all night" },
];
const FRONTS: SFront[] = STALLS.map(({ catalog, label, hint, ...s }) => ({ ...s, d: 0.2, h: 3.92, groundH: 2.85, signH: 0.55, style: 'modern', noCollider: true, noMap: true, shop: { kind: 'store', catalog, label, hint } }));
registerSigns(A, FRONTS);

function fronts(b: WorldBuilder): void {
  const c = new FrontCluster(55, 98, 120);
  for (const s of FRONTS) shopFront(b, c.k, A, s, c.pools);
  c.flush(b);
  b.zone('Grand Bazaar Shops', 39.5, 45.5, 86, 119);
  b.light(0xffd9a0, 3.2, 12, 42.4, 3.4, 95, 0.6);
  b.light(0xffd9a0, 3.2, 12, 42.4, 3.4, 109, 0.6);
  b.crowd.tourists.push(
    { pts: [[42.4, 88], [42.4, 121]], prop: 'camera' }, { pts: [[41.6, 118], [43.4, 90]], prop: 'cig' },
    { pts: [[46, 85.4], [96.6, 83.6], [97.2, 110]], prop: 'none' }, { pts: [[34.6, 57.8], [96, 56.6], [100.2, 64], [100.2, 90]], prop: 'camera' },
    { pts: [[44, 120.4], [97, 119.4], [100, 104]], prop: 'none' }, { pts: [[9.4, 99], [36, 85.4], [43, 82], [58, 80.6]], prop: 'none' }, { pts: [[14.4, 121.6], [40.4, 110.2], [43.6, 100]], prop: 'cig' },
  );
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, GRAND_BAZAAR, [fronts], { vertices: 45000, geometryMB: 4, canvasMB: 12 });
}
