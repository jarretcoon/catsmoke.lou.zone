/*
 * Own-art pictures for the shop cards. Every card in the shop dialogs (abcShop.ts, the restaurant menus) used to be words only; now each
 * one carries a small flat vector picture of what it sells. Pure strings, no images to load, no 3D: a card costs one inline SVG.
 *
 * `shopIcon(item)` picks one of ~70 drawings by keyword (name first, then the shelf/category, then the blurb), and tints the pieces
 * that vary in real life (a tee, a bag, a mug, a candy wrapper…) with a colour taken from the item's id, so a rack of tees is not
 * a rack of identical tees. Anything that matches nothing gets a picture for its shelf (a plate for food, a glass for drinks,
 * a gift box for the rest), never a blank.
 */

export interface IconSubject {
  id: string;
  name: string;
  desc?: string;
  cat?: string;
}

interface Pal {
  /** the item's own accent colour, and a deeper and a lighter cousin of it */
  a: string;
  d: string;
  l: string;
}

const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
const rgb = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a: string, b: string, t: number): string => {
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  return '#' + [r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t].map((v) => clamp(v).toString(16).padStart(2, '0')).join('');
};

const ACCENTS = ['#e5484d', '#3e8bff', '#f5c542', '#2fb875', '#a35cf0', '#ff8a3d', '#e66fb1', '#19b6c9', '#9fb0cc', '#7a86f0'];
const hashOf = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
/** A colour the name itself asks for ("Red Logo Hoodie", "Blue Razz Pod") beats the id's random pick. */
const NAME_COLOURS: Array<[RegExp, string]> = [
  [/\b(red|crimson|scarlet|ruby|cherry)\b/, '#e5484d'],
  [/\b(blue|cobalt|sapphire|indigo|razz)\b/, '#3e8bff'],
  [/\b(green|emerald|lime|jade|pistachio)\b/, '#2fb875'],
  [/\b(yellow|lemon|mustard|banana)\b/, '#f2c230'],
  [/\b(orange|tangerine|amber|mango|sunset)\b/, '#ff8a3d'],
  [/\b(purple|violet|lavender|grape|plum)\b/, '#a35cf0'],
  [/\b(pink|rose|blush|fuchsia|strawberry|cotton candy|magenta)\b/, '#e66fb1'],
  [/\b(black|noir|onyx|midnight|ebony)\b/, '#3a4256'],
  [/\b(white|ivory|pearl|snow)\b/, '#f1f4fa'],
  [/\b(silver|grey|gray|steel|charcoal|platinum)\b/, '#9fb0cc'],
  [/\b(brown|tan|leather|chocolate|camel|saddle|tobacco)\b/, '#a9744a'],
  [/\b(navy)\b/, '#2c4a8a'],
  [/\b(teal|turquoise|aqua|mint|cyan)\b/, '#19b6c9'],
];
const palFor = (id: string, name = ''): Pal => {
  const n = name.toLowerCase();
  const named = NAME_COLOURS.find(([re]) => re.test(n));
  const a = named ? named[1] : ACCENTS[hashOf(id) % ACCENTS.length];
  return { a, d: mix(a, '#0b1020', 0.38), l: mix(a, '#ffffff', 0.42) };
};

const INK = '#1a2238';
const GLASS = '#cfe9ff';
const STEEL = '#c8d0dc';
const GOLD = '#f3c64b';
const CREAM = '#fff3d6';
const SHADOW = '<ellipse cx="32" cy="58" rx="17" ry="2.6" fill="#000" opacity=".28"/>';

type Draw = (p: Pal) => string;

// ------------------------------------------------------------------------------------------------ drinks
const beer: Draw = () =>
  `<path d="M17 18h25l-2.4 33a4 4 0 0 1-4 3.6H23.4a4 4 0 0 1-4-3.6z" fill="#f4b73a"/>
   <path d="M42 25h4.5a6 6 0 0 1 6 6v5a6 6 0 0 1-6 6H41" fill="none" stroke="#dbe3ef" stroke-width="4" stroke-linecap="round"/>
   <path d="M14.5 20c-1-5 3-8.5 7.5-6.5 2.2-4 8.8-4 10.5 0 4.5-3 10.5.5 9.5 5.5 2 3.3-.2 6.5-3.5 6.5H18c-3.200 0-4.600-2.500-3.500-5.500z" fill="#fffaf0"/>
   <rect x="22" y="29" width="3.6" height="19" rx="1.8" fill="#fff" opacity=".4"/>
   <circle cx="31" cy="37" r="1.4" fill="#fff" opacity=".55"/><circle cx="35" cy="44" r="1.1" fill="#fff" opacity=".5"/><circle cx="29" cy="46" r="1" fill="#fff" opacity=".45"/>`;

const wine: Draw = () =>
  `<path d="M21 6h22c1.500 15-2 24-11 26-9-2-12.500-11-11-26z" fill="${GLASS}" opacity=".4"/>
   <path d="M22.200 17h19.600c-.2 10-3.600 15-9.800 16.200-6.200-1.200-9.600-6.200-9.800-16.200z" fill="#8e1b3a"/>
   <rect x="30.800" y="33" width="2.400" height="17" fill="${GLASS}"/><ellipse cx="32" cy="52.500" rx="10" ry="2.800" fill="${GLASS}"/>
   <path d="M25 9c-.600 6 0 11 2 15" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>`;

const champagne: Draw = () =>
  `<path d="M25 5h14l-1.600 24c-.300 4.200-2.200 6.200-5.400 6.200s-5.100-2-5.400-6.200z" fill="${GLASS}" opacity=".4"/>
   <path d="M25.800 14h12.400l-1 14.800c-.3 3.600-1.800 5.200-5.200 5.200s-4.900-1.600-5.200-5.200z" fill="#f6e3a1"/>
   <rect x="30.900" y="35" width="2.200" height="17" fill="${GLASS}"/><ellipse cx="32" cy="53" rx="9" ry="2.600" fill="${GLASS}"/>
   <circle cx="30" cy="27" r="1.200" fill="#fff"/><circle cx="34" cy="22" r="1.100" fill="#fff"/><circle cx="31.500" cy="18.500" r=".9" fill="#fff"/>`;

const cocktail: Draw = (p) =>
  `<path d="M10 11h44L32 35z" fill="${GLASS}" opacity=".4"/>
   <path d="M15 15h34L32 31z" fill="${p.a}"/>
   <rect x="30.800" y="34" width="2.400" height="17" fill="${GLASS}"/><ellipse cx="32" cy="52.500" rx="10" ry="2.800" fill="${GLASS}"/>
   <path d="M38 6l-9 15" stroke="#7a4a1c" stroke-width="1.800" stroke-linecap="round"/><circle cx="35" cy="14" r="3.600" fill="#7fae3a"/><circle cx="35.600" cy="13.200" r="1.200" fill="#d94a3a"/>`;

const bottle: Draw = (p) =>
  `<rect x="24" y="22" width="16" height="32" rx="3.500" fill="#7a4a1c"/><rect x="28" y="10" width="8" height="14" fill="#7a4a1c"/>
   <rect x="27" y="5" width="10" height="7" rx="1.500" fill="${INK}"/>
   <rect x="25.500" y="32" width="13" height="13" rx="1.500" fill="${CREAM}"/><rect x="28" y="36" width="8" height="2" fill="${p.a}"/><rect x="28" y="40" width="8" height="1.600" fill="#8a6a3a"/>
   <rect x="26.500" y="24" width="2.400" height="26" rx="1.200" fill="#fff" opacity=".25"/>`;

const coffee: Draw = () =>
  `<path d="M13 26h31v12a15 15 0 0 1-15 15h-1a15 15 0 0 1-15-15z" fill="${CREAM}"/>
   <path d="M44 29h2.500a6 6 0 0 1 0 12H43" fill="none" stroke="${CREAM}" stroke-width="3.600" stroke-linecap="round"/>
   <ellipse cx="28.500" cy="26" rx="15.500" ry="3.400" fill="#6b3d1e"/><ellipse cx="28.500" cy="55" rx="22" ry="2.800" fill="#dfe5ef"/>
   <path d="M22 18c-3-3 3-5 0-9M30 18c-3-3 3-5 0-9M38 18c-3-3 3-5 0-9" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>`;

const soda: Draw = (p) =>
  `<rect x="19" y="12" width="26" height="42" rx="5" fill="${p.a}"/><rect x="19" y="12" width="26" height="5" rx="2.500" fill="${STEEL}"/><rect x="19" y="49" width="26" height="5" rx="2.500" fill="${STEEL}"/>
   <rect x="19" y="27" width="26" height="12" fill="#fff" opacity=".9"/><path d="M19 33c6-4 8 4 13 0s8 4 13 0" fill="none" stroke="${p.a}" stroke-width="3"/>
   <rect x="23" y="18" width="3.200" height="31" rx="1.600" fill="#fff" opacity=".28"/>`;

const water: Draw = () =>
  `<rect x="27" y="6" width="10" height="6" rx="1.600" fill="#3e8bff"/><path d="M28 12h8l1 5c4 3 7 6 7 11v22a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4V28c0-5 3-8 7-11z" fill="#9fd6ff" opacity=".85"/>
   <rect x="20" y="30" width="24" height="11" fill="#3e8bff" opacity=".9"/><path d="M26 36c3-3 5 3 8 0" fill="none" stroke="#fff" stroke-width="2"/>
   <rect x="24" y="20" width="2.600" height="30" rx="1.300" fill="#fff" opacity=".45"/>`;

const energy: Draw = () =>
  `<rect x="21" y="9" width="22" height="46" rx="5" fill="#1c2740"/><rect x="21" y="9" width="22" height="5" rx="2.500" fill="${STEEL}"/><rect x="21" y="50" width="22" height="5" rx="2.500" fill="${STEEL}"/>
   <path d="M35 16l-9 16h6l-3 14 11-19h-6z" fill="#ffe14d"/><rect x="24" y="16" width="2.400" height="32" rx="1.200" fill="#fff" opacity=".2"/>`;

const shake: Draw = (p) =>
  `<path d="M18 22h28l-4 32H22z" fill="${CREAM}"/><path d="M18.800 29h26.400l-.9 7H19.700z" fill="${p.l}"/><path d="M20.500 43h23l-.7 6H21.200z" fill="${p.a}"/>
   <path d="M17 22c0-6 7-9 15-9s15 3 15 9z" fill="#fff"/><circle cx="32" cy="12" r="4" fill="#d94a3a"/>
   <path d="M38 12l9-8" stroke="#e5484d" stroke-width="3" stroke-linecap="round"/>`;

// ------------------------------------------------------------------------------------------------ food
const burger: Draw = () =>
  `<path d="M11 29c0-10 9-17 21-17s21 7 21 17z" fill="#e8a24a"/>
   <ellipse cx="24" cy="21" rx="2.200" ry="1.200" fill="#fff3c4"/><ellipse cx="33" cy="17" rx="2.200" ry="1.200" fill="#fff3c4"/><ellipse cx="41" cy="22" rx="2.200" ry="1.200" fill="#fff3c4"/><ellipse cx="30" cy="25" rx="2" ry="1.100" fill="#fff3c4"/>
   <path d="M9 31c4-2 6 2 10 0s6 2 10 0 6 2 10 0 6 2 10 0 4 0 6 1v3H9z" fill="#6bbf3a"/>
   <path d="M11 34h42l-2 4H13z" fill="#ffc531"/><rect x="11" y="37" width="42" height="7" rx="3.500" fill="#6a3418"/>
   <path d="M12 45h40v2a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6z" fill="#e8a24a"/>`;

const hotdog: Draw = () =>
  `<rect x="6" y="30" width="52" height="16" rx="8" fill="#e8b25a" transform="rotate(-18 32 38)"/>
   <rect x="2" y="26" width="60" height="11" rx="5.500" fill="#b9402f" transform="rotate(-18 32 31)"/>
   <path d="M10 33c4-3 6 3 10 0s6 3 10 0 6 3 10 0 6 3 10 0" fill="none" stroke="#ffd23a" stroke-width="2.600" stroke-linecap="round" transform="rotate(-18 32 33) translate(0 -1)"/>
   <rect x="6" y="36" width="52" height="11" rx="5.500" fill="#d99a42" transform="rotate(-18 32 41)"/>`;

const pizza: Draw = () =>
  `<path d="M7 17c15-8.500 35-8.500 50 0L32 57z" fill="#ffd45a"/><path d="M7 17c15-8.500 35-8.500 50 0l-2.400 4.200c-14-7.600-31.200-7.600-45.200 0z" fill="#d9902f"/>
   <circle cx="24" cy="26" r="4.600" fill="#c8402e"/><circle cx="38" cy="25" r="4.600" fill="#c8402e"/><circle cx="31" cy="38" r="4.600" fill="#c8402e"/>
   <circle cx="22.800" cy="25" r="1" fill="#e8705a"/><circle cx="36.800" cy="24" r="1" fill="#e8705a"/><circle cx="29.800" cy="37" r="1" fill="#e8705a"/>`;

const taco: Draw = () =>
  `<path d="M5 47a27 27 0 0 1 54 0z" fill="#d99a2f"/>
   <path d="M10 40c2-9 6-9 8-4 2-7 6-7 8-2 2-7 6-7 8-2 2-7 6-6 8-1 2-6 6-5 8 1 2-3 4-2 6 3l-4 10H10z" fill="#6bbf3a"/>
   <circle cx="20" cy="32" r="3.200" fill="#d94a3a"/><circle cx="34" cy="29" r="3.200" fill="#d94a3a"/><circle cx="46" cy="33" r="3" fill="#d94a3a"/>
   <path d="M16 38c4 2 8 1 12-1M36 37c3 1 7 1 10-1" fill="none" stroke="#ffd23a" stroke-width="3" stroke-linecap="round"/>
   <path d="M6 47c1-9 10-14 26-14s25 5 26 14z" fill="#f4bd4a"/><path d="M12 43c5-4 12-6 20-6" fill="none" stroke="#ffe08a" stroke-width="2" stroke-linecap="round" opacity=".8"/>`;

const sushi: Draw = () =>
  `<rect x="8" y="34" width="26" height="15" rx="6" fill="#fff"/><path d="M5 31c8-5 24-5 31 0l-3 9c-6 3-19 3-26 0z" fill="#ff7a4d"/><path d="M12 33c2 3 2 5 1 6M20 32c2 3 2 5 1 7M28 33c2 3 2 5 1 6" stroke="#ffd0b8" stroke-width="1.400" fill="none" stroke-linecap="round"/>
   <circle cx="47" cy="40" r="11" fill="${INK}"/><circle cx="47" cy="40" r="8.500" fill="#fff"/><circle cx="47" cy="40" r="3.600" fill="#7fae3a"/><circle cx="47" cy="40" r="1.600" fill="#ff7a4d"/>`;

const noodles: Draw = (p) =>
  `<path d="M13 22c3-4 5 3 8-1s5 3 8-1 5 3 8-1 5 3 8-1 3 1 5 1" fill="none" stroke="#ffd45a" stroke-width="3" stroke-linecap="round"/>
   <path d="M16 26c3-4 5 3 8-1s5 3 8-1 5 3 8-1 5 3 8-1" fill="none" stroke="#f3bf3a" stroke-width="3" stroke-linecap="round"/>
   <path d="M8 29h48a24 24 0 0 1-48 0z" fill="${p.a}"/><path d="M8 29h48l-.5 3H8.500z" fill="${p.d}"/>
   <circle cx="42" cy="20" r="4.600" fill="#fff"/><circle cx="42" cy="20" r="2" fill="#ffb02e"/><path d="M52 3L36 24M57 7L40 26" stroke="#a9744a" stroke-width="2.200" stroke-linecap="round"/>`;

const pasta: Draw = () =>
  `<ellipse cx="32" cy="44" rx="26" ry="11" fill="#fff"/><ellipse cx="32" cy="43" rx="20" ry="8" fill="#eef1f6"/>
   <ellipse cx="32" cy="36" rx="14" ry="9" fill="#f6cf5a"/>
   <path d="M20 35c4-4 8 2 12-1s8 2 12-1M22 39c4-3 7 2 10 0s6 2 10-1" fill="none" stroke="#e3ae3a" stroke-width="1.800" stroke-linecap="round"/>
   <path d="M24 29c5-3 11-3 16 0-3 4-13 4-16 0z" fill="#c8402e"/><path d="M33 26c3-4 7-3 7 0-3 1-5 1-7 0z" fill="#6bbf3a"/>`;

const steak: Draw = () =>
  `<path d="M9 36c0-11 9-19 22-19 14 0 24 7 22 19-2 12-14 17-26 14-10-2-18-6-18-14z" fill="#9c3a2a"/>
   <path d="M15 36c0-7 7-12 16-12 10 0 17 5 16 12-2 8-10 11-19 9-8-2-13-4-13-9z" fill="#c25a44"/>
   <circle cx="40" cy="38" r="5.600" fill="${CREAM}"/><circle cx="40" cy="38" r="2.600" fill="#e7cfa0"/>
   <path d="M18 30l10 6M24 25l11 7M17 38l9 5" stroke="#4a1a12" stroke-width="2.400" stroke-linecap="round" opacity=".75"/>
   <path d="M22 43c3 2 7 2 10 1" fill="none" stroke="#e08a72" stroke-width="1.600" stroke-linecap="round"/>`;

const chicken: Draw = () =>
  `<path d="M30 33L14 49" stroke="${CREAM}" stroke-width="6" stroke-linecap="round"/><circle cx="11" cy="48" r="4" fill="${CREAM}"/><circle cx="16" cy="53" r="4" fill="${CREAM}"/>
   <path d="M26 24c0-9 9-15 18-13 9 2 13 11 9 19-4 8-13 10-20 7-5-2-7-7-7-13z" fill="#d98a3a"/>
   <path d="M31 22c1-5 6-8 11-7" fill="none" stroke="#f3b562" stroke-width="3.200" stroke-linecap="round"/><circle cx="46" cy="30" r="1.400" fill="#a85a1e"/><circle cx="40" cy="34" r="1.200" fill="#a85a1e"/>`;

const sandwich: Draw = () =>
  `<path d="M9 25c0-8 10-12 23-12s23 4 23 12z" fill="#e0a85a"/>
   <path d="M7 27c4-3 6 2 10 0s6 2 10 0 6 2 10 0 6 2 10 0 6 2 10 0v5H7z" fill="#6bbf3a"/>
   <rect x="9" y="31" width="46" height="5" rx="2.500" fill="#e8705a"/><path d="M8 35h48l-3 6H11z" fill="#ffc531"/><rect x="9" y="38" width="46" height="4.500" rx="2" fill="#d68a8a"/>
   <path d="M9 44h46v3a6 6 0 0 1-6 6H15a6 6 0 0 1-6-6z" fill="#e0a85a"/>`;

const fries: Draw = () =>
  `<rect x="17" y="10" width="5" height="24" rx="2" fill="#f7cf4a" transform="rotate(-12 19 22)"/><rect x="24" y="6" width="5" height="28" rx="2" fill="#ffd95e"/><rect x="31" y="9" width="5" height="25" rx="2" fill="#f7cf4a"/>
   <rect x="38" y="7" width="5" height="27" rx="2" fill="#ffd95e" transform="rotate(8 40 20)"/><rect x="44" y="13" width="5" height="21" rx="2" fill="#f7cf4a" transform="rotate(16 46 24)"/>
   <path d="M13 31h38l-4 25H17z" fill="#d94a3a"/><path d="M13 31h38l-.6 3.500H13.600z" fill="#b8352a"/><circle cx="32" cy="43" r="6" fill="#ffd23a"/><path d="M29 43h6M32 40v6" stroke="#d94a3a" stroke-width="2"/>`;

const salad: Draw = () =>
  `<circle cx="22" cy="24" r="9" fill="#5fae3a"/><circle cx="35" cy="21" r="10" fill="#7fc84a"/><circle cx="44" cy="27" r="8" fill="#5fae3a"/>
   <circle cx="30" cy="27" r="4.200" fill="#d94a3a"/><circle cx="41" cy="22" r="3.600" fill="#d94a3a"/><circle cx="20" cy="29" r="3.400" fill="#e8d36a"/>
   <path d="M8 30h48a24 24 0 0 1-48 0z" fill="#f4f6fa"/><path d="M8 30h48l-.5 3H8.500z" fill="#d6dce8"/>`;

const soup: Draw = (p) =>
  `<path d="M22 22c-3-3 3-5 0-9M32 22c-3-3 3-5 0-9M42 22c-3-3 3-5 0-9" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>
   <ellipse cx="32" cy="30" rx="22" ry="5" fill="#e8892f"/><circle cx="26" cy="29.500" r="2" fill="#6bbf3a"/><circle cx="38" cy="30.500" r="2.200" fill="#f6e3a1"/>
   <path d="M10 30h44a22 22 0 0 1-44 0z" fill="${p.a}"/><path d="M10 30h44l-.4 3.500H10.400z" fill="${p.d}"/>`;

const fish: Draw = () =>
  `<path d="M6 32c8-12 24-14 34-6l12-8v28l-12-8c-10 8-26 6-34-6z" fill="#5f9fd8"/>
   <path d="M6 32c8-6 20-8 30-3-8 7-20 8-30 3z" fill="#c9e2f7" opacity=".7"/>
   <path d="M24 22c3 4 3 14 0 20M31 22c3 5 3 13 0 19" fill="none" stroke="#3a76b3" stroke-width="2"/><circle cx="14" cy="29" r="2.200" fill="${INK}"/><circle cx="14.600" cy="28.400" r=".8" fill="#fff"/>`;

const shellfish: Draw = () =>
  `<path d="M42 12c-14-2-24 7-24 18 0 9 7 15 15 15" fill="none" stroke="#ff7a4d" stroke-width="10" stroke-linecap="round"/>
   <path d="M33 47l-9 8 12-1 5-7z" fill="#e5603a"/><path d="M42 12l8-5-1 9z" fill="#ff7a4d"/>
   <path d="M24 22c3 1 6 1 8-1M23 30c3 1 7 0 9-2M26 38c3 0 6-1 8-3" fill="none" stroke="#c8402e" stroke-width="2" stroke-linecap="round"/>
   <circle cx="44" cy="16" r="1.800" fill="${INK}"/><path d="M46 12l9-5M47 15l10 0" stroke="#ff7a4d" stroke-width="1.600" stroke-linecap="round"/>`;

const pancakes: Draw = () =>
  `<ellipse cx="32" cy="46" rx="24" ry="8" fill="#e8a24a"/><rect x="8" y="38" width="48" height="8" fill="#e8a24a"/><ellipse cx="32" cy="38" rx="24" ry="8" fill="#f3bd62"/>
   <rect x="9" y="30" width="46" height="8" fill="#e8a24a"/><ellipse cx="32" cy="30" rx="23" ry="7.500" fill="#f6c870"/>
   <path d="M12 30c2 7 5 7 6 1 2 8 6 8 7 0 2 7 6 7 7 0 2 8 6 8 7 0 3 6 6 6 8 0" fill="#b9591e" opacity=".9"/><rect x="26" y="22" width="12" height="7" rx="1.800" fill="#ffe27a"/><rect x="26" y="22" width="12" height="2" rx="1" fill="#fff3b0"/>`;

const cake: Draw = (p) =>
  `<path d="M10 30h44v20a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z" fill="#8a4a24"/><rect x="10" y="39" width="44" height="5" fill="#fff3d6"/>
   <path d="M8 30c0-6 7-9 24-9s24 3 24 9c-3 5-6 5-9 0-3 6-6 6-9 0-3 6-6 6-9 0-3 6-6 6-9 0-3 5-6 5-9 0z" fill="${p.l}"/>
   <circle cx="32" cy="17" r="4.600" fill="#d94a3a"/><circle cx="30.600" cy="15.600" r="1.400" fill="#ff9a8a"/><path d="M32 12c1-4 4-6 7-6" fill="none" stroke="#5a8a2a" stroke-width="2" stroke-linecap="round"/>`;

const icecream: Draw = (p) =>
  `<path d="M20 31h24L32 59z" fill="#e0a85a"/><path d="M24 36l12 14M30 34l8 11M36 33l5 8M32 34l-9 9M38 32l-11 13" stroke="#b9772a" stroke-width="1.400" opacity=".7"/>
   <circle cx="32" cy="30" r="12" fill="${p.l}"/><circle cx="32" cy="17" r="10.500" fill="#c9825a"/><path d="M22 28c4 5 16 5 20 0" fill="#fff" opacity=".35"/>
   <circle cx="32" cy="7.500" r="3.400" fill="#d94a3a"/><circle cx="30.800" cy="6.400" r="1" fill="#ff9a8a"/>`;

const donut: Draw = (p) =>
  `<circle cx="32" cy="33" r="22" fill="#e0a85a"/><path d="M32 12c-12 0-20 8-20 19 0 3 1 6 3 8 3-4 6-1 8-5 3 4 6 0 9-1 3 2 5 4 8 1 3 3 6 1 8-2 3-3 4-8 2-12-3-5-10-8-18-8z" fill="${p.l}"/>
   <circle cx="32" cy="33" r="7" fill="#1c2438"/><path d="M20 23l3 2M40 20l-3 3M46 33l-3 1M24 44l3-2M42 44l-3-2M32 17v3" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>
   <path d="M18 28l3-1M45 27l-2 2M27 42l2 2" stroke="#ffe14d" stroke-width="2.200" stroke-linecap="round"/>`;

const cookie: Draw = () =>
  `<path d="M32 9c13 0 23 10 23 23S45 55 32 55 9 45 9 32 19 9 32 9z" fill="#d79a52"/><path d="M44 12c2 4 8 4 10 8" fill="none" stroke="#1c2438" stroke-width="0"/>
   <circle cx="23" cy="24" r="3.600" fill="#5a2e14"/><circle cx="38" cy="22" r="3.200" fill="#5a2e14"/><circle cx="28" cy="36" r="3.800" fill="#5a2e14"/><circle cx="43" cy="37" r="3.400" fill="#5a2e14"/><circle cx="20" cy="40" r="2.600" fill="#5a2e14"/><circle cx="33" cy="47" r="2.400" fill="#5a2e14"/>
   <path d="M15 22c3-6 9-9 15-10" fill="none" stroke="#f0c98a" stroke-width="2.400" stroke-linecap="round" opacity=".7"/>`;

const candy: Draw = (p) =>
  `<path d="M15 24L5 17v30l10-7z" fill="${p.d}"/><path d="M49 24l10-7v30l-10-7z" fill="${p.d}"/>
   <ellipse cx="32" cy="32" rx="19" ry="14" fill="${p.a}"/><path d="M19 25c6 4 10 10 12 18M28 19c6 4 12 12 12 24M38 19c4 2 7 5 9 8" fill="none" stroke="#fff" stroke-width="3.600" opacity=".75"/>
   <path d="M17 24c4-5 10-8 16-8" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"/>`;

const chocolate: Draw = () =>
  `<rect x="12" y="14" width="40" height="42" rx="4" fill="#d94a3a"/><path d="M12 22h40" stroke="#b8352a" stroke-width="1" opacity="0"/>
   <rect x="14" y="8" width="36" height="38" rx="3.500" fill="#5a2e14"/>
   <path d="M14 20h36M14 33h36M26 8v38M38 8v38" stroke="#3a1c0a" stroke-width="2"/><path d="M16 11h8M28 11h8" stroke="#8a5a34" stroke-width="2" stroke-linecap="round"/>
   <path d="M10 44h44l-4 12H14z" fill="#dfe5ef"/><path d="M10 44h44" stroke="#aab3c4" stroke-width="2"/>`;

const popcorn: Draw = () =>
  `<circle cx="20" cy="20" r="7" fill="#fff6d6"/><circle cx="32" cy="14" r="8" fill="#fff0c0"/><circle cx="44" cy="20" r="7" fill="#fff6d6"/><circle cx="26" cy="27" r="7" fill="#ffeab0"/><circle cx="38" cy="27" r="7" fill="#fff6d6"/>
   <circle cx="32" cy="14" r="2.200" fill="#f3b83a"/><circle cx="20" cy="20" r="1.800" fill="#f3b83a"/><circle cx="44" cy="21" r="2" fill="#f3b83a"/>
   <path d="M13 28h38l-4 28H17z" fill="#fff"/><path d="M17 28l2.400 28h4.800L22 28zM29 28l.6 28h4.800l.6-28zM42 28l-2.200 28h4.800L47 28z" fill="#d94a3a"/>`;

const snack: Draw = (p) =>
  `<path d="M14 9l4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3v6H14z" fill="${p.d}"/><path d="M14 15h36l-2 41a2 2 0 0 1-2 2H18a2 2 0 0 1-2-2z" fill="${p.a}"/>
   <circle cx="32" cy="35" r="10" fill="#fff" opacity=".92"/><path d="M26 36c2-5 5-7 10-4-1 5-4 8-10 4z" fill="#f3b83a"/><path d="M14 51l36-2" stroke="${p.d}" stroke-width="2" opacity=".5"/>
   <path d="M19 20l-1 30" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".3"/>`;

const bread: Draw = () =>
  `<path d="M8 38c0-12 10-20 24-20s24 8 24 20c0 6-3 10-8 10H16c-5 0-8-4-8-10z" fill="#d99a4a"/>
   <path d="M14 34c6-8 22-12 34-2" fill="none" stroke="#f3c47a" stroke-width="3" stroke-linecap="round" opacity=".7"/>
   <path d="M22 26l6 8M31 24l6 9M40 26l5 8" stroke="#a8671e" stroke-width="3" stroke-linecap="round"/><path d="M10 46h44l-1 3a4 4 0 0 1-4 3H15a4 4 0 0 1-4-3z" fill="#b9772a"/>`;

const fruit: Draw = () =>
  `<path d="M32 21c-5-5-18-4-20 8-2 12 6 26 15 26 3 0 3-1 5-1s2 1 5 1c9 0 17-14 15-26-2-12-15-13-20-8z" fill="#e0453a"/>
   <path d="M20 26c-3 4-4 10-3 15" fill="none" stroke="#ff8a7a" stroke-width="3" stroke-linecap="round" opacity=".7"/>
   <path d="M32 21c0-5 1-9 4-12" fill="none" stroke="#6a4a1e" stroke-width="3" stroke-linecap="round"/><path d="M35 14c3-6 10-6 13-4-2 5-8 7-13 4z" fill="#5fae3a"/>`;

// ------------------------------------------------------------------------------------------------ clothes and wearables
const tee: Draw = (p) =>
  `<path d="M21 9L6 18l6 11 7-4v31h26V25l7 4 6-11-15-9c-2 5-6 7-11 7s-9-2-11-7z" fill="${p.a}"/>
   <path d="M24 9c2 5 6 7 8 7s6-2 8-7c-2 8-6 10-8 10s-6-2-8-10z" fill="${p.d}"/>
   <rect x="19" y="39" width="26" height="3" fill="#fff" opacity=".28"/><circle cx="32" cy="33" r="5" fill="#fff" opacity=".85"/><path d="M29.500 33l2 2 3.500-4" fill="none" stroke="${p.a}" stroke-width="1.800" stroke-linecap="round"/>`;

const hoodie: Draw = (p) =>
  `<path d="M20 12L5 21l5 12 9-3v26h26V30l9 3 5-12-15-9z" fill="${p.a}"/>
   <path d="M22 12c1-6 5-9 10-9s9 3 10 9c-2 6-5 9-10 9s-8-3-10-9z" fill="${p.d}"/><path d="M26 13c1 4 3 6 6 6s5-2 6-6" fill="${p.a}" opacity=".6"/>
   <path d="M28 20v10M36 20v10" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/>
   <path d="M21 42h22l-3 9H24z" fill="${p.d}" opacity=".85"/>`;

const dress: Draw = (p) =>
  `<path d="M24 5h6l2 8 2-8h6l1 10-5 9 12 33H16l12-33-5-9z" fill="${p.a}"/>
   <path d="M26 24h12l-1 5H27z" fill="${p.d}"/><path d="M26 31l-8 22M38 31l8 22" stroke="${p.d}" stroke-width="2" opacity=".5"/>
   <path d="M28 5c1 5 3 7 4 7s3-2 4-7" fill="none" stroke="${p.l}" stroke-width="2"/>`;

const pants: Draw = () =>
  `<path d="M17 6h30l5 49H37l-5-30-5 30H12z" fill="#3a6fb8"/>
   <rect x="17" y="6" width="30" height="5" fill="#2c5694"/><path d="M32 11v14" stroke="#2c5694" stroke-width="2"/>
   <path d="M21 14c3 0 5 1 6 3M43 14c-3 0-5 1-6 3" fill="none" stroke="#f3c64b" stroke-width="1.400" stroke-dasharray="2 2"/>
   <path d="M18 14l-3 38" stroke="#6f9ad8" stroke-width="2" stroke-linecap="round" opacity=".5"/>`;

const shoe: Draw = (p) =>
  `<path d="M6 36c0-6 4-9 10-9l7 3c3-4 8-6 12-6 4 8 12 11 21 13 4 1 5 4 5 8v3H6z" fill="${p.a}"/>
   <path d="M6 45h56v5a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z" fill="#f4f6fa"/><path d="M6 46.500h56" stroke="#c9d0dc" stroke-width="1.800"/>
   <path d="M30 24l5 4M35 21l5 4M40 20l5 4" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/><path d="M8 40h12c3 0 6-1 8-3" fill="none" stroke="${p.d}" stroke-width="2.600" opacity=".7"/>`;

const cowboy: Draw = (p) =>
  `<path d="M5 41c4 7 13 9 27 9s23-2 27-9c-2-3-6-4-11-3 0-13-4-25-16-25S16 26 16 38c-5-1-9 0-11 3z" fill="${p.a}"/>
   <path d="M16 35h32l-.4 5c-8 3-23 3-31.200 0z" fill="${p.d}"/><path d="M24 15c3 4 13 4 16 0" fill="none" stroke="${p.d}" stroke-width="2.200" stroke-linecap="round"/>
   <path d="M9 42c8 4 16 5 23 5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".28"/><circle cx="32" cy="37.500" r="2.200" fill="${GOLD}"/>`;

const fedora: Draw = (p) =>
  `<ellipse cx="32" cy="43" rx="28" ry="8.500" fill="${p.d}"/><path d="M16 43c0-15 4-26 16-26s16 11 16 26z" fill="${p.a}"/>
   <path d="M16 36h32l.4 7H15.600z" fill="${INK}"/><path d="M25 19c3 4 11 4 14 0" fill="none" stroke="${p.d}" stroke-width="2.600" stroke-linecap="round"/>
   <path d="M10 46c7 3 14 4 22 4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".25"/>`;

const beanie: Draw = (p) =>
  `<circle cx="32" cy="13" r="7" fill="${p.l}"/><path d="M12 40c0-17 8-26 20-26s20 9 20 26z" fill="${p.a}"/>
   <rect x="9" y="38" width="46" height="13" rx="4" fill="${p.d}"/><path d="M16 39v11M23 39v11M30 39v11M37 39v11M44 39v11M51 39v11" stroke="${p.a}" stroke-width="1.800" opacity=".6"/>
   <path d="M20 26c4-6 8-8 12-8" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".3"/>`;

const bandana: Draw = (p) =>
  `<path d="M5 12c10 4 44 4 54 0L36 54a6 6 0 0 1-8 0z" fill="${p.a}"/><path d="M5 12c10 4 44 4 54 0l-1.500 3c-10 3.500-41 3.500-51 0z" fill="${p.d}"/>
   <g fill="#fff" opacity=".9"><ellipse cx="22" cy="24" rx="3.200" ry="2" transform="rotate(30 22 24)"/><ellipse cx="42" cy="24" rx="3.200" ry="2" transform="rotate(-30 42 24)"/><ellipse cx="32" cy="32" rx="3.600" ry="2.200" transform="rotate(90 32 32)"/><ellipse cx="32" cy="45" rx="2.600" ry="1.600" transform="rotate(90 32 45)"/></g>
   <path d="M14 18l17 30M50 18L33 48" stroke="#fff" stroke-width="1.400" stroke-dasharray="2 3" opacity=".6"/>`;

const hat: Draw = (p) =>
  `<path d="M12 40c0-14 8-23 20-23s20 9 20 23z" fill="${p.a}"/><path d="M32 17v23" stroke="${p.d}" stroke-width="1.600"/><path d="M22 20c-3 5-4 12-4 20M42 20c3 5 4 12 4 20" fill="none" stroke="${p.d}" stroke-width="1.600"/>
   <circle cx="32" cy="17" r="2.400" fill="${p.d}"/><path d="M8 41h48c4 0 6 3 6 5H6c0-3 0-5 2-5z" fill="${p.d}"/><path d="M12 40h40v3H12z" fill="#fff" opacity=".22"/>`;

const bag: Draw = (p) =>
  `<path d="M21 26c0-12 4-18 11-18s11 6 11 18" fill="none" stroke="${p.d}" stroke-width="3.600" stroke-linecap="round"/>
   <path d="M11 27h42l4 29H7z" fill="${p.a}"/><path d="M11 27h42l1 6c-8 5-36 5-44 0z" fill="${p.d}"/>
   <circle cx="32" cy="35" r="3.800" fill="${GOLD}"/><circle cx="32" cy="35" r="1.400" fill="#c9972a"/><path d="M13 38l-3 14" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".25"/>`;

const luggage: Draw = (p) =>
  `<path d="M24 12v-3a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v3" fill="none" stroke="#3a4560" stroke-width="3.400" stroke-linecap="round"/>
   <rect x="9" y="12" width="46" height="40" rx="6" fill="${p.a}"/><path d="M19 12v40M26 12v40M38 12v40M45 12v40" stroke="${p.d}" stroke-width="2.400" opacity=".7"/>
   <rect x="9" y="26" width="46" height="4" fill="${p.d}" opacity=".5"/><rect x="29" y="25" width="6" height="7" rx="1.400" fill="${GOLD}"/>
   <circle cx="19" cy="55" r="3" fill="${INK}"/><circle cx="45" cy="55" r="3" fill="${INK}"/>`;

const ring: Draw = () =>
  `<circle cx="32" cy="42" r="15" fill="none" stroke="${GOLD}" stroke-width="6.500"/><path d="M20 34a15 15 0 0 1 8-8" fill="none" stroke="#fff3b0" stroke-width="2" stroke-linecap="round"/>
   <path d="M24 14l4-6h8l4 6-8 11z" fill="#bfe6ff"/><path d="M24 14h16M28 8l4 17M36 8l-4 17" stroke="#7fc0f0" stroke-width="1.400" fill="none"/><path d="M28 8l-4 6h8z" fill="#e8f6ff"/>`;

const necklace: Draw = () =>
  `<path d="M9 8c2 24 10 34 23 34S53 32 55 8" fill="none" stroke="${GOLD}" stroke-width="3.200" stroke-linecap="round" stroke-dasharray="0.1 4.200"/>
   <path d="M9 8c2 24 10 34 23 34S53 32 55 8" fill="none" stroke="${GOLD}" stroke-width="2"/>
   <path d="M32 42c-6 4-8 8-8 12a8 8 0 0 0 16 0c0-4-2-8-8-12z" fill="#e8467c"/><path d="M28 50c0-3 1-4 3-6" fill="none" stroke="#ff9ab8" stroke-width="2" stroke-linecap="round"/>`;

const gem: Draw = () =>
  `<path d="M10 22l9-12h26l9 12-22 32z" fill="#7fc9f0"/><path d="M10 22h44L32 54z" fill="#58b0e6"/><path d="M19 10l-9 12h44l-9-12z" fill="#bfe6ff"/>
   <path d="M19 10l6 12 7-12 7 12 6-12M25 22l7 32 7-32" stroke="#e8f6ff" stroke-width="1.600" fill="none" stroke-linejoin="round" opacity=".8"/>`;

const watch: Draw = () =>
  `<rect x="22" y="3" width="20" height="20" rx="3" fill="#3a4560"/><rect x="22" y="41" width="20" height="20" rx="3" fill="#3a4560"/>
   <circle cx="32" cy="32" r="16" fill="${GOLD}"/><circle cx="32" cy="32" r="12.500" fill="#fff8e0"/>
   <path d="M32 32V23M32 32l6 3" stroke="${INK}" stroke-width="2.200" stroke-linecap="round"/><circle cx="32" cy="32" r="1.600" fill="#d94a3a"/>
   <path d="M32 21v2M32 41v-2M21 32h2M43 32h-2" stroke="${INK}" stroke-width="1.600" stroke-linecap="round"/><rect x="47" y="30" width="3.600" height="4" rx="1" fill="${GOLD}"/>`;

const shades: Draw = (p) =>
  `<path d="M6 24c4-2 10-2 14 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M44 24c4-2 8-2 14 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
   <path d="M7 24h22c1 12-3 20-11 20S5 36 7 24z" fill="${p.d}"/><path d="M35 24h22c2 12-3 20-11 20s-12-8-11-20z" fill="${p.d}"/>
   <path d="M29 26c2-2 4-2 6 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
   <path d="M11 29c0 5 1 8 3 10M39 29c0 5 1 8 3 10" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".5"/>`;

const perfume: Draw = (p) =>
  `<rect x="27" y="4" width="10" height="9" rx="2" fill="${GOLD}"/><path d="M40 10h8v4h-8z" fill="${GOLD}" opacity="0"/><rect x="29" y="12" width="6" height="7" fill="${STEEL}"/>
   <rect x="15" y="19" width="34" height="36" rx="7" fill="${p.l}" opacity=".9"/><rect x="19" y="26" width="26" height="24" rx="4" fill="${p.a}"/>
   <rect x="23" y="33" width="18" height="10" rx="2" fill="${CREAM}"/><path d="M26 38h12" stroke="${p.d}" stroke-width="2"/>
   <path d="M19 24c-2 6-2 14 0 22" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".6"/>`;

const lipstick: Draw = (p) =>
  `<rect x="22" y="34" width="20" height="22" rx="3" fill="${GOLD}"/><rect x="22" y="34" width="20" height="5" fill="#c9972a"/>
   <path d="M25 34V16l9-9 5 3v24z" fill="${p.a}"/><path d="M25 16l9-9" stroke="#fff" stroke-width="2" opacity=".5"/>`;

const tie: Draw = (p) =>
  `<path d="M26 5h12l3 8H23z" fill="${p.d}"/><path d="M24 13h16l-3 6 6 33-11 7-11-7 6-33z" fill="${p.a}"/>
   <path d="M29 22l-5 28M35 22l5 28" stroke="${p.l}" stroke-width="2" opacity=".6"/><path d="M27 31l12-4M26 40l14-5" stroke="#fff" stroke-width="2.400" opacity=".4"/>`;

// ------------------------------------------------------------------------------------------------ souvenirs and everything else
const mug: Draw = (p) =>
  `<path d="M13 14h32v30a10 10 0 0 1-10 10H23a10 10 0 0 1-10-10z" fill="${p.a}"/><path d="M45 20h3a7 7 0 0 1 0 14h-3" fill="none" stroke="${p.a}" stroke-width="4.200" stroke-linecap="round"/>
   <ellipse cx="29" cy="14" rx="16" ry="3.200" fill="${p.d}"/><circle cx="29" cy="31" r="8" fill="#fff" opacity=".92"/><path d="M29 36l-4-4c-2-2 0-5 2-5 1 0 2 1 2 2 0-1 1-2 2-2 2 0 4 3 2 5z" fill="#e5484d"/>
   <rect x="17" y="18" width="3" height="28" rx="1.500" fill="#fff" opacity=".25"/>`;

const shotglass: Draw = () =>
  `<path d="M16 12h32l-4 38a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4z" fill="${GLASS}" opacity=".5"/><path d="M18 24h28l-2.600 26a4 4 0 0 1-4 4H24.600a4 4 0 0 1-4-4z" fill="#f4b73a"/>
   <rect x="22" y="32" width="20" height="9" fill="#fff" opacity=".9"/><path d="M27 33v7l3-4 3 4v-7M37 33v7" stroke="#d94a3a" stroke-width="1.800" fill="none" stroke-linejoin="round"/>
   <path d="M19 14l3 34" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".5"/>`;

const snowglobe: Draw = () =>
  `<circle cx="32" cy="27" r="21" fill="${GLASS}" opacity=".35"/><path d="M12 29c6 2 12 3 20 3s14-1 20-3c-2 10-10 17-20 17s-18-7-20-17z" fill="#fff" opacity=".4"/>
   <path d="M26 40V24l6-12 6 12v16z" fill="#c8402e"/><rect x="29" y="30" width="6" height="10" fill="#ffe27a"/>
   <circle cx="18" cy="18" r="1.400" fill="#fff"/><circle cx="46" cy="22" r="1.400" fill="#fff"/><circle cx="22" cy="34" r="1.200" fill="#fff"/><circle cx="44" cy="36" r="1.200" fill="#fff"/><circle cx="36" cy="14" r="1.200" fill="#fff"/>
   <path d="M20 12c3-4 8-6 12-6" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".7"/>
   <path d="M16 50h32l5 8H11z" fill="#7a4a1c"/><rect x="16" y="47" width="32" height="5" rx="2" fill="#a9744a"/>`;

const keychain: Draw = (p) =>
  `<circle cx="32" cy="13" r="9" fill="none" stroke="${STEEL}" stroke-width="3.200"/><path d="M32 22v8" stroke="${STEEL}" stroke-width="3"/>
   <rect x="19" y="30" width="26" height="25" rx="6" fill="${p.a}"/><circle cx="32" cy="35" r="2.400" fill="#1a2238" opacity=".6"/>
   <path d="M26 46c0-4 3-6 6-6s6 2 6 6" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".85"/><rect x="22" y="33" width="3" height="19" rx="1.500" fill="#fff" opacity=".22"/>`;

const poster: Draw = (p) =>
  `<rect x="8" y="7" width="48" height="50" rx="3" fill="#8a5a2e"/><rect x="12" y="11" width="40" height="42" fill="${p.l}"/>
   <rect x="12" y="11" width="40" height="26" fill="#ffb347"/><circle cx="32" cy="30" r="8" fill="#ffe27a"/>
   <path d="M12 41l10-10 8 7 8-9 14 12v12H12z" fill="${p.d}"/><path d="M12 47l14-6 10 4 16-5v13H12z" fill="${INK}" opacity=".75"/>`;

const map: Draw = () =>
  `<path d="M5 14l16-6 22 6 16-6v42l-16 6-22-6-16 6z" fill="#e9dfbd"/><path d="M21 8v42M43 14v42" stroke="#b9ad84" stroke-width="2"/>
   <path d="M10 40c8-2 8-12 16-12s8 10 16 8 8-12 14-12" fill="none" stroke="#d94a3a" stroke-width="2.600" stroke-linecap="round" stroke-dasharray="1 5"/>
   <circle cx="50" cy="24" r="4.200" fill="#d94a3a"/><circle cx="50" cy="24" r="1.600" fill="#fff"/><path d="M8 20h8M28 22h10M26 44h12" stroke="#c4b68a" stroke-width="2" stroke-linecap="round"/>`;

const plush: Draw = (p) =>
  `<circle cx="17" cy="14" r="8" fill="#b9814a"/><circle cx="47" cy="14" r="8" fill="#b9814a"/><circle cx="17" cy="14" r="4" fill="#e8b98a"/><circle cx="47" cy="14" r="4" fill="#e8b98a"/>
   <ellipse cx="32" cy="48" rx="15" ry="11" fill="#c8915a"/><circle cx="32" cy="24" r="16" fill="#c8915a"/><ellipse cx="32" cy="30" rx="8" ry="6" fill="#ecc89a"/>
   <circle cx="26" cy="22" r="2.200" fill="${INK}"/><circle cx="38" cy="22" r="2.200" fill="${INK}"/><ellipse cx="32" cy="28" rx="3" ry="2.200" fill="${INK}"/>
   <path d="M24 38l8 4 8-4-3 8h-10z" fill="${p.a}"/><circle cx="32" cy="40" r="2.400" fill="${p.d}"/>`;

/** The shop-window cat that waves: one paw up, a bell on its collar, a coin in the other. */
const luckycat: Draw = (p) =>
  `${SHADOW}<path d="M15 20L16 4l10 7zM43 20L42 4 32 11z" fill="${GOLD}"/><path d="M17.500 14l.6-6 4.600 3.400zM40.500 14l-.6-6-4.600 3.400z" fill="#e5484d"/>
   <path d="M46 34c6-3 8-10 7.500-18a4.500 4.500 0 0 0-9 0c0 5-1 9-5 12z" fill="${GOLD}"/><path d="M46.500 15.500v3M49 15v3.500M51.500 15.500v3" stroke="#b98a1e" stroke-width="1.200" stroke-linecap="round"/>
   <ellipse cx="29" cy="45" rx="16" ry="13.500" fill="${GOLD}"/><ellipse cx="29" cy="48" rx="10" ry="9.500" fill="${CREAM}"/><ellipse cx="29" cy="22" rx="15" ry="12.500" fill="${GOLD}"/>
   <path d="M19.500 21q3-3.500 6 0M32.500 21q3-3.500 6 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><path d="M27.400 25h3.200L29 27z" fill="#e5484d"/><path d="M29 27q-2 2.600-4.200 1M29 27q2 2.600 4.200 1M12 24l6 .8M12 28l6-.8M46 24l-6 .8M46 28l-6-.8" fill="none" stroke="${INK}" stroke-width="1.200" stroke-linecap="round"/>
   <path d="M17 33q12 6 24 0l-1 4q-11 5-22 0z" fill="${p.a}"/><circle cx="29" cy="38.500" r="3" fill="#ffe9a0" stroke="#b98a1e" stroke-width="1"/>
   <ellipse cx="22" cy="48" rx="6.500" ry="8.500" fill="#ffd968" stroke="#b98a1e" stroke-width="1.200"/><path d="M22 43v10" stroke="#b98a1e" stroke-width="1.600" stroke-linecap="round"/>`;

const dice: Draw = () =>
  `<rect x="23" y="7" width="30" height="30" rx="6" fill="#e5484d" transform="rotate(12 38 22)"/>
   <g transform="rotate(12 38 22)" fill="#fff"><circle cx="31" cy="15" r="2.800"/><circle cx="38" cy="22" r="2.800"/><circle cx="45" cy="29" r="2.800"/><circle cx="45" cy="15" r="2.800"/><circle cx="31" cy="29" r="2.800"/></g>
   <rect x="6" y="26" width="30" height="30" rx="6" fill="#fff" transform="rotate(-10 21 41)"/>
   <g transform="rotate(-10 21 41)" fill="${INK}"><circle cx="14" cy="34" r="3"/><circle cx="28" cy="34" r="3"/><circle cx="21" cy="41" r="3"/><circle cx="14" cy="48" r="3"/><circle cx="28" cy="48" r="3"/></g>`;

const chip: Draw = (p) =>
  `<circle cx="32" cy="32" r="25" fill="${p.a}"/><circle cx="32" cy="32" r="25" fill="none" stroke="#fff" stroke-width="7" stroke-dasharray="8 8.800"/>
   <circle cx="32" cy="32" r="17.500" fill="${p.d}"/><circle cx="32" cy="32" r="15" fill="none" stroke="#fff" stroke-width="1.600"/>
   <path d="M32 24l2.400 5.200 5.600.6-4.200 3.800 1.200 5.600-5-2.800-5 2.800 1.200-5.600-4.200-3.800 5.600-.6z" fill="#fff"/>`;

const cards: Draw = () =>
  `<rect x="8" y="12" width="28" height="40" rx="4" fill="#fff" transform="rotate(-14 22 32)"/><g transform="rotate(-14 22 32)"><text x="14" y="26" font-size="13" font-weight="800" font-family="Arial,sans-serif" fill="${INK}">A</text><path d="M22 44c-5-4-7-7-4-10 2-2 4-1 4 1 0-2 2-3 4-1 3 3 1 6-4 10z" fill="${INK}"/></g>
   <rect x="28" y="10" width="28" height="40" rx="4" fill="#fff" stroke="#d6dce8" stroke-width="1.200" transform="rotate(10 42 30)"/><g transform="rotate(10 42 30)"><text x="34" y="24" font-size="13" font-weight="800" font-family="Arial,sans-serif" fill="#d94a3a">K</text><path d="M42 42c-5-4-7-7-4-10 2-2 4-1 4 1 0-2 2-3 4-1 3 3 1 6-4 10z" fill="#d94a3a"/></g>`;

const lighter: Draw = (p) =>
  `<path d="M32 3c5 6 8 9 8 13a8 8 0 0 1-16 0c0-4 3-7 8-13z" fill="#ff8a3d"/><path d="M32 9c3 3 4 5 4 7.500a4 4 0 0 1-8 0c0-2.500 1-4.500 4-7.500z" fill="#ffe14d"/>
   <rect x="21" y="25" width="22" height="9" rx="2" fill="${STEEL}"/><rect x="21" y="34" width="22" height="22" rx="3.500" fill="${p.a}"/><path d="M21 38h22" stroke="${p.d}" stroke-width="1.600"/>
   <rect x="24" y="40" width="3" height="14" rx="1.500" fill="#fff" opacity=".3"/><rect x="24" y="22" width="6" height="4" fill="${INK}"/>`;

const smokes: Draw = () =>
  `<rect x="21" y="6" width="5" height="20" rx="1" fill="#fff"/><rect x="21" y="6" width="5" height="6" fill="#e8a24a"/><rect x="29" y="3" width="5" height="23" rx="1" fill="#fff"/><rect x="29" y="3" width="5" height="6" fill="#e8a24a"/><rect x="37" y="8" width="5" height="18" rx="1" fill="#fff"/><rect x="37" y="8" width="5" height="6" fill="#e8a24a"/>
   <rect x="14" y="24" width="36" height="32" rx="3" fill="#f4f6fa"/><rect x="14" y="24" width="36" height="8" fill="#d94a3a"/><rect x="14" y="44" width="36" height="12" rx="2" fill="#d94a3a"/>
   <circle cx="32" cy="38" r="3.600" fill="#d94a3a"/><path d="M14 33h36" stroke="#c9d0dc" stroke-width="1.400"/>`;

const cigar: Draw = () =>
  `<rect x="8" y="26" width="46" height="12" rx="6" fill="#8a5a2e" transform="rotate(-24 31 32)"/>
   <rect x="22" y="27" width="9" height="12" fill="${GOLD}" transform="rotate(-24 27 33)"/><circle cx="27" cy="33" r="2.600" fill="#c8402e" transform="rotate(-24 27 33)"/>
   <rect x="46" y="19" width="10" height="11" rx="5" fill="#cfc8bb" transform="rotate(-24 51 24)"/><path d="M12 38c6 0 12-2 18-5" fill="none" stroke="#b5834a" stroke-width="2" stroke-linecap="round" opacity=".7"/>
   <path d="M56 12c3-3 0-6 3-9" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"/>`;

const vape: Draw = (p) =>
  `<rect x="26" y="4" width="12" height="9" rx="2.500" fill="${INK}"/><rect x="25" y="13" width="14" height="19" rx="3" fill="${GLASS}" opacity=".55"/><rect x="27" y="19" width="10" height="11" rx="2" fill="${p.a}" opacity=".9"/>
   <rect x="23" y="31" width="18" height="25" rx="4" fill="#2c3552"/><rect x="23" y="31" width="18" height="4" fill="${STEEL}"/><circle cx="32" cy="43" r="3" fill="${p.l}"/><circle cx="32" cy="43" r="1.200" fill="#fff"/>
   <rect x="25" y="36" width="2.200" height="16" rx="1.100" fill="#fff" opacity=".18"/>`;

const ticket: Draw = (p) =>
  `<path d="M6 16h52v10a6 6 0 0 0 0 12v10H6V38a6 6 0 0 0 0-12z" fill="${p.a}" transform="rotate(-6 32 32)"/>
   <g transform="rotate(-6 32 32)"><path d="M44 17v30" stroke="#fff" stroke-width="2" stroke-dasharray="3 3" opacity=".8"/><path d="M24 24l2.600 5.400 5.800.8-4.200 4 1 5.800-5.200-2.800-5.200 2.800 1-5.800-4.200-4 5.800-.8z" fill="#fff"/><path d="M36 26h4M36 31h4M36 36h4" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/></g>`;

const candle: Draw = (p) =>
  `<path d="M32 4c4 5 6 7 6 10a6 6 0 0 1-12 0c0-3 2-5 6-10z" fill="#ff8a3d"/><path d="M32 8c2 3 3 4 3 6a3 3 0 0 1-6 0c0-2 1-3 3-6z" fill="#ffe14d"/><rect x="31" y="19" width="2" height="7" fill="${INK}"/>
   <rect x="14" y="25" width="36" height="31" rx="6" fill="${GLASS}" opacity=".5"/><rect x="17" y="28" width="30" height="25" rx="4" fill="${p.l}"/><rect x="17" y="28" width="30" height="5" rx="2.500" fill="#fff" opacity=".6"/>
   <rect x="22" y="38" width="20" height="10" rx="2" fill="${CREAM}"/><path d="M25 43h14" stroke="${p.d}" stroke-width="2"/><rect x="19" y="30" width="3" height="21" rx="1.500" fill="#fff" opacity=".3"/>`;

const book: Draw = (p) =>
  `<path d="M12 6h34a3 3 0 0 1 3 3v43a3 3 0 0 1-3 3H12z" fill="${p.a}"/><path d="M12 6a5 5 0 0 0-5 5v41a3 3 0 0 0 3 3h2z" fill="${p.d}"/>
   <rect x="49" y="9" width="5" height="43" rx="1.400" fill="#f4f6fa"/><path d="M50.500 12v37" stroke="#c9d0dc" stroke-width="1.200" stroke-dasharray="2 2"/>
   <rect x="19" y="14" width="24" height="12" rx="2" fill="#fff" opacity=".9"/><path d="M22 19h18M22 23h12" stroke="${p.a}" stroke-width="2" stroke-linecap="round"/><path d="M30 55v-7l3 3 3-3v7" fill="${GOLD}"/>`;

const phone: Draw = (p) =>
  `<rect x="17" y="5" width="30" height="54" rx="6" fill="#2c3552"/><rect x="20" y="11" width="24" height="42" rx="2" fill="#7fc9f0"/>
   <path d="M20 40l8-8 6 5 10-12v28a2 2 0 0 1-2 2H22a2 2 0 0 1-2-2z" fill="${p.a}" opacity=".9"/><circle cx="36" cy="20" r="3.400" fill="#ffe27a"/><rect x="28" y="7" width="8" height="2" rx="1" fill="${INK}"/>`;

const flower: Draw = (p) =>
  `<path d="M32 36v20" stroke="#4a9a3a" stroke-width="3.600" stroke-linecap="round"/><path d="M32 50c-6 0-10-3-12-8 6-1 10 2 12 8zM32 46c6 0 10-3 12-8-6-1-10 2-12 8z" fill="#5fae3a"/>
   <g fill="${p.a}"><circle cx="32" cy="12" r="8"/><circle cx="43" cy="20" r="8"/><circle cx="39" cy="32" r="8"/><circle cx="25" cy="32" r="8"/><circle cx="21" cy="20" r="8"/></g>
   <circle cx="32" cy="24" r="7.500" fill="#ffd23a"/><circle cx="30" cy="22" r="2" fill="#fff3b0"/>`;

const sunscreen: Draw = () =>
  `<path d="M22 4h20l2 8H20z" fill="#3a4560"/><path d="M20 12h24l2 40a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4z" fill="#ff9a3d"/>
   <circle cx="32" cy="32" r="8" fill="#ffe14d"/><path d="M32 18v-3M32 49v-3M18 32h-3M49 32h-3M22 22l-2-2M44 44l-2-2M42 22l2-2M20 44l2-2" stroke="#ffe14d" stroke-width="2.200" stroke-linecap="round"/>
   <rect x="22" y="20" width="3" height="30" rx="1.500" fill="#fff" opacity=".3"/>`;

const pill: Draw = () =>
  `<rect x="6" y="22" width="52" height="20" rx="10" fill="#f4f6fa" transform="rotate(-35 32 32)"/>
   <path d="M32 18h13a10 10 0 0 1 0 20H32z" fill="#e5484d" transform="rotate(-35 32 32)"/><path d="M29 17h6v22h-6z" fill="#e5484d" transform="rotate(-35 32 32)" opacity="0"/>
   <path d="M14 36c3-6 8-10 13-13" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".8"/>`;

const icebucket: Draw = () =>
  `<rect x="14" y="10" width="14" height="14" rx="3" fill="#bfe6ff" transform="rotate(-14 21 17)"/><rect x="28" y="6" width="14" height="14" rx="3" fill="#dff3ff" transform="rotate(10 35 13)"/><rect x="38" y="16" width="13" height="13" rx="3" fill="#bfe6ff" transform="rotate(-8 44 22)"/><rect x="22" y="18" width="14" height="13" rx="3" fill="#e8f6ff"/>
   <path d="M10 28h44l-5 28H15z" fill="${STEEL}"/><path d="M10 28h44l-.8 5H10.800z" fill="#9aa5b8"/><path d="M16 36l3 16" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".5"/>`;

const gift: Draw = (p) =>
  `<path d="M32 21c-4-8-14-12-14-5s8 8 14 5zM32 21c4-8 14-12 14-5s-8 8-14 5z" fill="${p.d}"/>
   <rect x="9" y="22" width="46" height="12" rx="2" fill="${p.a}"/><rect x="12" y="34" width="40" height="22" rx="2" fill="${p.l}"/>
   <rect x="28" y="22" width="8" height="34" fill="#fff" opacity=".9"/><rect x="9" y="24" width="46" height="2" fill="#fff" opacity=".35"/><circle cx="32" cy="21" r="3.600" fill="${p.d}"/>`;

const cash: Draw = () =>
  `<rect x="5" y="16" width="54" height="32" rx="4" fill="#4aa860" transform="rotate(-8 32 32)"/>
   <g transform="rotate(-8 32 32)"><rect x="9" y="20" width="46" height="24" rx="2" fill="none" stroke="#bfe8c8" stroke-width="1.600"/><circle cx="32" cy="32" r="8.500" fill="#bfe8c8"/><text x="32" y="37.500" font-size="14" font-weight="800" text-anchor="middle" font-family="Arial,sans-serif" fill="#2c7a40">$</text><circle cx="14" cy="25" r="2" fill="#bfe8c8"/><circle cx="50" cy="39" r="2" fill="#bfe8c8"/></g>`;

const key: Draw = () =>
  `<circle cx="20" cy="22" r="13" fill="none" stroke="${GOLD}" stroke-width="7"/><circle cx="20" cy="22" r="3.600" fill="#c9972a" opacity="0"/>
   <path d="M30 31l25 25" stroke="${GOLD}" stroke-width="7" stroke-linecap="round"/><path d="M46 47l6-6M39 40l5-5" stroke="${GOLD}" stroke-width="6" stroke-linecap="round"/><path d="M13 15c2-2 5-3 8-3" fill="none" stroke="#fff3b0" stroke-width="2" stroke-linecap="round"/>`;

const pillow: Draw = (p) =>
  `<path d="M8 14c8 2 40 2 48 0 3 12 3 24 0 36-8-2-40-2-48 0-3-12-3-24 0-36z" fill="${p.a}"/>
   <circle cx="32" cy="32" r="3.600" fill="${p.d}"/><path d="M32 32L12 20M32 32l20-12M32 32L12 44M32 32l20 12" stroke="${p.d}" stroke-width="1.600" opacity=".55"/>
   <path d="M14 20c-1 8-1 16 0 24" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".3"/>`;

const sock: Draw = (p) =>
  `<path d="M22 6h18v24l14 10c4 3 4 9 0 12-3 3-8 4-12 2L20 42c-3-1-4-4-4-6z" fill="${p.a}"/>
   <rect x="22" y="6" width="18" height="8" fill="${p.d}"/><path d="M22 18h18M22 22h18" stroke="#fff" stroke-width="2" opacity=".6"/>
   <path d="M48 44c-2 3-5 4-8 3" fill="none" stroke="${p.d}" stroke-width="3" stroke-linecap="round"/>`;

const plate: Draw = () =>
  `<ellipse cx="32" cy="46" rx="26" ry="7" fill="#dfe5ef"/><path d="M10 44c0-14 10-24 22-24s22 10 22 24z" fill="${STEEL}"/>
   <path d="M18 40c1-8 6-13 12-15" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/><circle cx="32" cy="17" r="4" fill="${STEEL}"/><circle cx="31" cy="16" r="1.200" fill="#fff"/>`;

const glassStraw: Draw = (p) =>
  `<path d="M16 14h32l-4 38a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4z" fill="${GLASS}" opacity=".5"/><path d="M18 24h28l-2.600 28a4 4 0 0 1-4 4H24.600a4 4 0 0 1-4-4z" fill="${p.a}"/>
   <path d="M38 4l-4 30" stroke="#fff" stroke-width="3.400" stroke-linecap="round"/><path d="M38 4l-4 30" stroke="#e5484d" stroke-width="1.600" stroke-linecap="round" stroke-dasharray="3 3"/>
   <circle cx="28" cy="36" r="2" fill="#fff" opacity=".5"/><circle cx="35" cy="44" r="1.600" fill="#fff" opacity=".5"/><path d="M19 16l3 34" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".5"/>`;


const ICONS: Record<string, Draw> = {
  beer, wine, champagne, cocktail, bottle, coffee, soda, water, energy, shake,
  burger, hotdog, pizza, taco, sushi, noodles, pasta, steak, chicken, sandwich, fries, salad, soup, fish, shellfish, pancakes,
  cake, icecream, donut, cookie, candy, chocolate, popcorn, snack, bread, fruit,
  tee, hoodie, dress, pants, shoe, hat, cowboy, fedora, beanie, bandana, bag, luggage, ring, necklace, gem, watch, shades, perfume, lipstick, tie, sock,
  mug, shotglass, snowglobe, keychain, poster, map, plush, luckycat, dice, chip, cards, lighter, smokes, cigar, vape, ticket, candle, book,
  phone, flower, sunscreen, pill, icebucket, gift, cash, key, pillow, plate, glassStraw,
};

/** Every drawing, by class name (the lab sheet and the tests walk this). */
export const ICON_CLASSES: string[] = Object.keys(ICONS);

// ------------------------------------------------------------------------------------------------ which drawing
/** Keyword rules, first match wins. Written against the item's name; the shelf and the blurb get the same rules after it. */
const RULES: Array<[string, RegExp]> = [
  ['ticket', /\b(tickets?|boarding pass|admission|stubs?|vouchers?|coupons?|entry|wristband)\b/],
  ['luggage', /\b(luggage|suitcase|carry-on|checked bag|roller bag|trolley)\b/],
  ['luggage', /\b(duffle|duffel|trunk|bag(s)?\s+&\s+seat)\b/],
  ['lighter', /\b(lighters?|zippo|matchbook|matches)\b/],
  ['vape', /\b(vapes?|vaping|e-?liquid|e-?juice|juice pod|pods?|disposables?|coils?|mods?)\b/],
  ['cigar', /\b(cigars?|cigarillos?|humidor)\b/],
  ['smokes', /\b(cigarettes?|cartons?|smokes|tobacco|marlboro|camel|newport|american spirit|rolling papers?|papers)\b/],
  ['cards', /\b(playing cards?|card deck|deck of cards|cards|deck)\b/],
  ['chip', /\b(poker chips?|casino chips?|chips? set|chip|tokens?|quarters|jackpot|slots?|scratchers?|pennies|penny|roulette|baccarat)\b/],
  ['dice', /\b(dice|craps)\b/],
  ['snowglobe', /\bsnow ?globes?\b/],
  ['shotglass', /\b(shot glass(es)?|shooter)\b/],
  ['map', /\b(maps?|atlas|itinerary)\b/],
  ['energy', /\b(energy|red bull|monster|celsius|rockstar|bang|pre-?workout|5-?hour)\b/],
  ['water', /\b(water|hydration|evian|smartwater|dasani|aquafina)\b/],
  ['champagne', /\b(champagne|kir royale|french 75|mimosas?|bubbly|brut|prosecco|spritz|cava|bellini)\b/],
  ['wine', /\b(wines?|chianti|barolo|brunello|nebbiolo|tempranillo|rioja|lambrusco|moscato|ros[eé]|cabernet|chardonnay|merlot|pinot|sangria|malbec|riesling|sauvignon|zinfandel|vino)\b/],
  ['beer', /\b(beers?|dos equis|draft|corona|modelo|budweiser|bud light|coors|heineken|guinness|stella|pabst|miller|ipa|lager|pints?|ale|stout|pilsner|yards?|half-yard|brews?|pitchers?|tallboy|growler|keg|hefeweizen|porter|cervezas?|steins?|schooner|flight)\b/],
  ['cocktail', /\b(cocktails?|caipirinha|martinis?|margaritas?|daiquiris?|mojitos?|negroni|old fashioned|manhattan|goblets?|colada|punch|sour|mule|tiki|mai tai|cosmo|paloma|bloody mary|hurricane|slushie|frozen|libations?|highball)\b/],
  ['bottle', /\b(whisk(e)?y|bourbon|scotch|vodka|tequila|rum|gin|cognac|brandy|liquor|spirits?|bottle service|sake|mezcal|amaro|shots?|bottle|decanter|moonshine|absinthe|vermouth)\b/],
  ['shake', /\b(shakes?|smoothies?|malts?|floats?|frapp[eé]|boba|bubble tea|frosty|milkshakes?|sundae)\b/],
  ['coffee', /\b(coffee|lattes?|espresso|cappuccino|americano|cold brew|mocha|teas?|chai|matcha|cortado|macchiato|puppuccino|cafe|caf[eé]|cocoa|hot chocolate|brew)\b/],
  ['soda', /\b(sodas?|horchata|limonada|agua|fresca|jamaica|cola|coke|pepsi|sprite|lemonade|root beer|cans?|seltzer|soft drinks?|fountain|icee|dr pepper|juice|kombucha|drinks?|refill|cups?)\b/],
  ['burger', /\b(burgers?|cheeseburgers?|patty|sliders?|double-?double|whopper|hamburgers?|flying dutchman|big mac|jumbo jack|charburger|quarter pounder|baconator|mcdouble|whataburger)\b/],
  ['hotdog', /\b(hot ?dogs?|corn ?dogs?|chicago dog|frank(furter)?s?|sausages?|brat(wurst)?s?|dog)\b/],
  ['pizza', /\b(pizzas?|slices?|calzones?|stromboli|pepperoni|margherita)\b/],
  ['taco', /\b(tacos?|burritos?|quesadillas?|nachos?|enchiladas?|tamales?|fajitas?|chimichangas?|tostadas?|carnitas|al pastor|guac(amole)?|salsa)\b/],
  ['sushi', /\b(sushi|sashimi|nigiri|maki|poke|rolls?|hand roll|omakase|temaki|musubi|onigiri)\b/],
  ['noodles', /\b(ramen|noodles?|pho|udon|lo mein|pad thai|soba|dumplings?|dim sum|bao|gyoza|wontons?|chow mein|fried rice|rice bowl|bibimbap)\b/],
  ['pasta', /\b(pasta|spaghetti|lasagna|fettuccine|linguine|mac ?(&|and)? ?cheese|gnocchi|ravioli|penne|carbonara|alfredo|bolognese|risotto|rigatoni|tortellini)\b/],
  ['steak', /\b(steaks?|fil(l)?et|ribeye|prime rib|brisket|ribs?|bbq|barbecue|pork|lamb|chops?|short rib|tenderloin|wagyu|carne|burnt ends|pulled|meatballs?|roast|kebabs?|gyro|shawarma|meat|bacon)\b/],
  ['chicken', /\b(chicken|mcnuggets?|wings?|drumsticks?|nuggets?|tenders?|turkey|duck|cutlet|schnitzel|poultry|popcorn chicken|biscuit)\b/],
  ['sandwich', /\b(pastrami|panino|footlong|rye|sandwich(es)?|subs?|wraps?|paninis?|clubs?|reubens?|blt|hoagies?|grilled cheese|po'?boys?|bagels?|toast|melts?|sloppy joes?|cheesesteak|hero|torta|banh mi|croissants?)\b/],
  ['fries', /\b(fries|tots?|onion rings?|sides?|curly|waffle fries|loaded)\b/],
  ['soup', /\b(soups?|chowder|chili|stew|bisque|broth|gumbo|bouillabaisse|ramen broth)\b/],
  ['shellfish', /\b(shrimps?|lobsters?|crabs?|oysters?|clams?|scallops?|prawns?|mussels?|crawfish|crayfish|shellfish|langoustine|uni)\b/],
  ['fish', /\b(fish|salmon|tuna|calamari|cod|seafood|halibut|bass|trout|sea bass|snapper|ceviche|anchov(y|ies)|sardines?|tilapia|mahi|swordfish|eel|branzino)\b/],
  ['salad', /\b(salads?|greens|caesar|veggies?|vegetables?|coleslaw|slaw|avocado|bowl|kale|spinach|crudit[eé]s?|veg|arugula|burrata|caprese)\b/],
  ['pancakes', /\b(pancakes?|waffles?|french toast|breakfast|omelet(te)?|eggs?|hash ?browns?|benedict|cr[eê]pes?|oatmeal|granola|yogurt|parfait|brunch)\b/],
  ['icecream', /\b(ice cream|gelato|cones?|sorbet|frozen yogurt|soft serve|mcflurry|popsicles?|snow cones?|affogato|scoops?|dole whip|paletas?|froyo)\b/],
  ['donut', /\b(donuts?|doughnuts?|churros?|pastr(y|ies)|muffins?|danish|scones?|beignets?|fritters?|eclairs?|strudel|turnovers?|cinnamon rolls?|baklava|pretzels?)\b/],
  ['cookie', /\b(cookies?|macarons?|biscotti|wafers?|brownies?|blondies?|shortbread|oreos?|fortune cookie|snickerdoodle)\b/],
  ['cake', /\b(cakes?|cheesecake|pies?|tiramisu|puddings?|flan|tres leches|cupcakes?|cannoli|tortes?|cobbler|crumble|baklava|dessert|trifle|mousse|cr[eè]me br[uû]l[eé]e|brulee|custard|sundae|bread pudding|key lime)\b/],
  ['chocolate', /\b(chocolates?|truffles?|bonbons?|cocoa bar|hershey|fudge|candy bar|bars?|nutella|cacao|praline|toffee|brittle)\b/],
  ['candy', /\b(candy|candies|gummy|gummies|lollipops?|jelly|jellies|taffy|sweets|licorice|nerds|mints?|gum|marshmallows?|rock candy|cotton candy|sour|skittles|jelly beans?|bears)\b/],
  ['popcorn', /\b(popcorn|kettle corn|caramel corn)\b/],
  ['snack', /\b(chips|jerky|nuts|crackers?|trail mix|snacks?|bag of|pack of|cheetos|doritos|lays|peanuts?|almonds?|pistachios?|cashews?|pork rinds|granola bar|protein bar|pop-?tarts?|rice cakes?)\b/],
  ['bread', /\b(bread|buns?|baguettes?|loaf|focaccia|breadsticks?|garlic knots?|rolls?|biscuits?|cornbread|ciabatta|naan|pita|tortillas?)\b/],
  ['fruit', /\b(fruits?|apples?|bananas?|oranges?|berries|strawberr(y|ies)|grapes?|melons?|watermelon|peach(es)?|pears?|mango(es)?|lemons?|limes?|pineapple|cherr(y|ies)|coconut)\b/],
  ['sock', /\b(socks?|hosiery|tights|stockings?)\b/],
  ['hoodie', /\b(gloves?|hoodies?|sweatshirts?|sweaters?|jackets?|coats?|blazers?|parkas?|fleece|cardigans?|vests?|windbreakers?|pullovers?|cashmere|jumpers?|outerwear|puffers?|bomber|anorak|crewneck|quarter-?zip|cape|poncho)\b/],
  ['dress', /\b(dress(es)?|skirts?|gowns?|rompers?|jumpsuits?|kimonos?|swimsuits?|bikinis?|lingerie|pajamas?|pyjamas?|sleepwear|nightgowns?|nightshirts?|bodysuits?|swimwear|trunks|sarongs?|corsets?|bras?|negligee|loungewear|onesie)\b/],
  ['pants', /\b(jeans|pants|trousers|shorts|leggings|denim|joggers|chinos|slacks|capris|cargo|sweatpants|overalls|culottes|bermudas?)\b/],
  ['tee', /\b(t-?shirts?|tees?|shirts?|tanks?|polos?|jerseys?|blouses?|tops?|henley|crew|camis?|bodysuit|apparel|clothing|uniform|button-?ups?|flannel)\b/],
  ['shoe', /\b(shoes?|sneakers?|runners?|loafers?|boots?|sandals?|heels?|pumps?|flats?|slippers?|flip-?flops?|trainers?|clogs?|stilettos?|footwear|cleats?|moccasins?|oxfords?|espadrilles?|mules?|wedges?|slides?|sandal|samba|kicks)\b/],
  ['cowboy', /\b(cowboy|stetson|western hat|ten-gallon|sombrero)\b/],
  ['fedora', /\b(fedora|top hat|bowler|derby|trilby|panama|boater)\b/],
  ['beanie', /\b(beanies?|knit (hat|cap)|toque)\b/],
  ['bandana', /\b(bandanas?|kerchief|headscarf|durag)\b/],
  ['hat', /\b(hats?|caps?|beanies?|fedoras?|visors?|truckers?|berets?|headbands?|bonnets?|snapbacks?|sombrero|stetson|bucket hat|headwear|hair clip|scrunchies?|bandanas?)\b/],
  ['bag', /\b(belts?|buckles?|card holders?|collars?|bags?|handbags?|purses?|totes?|clutch(es)?|backpacks?|satchels?|crossbody|wallets?|pouch(es)?|hobo|bucket bag|shoulder bag|belt bag|fanny pack|baguette|bum ?bag|messenger|cardholders?|coin purse)\b/],
  ['ring', /\b(rings?|bands?|signet|solitaire|engagement)\b/],
  ['necklace', /\b(necklaces?|pendants?|chains?|chokers?|charms?|bracelets?|anklets?|bangles?|cuffs?|earrings?|studs?|brooch(es)?|lockets?|pearls?|cufflinks?|jewel(l)?e?ry|tennis)\b/],
  ['gem', /\b(diamonds?|crystals?|gems?|gemstones?|stones?|emeralds?|sapphires?|rubies|ruby|opals?|amethyst|quartz|geode|minerals?)\b/],
  ['watch', /\b(watch(es)?|chronograph|timepieces?|stopwatch|clocks?|datejust|submariner|speedmaster|carrera|swatch|straps?|royal oak|self-?winding|classic fusion|overseas|reverso|nautilus|oyster)\b/],
  ['shades', /\b(masks?|sunglasses|shades|eyewear|glasses|aviators?|goggles|frames|lens(es)?|spectacles|readers)\b/],
  ['lipstick', /\b(lipstick|lip ?gloss|lip balm|mascara|blush|eyeliner|foundation|eyeshadow|makeup|cosmetics?|nail polish|concealer|palette|lip)\b/],
  ['perfume', /\b(face mask|sheet mask|extension set|brush|detangling|hair|grill|polishing cloth|care kit)\b/],
  ['perfume', /\b(perfumes?|fragrances?|colognes?|eau de|parfum|scents?|sprays?|serum|creams?|skincare|soaps?|shampoo|conditioner|bath|body wash|moisturizer|toner|oils?|balm|mist|deodorant|toiletries)\b/],
  ['tie', /\b(ties?|bow ?ties?|neckties?|pocket squares?|scarf|scarves|shawls?|silk|cravat|stoles?|wraps?)\b/],
  ['mug', /\b(mugs?|tumblers?|thermos|coasters?|flasks?|steins?|travel cup|teacups?|cups?)\b/],
  ['keychain', /\b(key ?chains?|key ?rings?|lanyards?|pins?|patch(es)?|stickers?|badges?|magnets?|buttons?)\b/],
  ['plush', /\b(foam finger|balloons?|plush|teddy|bears?|dolls?|figurines?|figures?|statues?|bobbleheads?|mascot|stuffed|toys?|moose|glove|ornament|animal)\b/],
  ['poster', /\b(posters?|sculptures?|resin|woodcuts?|originals?|chandelier|paperweight|gondola|spheres?|marble|prints?|paintings?|canvas|postcards?|photos?|frames?|portrait|artwork|lithograph|plaques?|certificates?|signs?|replica)\b/],
  ['candle', /\b(candles?|incense|diffuser|wax melt)\b/],
  ['book', /\b(receipts?|brochures?|programme|programs?|tags?|books?|magazines?|newspapers?|journals?|notebooks?|pens?|guide|comics?|cookbook|menu card)\b/],
  ['phone', /\b(phones?|chargers?|cables?|earbuds?|headphones?|speakers?|cameras?|batter(y|ies)|power bank|selfie|airpods|usb|screen protector)\b/],
  ['sunscreen', /\b(sunscreen|sunblock|spf|aloe|lotion|sun cream)\b/],
  ['pill', /\b(aspirin|advil|tylenol|ibuprofen|medicine|first aid|hangover|pills?|vitamins?|tums|band-?aids?|antacid|electrolytes?|alka)\b/],
  ['icebucket', /\b(ice|cooler|ice bucket)\b/],
  ['flower', /\b(flowers?|bouquets?|roses?|plants?|cactus|garland|lei|wreath|orchid|succulent)\b/],
  ['cash', /\b(tip|cash|bills?|bets?|wager|fees?|fines?|bribe|tax|payout|refund|deposit|waiver|moneyline|slips?)\b/],
  ['key', /\b(room keys?|key cards?|keys?|valet)\b/],
  ['pillow', /\b(pillows?|cushions?|blankets?|throws?|towels?|duvet|bedding|comforter|robes?)\b/],
  ['gift', /\b(gifts?|boxes?|wrap(ping)?|ribbon|shopping bag|baskets?|presents?|hamper|souvenirs?|bundles?|sets?|kits?|packs?|collection)\b/],
];


/** The word a name ENDS on is what the thing is ("Double-Double Keychain" is a keychain, not a burger; "Moose Trucker Cap" is a cap). */
const HEADS: Array<[string, RegExp]> = [
  ['keychain', /^(key ?chains?|key ?rings?|magnets?|lanyards?|pins?|patch(es)?|stickers?|badges?|charm)$/],
  ['plush', /^(plush(ie)?|teddy|bobblehead|figurine|statue|doll|toy|mascot)$/],
  ['mug', /^(mugs?|tumblers?|thermos|coasters?)$/],
  ['poster', /^(posters?|prints?|postcards?|paintings?|canvas|etching|woodcuts?|resin)$/],
  ['hat', /^(caps?|hats?|visors?)$/],
  ['beanie', /^beanies?$/],
  ['tee', /^(tees?|t-shirts?|shirts?|tanks?|polos?|jerseys?|blouses?)$/],
  ['hoodie', /^(hoodies?|sweatshirts?|sweaters?|jackets?|coats?|blazers?)$/],
  ['bag', /^(bags?|totes?|purses?|clutch|wallets?|handbags?|backpacks?|pouch)$/],
  ['tie', /^(ties?|scarf|scarves|square)$/],
  ['necklace', /^(necklaces?|pendants?|bracelets?|earrings?|chains?)$/],
  ['shoe', /^(shoes?|sneakers?|boots?|sandals?|loafers?|heels?|pumps?|flats?)$/],
  ['shades', /^(sunglasses|shades|glasses|goggles|aviators)$/],
];
const headOf = (name: string): string | null => {
  const last = name.toLowerCase().replace(/\s*\(.*\)\s*$/, '').replace(/[.,!?:;'’”"]+$/, '').trim().split(/\s+/).pop() ?? '';
  for (const [id, re] of HEADS) if (re.test(last)) return id;
  return null;
};

/** What a card shows when nothing in its name matches: the shelf (category) first, then a picture for the kind of thing. */
const FALLBACK_FOR_CAT: Array<[RegExp, string]> = [
  [/\b(food|mains|starters|sides|entr[eé]es?|plates|lunch|dinner|brunch|buffet|kitchen|grill|sandwiches|small plates|specials)\b/, 'plate'],
  [/\b(drinks?|bar|beverages?|cocktails?|taps?|happy hour|refreshments)\b/, 'glassStraw'],
  [/\b(clothing|apparel|wear|wearables?|fashion|menswear|womenswear|outfits?|swag)\b/, 'tee'],
  [/\b(accessories|swag)\b/, 'hat'],
  [/\b(souvenirs?|keepsakes?|kitsch|merch|memorabilia|collectibles?|novelt(y|ies))\b/, 'snowglobe'],
  [/\b(services?|experience|counter|front desk|check-?in|fees?)\b/, 'cash'],
  [/\b(home|decor|furnishings?)\b/, 'pillow'],
  [/\b(gear|essentials|road trip|supplies|protection)\b/, 'gift'],
];

/** A drinks shelf (bar, taps, "Drinks") only ever shows a drink, never the fruit or the bear its name happens to mention. */
const DRINK_SHELF = /\b(drinks?|bar|cocktails?|beverages?|taps?|happy hour|refreshments|libations?)\b/;
const DRINK_CLASSES = new Set(['energy', 'water', 'champagne', 'wine', 'beer', 'cocktail', 'bottle', 'shake', 'coffee', 'soda']);

const cache = new Map<string, string>();

const classify = (name: string, cat: string, desc: string): string => {
  const n = name.toLowerCase();
  if (DRINK_SHELF.test(cat.toLowerCase())) {
    for (const [id, re] of RULES) if (DRINK_CLASSES.has(id) && re.test(n)) return id;
    for (const [id, re] of RULES) if (DRINK_CLASSES.has(id) && re.test(desc.toLowerCase())) return id;
    return 'glassStraw';
  }
  const head = headOf(name);
  if (head === 'hat' || head === 'beanie') {
    for (const [id, re] of RULES) if ((id === 'cowboy' || id === 'fedora' || id === 'beanie' || id === 'bandana') && re.test(n)) return id;
  }
  if (head === 'plush' && /\b(cat|neko)\b/.test(n)) return 'luckycat'; // (a cat figurine is no bear)
  if (head) return head;
  for (const [id, re] of RULES) if (re.test(n)) return id;
  const c = cat.toLowerCase();
  for (const [id, re] of RULES) if (re.test(c)) return id;
  for (const [re, id] of FALLBACK_FOR_CAT) if (re.test(c)) return id;
  const d = desc.toLowerCase();
  for (const [id, re] of RULES) if (re.test(d)) return id;
  return 'gift';
};

/** Which drawing a card gets (exported for the lab sheet and the tests). */
export function shopIconClass(it: IconSubject): string {
  return classify(it.name, it.cat ?? '', it.desc ?? '');
}

/** An inline `<svg>` for the card: aria-hidden, 64×64 viewBox, sized in CSS. Cached per item. */
export function shopIcon(it: IconSubject): string {
  const key = it.id + "|" + it.name; // ids repeat across shops (the same item on two shelves) and menus; the name keeps two different things apart
  const hit = cache.get(key);
  if (hit) return hit;
  const cls = shopIconClass(it);
  const draw = ICONS[cls] ?? ICONS.gift;
  const svg = `<svg class="abc-art" viewBox="0 0 64 64" aria-hidden="true" focusable="false" data-art="${cls}">${SHADOW}${draw(palFor(it.id, it.name))}</svg>`;
  cache.set(key, svg);
  return svg;
}

/** The drawing alone, for the lab sheet. */
export function iconByClass(cls: string, seed = cls, seedName = ''): string {
  return `<svg class="abc-art" viewBox="0 0 64 64" aria-hidden="true">${SHADOW}${(ICONS[cls] ?? ICONS.gift)(palFor(seed, seedName))}</svg>`;
}
