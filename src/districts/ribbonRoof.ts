// The white ribbon the Las Vegas Convention Center wears: a sheet that runs along a front, swells into a wave over the way in and sinks again. As numbers
// only (no three.js: checks/unit/convention.test.mjs reads it in Node). World metres, x east, y up, z south.

export type V = readonly [number, number, number];

/** One place along the ribbon: its front lip, and where its underside meets the glass. */
export interface Station {
  readonly f: V;
  readonly g: V;
}

const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** A smooth way through the stations, by metres along their front lips over the ground. Between two it never swings past either (a monotone cubic). */
export class Ribbon {
  readonly length: number;
  private readonly s: number[] = [0];
  private readonly rows: number[][];
  private readonly slope: number[][];

  constructor(stations: readonly Station[]) {
    this.rows = stations.map(({ f, g }) => [...f, ...g]);
    for (let i = 1; i < stations.length; i++) this.s.push(this.s[i - 1] + Math.hypot(stations[i].f[0] - stations[i - 1].f[0], stations[i].f[2] - stations[i - 1].f[2]));
    this.length = this.s[this.s.length - 1];
    const n = stations.length;
    const run = (i: number, k: number): number => (this.rows[i + 1][k] - this.rows[i][k]) / (this.s[i + 1] - this.s[i]);
    this.slope = this.rows.map((_, i) => this.rows[i].map((__, k) => {
      if (n < 3) return run(0, k);
      if (i === 0) return run(0, k);
      if (i === n - 1) return run(n - 2, k);
      const [a, b] = [run(i - 1, k), run(i, k)];
      if (a * b <= 0) return 0;
      const [h0, h1] = [this.s[i] - this.s[i - 1], this.s[i + 1] - this.s[i]];
      return (3 * (h0 + h1)) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b);
    }));
  }

  at(s: number): Station {
    const c = Math.max(0, Math.min(this.length, s));
    let i = 0;
    while (i < this.s.length - 2 && c > this.s[i + 1]) i++;
    const h = this.s[i + 1] - this.s[i];
    const t = (c - this.s[i]) / h;
    const [t2, t3] = [t * t, t * t * t];
    const v = this.rows[i].map((a, k) => a * (2 * t3 - 3 * t2 + 1) + this.slope[i][k] * h * (t3 - 2 * t2 + t) + this.rows[i + 1][k] * (3 * t2 - 2 * t3) + this.slope[i + 1][k] * h * (t3 - t2));
    return { f: [v[0], v[1], v[2]], g: [v[3], v[4], v[5]] };
  }

  /** How far along station `i` is. */
  mark(i: number): number {
    return this.s[i];
  }

  /** The underside, `v` of the way from the lip (0) to the glass (1). `sag`: how much it hollows upward on the way, as a share of its fall. */
  under(s: number, v: number, sag = 0): V {
    const { f, g } = this.at(s);
    const p = mix(f, g, v);
    return [p[0], p[1] + sag * (f[1] - g[1]) * v * (1 - v), p[2]];
  }
}

/** A triangle of the net: its three places as [metres along, share of the way back], its row, and its number in that row. */
export interface Tri {
  readonly at: readonly [readonly [number, number], readonly [number, number], readonly [number, number]];
  readonly row: number;
  readonly n: number;
}

/**
 * The underside's triangles between `s0` and `s1`: `rows` rows of them, about `side` metres wide, every other row moved by half a side, the way the real
 * ceiling is laid. Their corners run so that a triangle looks up, when the building is on the left of whoever walks along the lip.
 */
export function net(s0: number, s1: number, rows: number, side: number): Tri[] {
  const count = Math.max(1, Math.round((s1 - s0) / side));
  const d = (s1 - s0) / count;
  const line = (r: number): number[] => {
    if (r % 2 === 0) return Array.from({ length: count + 1 }, (_, i) => s0 + i * d);
    return [s0, ...Array.from({ length: count }, (_, i) => s0 + (i + 0.5) * d), s1];
  };
  const out: Tri[] = [];
  for (let r = 0; r < rows; r++) {
    const [a, b] = [line(r), line(r + 1)];
    const [va, vb] = [r / rows, (r + 1) / rows];
    let [i, j, n] = [0, 0, 0];
    while (i < a.length - 1 || j < b.length - 1) {
      const front = j >= b.length - 1 || (i < a.length - 1 && a[i + 1] <= b[j + 1]);
      if (front) out.push({ at: [[a[i], va], [a[i + 1], va], [b[j], vb]], row: r, n: n++ });
      else out.push({ at: [[b[j + 1], vb], [b[j], vb], [a[i], va]], row: r, n: n++ });
      if (front) i++;
      else j++;
    }
  }
  return out;
}
