// Did the live site get this commit? Cloudflare builds and deploys every push to main by itself; once (12-22, the merge of #393)
// it never started a build and nothing said so. .github/workflows/live-build.yml runs this after each push to main. It only reads
// the public page: every build writes its commit into it (vite.config.ts, <meta name="cs-version">). Nothing at Cloudflare is
// triggered or changed; a build that is missing is for the account's owner to look at.
//
// Usage: node scripts/live-build.mjs --want=<commit> [--wait=<seconds, 1200>] [--url=https://catsmoke.lou.zone/]
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const versionOf = (html) => /<meta name="cs-version" content="([0-9a-f]{7,40})"/.exec(html)?.[1] ?? null;

/** Has a site built from commit `live` got `want` in it? A later merge's build has it too: `includes(live, want)` says so. */
export const holds = (live, want, includes) => !!live && (want.startsWith(live) || includes(live, want));

/** Reads the page until it holds `want` or `wait` seconds are over. `read`, `sleep` and `now` (seconds) are the caller's. */
export async function watch({ want, read, includes, wait, every = 30, sleep, now }) {
  const from = now();
  let live = null;
  let error = null;
  for (;;) {
    try {
      live = versionOf(await read());
      error = live ? null : 'the page carries no commit';
    } catch (e) {
      error = e.message;
    }
    if (!error && holds(live, want, includes)) return { ok: true, live, message: `The live site is ${live}: it has ${want.slice(0, 7)}.` };
    if (now() - from >= wait) break;
    await sleep(every);
  }
  const minutes = Math.round(wait / 60);
  const message = error
    ? `Could not read the live site's commit for ${minutes} min (${error}), so nobody knows whether ${want.slice(0, 7)} is live.`
    : `The live site is still ${live} after ${minutes} min: it does not have ${want.slice(0, 7)}. Look at Workers Builds for that commit.`;
  return { ok: false, live, message };
}

/** `live` is a descendant of `want` on main. A commit git does not know (not on main) does not count. */
function includesOnMain(live, want) {
  try {
    execFileSync('git', ['fetch', '-q', 'origin', 'main'], { stdio: 'ignore' });
    execFileSync('git', ['merge-base', '--is-ancestor', want, live], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const want = arg('want');
  if (!/^[0-9a-f]{7,40}$/.test(want ?? '')) throw new Error('usage: node scripts/live-build.mjs --want=<commit> [--wait=s] [--url=...]');
  const url = arg('url') ?? 'https://catsmoke.lou.zone/';
  const read = async () => {
    const res = await fetch(url, { headers: { 'user-agent': 'catsmoke-live-watch', 'cache-control': 'no-cache' }, signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.text();
  };
  const r = await watch({ want, read, includes: includesOnMain, wait: Number(arg('wait') ?? 1200), now: () => Date.now() / 1000, sleep: (s) => new Promise((done) => setTimeout(done, s * 1000)) });
  console.log(r.ok ? r.message : `::error::${r.message}`);
  process.exitCode = r.ok ? 0 : 1;
}
