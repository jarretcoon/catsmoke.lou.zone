/**
 * Numbers the rest of the game publishes for the sound to read, so world code never has to import audio. The
 * fountain show writes its strength here every frame (westSide.ts); the sound reads it (water.ts).
 */
export const cues = {
  /** 0 when the Bellagio fountains are resting, up to 1 at the full show. */
  fountainShow: 0,
};
