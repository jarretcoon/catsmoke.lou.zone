// The outlines of the valley's map (data/metro) that a hand-made landmark has taken over: metroTown.ts raises everything else as plain buildings and leaves these, with the
// building:parts inside them, to the landmark's own file (landmarks.ts). The hand-built map has a list of its own (districts/heroIds.ts), which the scripts that make its data read.
export const VALLEY_IDS: ReadonlySet<string> = new Set<string>([
  'way/472813789', 'way/747285316', // South Point: the casino and the hotel's tower
  'way/316302064', 'way/316302063', 'way/316302058', 'way/1554621443', // Red Rock: the casino, the row on its north side, the hotel, the roof over the drive
]);
