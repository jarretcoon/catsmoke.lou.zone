# Smoking Cat Simulator: Las Vegas Strip

A browser game about Lou, a chunky brown tabby (and a real cat), prowling a 3D Las Vegas Strip.
Walk into the casinos, the Sphere, the Forum Shops and the Grand Canal Shoppes. Ride the Deuce,
the High Roller and a gondola. Play for tips, and stay ahead of casino security.

**Play it: https://catsmoke.lou.zone**

It needs a current browser with WebGL 2 and hardware graphics (Chrome or Edge 114, Safari 17 or Firefox 125, or newer; the
menu uses the Popover API). A browser that can't run it gets a card saying why (`public/boot.js`), not a blank page.

## Controls

- Move: `W A S D` or the arrow keys. Sprint: `Shift`. Jump: `Space`.
- Smoke or vape: `E`. Switch between them: `V`.
- Beg or pose for photos: `B`. Steal cigs: `Q`. Dance for tips: `X`.
- Ride: `G`. Gamble, shop or enter the VIP lounge: `F`.
- Time of day: `T`. Goals: `J`. Minimap: `M`. Background sound: `N`. Reset: `R`.
- Pounce: `C`. Flop: `Z`. Honk while driving: `H`. Vape tricks (in vape mode, with the Neon Mod from ABC Stores): `1`–`4`; on a
  controller hold `R3` (press the right stick in) and use the D-pad.
- Camera: drag with the mouse to look around, the wheel zooms. Keep dragging up past the ground-level view to tilt up and look at the sky and the signs; it eases back when you move. Running with a wall at his back, the camera swings up over it instead of squeezing in to his flank; standing there keeps the close view.
- Menu (pauses the game; controls, graphics, sound, full screen): `Esc`. Key hints on/off: `K`.
- Lou's phone: `P` (View / Select on a controller, the phone button on touch). Map, goals and missions,
  a camera (photo mode: poses, time of day, looks, a selfie, Save photo downloads a JPEG), rides (Waymo or
  Uber), texts, settings. The world keeps going while it's out; Lou stays put with it in his paws.
- On a phone: the stick walks, drag anywhere to look, pinch to zoom; the big button does whatever fits
  where Lou is (ride, gamble, shop, beg, smoke…); the small ones above Jump beg, smoke, switch cig and vape, do vape
  tricks and honk in a car; the menu button has the rest. The minimap and the
  Degen Points live in the phone there, so the top of the screen stays clear. Left-handed: Accessibility & controls >
  Touch buttons puts the stick on the right and the buttons on the left.
- Graphics start on Auto: the game times its own frames and picks High, Medium or Low (Low and Medium also
  put a smaller crowd on the sidewalks). Pick one in the menu to keep it.

## Run it locally

Needs [Bun](https://bun.sh).

```sh
bun install
bun run dev      # http://localhost:5180
bun run build    # type-check, then build to dist/
bun run preview  # serve dist/ on http://localhost:5181
```

## How it's built

- [three.js](https://threejs.org) with Vite and TypeScript. The whole Strip is built in code
  (`src/world/`), including its textures (canvas-drawn) and its sounds (synthesized with WebAudio).
- Lou is a Blender model that `blender/build_tabby_cat.py` builds from scratch. It exports
  `public/models/tabby_cat.glb` (Draco + WebP). Phones and tablets load `tabby_cat_lite.glb`, the same
  model with half-size textures: after rebuilding Lou, run `node scripts/lite-model.mjs` to remake it
  (until then phones get the full model). Both are loaded with a content hash in the URL, so they can
  be cached for a year.
- Loading (`src/loading.ts`): Lou's model and the Draco decoder start downloading before the Strip is
  built. The Strip is built in steps (`buildVegasStripSteps` in `src/vegasWorld.ts`: the Strip itself, 17
  districts, the seats, the batching; `BUILD_STEPS`), and `buildInStages` gives the browser a turn between them,
  so the title screen shows "Building the Strip… 7 of 23 (31%)" and a bar (the bar is the build's steps, Lou's
  download and the shaders, the build being 45% of it) instead of a frozen page; the title buttons are
  disabled until "Ready". The setup in `src/main.ts` after the Strip (the lighting, the crowd, the restaurants) goes on in three
  more counted steps (`tailStep`, `TAIL_STEPS`) with a turn between them and inside the crowd's build (`stageGap`);
  nothing may call `loadLou()` before the last of them (his parse draws from `Math.random`). The render loop starts only
  when the Strip's shaders and Lou's are both linked (a frame drawn earlier waits on the GPU inside the render call), and "Ready"
  waits for that first frame to be drawn (`firstFrameDrawn`, at most 4 s; not in a hidden tab or the check's frozen loop).
  Then the shaders of the opening view compile while Lou's model is parsed. The check
  waits for the "Ready" text only; a check build run with `?build=sync` builds in one piece, to compare the two.
- Hosting: a Cloudflare Worker serving static assets (`wrangler.jsonc`). Merging to `main` deploys
  the live site, and every pull request gets a preview link. The Worker's own code (`worker/index.ts`)
  only runs for `/api/*`: today that's the anonymous game stats below.

## Stats

The game sends a few anonymous numbers so we can see what to fix and what people play
(`src/stats.ts` → `POST /api/stats` → `worker/index.ts` → Cloudflare Workers Analytics Engine,
dataset `catsmoke_stats`, kept for three months; PR previews write to `catsmoke_stats_preview`).
The bindings are in `wrangler.jsonc`; without one (e.g. a local `wrangler dev`) the Worker accepts reports and drops them.

**What's sent**, as one small report when the tab is hidden or closed, and at most every 5 minutes
while playing: the kind of device (desktop, phone or tablet), the graphics setting, how long the game
took to load (in buckets like "3-6s"), the typical frame rate (in buckets), how long you've played (in
buckets), the three places on the Strip where Lou spent the most time, which missions and goals were
just finished, and the game version. Cloudflare adds the country.

Schema **s2** (`src/statsCollect.ts` counts it, `worker/index.ts` lays it out and checks every field)
adds, per report (the numbers since the last one):

- **how smooth it ran**: every frame drawn while playing, counted in six frame-time buckets (up to 17 ms,
  17-25, 25-34, 34-50, 50-100, over 100), so a percentile or the share of hitches over any set of reports
  is exact; and Auto-quality's step downs and ups;
- **what he did**: seconds on foot, driving, inside an interior and in a menu; miles walked and driven
  (jumps and teleports are not counted); cars taken, times busted, the highest wanted level; counts of
  steals, begs, items bought, interiors entered, knockdowns, props smashed, smokes, rides and seats;
- **what was used**: the menus (menu, shop, phone, legend, casino, bowling, food, access), the map, sound
  and goals keys, mouse-look changed or inverted, a pinned or changed graphics setting, and whether a
  gamepad or a touch screen was used (input type); and what Lou was wearing when it changed;
- **where it ended**: the zone and the mission in progress when the report was sent;
- **the machine, once** (the visit's first report only): screen S/M/L/XL, memory 2/4/8+ GB or unknown,
  cores 1-4/5-8/9-16/17+, and the graphics maker. All bands, never a model or a size to the pixel; one switch,
  `HARDWARE_BANDS` in `src/stats.ts`, turns the line off. It is on by default, and it is the nearest thing in the
  report to a fingerprint input (a coarse one, in the first report of a visit only): that is why it is one switch and why `public/privacy.html` says so.

Every field is a count, a bucket or an item from a fixed list the Worker checks; a field outside its list
is dropped. A tab still open from before a deploy sends s1 reports, which the Worker still takes.

**What isn't**: no IP address, no user agent, no cookies, no IDs of any kind, nothing stored on your
device for the stats, no fingerprinting, nothing that could tie two reports to the same person. If your browser
sends Do Not Track or Global Privacy Control, nothing is sent at all. Dev servers, the PR check and
a browser driven by a test tool (`navigator.webdriver`: Playwright, Puppeteer, Selenium) send nothing, for stats, load
pings and crash reports alike, so the numbers are real players'. To try it (or to send from a live check on
purpose) add `?stats=1`.

Cloudflare's own Web Analytics beacon (`beacon.min.js`) is not the game: an error from it is dropped,
in `public/boot.js` and again in the Worker.

Reading the numbers needs an API token with **Account Analytics Read**; for example:

```sh
curl "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT_ID/analytics_engine/sql" \
  -H "Authorization: Bearer $TOKEN" \
  -d "SELECT blob3 AS device, blob5 AS load, SUM(_sample_interval) AS reports
      FROM catsmoke_stats WHERE double3 = 1 AND timestamp > NOW() - INTERVAL '7' DAY
      GROUP BY device, load ORDER BY reports DESC"
```

The field order is listed at the top of `worker/index.ts` (and pinned by `checks/unit/stats-s2.test.mjs`:
20 blobs, 20 doubles; blobs 1-16 and doubles 1-3 are s1's, in the same places). `node scripts/stats-summary.mjs`
prints the usual tables; with `--sql` it prints the queries instead, ready to paste.

## Load counts

To know how many loads of the game work, `public/boot.js` sends up to two tiny anonymous pings per load of the page
(`POST /api/load` → `worker/index.ts` `handleLoad` → Analytics Engine dataset `catsmoke_loads`, kept for three months; PR
previews write to `catsmoke_loads_preview`): `start` when the load starts, and one of `ready` (the load reached "Ready"; this is
the stats' "time to Ready" moment), `failed` (it showed the "can't start" card), `loop` (it showed the "keeps closing" card below
instead of starting the game) or `left` (the page was left before any of those). A load of a phone that the browser killed
sends nothing as it dies, so it is the `start` with no second ping: **lost = started - ready - failed - loop - left** (and the
next load of that page also reports it, with the step it had reached, as a crash report below).

**What's sent** per ping: the event, the game version, the kind of device (desktop, phone or tablet), the browser and system
family (like "safari" and "ios", never the user agent), for `ready`, `failed` and `left` roughly how long the load took (in
buckets like "6-10s"), and the country Cloudflare adds. **What isn't**: no IP address, no user agent, no id of any kind (the
random id of a load stays in the browser, nothing in the ping can tie the two pings of a load, or two loads, together: the
count of lost loads is a subtraction), nothing about the visitor. The version, the device and the time are the same `EXTRAS`
switches as the crash reports below; the country is `LOAD_COUNTRY` in `worker/index.ts`. Do Not Track, Global Privacy Control
or `?stats=0` send nothing; dev servers and the PR check send nothing unless asked with `?stats=1`. The field order is listed
above `handleLoad` in `worker/index.ts`; its tests are in `checks/unit/crash-report.test.mjs`.

**The "keeps closing" card.** A device whose page dies while it loads (an iPhone whose web process is killed, a desktop whose graphics
driver crashes) reloads and dies again in a loop that the browser ends only with its own "a problem repeatedly occurred" page. So
`public/boot.js` keeps a small record of each load in local storage (the same one the lost-load report above reads: a random id,
the step reached, the game version, the time) and, on the third load, shows a card instead of starting the game: *"This device
can't run Smoking Cat yet. The game keeps closing on this device. Smoking Cat is built for computers…"* (a desktop or laptop is
told *"The game keeps closing in this browser. Try another browser, or update your graphics driver."* instead). It is loop
detection, not a browser block: only a device that has just died twice in a row sees it. A load counts as a death when it never
reached Ready, was not left normally (`pagehide`: a reload, a navigation and closing a tab all fire it; a killed process does
not), was not in the background, and its page is gone (its Web Lock is released: another tab that is still loading is not a
death); both deaths must be on this game version and within five minutes, and the current load is never counted. **Try anyway**
loads once more (that load counts double, so if it dies too the card is back at once). It reads and writes local storage only;
the only thing sent is the `loop` ping above (no id), and it follows the same rules as the other pings (Do Not Track and
`?stats=0` still show the card, they only send nothing). The dev server and the PR check never see it unless asked with
`?loop=1`. The game's `main.ts` waits for `window.__catGate` (opened by `boot.js` as soon as it has judged, or after 2 s at the
most, so a slow browser is never held back) before it builds anything; the tests are in `checks/unit/crash-report.test.mjs`.

Reading the numbers (the API token with **Account Analytics Read** as above) is one command that prints, for the last day or
any number of hours or days, the loads that started, reached Ready, failed, looped, were left and were lost, the lost loads by the step
they stopped at, and the crash cards by kind, per game version and device class:

```sh
CLOUDFLARE_ACCOUNT_ID=... CLOUDFLARE_API_TOKEN=... node scripts/crash-summary.mjs 24h
CLOUDFLARE_ACCOUNT_ID=... CLOUDFLARE_API_TOKEN=... node scripts/crash-summary.mjs 7d --site preview
```

In the Cloudflare dashboard the same data is under **Workers & Pages → Analytics Engine** (or **Storage & Databases →
Analytics Engine**): the datasets `catsmoke_loads` and `catsmoke_errors`, queried with the SQL API.

## Crash reports

When the game's own code throws, or the game can't start, it sends one small anonymous crash report
(`public/boot.js` → `POST /api/error` → `worker/index.ts` → Analytics Engine dataset `catsmoke_errors`,
kept for three months; PR previews write to `catsmoke_errors_preview`). It is the same kind of thing as the stats,
under the same rules, so the first sign of a broken release is a report and not a message from a player.

**What's sent**: what failed (the error message with any web address cut down to its path, and the first
three frames as file names and line numbers in the game's own files, like `/assets/index-abc.js:12:345`), which
kind it was (an uncaught error, an unhandled promise, a frame of the game loop that threw, or the "can't
start" card and which one), the game version, the kind of device, the browser and system family (like
"chrome" and "windows", never the user agent itself), the graphics setting, the maker of the graphics card
(like "nvidia", never the model), and how far the page got (loading, title screen or playing). Cloudflare
adds the country. A page the browser kills while it loads (an out-of-memory or graphics crash on a phone says nothing
as it goes) is reported by a later load: the game keeps the loading step each load has reached (`markStage` in
`src/fatal.ts`, a few labels of our own like `strip-7`) in local storage (`cs-loads`: the last six loads, each a random id made
on the spot, the step, finished or not, in the background or not, and when; iOS drops session storage when it kills a
page's web process, so it is not session storage), and holds a Web Lock named after the id while it loads. A later load that
finds an earlier one that had not reached "Ready" or the "can't start" card, was not left normally (`pagehide`) and whose lock is
gone (the lock is what tells a killed page from another tab that is still loading; without Web Locks a load silent for 30 s counts)
sends "the page was lost while loading, after: strip-7" as a `crash` report, once for each such load. It is the same "how far the
page got" switch.

Six of those are extras beyond the error text, the browser family, the system family and the graphics card maker,
and each is one switch: the game version, the kind of device, the graphics setting, how far the page got and the
file and line numbers are `EXTRAS` at the top of the reporter in `public/boot.js` (set one to `false` and it is neither
read nor sent), and the country is `CRASH_COUNTRY` in `worker/index.ts` (`false` stores "XX"). With all of them off a
report is the error text, the kind of failure, the browser and system family and the graphics card maker. Taking one out
also means taking its words out of this section and out of `public/privacy.html`.

**What isn't**: no IP address, user agent, cookie or ID, nothing about the visitor beyond the list above.
Errors from other scripts (browser extensions, other sites) are not reported. At most 5 per page, and the same
one only once. Do Not Track, Global Privacy Control or `?stats=0` send nothing; dev servers and the PR check
send nothing unless asked with `?stats=1`.

Reading them (same token as above), for example the most frequent ones of the last day on the live site:

```sh
curl "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT_ID/analytics_engine/sql" \
  -H "Authorization: Bearer $TOKEN" \
  -d "SELECT blob2 AS version, blob3 AS kind, blob5 AS message, blob6 AS src, SUM(_sample_interval * double1) AS reports
      FROM catsmoke_errors WHERE blob15 = 'live' AND timestamp > NOW() - INTERVAL '1' DAY
      GROUP BY version, kind, message, src ORDER BY reports DESC LIMIT 20"
```

The field order is listed above `handleError` in `worker/index.ts`; its tests are `checks/unit/crash-report.test.mjs`
(`bun run unit`; the check runs them too).

## Deploying

`main` is protected: changes land only through a pull request whose required checks pass (**Game check**, below, and
**Workers Builds: catsmoke-lou-zone**), and merging deploys the live site.

- Every pull request gets a preview build from Cloudflare (a link in the PR); previews write their stats, load pings and crash reports to
  `catsmoke_stats_preview`, `catsmoke_loads_preview` and `catsmoke_errors_preview`, never the real numbers.
- Merging to `main` deploys catsmoke.lou.zone automatically. Hashed files under `/assets/` and the model
  under `/models/` are cached for a year (`public/_headers`); the page itself is revalidated on every load, so a new
  build shows up at once, and a tab that was open across a deploy reloads itself (`public/boot.js`: up to three times, asking for the
  missing files afresh). A file that is not there is answered by the Worker with `no-store` (`notHere` in `worker/index.ts`), never with the hashed files' one-year rule.
- After each push to `main`, the "Live build" workflow (`scripts/live-build.mjs`) reads the live page's commit and goes red if the site
  still does not have that push after 20 minutes. It only looks; a build Cloudflare never started is for the account's owner.
- To undo a bad deploy, revert the merge in a new pull request, or roll back to the previous version in the Cloudflare
  dashboard (the Worker's Deployments tab) while the revert goes through.
- Cloudflare settings that are not in this repo: the custom domain, Web Analytics and the stats, load and crash report datasets (see
  `wrangler.jsonc`).

## Checks

Every pull request runs the **Game check** (`.github/workflows/check.yml`). A full run takes an hour or more on 10 machines (each times out at 90
minutes); a pull request of true-size files only takes the small run below. It builds the game
(`bun run build`, which type-checks first) and a check copy of it (`bun run build:check`: the live build plus the
`window.__game` test hooks), opens the check copy in headless Chromium with software WebGL (GitHub's machines have no GPU),
and:

1. Fails if any file of the live build is over Cloudflare's 25 MiB per-file limit (sizes are otherwise only reported, with no budget).
2. Fails if the game doesn't reach "Ready", prints any console error or uncaught exception, or a request fails. (Console warnings don't fail.)
3. Starts a new game and takes the fixed **postcards** in `checks/postcards.json` plus one file per branch in
   `checks/postcards.d/`: a place, a time of day and a camera each. Every postcard is measured for **draw calls** (the same on any machine, so it catches heavy changes; each has a
   budget, `maxCalls`), triangles, brightness, how much is blown out to white, and whether it came out black. A postcard
   fails when it is over its draw-call budget or comes out black; a mostly white one only warns.
4. The **usable check** (shard 1, after the views): nothing may look usable and not work. A kit that draws a cabinet, table, cage, ATM,
   sportsbook or bar says so with `looksUsable(kind, x, z)` (`src/world/usable.ts`), and the check pairs each with a real F spot
   (`shopSpots`, `gamblingSpots`). Those left over are counted per kind and held to `checks/usable.json`: the count may go down, never
   up. The summary shows the one number to watch (how many of the things that look usable work).

**Lab views** are planned from the imports (`scripts/check-plan.mjs`): a changed file in `src/districts/` runs the view files whose district imports
it (the strip-wide ones included). A kit that more than one district uses, a file the imports do not place, the map data and `realBuildings*`
run them all.

**The small run** (`scripts/check-plan.mjs`): a pull request that changes only true-size files (`src/districts/**`, `src/world/realBuildings*`,
`data/osm/**`, `checks/rebuild-lab/**`, `checks/unit/**`, `src/realMap/farView.ts`, this README; the list is in `scripts/true-size.mjs`) takes the golden views (`checks/golden.json`,
about 40 of the postcards) on 3 machines, the unit tests, the build, and the lab views (`checks/rebuild-lab/`) of the districts it touches. Any
other changed file means every view, and a push to `main` always takes every view. What makes the small run safe is the **first-load proof**, part
of every run: no file the default page loads may hold a true-size source file (from `build-info/`, which the build writes).
To run either by hand: Actions, "PR checks", "Run workflow" on a branch (`mode`, `lab`, and `break` = a view id to fail on purpose).

The postcards are dealt over the machines (`--shard=i/n`) by how long each takes there (`checks/view-seconds.json`; refresh it with
`node scripts/view-seconds.mjs <run ids>` when the shards drift apart), so they finish together; `scripts/merge-check.mjs` joins them into
one summary, and the snapshots are posted in a PR comment next to `main`'s so a change to how things look is visible in review.
The required check is the joined "Game check" job. Reading a failure: open the failed shard's step summary (or
`check-out/summary.md` locally); a failed view also saves `check-out/snaps/failure*.jpg`.

**The Ready time** (how long a cold start takes to reach "Ready", the number the real-scale flip is gated on: median 10.0 s or less, no run over
11.5 s) is measured by hand, on a machine with a real GPU, with `node scripts/ready-gate.mjs` (GitHub's runners have no GPU, so the check above cannot).
It builds this tree the way the live site is built, builds the PR's merge base from a temporary worktree, and runs both side by side in fresh
Chrome profiles, interleaved, 4 runs each by default, then prints one block for the PR: every run, the medians at each mark (`strip-built`,
`strip-shaders-ready`, `game-ready`...), the monolith row, the delta between the rows of that one report, and the gate. `--base=<ref>` picks another
base, `--base=none` runs the head alone, `--vs-query=earlycompile=0` adds a row for a flag, `--enforce` exits 1 when the head fails the gate.
Numbers from two different reports are never subtracted: the noise on one PC is about a second, as large as most single PRs' gains.

- **A new view or heavier content** (a shop, a sign wall, a crowd) can push a postcard over its `maxCalls`. Fix the content if you
  can; if the new total is the honest cost, raise that postcard's `maxCalls` in the same pull request.
- **Add a postcard** for new content by adding an entry to `checks/postcards.d/<your-branch>.json` (one file per branch, so
  pull requests never conflict on the same lines; `checks/postcards.json` holds the original set) (`id`, `label`, `time`, `tp` [x, y, z],
  `cam` [yaw, pitch, distance], `maxCalls`; optional `keys`, `face`, `press`, `settle`). Aim for a view that shows the new thing.
- **The usable check fails** when a pull request draws something that invites F and gives it no spot. Give it a spot (`gamblingSpots`,
  `shopSpots`), take the promise out of the art, or say it is scenery on purpose with `decor(kind, x, z, 'why')`. When you make fakes work,
  `bun run rebaseline-usable check-out/metrics.json` keeps the lower count. A new kit joins by calling `looksUsable` where it draws.
- A run for a pull request is cancelled when the branch is pushed again. Failures that mention a budget are real, not flakes:
  the draw-call counts don't depend on the machine.

Run it locally (uses your installed Chrome):

```sh
bun run build && bun run build:check
bun run check                          # software WebGL, like GitHub
bun run check -- --gpu                 # this machine's GPU: much faster, numbers differ slightly
bun run check -- --gpu --only=lou-night,lou-gallop-night   # just those views
bun run check -- --list                # the view ids a run would take
```

Other options: `--mode=golden`, `--shard=i/n`, `--out=dir` (write there instead of `check-out/`). Several runs at once share one GPU, so use
`--only` on a busy machine.

## URL options and dev hooks

These work on the live site too, for testing (nothing is saved):

- `?quality=low|medium|high|ultra|auto`: pick the graphics level for this page load. `?autoq`: let Auto adjust even under automation.
- `?stats=0` sends no stats; `?stats=1` forces them on a dev server.
- The light pool (`src/streaming/lightPool.ts`) is **on by default**: the point lights are not scene lights, and 20 real lights are lent to the ones the camera sees, so the shaders are written for 20 lights instead of 49 and a district can add lights without every shader being rewritten. `?lightpool=N` (2 to 64) asks for N lights; `?lightpool=0` turns it off (every point light a scene light, as before the pool). `scripts/probes/lightpool-compare.mjs` measures what it changes in the picture.
- On a desktop the point-light loop of the shaders is a loop (`src/pointLightLoop.ts`): three.js writes it out once per light, which with the pool's 21 lights made the Strip's biggest shaders about 117,000 characters each and the GPU compile the longest wait of a load. Phones and tablets (`deviceClass()`, `src/loading.ts`) keep three.js's own text, unchanged. `?unrolled=1` keeps the stock text on a desktop too (to compare the two), `?rolled=1` turns the loop on for a touch device (to try it there); `checks/unit/pointlightloop.test.mjs` pins the patched text and the gate.
- `?district=test`: registers four small test districts about 9 miles north-east of the Welcome sign (`src/streaming/testDistrict.ts`) so the streaming loader (`src/streaming/loader.ts`) has something to load: walk or `__game.tp` there and they appear, walk away and they are freed. Nothing else is registered yet, so without the flag the loader does nothing. `node scripts/streaming-probe.mjs` (after `bun run build:check`; add `--no-lightpool` to run with the pool off) loads and unloads them 20 times and checks nothing leaks.
- `?district=heavy`: four test districts that cost what real ones do (eight 1,024-pixel canvases and about 150,000 vertices each, about 80 build steps each) at 16 km east, 14 km north of the Welcome sign. `node scripts/streaming-probe.mjs --gpu --frames` (run it on a real GPU) loads them with the loader's 4 ms budget and measures every whole frame: no frame over 100 ms and a 99th percentile under 50 ms; it also loads them with no limit, to show the gate can fail. `--cam-strip` keeps the camera on the Strip instead of at the field. The streaming code needs the light pool (`--no-lightpool` shows why): with it off, the first light a district adds rebuilds every shader of the Strip (23 seconds on one frame, measured).
- `?tilepack=<folder>` (or `?tilepack=synth`): builds **generated tiles** around the player from a tile pack (`src/streaming/packFlag.ts`; format in `pack.ts`, tiles in `tileSource.ts`, `tileBuild.ts`, `tileLayer.ts`). A pack is a folder of two files, `index.bin` (the tile rows, 20 bytes each) and `tiles.bin` (every tile's blob end to end); the game reads the index once and then one **range request** per tile. The folder may be this page's own origin, `https://catsmoke-tiles.lou.zone` or this computer (`localhost`, for a pack being tried out), nothing else. `synth` is the synthetic pack (`scripts/make-synth-pack.mjs`: 784 made-up tiles, 2.2 MB, centred on the cat's spawn, in the bucket as `tiles/synth-1/`, never changed). `&tilecls=low|mid|high` holds the tile layer to one class with no governor, for comparable phone runs. Without the flag nothing here is downloaded or run. `node scripts/tilepack-check.mjs` (after the check build) plays the game with a local range server and checks the whole path. While tile data is set, a reset, a bust and a new run ask `streaming.ensureLoaded` for where the cat lands (`jumps.ts`): the tiles there are first in line.
- `?district=<name>`: the hero district file `src/districts/<name>.district.ts` (a lazy chunk; `heroLoader.ts`, `heroChunks.ts`): it exports `register(registry)`, which adds its districts. A name is matched in any case, or by a prefix that names one file. There are none yet.
- The **true-size map** (`src/realMap/`) is the game's own. `?map=old` opens the squeezed first map, and so does a phone or tablet with no `map` in the address; `?map=real` asks for the true-size one there too. Each map has its own save, and an old game moves into the new map once (`moveIn()` in `src/state.ts`). `scripts/check.mjs` takes its postcards on `?map=old`. On the true-size map the old one is not built; every district file in `src/districts/` is registered and loads from 3 miles out; Lou starts at the Welcome sign with a car beside him, and the old map's edges are gone. `&at=mandalay`, `luxor`, `excalibur`, `tropicana`, `nyny`, `mgm`, `parkmgm`, `cosmopolitan`, `paris`, `bellagio`, `caesars`, `flamingo`, `linq`, `harrahs`, `guitar`, `sphere`, `venetian`, `treasureisland`, `wynn`, `fashionshow`, `encore`, `resortsworld`, `townsquare` or `sign` starts him there, facing it. The radar and the phone's Map draw it from `public/realmap.json` (made by `node scripts/real-map-draw.mjs` from the OpenStreetMap files; run it again when `data/osm` or the built ground grows). Three draw passes reach 7.5 miles under a much thinner haze (`farView.ts`). Beyond 300 m each district's small solid meshes are drawn as a few batches, their textures as array layers (`src/streaming/farBatch.ts`), so the far pass is a few hundred calls and not 1,800; districts need nothing for it, and reusing one material or canvas for one look still helps. Every district's equal vertices are made one before it is uploaded (`src/streaming/weld.ts`): the same picture from about a quarter fewer vertices, with nothing for a district to do. On a desktop, `?map=real` also draws a district more than 700 m (0.4 mile) from the cat without its parts under 1.5 m² (`farLite.ts`): they sit at the end of each geometry and leave the GPU until the cat is near. Lamps, signs, glass and anything that glows keep every part. The loader's cap counts the smaller size; the vertices are all still in memory. No missions, rides or old-map traffic. It keeps its own save (`smoking-cat-sim.save.real-preview`). Without the flag the game is the one it was.
- `?farring=ghost`: the **far ring** (`src/streaming/farRing.ts` picks the cells, `src/farRing.ts` draws them; streaming PR 10): a skyline from 1.5 to 25 miles out, in 2, 4 and 8 mile cells (at most 100 cells, one draw call each when the camera sees it: 29 to 36 extra calls in the probe's views), drawn first by a camera of its own (near plane 300 m, far plane 45 km) with the depth buffer cleared before the street pass, because one depth buffer cannot hold 0.25 m and 25 miles. The sky dome and the mountains are drawn in that first pass too. Until the real far cells are baked the buildings are a seeded stand-in (`ghostBuildings`: the same cell is the same bytes). **Without the flag nothing of it loads or runs** (the check measures eight views the same, to the draw call and the triangle). `node scripts/far-probe.mjs` (needs the check build; `--off` for the game without the ring) takes day and night shots from the spawn and from far out and prints the frame's draw calls, triangles and GPU-synced draw time.
- `?loader=core` (loader step 3b; `src/streaming/coreSet.ts`, `coreFirst.ts`, `loaderFlag.ts`): "Ready" waits for the core, the streamed districts whose footprint comes within 300 m of where Lou starts (the saved position, or the spawn of a new game), built by themselves before the opening view's shaders compile (a district brings real lights, and a program is keyed by how many lights the scene has: compiled first, every lit program of the view links twice). `loader.ensureIds(ids)` asks for districts by id. The core is empty at today's start (no streamed district is within 300 m of the compressed spawn), so the flag changes nothing there; `?coreat=x,z` (check and dev builds) computes it around another point, e.g. `?district=s1&loader=core&coreat=-8,3644` (the Welcome sign, `REAL_MAP_SPAWN`) builds `s1-boulevard-2` before Ready. Interior rule (pure, not wired until interiors have door records): core only within 36 m of the door, otherwise a deadline in plan order (`interiorPlan`, `missedDeadlines`). With `?farring=ghost` too, the skyline is part of Ready: the ring is chosen around the start (`FarRing.prime`) and its cells are built before the first frame (`pending`, `buildSome`; `skyline-built`). Marks `lou-ready`, `core-built`, `skyline-built`, `programs-compiled` for `scripts/ready-gate.mjs`. `node scripts/core-first-run.mjs` loads four configurations cold and prints the marks and what was built; `node scripts/long-tasks-run.mjs` is check d (long tasks after Ready and the first [G] at a car 0.25 mile away). Not set = the load is the one it was.
- The meta layer (`src/streaming/meta.ts`, `rows.ts`, `coarse.ts`, `metaStore.ts`) is what the map and the zone name read for places that are not built: a district's zones, map shapes, stops and markers (`DistrictMeta`) are **always on** for every hero district, and a generated tile's fine meta is **range-loaded** for the tiles within a mile and a half of the player (nearest first, four at a time, the least recently used 400 kept), recomputed only when the player enters another tile. The tile rows (20 bytes a tile, 195 KB for 10,000 tiles) and the coarse index (cells of 4, 16 and 64 tiles) are always on. `streaming.ensureLoaded(x, z)` is for a jump: it answers when the tiles around a place are in. No URL flag: with no district registered it does nothing. `?district=test` gives its four tiles meta, so walking toward them names the zone before the tile is built. `node --expose-gc scripts/meta-bench.mjs` prints what 10,000 tiles cost (bytes, heap, milliseconds a question, microseconds a frame).
- The phone map reads a pre-baked **tile pyramid** (`src/streaming/mapPyramid.ts`, `streaming.mapLayer`) for everything beyond the Strip: each tile of the grid has its map shapes baked in advance, coarser levels keep only what a zoom can show (level 1 buildings from 300 m², level 2 buildings from 4,000 m² and roads from 8 m wide, level 3 only the big ones), a zoom reads the smallest level whose tile is at least 96 px wide, and a view asks only for its own tiles (nearest first, four at a time, 300 kept). Hero districts' map shapes are always on. The map is the same map it was while nothing is registered: an idle layer draws exactly what no layer draws, and the map only pans and zooms out past the Strip when the layer has something to show. `?district=test` puts its four tiles on the phone map; the probe's 24 x 24 field (`streaming.registerMetaField()`) exercises the pyramid itself.
- Walkways and lanes (`src/streaming/paths.ts`, `agents.ts`; streaming PR 6a) are district meta too: the centreline, width, height and busy-ness of every sidewalk, crossing, bridge and traffic lane, checked like the rest of meta, and `walkerAt` / `carAt` say where a person or a car on one is as a pure function of (district, path, index, time, seed): no `Math.random`, no stepping, so two clients agree. The compressed Strip's crowd and traffic keep their own code; the real-scale districts use these. (Streaming PR 6b) `src/world/roadgen/paths.ts` works the walkways (the sidewalk bands) and lanes (every lane of every carriageway, forward ones on the right, a centre turn lane left out) out of the same ways and cross-sections the road generator draws, and `src/world/districtLife.ts` draws the people (the crowd's three instanced bodies and soft shadows) and cars (the Strip's instanced car kit, behind a `CarKit` hook) on them in `?district=s1` and `?district=s2` only: `?life=off` draws none, `?life=stress` fills every slot and draws out to the district's edge, and `node scripts/rebuild-lab.mjs --flag=s1 --views=checks/rebuild-lab/s1-life.json --life=<on|off|stress>` prints the draw calls and triangles each district's life takes.
- What a phone can hold (`src/streaming/budget.ts`, not used until the tile loader asks): the cost of a generated tile from its building and road counts (0.75 KB of GPU memory a building, 0.125 KB a road, 9 wire bytes a shape: the probes/tile dense tile is 315 KB, a light one 50 KB), three device classes (low, mid, high) chosen from cores and memory as a first guess, and a frame-time governor that is quick to step down and slow to step up: it ignores the first 10 seconds (loading, shader compiles), steps the class down when the median frame is over 20 ms for 3 seconds or over 33 ms for 1 second, and never brings back a class it left; it steps up only after 30 seconds of median frames under 13 ms (a display faster than 60 Hz with room to spare), 2 minutes after the last step, and never above the class the phone started in (so a phone that heats up and slows down is stepped down and left there). The numbers come from Jarret's oldest phone: the tile probe's "frame that adds a dense tile" (14.1 ms against a limit of 8) is the whole frame with about 60 dense tiles already drawn, not the cost of one more; every resident dense tile costs about 0.078 ms of every frame there, so what a phone can hold is a count of resident tiles, not a rate of arrival.

`bun run dev` and the check build also expose `window.__game` (`tp(x, y, z)`, `cam(yaw, pitch, dist)`, `advance(seconds)`,
`snap()`, `bench(n)`, `driveAt(...)`, the renderer, scene and world) and `window.__tiers` (the graphics levels, editable live). They
are never in the live build. `scripts/check.mjs` and the postcards are the best examples of using them.

## Notes

This is a free fan project. It isn't affiliated with or endorsed by any casino, resort or brand
shown in it. Their names, signs and logos belong to their owners. The Sphere's show is an original
storm scene made for this game.

Street layouts, building footprints and names in some districts (the Sphere district round Sands Ave,
Koval Ln and Manhattan St, and T-Mobile Arena / The Park / I-15 / Dean Martin Dr) follow OpenStreetMap. Map data © OpenStreetMap contributors (ODbL).

Credits and licences for everything the game uses (three.js, the Draco decoder, OpenStreetMap) are in `public/credits.html` and
`public/licenses.txt` (live at `/credits` and `/licenses.txt`, linked from the title screen). What the game stores and sends is
in `public/privacy.html` (`/privacy`) and the Stats section above.

Copyright © 2026 Jarret Coon. All rights reserved.
