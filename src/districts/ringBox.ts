// A cheap "not anywhere near" for outlines: the build steps ask thousands of points about hundreds of buildings, and nearly every answer is no.
type Points = ReadonlyArray<readonly [number, number]>;
type Box = readonly [x0: number, x1: number, z0: number, z1: number];

const boxes = new WeakMap<Points, Box>();

/** The box round an outline or a line (kept: the map's own are never changed). */
export function boxOf(points: Points): Box {
  let box = boxes.get(points);
  if (!box) {
    let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const [x, z] of points) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      z0 = Math.min(z0, z);
      z1 = Math.max(z1, z);
    }
    boxes.set(points, (box = [x0, x1, z0, z1]));
  }
  return box;
}

/** Whether (x, z) can be inside `points` or within `d` metres of them. False is certain; true has to be looked at properly. */
export function mayReach(points: Points, x: number, z: number, d: number): boolean {
  const [x0, x1, z0, z1] = boxOf(points);
  const m = d + 1e-6;
  return x >= x0 - m && x <= x1 + m && z >= z0 - m && z <= z1 + m;
}
