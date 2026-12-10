// The people and cars of a rebuilt district (src/world/districtLife.ts, streaming PR 6b): do they give everything back, and what do they cost to build?
//
//   bun run build:check && node scripts/life-probe.mjs [--district=s1-boulevard-3] [--cycles=4] [--gpu]
//
// Loads the district (`?district=s1` registers it), draws a frame so the GPU holds its buffers, unloads everything, and does it again. It checks that:
//   - the renderer's geometries and textures after each unload are the same as before the first load (nothing the life made is left behind);
//   - every instanced mesh of the district got its `dispose` (the instance matrices and colours live on the mesh, not on the geometry);
//   - the second and later loads hold exactly what the first did (no growth between cycles);
//   - the life draws something (people and cars in the stress view), and `?life=off` draws nothing and makes no mesh.
// It prints the build time of the life (the paths from the road data, and the rest) and what it drew. Not part of the Game check: its own page load.
import { pathToFileURL } from 'node:url';
import { openRebuildLab } from './rebuild-lab.mjs';

/** Runs in the page; returns { problems, report }. */
async function pageProbe({ id, x, z, cycles }) {
  const g = window.__game;
  const s = g.world.streaming;
  const r = g.renderer;
  const problems = [];
  const info = () => ({ geometries: r.info.memory.geometries, textures: r.info.memory.textures });
  const clock = () => Performance.prototype.now.call(performance);
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const base = info();
  const rows = [];
  for (let c = 0; c < cycles; c++) {
    const t0 = clock();
    await s.loader.ensureLoaded(x, z);
    const loadMs = clock() - t0;
    for (let i = 0; i < 6; i++) g.advance(0.1);
    g.tp(x, 0.3, z);
    g.bench(1);
    const mount = g.scene.children.find((o) => o.name === `district:${id}`);
    if (!mount) {
      problems.push(`cycle ${c}: district ${id} is not in the scene (loaded: ${s.stats().loaded.join(' ')})`);
      break;
    }
    const life = { ...mount.userData.life };
    const instanced = [];
    mount.traverse((o) => o.isInstancedMesh && instanced.push(o));
    let disposed = 0;
    for (const m of instanced) m.addEventListener('dispose', () => disposed++);
    const loaded = info();
    s.loader.unloadAll();
    g.advance(0.1);
    const after = info();
    rows.push({ cycle: c, loadMs: +loadMs.toFixed(0), life, instancedMeshes: instanced.length, disposed, loaded, after });
    if (disposed !== instanced.length) problems.push(`cycle ${c}: ${instanced.length} instanced meshes, ${disposed} disposed on unload`);
    if (!eq(after, base)) problems.push(`cycle ${c}: after unload the renderer holds ${JSON.stringify(after)}, before the first load it held ${JSON.stringify(base)}`);
    if (c > 0 && !eq(loaded, rows[0].loaded)) problems.push(`cycle ${c}: loaded ${JSON.stringify(loaded)} against the first cycle's ${JSON.stringify(rows[0].loaded)}`);
  }
  return { problems, base, rows };
}

async function main() {
  const args = process.argv.slice(2);
  const arg = (n, d) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
  const id = arg('district', 's1-boulevard-3');
  const cycles = +arg('cycles', 4);
  const failures = [];
  for (const mode of ['stress', 'off']) {
    const lab = await openRebuildLab({ flag: 's1', gpu: args.includes('--gpu'), extra: `life=${mode}` });
    try {
      // a point on the district's long Boulevard stretch
      const spot = id === 's1-boulevard-3' ? { x: -8, z: 3644 } : { x: -8, z: 2700 + 865 * (+id.slice(-1) - 1) };
      const res = await lab.page.evaluate(pageProbe, { id, ...spot, cycles });
      for (const row of res.rows) {
        const l = row.life;
        console.log(`${mode}: cycle ${row.cycle}: load ${row.loadMs} ms; life ${l.walkers}/${l.walkerSlots} people, ${l.cars}/${l.carSlots} cars, ${l.calls} calls, ${(l.tris / 1e3).toFixed(0)} k tris, update ${l.ms.toFixed(2)} ms, paths ${l.pathsMs.toFixed(0)} ms + build ${l.buildMs.toFixed(0)} ms; ${row.instancedMeshes} instanced meshes (${row.disposed} disposed); renderer ${JSON.stringify(row.loaded)} -> ${JSON.stringify(row.after)}`);
        if (mode === 'stress' && l.walkers + l.cars === 0) failures.push('stress: nothing was drawn');
        if (mode === 'off' && (l.walkers + l.cars > 0 || row.instancedMeshes > 0 && l.walkerSlots + l.carSlots > 0)) failures.push(`off: drew ${l.walkers} people and ${l.cars} cars, made ${l.walkerSlots + l.carSlots} slots`);
      }
      for (const p of res.problems) failures.push(`${mode}: ${p}`);
      const errs = [...new Set(lab.errors)];
      if (errs.length) failures.push(`${mode}: console errors: ${errs.slice(0, 4).join(' | ')}`);
    } finally {
      await lab.close();
    }
  }
  if (failures.length) {
    for (const f of failures) console.error(`FAIL ${f}`);
    process.exit(1);
  }
  console.log('life probe: ok');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
