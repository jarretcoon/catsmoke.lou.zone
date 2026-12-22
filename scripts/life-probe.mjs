// The people and cars of a rebuilt district (src/world/districtLife.ts, streaming PR 6b): do they give everything back, and what do they cost to build?
//
//   bun run build:check && node scripts/life-probe.mjs [--district=s1-boulevard-3] [--cycles=4] [--gpu]
//
// Loads the district (`?district=s1` registers it), draws a frame so the GPU holds its buffers, unloads everything, and does it again. It checks that:
//   - the renderer's geometry count after each unload is the same in every cycle, and while loaded too (nothing the life made grows or is left behind;
//     what stays after the first unload is shared: the Strip's car kit, which the next load reuses). The texture count is NOT compared: the host's own
//     deferred disposal makes it wander by a few from cycle to cycle with `?life=off` as well;
//   - every instanced mesh of the district got its `dispose` (the instance matrices and colours live on the mesh, not on the geometry), and the texture of
//     the people's shadow blobs was disposed with the district;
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
  const rows = [];
  for (let c = 0; c < cycles; c++) {
    const t0 = clock();
    // the loader builds during the game's frames: step them until the district is in (the lab's own loop)
    let done = false;
    g.tp(x, 0.3, z);
    s.loader.ensureLoaded(x, z).then(() => (done = true));
    for (let i = 0; i < 4000 && !done; i++) {
      g.advance(0.05);
      await new Promise((res) => setTimeout(res, 0));
    }
    if (!done) {
      problems.push(`cycle ${c}: district ${id} did not load in 4000 frames`);
      break;
    }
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
    // the cars of all the road tiles are one group in the scene (realTraffic.ts): the last tile takes it down
    g.scene.children.find((o) => o.name === 'real-traffic')?.traverse((o) => o.isInstancedMesh && instanced.push(o));
    let disposed = 0;
    for (const m of instanced) m.addEventListener('dispose', () => disposed++);
    const maps = instanced.map((m) => m.material.map).filter(Boolean);
    let mapsDisposed = 0;
    for (const t of maps) t.addEventListener('dispose', () => mapsDisposed++);
    const loaded = info();
    s.loader.unloadAll();
    g.advance(0.1);
    const after = info();
    rows.push({ cycle: c, loadMs: +loadMs.toFixed(0), life, instancedMeshes: instanced.length, disposed, maps: maps.length, mapsDisposed, loaded, after });
    if (disposed !== instanced.length) problems.push(`cycle ${c}: ${instanced.length} instanced meshes, ${disposed} disposed on unload`);
    if (mapsDisposed !== maps.length) problems.push(`cycle ${c}: ${maps.length} textures on instanced meshes, ${mapsDisposed} disposed on unload`);
    if (c > 0 && after.geometries !== rows[0].after.geometries) problems.push(`cycle ${c}: after unload the renderer holds ${after.geometries} geometries, after the first cycle it held ${rows[0].after.geometries}`);
    if (c > 0 && loaded.geometries !== rows[0].loaded.geometries) problems.push(`cycle ${c}: loaded, it holds ${loaded.geometries} geometries, in the first cycle ${rows[0].loaded.geometries}`);
  }
  return { problems, rows };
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
      // the middle of the district on the Boulevard (S1's four districts span z 2300, 3165, 4030, 4895, 5700)
      const spot = { x: -8, z: [2732, 3597, 4462, 5297][+id.slice(-1) - 1] };
      // a district that never loads must fail the probe, not hang it
      const res = await Promise.race([lab.page.evaluate(pageProbe, { id, ...spot, cycles }), new Promise((_, rej) => setTimeout(() => rej(new Error(`${mode}: no answer in 8 minutes`)), 8 * 60 * 1000))]);
      for (const row of res.rows) {
        const l = row.life;
        console.log(`${mode}: cycle ${row.cycle}: load ${row.loadMs} ms; life ${l.walkers}/${l.walkerSlots} people, ${l.cars}/${l.carSlots} cars, ${l.calls} calls, ${(l.tris / 1e3).toFixed(0)} k tris, update ${l.ms.toFixed(2)} ms, paths ${l.pathsMs.toFixed(0)} ms + build ${l.buildMs.toFixed(0)} ms; ${row.instancedMeshes} instanced meshes (${row.disposed} disposed, ${row.mapsDisposed}/${row.maps} textures); renderer geometries ${row.loaded.geometries} -> ${row.after.geometries}`);
        if (mode === 'stress' && l.walkers + l.cars === 0) failures.push('stress: nothing was drawn');
        if (mode === 'off' && (l.walkers + l.cars > 0 || row.instancedMeshes > 0)) failures.push(`off: drew ${l.walkers} people and ${l.cars} cars, made ${row.instancedMeshes} instanced meshes`);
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
