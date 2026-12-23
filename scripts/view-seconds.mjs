// Writes checks/view-seconds.json, the time each view of the Game check takes on a CI machine, from the logs of finished
// full runs (the check prints each view's seconds). The shards are dealt from it (scripts/check-report.mjs shardViews).
// Run it again when the shards have drifted apart. Needs the `gh` CLI, signed in.
//
// Usage: node scripts/view-seconds.mjs <run id> [<run id> ...]     three runs or so: runners differ a good deal in speed
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const runs = process.argv.slice(2);
if (!runs.length) throw new Error('usage: node scripts/view-seconds.mjs <run id> [<run id> ...]');
const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 1 << 27 });

const times = {};
for (const run of runs) {
  const jobs = JSON.parse(gh('run', 'view', run, '--json', 'jobs')).jobs.filter((j) => /^Game check \(\d+\/\d+\)$/.test(j.name));
  for (const job of jobs) {
    for (const line of gh('run', 'view', '--job', String(job.databaseId), '--log').split('\n')) {
      const m = /Z (\S+)\s+calls\s+\d+.*?\s([\d.]+)s\s\s/.exec(line);
      if (m) (times[m[1]] ??= []).push(+m[2]);
    }
  }
  console.log(`run ${run}: ${jobs.length} shards read`);
}

const middle = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const seconds = Object.fromEntries(Object.keys(times).sort().map((id) => [id, Math.round(middle(times[id]))]));
if (!Object.keys(seconds).length) throw new Error('no view times found in those runs');
const note = `Seconds each Game check view takes on a CI machine (middle of runs ${runs.join(', ')}). Written by scripts/view-seconds.mjs.`;
fs.writeFileSync(path.join(process.cwd(), 'checks', 'view-seconds.json'), `${JSON.stringify({ note, seconds }, null, 1)}\n`);
console.log(`checks/view-seconds.json: ${Object.keys(seconds).length} views`);
