// P15: the sign atlas. One 2,048 x 2,048 texture holds every freeway sign of the south corridor: each row below is one cell
// (256 x 128 px, 8 columns by 16 rows, 66 cells used). The legends are the real exit numbers and names from roads-study.md
// section 2 (Wikipedia exit lists and OSM destination tags); the typeface NDOT uses was not verified. Drawing the cells is the
// renderer's job (canvas, like every texture in the game); this file is the layout and the data, and is pure.
import { ATLAS_CELL, ATLAS_SIZE } from './consts.ts';

export const CELL_W = ATLAS_CELL;
export const CELL_H = ATLAS_CELL / 2;
export const COLS = ATLAS_SIZE / CELL_W;

export interface SignRow {
  /** The sign id: exactly one placement per row and one row per placement. */
  id: string;
  /** Cell number; the cell is at column cell % COLS, row floor(cell / COLS). */
  cell: number;
  kind: 'adv1' | 'adv12' | 'exit' | 'tab' | 'shield' | 'airport' | 'speed';
  /** Road the sign stands on (normalised OSM ref, "I-15"), and the exit number as signed. */
  road?: string;
  exit?: string;
  lines: string[];
}

interface Exit {
  road: string;
  exit: string;
  lines: string[];
}

const EXITS: Exit[] = [
  { road: 'I-15', exit: '37', lines: ['TROPICANA AVE', 'T-Mobile Arena'] },
  { road: 'I-15', exit: '36', lines: ['RUSSELL RD', 'Allegiant Stadium'] },
  { road: 'I-15', exit: '34', lines: ['I-215 EAST  CC 215 WEST', 'LAS VEGAS BLVD', 'Airport  Henderson'] },
  { road: 'I-15', exit: '33', lines: ['BLUE DIAMOND RD', 'SR 160 Pahrump'] },
  { road: 'I-15', exit: '31', lines: ['SILVERADO RANCH BLVD'] },
  { road: 'I-15', exit: '30', lines: ['CACTUS AVE'] },
  { road: 'I-15', exit: '37.9', lines: ['HARMON AVE', 'HOV ONLY'] },
  { road: 'I-215', exit: '11', lines: ['LAS VEGAS BLVD'] },
  { road: 'I-215', exit: '10', lines: ['SUNSET RD', 'Harry Reid Int’l Airport'] },
  { road: 'I-215', exit: '9', lines: ['WARM SPRINGS RD'] },
  { road: 'I-215', exit: '8', lines: ['WINDMILL LN'] },
  { road: 'I-215', exit: '7', lines: ['EASTERN AVE'] },
  { road: 'I-215', exit: '6', lines: ['SR 146 ST ROSE PKWY', 'PECOS RD'] },
  { road: 'I-215', exit: '5', lines: ['GREEN VALLEY PKWY'] },
];

const FIXED: Array<Pick<SignRow, 'id' | 'kind' | 'lines'>> = [
  { id: 'shield/I-15', kind: 'shield', lines: ['I-15'] },
  { id: 'shield/I-215', kind: 'shield', lines: ['I-215'] },
  { id: 'shield/CC-215', kind: 'shield', lines: ['CC 215'] },
  { id: 'shield/SR-160', kind: 'shield', lines: ['SR 160'] },
  { id: 'shield/SR-146', kind: 'shield', lines: ['SR 146'] },
  { id: 'shield/US-95', kind: 'shield', lines: ['US 95'] },
  { id: 'airport', kind: 'airport', lines: ['AIRPORT'] },
  { id: 'speed/65', kind: 'speed', lines: ['SPEED LIMIT', '65'] },
  { id: 'speed/45', kind: 'speed', lines: ['SPEED LIMIT', '45'] },
  { id: 'speed/35', kind: 'speed', lines: ['SPEED LIMIT', '35'] },
];

function buildRows(): SignRow[] {
  const rows: SignRow[] = [];
  let cell = 0;
  for (const e of EXITS) {
    const key = `${e.road}/${e.exit}`;
    rows.push({ id: `${key}/adv1`, cell: cell++, kind: 'adv1', road: e.road, exit: e.exit, lines: [`EXIT ${e.exit}`, ...e.lines, '1 MILE'] });
    rows.push({ id: `${key}/adv12`, cell: cell++, kind: 'adv12', road: e.road, exit: e.exit, lines: [`EXIT ${e.exit}`, ...e.lines, '1/2 MILE'] });
    rows.push({ id: `${key}/exit`, cell: cell++, kind: 'exit', road: e.road, exit: e.exit, lines: [...e.lines] });
    rows.push({ id: `${key}/tab`, cell: cell++, kind: 'tab', road: e.road, exit: e.exit, lines: [`EXIT ${e.exit}`] });
  }
  for (const f of FIXED) rows.push({ ...f, cell: cell++ });
  return rows;
}

export const SIGN_ROWS: SignRow[] = buildRows();

/** UV rectangle [u0, v0, u1, v1] of a row's cell in the atlas (v up from the bottom edge, like a three.js texture). */
export function cellUV(cell: number): [number, number, number, number] {
  const col = cell % COLS;
  const row = Math.floor(cell / COLS);
  const x0 = col * CELL_W;
  const yTop = row * CELL_H;
  return [x0 / ATLAS_SIZE, 1 - (yTop + CELL_H) / ATLAS_SIZE, (x0 + CELL_W) / ATLAS_SIZE, 1 - yTop / ATLAS_SIZE];
}

/** The cell rectangle in atlas pixels (top-left origin). */
export const cellRect = (cell: number): [number, number, number, number] => [(cell % COLS) * CELL_W, Math.floor(cell / COLS) * CELL_H, CELL_W, CELL_H];

/** Every sign a placement can create: one id per row. */
export const SIGN_PLACEMENT_IDS: string[] = SIGN_ROWS.map((r) => r.id);

/** Rows by "road:exit" key, for matching an OSM motorway_junction node (its ref) on a motorway way (its ref). */
export function rowsFor(road: string, exit: string): SignRow[] {
  return SIGN_ROWS.filter((r) => r.road === road && r.exit === exit);
}

/** "I 15" or "I-15;US 95" to "I-15". */
export function normRef(ref: string | undefined): string {
  if (!ref) return '';
  const first = ref.split(';')[0].trim().replace(/\s+/g, '-');
  return first;
}
