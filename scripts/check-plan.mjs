// What a Game check run has to do (.github/workflows/check.yml, job "plan").
//
// A pull request that changes ONLY true-size work (the files below: lazy chunks and data the default page never loads, which
// scripts/true-size.mjs proves on every run) takes a small run: the golden set of old-map views (checks/golden.json), the unit
// tests, the build, and the lab views (checks/rebuild-lab/) of the districts it touches. Any other change, every push to main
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
 * The lab view files a set of changed files calls for. A district file belongs to the flag its name starts with
 * (src/districts/s2Trees.ts: s2); one that starts with no flag (shared helpers), the map data and the generic buildings
 * can change any district, so they call for all of them. A district with no view file has nothing to run.
 */
export function labFilesFor(changed, files) {
  const flags = [...new Set(Object.keys(files).map(flagOf))];
  const want = new Set();
  const notes = [];
  const all = () => Object.keys(files).forEach((f) => want.add(f));
  const ofFlag = (flag) => Object.keys(files).filter((f) => flagOf(f) === flag).forEach((f) => want.add(f));
  for (const f of changed) {
    let m;
    if ((m = /^src\/districts\/(.+)$/.exec(f))) {
      const name = m[1].toLowerCase();
      const hit = flags.filter((x) => name.startsWith(x.toLowerCase()));
      if (hit.length) hit.forEach(ofFlag);
      else if (/\.district\.[cm]?[jt]s$/.test(name)) notes.push(`no lab views for ${f}: add checks/rebuild-lab/<flag>.json`);
      else all();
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

export function planCheck({ event, changed, mode = 'auto', lab = '', files = {} }) {
  const small = mode === 'golden' || (mode === 'auto' && event === 'pull_request' && changed.length > 0 && changed.every(trueSize));
  const count = small ? GOLDEN_SHARDS : FULL_SHARDS;
  let wanted = [];
  let notes = [];
  if (small) {
    const asked = lab.split(',').map((s) => s.trim()).filter(Boolean);
    if (asked.length) wanted = Object.keys(files).filter((f) => asked.includes(f) || asked.includes(flagOf(f))).sort();
    else ({ files: wanted, notes } = labFilesFor(changed, files));
  }
  return { mode: small ? 'golden' : 'full', shards: Array.from({ length: count }, (_, i) => i + 1), count, lab: labJobs(wanted, files), notes };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const listFile = arg('changed');
  const changed = listFile && fs.existsSync(listFile) ? fs.readFileSync(listFile, 'utf8').split(/\r?\n/).filter(Boolean) : [];
  const plan = planCheck({ event: arg('event') ?? '', changed, mode: arg('mode') || 'auto', lab: arg('lab') ?? '', files: labFiles(process.cwd()) });
  const out = `mode=${plan.mode}\nshards=${JSON.stringify(plan.shards)}\ncount=${plan.count}\nlab=${JSON.stringify(plan.lab)}\n`;
  process.stdout.write(out);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, out);
  const text = `Game check plan: **${plan.mode}** run on ${plan.count} machines${plan.lab.length ? `, lab views: ${plan.lab.map((l) => l.name).join(', ')}` : ''}.${plan.notes.map((n) => `\n- ${n}`).join('')}\n`;
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
}
