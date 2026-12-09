// The hero district files, as lazy chunks (streaming PR 5b; the logic is heroLoader.ts). `import.meta.glob` is vite's: every file matching the pattern
// becomes a chunk of its own that is downloaded when its importer is called, and nothing is downloaded until then. There are no district files yet, so
// today MODULES is `{}` and this file is a few lines; this file itself is a chunk (vegasWorld.ts imports it only when `?district=<name>` asks for a
// district that is not the test field), so a normal visit pays nothing for it.
import type { DistrictBuilder } from './districtBuilder.ts';
import { createHeroLoader } from './heroLoader.ts';
import type { HeroImporters } from './heroLoader.ts';
import type { DistrictRegistry } from './registry.ts';

const MODULES = import.meta.glob('../districts/*.district.ts') as HeroImporters<DistrictBuilder>;

export const createHeroes = (registry: DistrictRegistry<DistrictBuilder>) => createHeroLoader(MODULES, registry);
