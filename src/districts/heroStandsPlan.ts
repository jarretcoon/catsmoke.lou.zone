// The small things that stand on their own on the true-size map (heroStands.district.ts builds them): valet podiums, ticket booths, pool bars, a bus stop.
// Each was on the old map. (The pools have bars of their own: streetPools.district.ts.) World metres; `face` is the way its customer side looks. Pure data, read by checks/unit/stands.test.mjs.
export type StandKind = 'podium' | 'booth' | 'bar' | 'stop';

export interface Stand {
  readonly id: string;
  readonly kind: StandKind;
  readonly x: number;
  readonly z: number;
  /** The place it belongs to, as the game names it when Lou is there. */
  readonly zone: string;
  readonly face: 'north' | 'south' | 'east' | 'west';
  /** The label of the F spot, its hint and its menu. A bar without a menu of its own pours the usual. */
  readonly label: string;
  readonly hint?: string;
  readonly catalog?: string;
  /** The sign's words, and its small second line. */
  readonly sign: string;
  readonly sub: string;
  readonly board: string;
  readonly ink: string;
  /** The cloth of an umbrella or a roof. */
  readonly cloth: readonly [string, string];
}

/** How far each reaches from its middle: along its front, and front to back. */
export const HALF: Readonly<Record<StandKind, readonly [along: number, deep: number]>> = {
  podium: [1.25, 0.4],
  booth: [1.6, 1.1],
  bar: [2.8, 1.5],
  stop: [0.45, 0.12],
};

const valet = (id: string, name: string, x: number, z: number, face: Stand['face']): Stand => ({
  id: `hero-stand-valet-${id}`, zone: name, kind: 'podium', x, z, face, label: `${name} Valet`, hint: 'a claim ticket, a mint', catalog: `valet:${name}`,
  sign: 'VALET', sub: name.toUpperCase(), board: '#1c1712', ink: '#f0d9a0', cloth: ['#1a1a1e', '#2a2a30'],
});

export const STANDS: readonly Stand[] = [
  valet('bellagio', 'Bellagio', -246.6, 306.5, 'east'),
  valet('wynn', 'Wynn', 558.9, -1374.1, 'west'),
  valet('mandalay', 'Mandalay Bay', -162.9, 2497.8, 'east'),
  valet('palazzo', 'The Palazzo', 289.4, -1019.4, 'south'),
  valet('four-seasons', 'Four Seasons', -72.2, 2661.5, 'east'),
  { id: 'hero-stand-shark-reef', zone: 'Mandalay Bay', kind: 'booth', x: -322, z: 2901.8, face: 'north', label: 'Shark Reef Tickets', hint: 'a ticket, a poster', catalog: 'shark', sign: 'TICKETS', sub: 'SHARK REEF AQUARIUM', board: '#06304a', ink: '#eaf6ff', cloth: ['#0f6a78', '#e8f4f4'] },
  { id: 'hero-stand-arena-box', zone: 'MGM Grand', kind: 'booth', x: 345.5, z: 1188.4, face: 'south', label: 'MGM Grand Garden Arena Box Office', hint: 'tonight’s fight, a souvenir ticket', catalog: 'do-mgm-box', sign: 'BOX OFFICE', sub: 'MGM GRAND GARDEN ARENA', board: '#0c2a1c', ink: '#e8c262', cloth: ['#14442c', '#e8c262'] },
  { id: 'hero-stand-arena-store', zone: 'MGM Grand', kind: 'booth', x: 356.7, z: 1188.4, face: 'south', label: 'Arena Store & Concessions', hint: 'snacks, a gold chain, gloves, the fight poster', catalog: 'mgm-garden-arena', sign: 'ARENA STORE', sub: 'SNACKS • GLOVES • POSTERS', board: '#0c2a1c', ink: '#f4f0e0', cloth: ['#14442c', '#e8c262'] },
  { id: 'hero-stand-forum-west', zone: 'Caesars Forum', kind: 'booth', x: 414.9, z: -444.1, face: 'west', label: 'Caesars Forum Registration', hint: 'badge pickup, show guides, a lanyard', catalog: 'forum-registration', sign: 'REGISTRATION', sub: 'CAESARS FORUM', board: '#1a2438', ink: '#ffffff', cloth: ['#24365c', '#e8ecf4'] },
  { id: 'hero-stand-forum-south', zone: 'Caesars Forum', kind: 'booth', x: 586.9, z: -334.3, face: 'south', label: 'Caesars Forum Registration (south entrance)', hint: 'badge pickup, show guides, a lanyard', catalog: 'forum-registration', sign: 'REGISTRATION', sub: 'CAESARS FORUM • SOUTH ENTRANCE', board: '#1a2438', ink: '#ffffff', cloth: ['#24365c', '#e8ecf4'] },
  { id: 'hero-stand-cookie-dough', zone: 'The LINQ Promenade', kind: 'booth', x: 354.3, z: -321, face: 'east', label: 'Cookie Dough Lightful', hint: 'raw cookie dough by the scoop', catalog: 'cookie-dough', sign: 'COOKIE DOUGH', sub: 'LIGHTFUL', board: '#f0b8c8', ink: '#5a2a1a', cloth: ['#f7e6d0', '#e08aa4'] },
  { id: 'hero-stand-canyon', zone: 'The LINQ Promenade', kind: 'booth', x: 195.6, z: -289.2, face: 'east', label: 'Grand Canyon Helicopter Tours', hint: 'a photo, a poster, a snack box', catalog: 'canyon-tours', sign: 'GRAND CANYON', sub: 'HELICOPTER TOURS', board: '#8a3a1c', ink: '#ffe6b0', cloth: ['#c85a2a', '#f2d8a8'] },
  { id: 'hero-stand-lvcc', zone: 'Las Vegas Convention Center', kind: 'booth', x: 1175.2, z: -2146.4, face: 'west', label: 'LVCC West Hall Registration', hint: 'badge pickup, show guides, a lanyard', catalog: 'lvcc-registration', sign: 'REGISTRATION', sub: 'LVCC WEST HALL', board: '#12303f', ink: '#ffffff', cloth: ['#2a6a86', '#eef4f6'] },
  { id: 'hero-stand-diamond-lot', zone: 'Las Vegas Convention Center', kind: 'booth', x: 1131, z: -2060, face: 'west', label: 'Diamond Lot Event Parking', hint: 'an event pass, a hi-vis vest', catalog: 'parking', sign: 'EVENT PARKING', sub: 'DIAMOND LOT', board: '#d8a417', ink: '#141414', cloth: ['#e8c23a', '#202020'] },
  { id: 'hero-stand-big-bus', zone: 'Circus Circus', kind: 'stop', x: 880.5, z: -2299.4, face: 'west', label: 'Big Bus stop', hint: 'a hop-on hop-off ticket, the route map', catalog: 'bigbus-stop', sign: 'BIG BUS', sub: 'HOP ON • HOP OFF', board: '#b3141c', ink: '#ffffff', cloth: ['#b3141c', '#ffffff'] },
  { id: 'hero-stand-tailgate', zone: 'Mandalay Bay Beach', kind: 'bar', x: -150, z: 2805, face: 'north', label: 'Tailgate Beach Club', hint: 'beer, burgers, the game on every screen', catalog: 'mb-tailgate', sign: 'TAILGATE', sub: 'BEACH CLUB', board: '#10264a', ink: '#ffffff', cloth: ['#c8382a', '#f4f0e4'] },
];
