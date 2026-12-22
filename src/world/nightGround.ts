// The city's own glow on the ground at night, on the true-size map: a soft light falling straight down, so every street, drive, forecourt and open
// lot reads as dark grey between the lamps, not as a black void (live look 12-22: the Sphere's road and the Venetian's forecourt). Straight down, so
// walls get none of it; no lamps, no draws. checks/rebuild-lab/stripRoads-dark.json holds the ground's brightness to it.
export const CITY_GLOW = { color: 0xffe9d2, night: 1.35 };
