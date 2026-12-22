// The OpenStreetMap ids a hand-made landmark has taken over. The generic Strip builder (world/realBuildings.ts) skips every outline listed here, and
// the building:parts inside it, so a landmark is never drawn twice. One line per landmark, added by whoever builds it, with its name:
//
//     'way/27858544', // Luxor pyramid (src/districts/<file>)
//
// Until a landmark is listed, the generic version stands in for it.
export const HERO_IDS: ReadonlySet<string> = new Set<string>([
  'way/115661793', // New York-New York (heroNyny)
  'way/29709970', // New York-New York self parking (heroNyny)
]);
