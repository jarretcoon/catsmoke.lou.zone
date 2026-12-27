// How much ground the radar in the corner shows, in metres across: the houses round him on foot, and further out the faster he goes and the higher he flies,
// so that a turn, a runway or a tower is on it before he is there. Pure: checks/unit/radarspan.test.mjs.

const [FOOT_M, FOOT_MPS] = [110, 9];

/** For somebody going `speed` m/s, `height` m up in an aircraft (0 for everybody else). */
export function radarSpan(speed: number, height = 0): number {
  return FOOT_M + Math.min(60, Math.max(0, speed - FOOT_MPS)) * 8 + Math.min(250, Math.max(0, height)) * 4;
}

/** The span eased from one drawing to the next: it opens and closes over a second or two, and a jump to another place is not speed. */
export class RadarZoom {
  span = FOOT_M;
  private last: { x: number; z: number; at: number } | null = null;

  /** Call it for each drawing: where he is, and when (seconds). */
  see(x: number, z: number, height: number, at: number): number {
    const before = this.last;
    this.last = { x, z, at };
    const dt = before ? at - before.at : 0;
    if (!before || dt <= 0) return this.span;
    const speed = Math.hypot(x - before.x, z - before.z) / dt;
    const want = radarSpan(speed > 160 ? 0 : speed, height);
    this.span += (want - this.span) * (1 - Math.exp(-dt * 1.6));
    return this.span;
  }
}
