// The valley round the hand-built map in the game (`?map=real`): what keeper.ts fetches and which districts a square is made of. A chunk of its own, downloaded with the districts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { createMetro } from './keeper.ts';
import type { Metro } from './keeper.ts';
import { cellName } from './cells.ts';
import type { CellFile, MetroIndex } from './cells.ts';
import { valleySquares } from '../realMap/mapDrawing.ts';
import { homeRows } from './metroHouses.ts';
import { squareOf } from './metroMap.ts';
import { roadRows, streets } from './metroRoads.ts';
import { townRows } from './metroTown.ts';

const CELLS = import.meta.glob('../../data/metro/c*.json', { import: 'default' }) as Record<string, () => Promise<CellFile>>;
const INDEX = import.meta.glob('../../data/metro/index.json', { import: 'default' }) as Record<string, () => Promise<MetroIndex>>;

export async function openMetro(registry: DistrictRegistry<DistrictBuilder>): Promise<Metro> {
  const index = await Object.values(INDEX)[0]();
  return createMetro<DistrictBuilder>({
    registry,
    index,
    read: (name) => CELLS[`../../data/metro/${name}.json`](),
    rows: (file, ix) => {
      const net = streets(file);
      valleySquares.set(cellName(...file.cell), squareOf(file, net.sets[0]));
      return [...roadRows(file, ix, net), ...homeRows(file), ...townRows(file, ix, net.shared)];
    },
    gone: (name) => void valleySquares.delete(name),
    failed: (name, e) => console.warn(`Metro: ${name}:`, e),
  });
}
