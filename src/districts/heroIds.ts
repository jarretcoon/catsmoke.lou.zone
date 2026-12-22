// The OpenStreetMap ids a hand-made landmark has taken over. The generic Strip builder (world/realBuildings.ts) skips every outline listed here, and
// the building:parts inside it, so a landmark is never drawn twice. One line per landmark, added by whoever builds it, with its name:
//
//     'way/27858544', // Luxor pyramid (src/districts/<file>)
//
// Until a landmark is listed, the generic version stands in for it.
export const HERO_IDS: ReadonlySet<string> = new Set<string>([
  'way/115773426', // The LINQ hotel tower (heroLinq)
  'way/115771295', // The LINQ casino block (heroLinq)
  'way/402543935', // LINQ Promenade, south shops (heroLinq)
  'way/402543936', // LINQ Promenade, north shops (heroLinq)
  'way/402543937', // Chayo (heroLinq)
  'way/134795273', // The Cosmopolitan, east tower (heroCityCenter)
  'way/27897905', // The Cosmopolitan, west tower (heroCityCenter)
  'way/472669744', // The Cosmopolitan, podium (heroCityCenter)
  'way/134930088', // Aria (heroCityCenter)
  'way/134930089', // Aria (heroCityCenter)
  'way/134930090', // Aria (heroCityCenter)
  'way/134930091', // Aria (heroCityCenter)
  'way/134930092', // Aria (heroCityCenter)
  'relation/20214578', // Vdara (heroCityCenter)
  'way/115766962', // Flamingo tower (heroFlamingo)
  'way/115766957', // Flamingo north tower (heroFlamingo)
  'way/115766969', // Flamingo stub (heroFlamingo)
  'way/116761035', // Flamingo Strip front (heroFlamingo)
  'way/116761428', // Flamingo casino block (heroFlamingo)
  'way/27727145', // Treasure Island tower (heroTreasureIsland)
  'way/33959894', // Treasure Island casino (heroTreasureIsland)
  'way/180771078', // Treasure Island cove village (heroTreasureIsland)
  'way/543638190', // Treasure Island cove village (heroTreasureIsland)
  'way/180771079', // Treasure Island cove shop (heroTreasureIsland)
  'way/1468774558', // Hard Rock guitar tower (heroGuitar)
  'way/180584255', // Fashion Show mall (heroFashionShow)
  'way/1421449927', // Fashion Show curved front (heroFashionShow)
  'relation/19447588', // Fashion Show's Cloud (heroFashionShow)
  'way/115661793', // New York-New York (heroNyny)
  'way/29709970', // New York-New York self parking (heroNyny)
]);
