// Shared by scripts/check.mjs (one run, or one shard of it) and scripts/merge-check.mjs (the shards joined):
// which views a shard takes, and the job summary.

const fmt = (n, d = 0) => (n == null ? '—' : n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }));

/** A view's draw calls are the same on every run (the check freezes the sim and resets it before each view: scripts/check.mjs), so a budget is what the view measured and a pull request may add 3% before the check fails. `bun run rebaseline` puts the budgets at a fresh run's numbers. */
export const callsAllowed = (maxCalls) => Math.ceil(maxCalls * 1.03);

/** "2/4" → { i: 2, n: 4 } (1-based); nothing → null (the whole check). */
export function parseShard(s) {
  if (s == null) return null;
  const m = /^(\d+)\/(\d+)$/.exec(s);
  const i = m ? +m[1] : NaN;
  const n = m ? +m[2] : NaN;
  if (!(n >= 1 && i >= 1 && i <= n)) throw new Error(`--shard=${s}: expected i/n with 1 <= i <= n, e.g. --shard=2/4`);
  return { i, n };
}

/**
 * The views shard i of n takes. Every view lands in exactly one shard, and a shard takes its views in postcards.json order.
 *
 * With `seconds` (view id to the seconds it takes on a CI machine, checks/view-seconds.json) the views are dealt so the
 * machines finish together: slowest first, each to the machine with the least to do. `headStart` is what the first machine
 * does besides its views (the checks of the whole world), in the same seconds. A view with no time counts as a usual one.
 * Without `seconds` they are dealt round-robin (the lab views).
 */
export function shardViews(views, shard, seconds, headStart = 0) {
  if (!shard) return views;
  if (!seconds) return views.filter((_, k) => k % shard.n === shard.i - 1);
  const known = Object.values(seconds).sort((a, b) => a - b);
  const usual = known[known.length >> 1] ?? 1;
  const weight = views.map((v) => seconds[v.id] ?? usual);
  const load = Array.from({ length: shard.n }, (_, k) => (k === 0 ? headStart : 0));
  const mine = new Set();
  // Every machine works this out on its own, so it must come out the same on each: ties go by the list's order.
  for (const k of weight.map((_, k) => k).sort((a, b) => weight[b] - weight[a] || a - b)) {
    const to = load.indexOf(Math.min(...load));
    load[to] += weight[k];
    if (to === shard.i - 1) mine.add(k);
  }
  return views.filter((_, k) => mine.has(k));
}

/** The Markdown summary (job summary and console) for a metrics.json object. */
const USABLE_NAMES = {
  slot: 'slot cabinets',
  table: 'gaming tables',
  cage: 'cashier cages',
  atm: 'ATMs',
  sportsbook: 'sportsbook walls',
  bar: 'casino bars',
  desk: 'hotel and service desks',
  boxoffice: 'box offices',
  valet: 'valet stands',
  kiosk: 'kiosks',
  door: 'doors',
  escalator: 'escalators and lifts',
  vehicle: 'vehicles',
  stool: 'stools and chairs',
  led: 'LED pages',
};
const usableName = (kind) => USABLE_NAMES[kind] ?? kind;

/**
 * The usable check ("nothing is decoration that pretends to work", src/world/usable.ts): `usable` is what the game reported,
 * `baseline` is checks/usable.json. A kind may have fewer things that look usable and are not than the baseline, never more.
 */
export function usableProblems(usable, baseline) {
  const failures = [];
  const warnings = [];
  for (const [kind, k] of Object.entries(usable?.kinds ?? {})) {
    const base = baseline?.kinds?.[kind]?.dead ?? 0;
    const at = k.examples.slice(0, 3).map(([x, z]) => `(${x}, ${z})`).join(' ');
    if (k.dead > base) {
      failures.push(
        `Usable check: ${fmt(k.dead)} ${usableName(kind)} look usable and do not work (checks/usable.json allows ${fmt(base)}). Give each an F spot, take the promise out of the art, or tag it decor() with a reason. First ones at ${at}`
      );
    } else if (k.dead < base) {
      warnings.push(`Usable check: ${usableName(kind)} that look usable and do not work are down to ${fmt(k.dead)} from ${fmt(base)}: run 'bun run rebaseline-usable check-out/metrics.json' to keep the gain`);
    }
  }
  return { failures, warnings };
}

function textureLine(t) {
  const redraw = `${fmt(t.verified)} canvas pictures redraw as drawn${t.minorDiffs ? ` (${fmt(t.minorDiffs)} with a few anti-aliasing pixels apart)` : ''}`;
  const loss = t.differing == null ? '' : `; after a lost graphics context ${fmt(t.restored)} of ${fmt(t.held)} held-back pictures (${fmt(t.heldMB, 0)} MB) were drawn again in slices of at most ${fmt(t.worstSliceMs, 0)} ms and the same view differs in ${fmt(t.differing)} of ${fmt(t.of)} pixels`;
  return `**Textures: ${redraw}${loss}.**`;
}

function usableLines(u) {
  if (!u) return [];
  const kinds = Object.entries(u.kinds);
  const all = u.works + u.dead;
  return [
    `**Usable: ${fmt(u.works)} of ${fmt(all)} things that look usable work${all ? ` (${fmt((100 * u.works) / all, 0)}%)` : ''}; ${fmt(u.dead)} look usable and do not${u.decor ? `, ${fmt(u.decor)} are scenery on purpose` : ''}.**`,
    '',
    '| Kind | Drawn | Work | Do not | Scenery |',
    '|---|---:|---:|---:|---:|',
    ...kinds.map(([kind, k]) => `| ${usableName(kind)} | ${fmt(k.total)} | ${fmt(k.works)} | ${fmt(k.dead)} | ${fmt(k.decor)} |`),
    '',
  ];
}

export function summaryLines(m) {
  const failures = m.failures ?? [];
  const warnings = m.warnings ?? [];
  const chunk = m.chunks?.[0];
  const lines = [
    `## Game check${m.shard ? ` (shard ${m.shard})` : ''}: ${m.ok ? 'passed' : `${failures.length} problem${failures.length === 1 ? '' : 's'}`}`,
    '',
    `Loaded to Ready in ${m.loadSeconds == null ? '—' : `${fmt(m.loadSeconds, 1)} s`} (${m.renderer} WebGL).` +
      (m.totalKB != null
        ? ` Download before Ready (desktop): ${fmt(m.firstLoadKB / 1000, 2)} MB, ${fmt(m.firstLoadWireKB / 1000, 2)} MB compressed; whole site: ${fmt(m.totalKB / 1000, 2)} MB; biggest JS chunk ${chunk ? `${chunk.name} ${fmt(chunk.kb)} KB` : '—'}.`
        : ' (Sizes are in shard 1.)'),
    '',
  ];
  if (m.walk) lines.splice(lines.length - 1, 0, `Walkability: ${fmt(m.walk.spots)} standing spots checked at the Sphere (${m.walk.grid} m grid), ${m.walk.pockets ? `${m.walk.pockets} pocket${m.walk.pockets === 1 ? '' : 's'} with no way out` : 'every one has a way back to the street'}.`, '');
  if (m.shards?.length) {
    lines.push('| Shard | Result | Views | Load | Whole run |', '|---|---|---:|---:|---:|');
    for (const s of m.shards) lines.push(`| ${s.shard} | ${s.result} | ${s.views ?? '—'} | ${s.loadSeconds == null ? '—' : `${fmt(s.loadSeconds, 0)} s`} | ${s.wallSeconds == null ? '—' : `${fmt(s.wallSeconds / 60, 1)} min`} |`);
    lines.push('');
  }
  lines.push(
    ...failures.map((f) => `- ❌ ${f}`),
    ...warnings.map((w) => `- ⚠️ ${w}`),
    '',
    ...(m.textures ? [textureLine(m.textures), ''] : []),
    ...usableLines(m.usable),
    '| View | Draw calls | Triangles | Brightness | Blown out | Black |',
    '|---|---:|---:|---:|---:|---:|',
    ...m.views.map((v) => `| ${v.label} | ${fmt(v.calls)} / ${fmt(v.maxCalls)} | ${fmt(v.tris)} | ${fmt(v.mean, 0)} | ${fmt(v.blownPct, 1)}% | ${fmt(v.darkPct, 1)}% |`)
  );
  return lines;
}
