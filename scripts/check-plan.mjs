// What a Game check run has to do (.github/workflows/check.yml, job "plan").
//
// A pull request that changes ONLY true-size work (the files below: lazy chunks and data the default page never loads, which
// scripts/true-size.mjs proves on every run) takes a small run: the golden set of old-map views (checks/golden.json), the unit
// tests, the build, and the lab views (checks/rebuild-lab/) of the districts its files can be seen in (read off the imports). Any other change, every push to main
// and every manual run that does not ask otherwise takes the full run: every view, on FULL_SHARDS machines.
//
// Usage (in the workflow): node scripts/check-plan.mjs --event=pull_request --changed=changed.txt [--mode=auto|golden|full] [--lab=s1,s2]
// Writes mode, shards (a JSON list), count and lab (a JSON list of lab jobs) to $GITHUB_OUTPUT.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TRUE_SIZE_PATHS } from './true-size.mjs';

export const FULL_SHARDS = 10;
export const GOLDEN_SHARDS = 3;
/** A lab job takes at most this many views; a longer view file is split. */
export const LAB_VIEWS_PER_JOB = 30;

// The night ground light lights the whole true-size map and is set outside the districts: whoever changes it gets the ground's brightness measured,
// on a full run too.
const NIGHT_GROUND = [/^src\/world\/nightGround\.ts$/, /^src\/vegasWorld\.ts$/];
const NIGHT_VIEWS = 'stripRoads-dark';

const trueSize = (f) => TRUE_SIZE_PATHS.some((re) => re.test(f));

/** checks/rebuild-lab/<file>.json, as { file: number of views }. */
export function labFiles(root) {
  const dir = path.join(root, 'checks', 'rebuild-lab');
  if (!fs.existsSync(dir)) return {};
  return Object.fromEntries(
    fs.readdirSync(dir).filter((n) => n.endsWith('.json')).sort().map((n) => [n.slice(0, -5), JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8')).views.length]),
  );
}

/** A lab view file "s2-life" belongs to the district flag "s2" (`?district=s2`). */
const flagOf = (file) => file.split('-')[0];

/**
 * The relative imports of a source file that load code: static, re-exported and `import()`. `import type` and
 * `export type` load nothing. A path inside a comment or a type position may be picked up too; that only ever
 * makes a file look more widely used than it is.
 */
export function importsOf(source) {
  const out = new Set();
  for (const m of source.matchAll(/^[ \t]*(?:import|export)\s+(?!type\s+(?!from\b))(?:[^'";]*?\bfrom\s*)?['"](\.[^'"]+)['"]/gm)) out.add(m[1]);
  for (const m of source.matchAll(/^(?![ \t]*(?:\/\/|\/\*|\*)).*?\bimport\(\s*['"](\.[^'"]+)['"]/gm)) out.add(m[1]);
  return [...out];
}

/** Who imports whom under src/: { repo path: the repo paths it imports }. Empty when src/ is not there. */
export function importGraph(root) {
  const src = path.join(root, 'src');
  if (!fs.existsSync(src)) return new Map();
  const files = fs.readdirSync(src, { recursive: true }).map((f) => `src/${String(f).replaceAll('\\', '/')}`).filter((f) => fs.statSync(path.join(root, f)).isFile());
  const known = new Set(files);
  const resolve = (from, spec) => {
    const p = path.posix.join(path.posix.dirname(from), spec.split('?')[0]);
    return ['', '.ts', '.tsx', '.mjs', '.js', '.json', '/index.ts'].map((end) => p + end).find((f) => known.has(f));
  };
  return new Map(files.map((f) => [f, /\.(?:[cm]?js|tsx?)$/.test(f) ? importsOf(fs.readFileSync(path.join(root, f), 'utf8')).map((spec) => resolve(f, spec)).filter(Boolean) : []]));
}

const DISTRICT_FILE = /^src\/districts\/([^/]+)\.district\.[cm]?[jt]s$/;
const districtName = (f) => DISTRICT_FILE.exec(f)?.[1];
/** The strip-wide districts load other districts' files to look around from; they own nothing on their own account. */
const stripWide = (f) => /^strip/i.test(districtName(f));

/**
 * The district files that load `file` (a file under src/districts): the ones whose lab views can show a change to it.
 * Null when it can show anywhere, or the graph cannot tell: more than one district of its own uses it (a shared kit),
 * something outside src/districts imports it, nothing imports it, or the file is gone.
 */
export function districtsSeeing(file, graph) {
  if (!graph.has(file)) return null;
  const importers = new Map();
  for (const [from, list] of graph) for (const to of list) importers.set(to, [...(importers.get(to) ?? []), from]);
  // the district files that use it without going through another district file
  const owners = new Set();
  const seen = new Set([file]);
  for (const todo = [file]; todo.length; ) {
    const f = todo.pop();
    if (DISTRICT_FILE.test(f)) {
      owners.add(f);
      continue;
    }
    const up = importers.get(f) ?? [];
    if (!f.startsWith('src/districts/') || !up.length) return null;
    for (const u of up) if (!seen.has(u)) seen.add(u), todo.push(u);
  }
  if (!owners.size || [...owners].filter((f) => !stripWide(f)).length > 1) return null;
  // and whoever loads those
  const out = new Set(owners);
  for (const todo = [...owners]; todo.length; ) {
    for (const u of importers.get(todo.pop()) ?? []) {
      if (!u.startsWith('src/districts/')) return null;
      if (!out.has(u)) out.add(u), todo.push(u);
    }
  }
  return [...out].filter((f) => DISTRICT_FILE.test(f));
}

/**
 * The lab view files a set of changed files calls for. A view file "s2-life" loads the district flag "s2"
 * (`?district=s2`): the one district file of that name, or the only one starting with it (heroLoader.ts). A file under
 * src/districts runs the view files whose district loads it (districtsSeeing); one that cannot be placed, the map data
 * and the generic buildings can change any district, so they call for all of them.
 */
export function labFilesFor(changed, files, graph = new Map()) {
  const names = [...graph.keys()].map(districtName).filter(Boolean);
  const loads = (flag) => {
    const q = flag.toLowerCase();
    const hits = names.filter((n) => n.toLowerCase() === q);
    if (hits.length === 1) return hits[0];
    const starts = names.filter((n) => n.toLowerCase().startsWith(q));
    return starts.length === 1 ? starts[0] : null;
  };
  const want = new Set();
  const notes = [];
  const all = () => Object.keys(files).forEach((f) => want.add(f));
  for (const f of changed) {
    let m;
    if (/^src\/districts\//.test(f)) {
      const seeing = districtsSeeing(f, graph);
      if (!seeing) all();
      else {
        const seen = new Set(seeing.map(districtName));
        // a view file whose district cannot be told is run too
        for (const v of Object.keys(files)) if (loads(flagOf(v)) === null || seen.has(loads(flagOf(v)))) want.add(v);
        if (DISTRICT_FILE.test(f) && !Object.keys(files).some((v) => loads(flagOf(v)) === districtName(f))) notes.push(`no lab views for ${f}: add checks/rebuild-lab/<flag>.json`);
      }
    } else if ((m = /^checks\/rebuild-lab\/([^/]+)\.json$/.exec(f))) {
      if (m[1] in files) want.add(m[1]);
    } else if (/^(src\/world\/realBuildings|data\/osm\/)/.test(f)) all();
  }
  return { files: [...want].sort(), notes };
}

export function labJobs(wanted, files) {
  return wanted.flatMap((file) => {
    const parts = Math.max(1, Math.ceil(files[file] / LAB_VIEWS_PER_JOB));
    return Array.from({ length: parts }, (_, k) => ({ flag: flagOf(file), views: file, part: `${k + 1}/${parts}`, name: parts > 1 ? `${file}-${k + 1}` : file }));
  });
}

export function planCheck({ event, changed, mode = 'auto', lab = '', files = {}, graph = new Map() }) {
  const small = mode === 'golden' || (mode === 'auto' && event === 'pull_request' && changed.length > 0 && changed.every(trueSize));
  const count = small ? GOLDEN_SHARDS : FULL_SHARDS;
  let wanted = [];
  let notes = [];
  if (small) {
    const asked = lab.split(',').map((s) => s.trim()).filter(Boolean);
    if (asked.length) wanted = Object.keys(files).filter((f) => asked.includes(f) || asked.includes(flagOf(f))).sort();
    else ({ files: wanted, notes } = labFilesFor(changed, files, graph));
  }
  if (NIGHT_VIEWS in files && !wanted.includes(NIGHT_VIEWS) && changed.some((f) => NIGHT_GROUND.some((re) => re.test(f)))) wanted = [...wanted, NIGHT_VIEWS].sort();
  return { mode: small ? 'golden' : 'full', shards: Array.from({ length: count }, (_, i) => i + 1), count, lab: labJobs(wanted, files), notes };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const listFile = arg('changed');
  const changed = listFile && fs.existsSync(listFile) ? fs.readFileSync(listFile, 'utf8').split(/\r?\n/).filter(Boolean) : [];
  const plan = planCheck({ event: arg('event') ?? '', changed, mode: arg('mode') || 'auto', lab: arg('lab') ?? '', files: labFiles(process.cwd()), graph: importGraph(process.cwd()) });
  const out = `mode=${plan.mode}\nshards=${JSON.stringify(plan.shards)}\ncount=${plan.count}\nlab=${JSON.stringify(plan.lab)}\n`;
  process.stdout.write(out);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, out);
  const text = `Game check plan: **${plan.mode}** run on ${plan.count} machines${plan.lab.length ? `, lab views: ${plan.lab.map((l) => l.name).join(', ')}` : ''}.${plan.notes.map((n) => `\n- ${n}`).join('')}\n`;
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
}
