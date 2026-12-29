// The road material names (`road/P9/one/3`) the generator makes from all the map data there is.
import { buildDistrict } from '../../../src/world/roadGen.ts';

export async function roadNames(readdir, read) {
  const names = new Set();
  const root = new URL('../../../data/osm/chunks/', import.meta.url);
  for (const set of readdir(root, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    const dir = new URL(`${set.name}/`, root);
    for (const f of readdir(dir).filter((n) => /^e.*\.json$/.test(n))) {
      const d = buildDistrict({ id: f, sets: [{ id: 'south', chunks: [JSON.parse(read(new URL(f, dir), 'utf8'))] }], ground: { y: () => 0 }, origin: { x: 0, z: 0 } });
      for (const p of d.parts) if (/^road\/P\d+\/(one|two|two-turn)\/\d+(\/f\d+)?(\/concrete)?$/.test(p.material)) names.add(p.material);
    }
  }
  return names;
}
