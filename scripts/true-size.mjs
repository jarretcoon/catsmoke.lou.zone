// The true-size work: the files a pull request may change and still take the small Game check (scripts/check-plan.mjs), and
// the proof that the default page loads none of the code and data among them.
//
// The build writes build-info/<mode>.json (vite.config.ts, chunkModules): for every file it emits, the source files inside it.
// scripts/check.mjs then fails the run if (a) any file the default page asked for, from load to the end of the run, holds a
// true-size source file, or (b) the live build's entry reaches one through static imports.

/** Paths (repo-relative, forward slashes) that are true-size work. */
export const TRUE_SIZE_PATHS = [
  /^src\/districts\//,
  // The new map's far view: only `?map=real` loads it. The rest of src/realMap/ is in the old map's first load.
  /^src\/realMap\/farView\.ts$/,
  /^README\.md$/,
  /^src\/world\/realBuildings[^/]*(\/|$)/,
  /^data\/osm\//,
  /^data\/street\//,
  /^checks\/rebuild-lab\//,
  /^checks\/unit\//,
  /^checks\/real-map\.json$/,
  /^src\/gameplay\//, // only `?map=real` and the check's count of it load these
];

export const isTrueSize = (file) => TRUE_SIZE_PATHS.some((re) => re.test(file));

/** `requested`: the paths (without the leading slash) the default page asked the server for. */
export function loadedOffenders(chunks, requested) {
  return [...new Set(requested)].flatMap((f) => (chunks[f]?.modules ?? []).filter(isTrueSize).map((m) => `${f} holds ${m}`));
}

/** The entry chunks of the build and everything they import statically: what a page load fetches whatever it runs. */
export function staticClosure(chunks) {
  const seen = new Set();
  const todo = Object.keys(chunks).filter((f) => chunks[f].isEntry);
  while (todo.length) {
    const f = todo.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    todo.push(...(chunks[f]?.imports ?? []));
  }
  return [...seen].sort();
}

/** The proof as a whole. Fails, too, when it cannot prove anything (no build information, or no true-size file in any chunk). */
export function firstLoadProblems({ live, check, requested }) {
  if (!live || !check) return ['First-load proof: build-info/ is missing (run `bun run build` and `bun run build:check`).'];
  const problems = [];
  for (const [name, chunks] of [['live', live], ['check', check]]) {
    if (!staticClosure(chunks).length) problems.push(`First-load proof: the ${name} build has no entry chunk in build-info/.`);
    if (!Object.values(chunks).some((c) => c.modules.some(isTrueSize))) problems.push(`First-load proof: no chunk of the ${name} build holds a true-size file, so the proof proves nothing (build-info paths changed?).`);
  }
  if (!requested.some((f) => check[f])) problems.push('First-load proof: none of the requested files is a chunk of the check build.');
  for (const o of loadedOffenders(live, staticClosure(live))) problems.push(`First load (live build): ${o}. True-size files must stay in lazy chunks the default page never loads.`);
  for (const o of loadedOffenders(check, requested)) problems.push(`Default page: ${o}. True-size files must stay in lazy chunks the default page never loads.`);
  return problems;
}
