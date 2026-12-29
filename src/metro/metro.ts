// The valley round the hand-built map in the game (`?map=real`): what keeper.ts fetches and which districts a square is made of. A chunk of its own, downloaded with the districts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { createMetro } from './keeper.ts';
import type { Metro } from './keeper.ts';
import { cellName } from './cells.ts';
import type { CellFile, MetroIndex } from './cells.ts';
import { landmarkRows, landmarksOf } from './landmarks.ts';
import type { Landmark } from './landmarks.ts';
import { valleySquares } from '../realMap/mapDrawing.ts';
import { homeRows } from './metroHouses.ts';
import { squareOf } from './metroMap.ts';
import { roadRows, streets } from './metroRoads.ts';
import { scrubRows } from './metroScrub.ts';
import { townRows } from './metroTown.ts';

const CELLS = import.meta.glob('../../data/metro/c*.json', { import: 'default' }) as Record<string, () => Promise<CellFile>>;
const INDEX = import.meta.glob('../../data/metro/index.json', { import: 'default' }) as Record<string, () => Promise<MetroIndex>>;

export async function openMetro(registry: DistrictRegistry<DistrictBuilder>): Promise<Metro> {
  const index = await Object.values(INDEX)[0]();
  const marks = new Map<string, Landmark[]>();
  return createMetro<DistrictBuilder>({
    registry,
    index,
    read: async (name) => {
      const [file, here] = await Promise.all([CELLS[`../../data/metro/${name}.json`](), landmarksOf(name)]);
      marks.set(name, here);
      return file;
    },
    rows: (file, ix) => {
      const net = streets(file);
      const name = cellName(...file.cell);
      valleySquares.set(name, squareOf(file, net.sets[0]));
      return [...roadRows(file, ix, net), ...homeRows(file), ...townRows(file, ix, net.shared), ...scrubRows(file, net.shared), ...landmarkRows(marks.get(name) ?? [], net.shared)];
    },
    gone: (name) => void valleySquares.delete(name),
    failed: (name, e) => console.warn(`Metro: ${name}:`, e),
  });
}
