// The watch for a merge the live site never got (scripts/live-build.mjs). node --test checks/unit/live-build.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { holds, versionOf, watch } from '../../scripts/live-build.mjs';

const WANT = '942125718aaaabbbbccccddddeeeeffff00001111';
const page = (v) => `<!doctype html><html><head>\n  <meta name="cs-version" content="${v}">\n<title>x</title></head></html>`;

/** A clock that only sleeping moves, and a site that shows one page after another. */
function run(pages, includes = () => false, wait = 1200) {
  let t = 0;
  let reads = 0;
  const read = async () => {
    const p = pages[Math.min(reads++, pages.length - 1)];
    if (p instanceof Error) throw p;
    return p;
  };
  return watch({ want: WANT, read, includes, wait, every: 30, now: () => t, sleep: async (s) => void (t += s) }).then((r) => ({ ...r, reads, seconds: t }));
}

test('the version is read from the page, and only a commit counts', () => {
  assert.equal(versionOf(page('8993fe3')), '8993fe3');
  assert.equal(versionOf(page('dev')), null);
  assert.equal(versionOf('<html></html>'), null);
});

test('the live site holds a commit when it is that commit or one that has it in', () => {
  assert.ok(holds('9421257', WANT, () => false));
  assert.ok(holds('1234567', WANT, (live, want) => live === '1234567' && want === WANT));
  assert.ok(!holds('1234567', WANT, () => false));
  assert.ok(!holds(null, WANT, () => true));
});

test('a build that arrives a little later passes, and the watch stops there', async () => {
  const r = await run([page('8888888'), page('8888888'), page('9421257')]);
  assert.deepEqual([r.ok, r.live, r.reads, r.seconds], [true, '9421257', 3, 60]);
});

test('a build that never arrives fails after the wait, saying what is live', async () => {
  const r = await run([page('8888888')]);
  assert.equal(r.ok, false);
  assert.equal(r.live, '8888888');
  assert.ok(r.seconds >= 1200 && r.seconds <= 1230, `${r.seconds}`);
  assert.match(r.message, /8888888.*9421257/);
});

test('a page that cannot be read is tried again, and is said as such if it stays that way', async () => {
  assert.equal((await run([new Error('HTTP 503'), page('9421257')])).ok, true);
  const r = await run([new Error('HTTP 403')], () => false, 60);
  assert.equal(r.ok, false);
  assert.match(r.message, /could not read.*HTTP 403/i);
});
