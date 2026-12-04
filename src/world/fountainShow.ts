/**
 * The Bellagio fountain show: four choreographies the lake runs in turn, each with its own character. Before this every
 * show was the same sine wave (a swell down the lake, a burst in the last few seconds); now the jets answer a song.
 *
 * The real fountains run about 1,200 shooters in a lake of about 8 acres and one song every 15 to 30 minutes. The game's
 * lake has 66 shooters in three lines (the middle line is the tall one) and a show every 40 s at night, 70 s by day.
 * The names below are the real show's songs; the game has no music, so a show is jets only and `fountainNow` says which
 * song it is on, for the sound pass or a caption to use.
 */

export const FOUNTAIN_SONGS = ['Time to Say Goodbye', 'Luck Be a Lady', 'Viva Las Vegas', "Singin' in the Rain"] as const;

/** What the lake is doing right now (read by whoever plays the music). */
export const fountainNow = { playing: false, song: 0, name: '', t: 0, length: 26 };

export const SHOW_LENGTH = 26;

export interface ShowJet {
  /** 0 on the Strip side, 1 the tall middle line, 2 the far side. */
  line: number;
  /** Index along the line, and the line's length. */
  i: number;
  n: number;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Height (metres) and lean (radians about z; positive leans toward the Bellagio's far side) of one shooter at show time
 * `st` (0 .. SHOW_LENGTH) in song `song`. The caller fades the whole show in and out.
 */
export function jetPose(song: number, j: ShowJet, st: number, out: { h: number; tilt: number }): void {
  const u = j.n > 1 ? j.i / (j.n - 1) : 0.5; // 0..1 along the lake
  const c = Math.abs(u - 0.5) * 2; // 0 at the middle, 1 at the ends
  const base = j.line === 1 ? 24 : 14;
  const x = st / SHOW_LENGTH; // 0..1 through the song
  // the finale: every song ends with everything up (the middle line at full height)
  const finale = smooth(0.82, 0.88, x) * (1 - smooth(0.96, 1, x));
  const finaleH = (j.line === 1 ? 46 : 30) * (0.82 + 0.18 * Math.sin(j.i * 1.7));
  let h = 0;
  let tilt = 0;
  switch (song % 4) {
    case 0: {
      // Time to Say Goodbye: a slow swell that rolls in from both ends to the middle, a long crescendo, jets leaning in
      const swell = smooth(0, 0.55, x) * (1 - smooth(0.8, 0.9, x)) * 0.9 + 0.1;
      const wave = 0.5 + 0.5 * Math.sin(c * 5.2 - st * 1.0 + j.line * 0.9);
      h = base * (0.22 + 0.78 * wave) * swell;
      tilt = (j.line === 0 ? 1 : j.line === 2 ? -1 : 0) * 0.24 * smooth(0.1, 0.6, x);
      break;
    }
    case 1: {
      // Luck Be a Lady: a swinging beat, one line then the next on every beat with a quick decay, the jets within a line
      // answering a hair apart
      const beat = st * (118 / 60) - u * 0.22;
      const k = Math.floor(beat);
      const env = Math.exp(-(beat - k) * 4.4);
      const order = [0, 1, 2, 1];
      const on = order[((k % 4) + 4) % 4] === j.line;
      h = base * (0.14 + (on ? 0.95 * env : 0.12 * env));
      tilt = on ? (j.line === 0 ? 0.16 : j.line === 2 ? -0.16 : 0) * env : 0;
      break;
    }
    case 2: {
      // Viva Las Vegas: quick chases down the lake, each line a third of a lap behind, then a held wall in the middle
      const ph = st * 0.62 - u * 1.15 + j.line * 0.33;
      const chase = Math.pow(0.5 + 0.5 * Math.sin(ph * Math.PI * 2), 3);
      const wall = smooth(0.46, 0.5, x) * (1 - smooth(0.6, 0.66, x));
      h = base * (0.12 + 0.95 * chase) * (1 - wall) + base * 0.9 * wall;
      tilt = (j.line === 0 ? -1 : j.line === 2 ? 1 : 0) * 0.2 * Math.sin(st * 2.4 + u * 6);
      break;
    }
    default: {
      // Singin' in the Rain: gentle arcs that sway over the middle like umbrellas, spray rolling in waves
      const sway = Math.sin(st * 0.9 + u * 3.0);
      const wob = 0.5 + 0.5 * Math.sin(st * 1.7 + hash(j.i + j.line * 31) * 6.283);
      h = base * (0.34 + 0.4 * wob) * (0.7 + 0.3 * Math.sin(x * Math.PI));
      tilt = (j.line === 0 ? 1 : j.line === 2 ? -1 : 0) * (0.32 + 0.1 * sway) * smooth(0.04, 0.2, x) * (1 - smooth(0.78, 0.86, x));
      break;
    }
  }
  out.h = Math.max(0.35, h * (1 - finale) + finaleH * finale);
  out.tilt = tilt * (1 - finale);
}
