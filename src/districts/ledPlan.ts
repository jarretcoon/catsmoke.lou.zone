// The numbers behind the moving LED signs (ledBoards.ts): where each page sits in a district's one picture, and which page a sign shows when.
// No three.js here, so checks/unit/ledboards.test.mjs can read it.

/** Pages one district's signs may have together (the shader holds a place for each). */
export const MAX_PAGES = 48;
/** Empty texels round a page, so that a neighbour does not bleed in when the sign is small on screen. */
export const PAD = 8;
/** Seconds a change from one page to the next takes. */
export const CHANGE_S = 0.8;
/** The clock starts again after this long: every hold (6, 7 or 8 s) times every number of pages (1 to 6) goes into it whole, so no sign jumps. */
export const LOOP_S = 10080;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Shelves, tallest pages first. Gives every page its place, in the order asked, and the size of the picture (powers of two are not needed). */
export function pack(sizes: ReadonlyArray<readonly [number, number]>, width: number): { boxes: Box[]; w: number; h: number } {
  const order = sizes.map((_, i) => i).sort((a, c) => sizes[c][1] - sizes[a][1] || a - c);
  const boxes: Box[] = new Array<Box>(sizes.length);
  let x = 0;
  let y = 0;
  let shelf = 0;
  let wide = 0;
  for (const i of order) {
    const [w, h] = sizes[i];
    if (w + PAD * 2 > width) throw new Error(`led: a page ${w} texels wide does not fit a picture of ${width}`);
    if (x + w + PAD * 2 > width) {
      x = 0;
      y += shelf;
      shelf = 0;
    }
    boxes[i] = { x: x + PAD, y: y + PAD, w, h };
    x += w + PAD * 2;
    wide = Math.max(wide, x);
    shelf = Math.max(shelf, h + PAD * 2);
  }
  return { boxes, w: wide, h: y + shelf };
}

/** What a sign shows at `t`: this page, the next one, and how far the change is (0 to 1). The vertex shader does the same sum. */
export function showing(t: number, pages: number, hold: number, offset: number): { page: number; next: number; change: number } {
  const at = t + offset;
  const k = Math.floor(at / hold);
  if (pages < 2) return { page: 0, next: 0, change: 0 };
  return { page: k % pages, next: (k + 1) % pages, change: Math.max(0, (at - k * hold - (hold - CHANGE_S)) / CHANGE_S) };
}
