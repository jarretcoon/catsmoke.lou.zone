// Builds the PR comment for the game check: problems, then each postcard side by side with main's.
// Usage: node scripts/pr-comment.mjs <metrics.json> <main-metrics.json|-> <pr image base URL> <main image base URL|-> <run URL>
//
// GitHub refuses a comment over 65,536 characters ("GraphQL: Body is too long"), and every view is one table row of about 400
// characters, so with several hundred views the whole table no longer fits (it failed on #225 and #226). The comment is therefore
// capped at COMMENT_LIMIT characters: the summary and the problems first, then as many view rows as fit (the views over budget
// first, then the ones that changed since main, then the rest, always shown in postcard order), then one line "N more views in
// the run: <run URL>" (the run has every picture). The tests are checks/unit/pr-comment.test.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { callsAllowed } from './check-report.mjs';

export const COMMENT_LIMIT = 60000;
/** Of that, at most this much goes to the problems list (a huge failure text must not push the table out). */
const PROBLEMS_BUDGET = 12000;
const PROBLEM_MAX = 2000;

const fmt = (n, d = 0) => (n == null ? '—' : n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }));
const delta = (a, b, d = 0) => (a == null ? fmt(b, d) : `${fmt(a, d)} → ${fmt(b, d)}`);
const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function buildComment({ m, base = null, prImg, mainImg, runUrl, limit = COMMENT_LIMIT }) {
  const out = ['<!-- catsmoke-check -->'];
  out.push(`## 🐈 Game check: ${m.ok ? '✅ passed' : `❌ ${m.failures.length} problem${m.failures.length === 1 ? '' : 's'}`}`);
  out.push('');
  out.push(
    `Loaded to Ready in ${m.loadSeconds == null ? '—' : `${fmt(m.loadSeconds, 1)} s`} on GitHub's software renderer (a real phone or PC is much faster). ` +
      (m.firstLoadKB != null
        ? `Download before Ready (desktop) ${fmt(m.firstLoadKB / 1000, 2)} MB, ${fmt(m.firstLoadWireKB / 1000, 2)} MB compressed${base?.firstLoadKB != null ? ` (main: ${fmt(base.firstLoadKB / 1000, 2)} MB)` : ''}; whole site `
        : 'Download ') +
      `${fmt(m.totalKB / 1000, 2)} MB${base ? ` (main: ${fmt(base.totalKB / 1000, 2)} MB)` : ''}. [Full run](${runUrl})`
  );
  if (m.shards?.length) {
    out.push('');
    out.push(`Shards: ${m.shards.map((s) => `${s.shard} ${s.wallSeconds == null ? s.result : `${fmt(s.wallSeconds / 60, 1)} min${s.result === 'passed' ? '' : ` (${s.result})`}`}`).join(' · ')}`);
  }
  out.push('');
  const problems = [...m.failures.map((f) => `- ❌ ${f}`), ...m.warnings.map((w) => `- ⚠️ ${w}`)];
  let used = 0;
  let shownProblems = 0;
  for (const p of problems) {
    const line = clip(p, PROBLEM_MAX);
    if (used + line.length + 1 > PROBLEMS_BUDGET) break;
    out.push(line);
    used += line.length + 1;
    shownProblems++;
  }
  if (shownProblems < problems.length) out.push(`- … ${problems.length - shownProblems} more problems in the run: ${runUrl}`);
  if (problems.length) out.push('');

  const baseViews = new Map((base?.views ?? []).map((v) => [v.id, v]));
  const showMain = base && mainImg && mainImg !== '-';
  out.push(showMain ? '| View | main | this PR |' : '| View | this PR |');
  out.push(showMain ? '|:--|:--:|:--:|' : '|:--|:--:|');
  const img = (b, id) => `<img src="${b}/${id}.jpg" width="320">`;
  const rows = m.views.map((v) => {
    const b = baseViews.get(v.id);
    const over = v.maxCalls && v.calls > callsAllowed(v.maxCalls) ? ' ❌' : '';
    const cell = [
      `**${v.label}**`,
      `draw calls ${delta(b?.calls, v.calls)}${over} (budget ${fmt(v.maxCalls)})`,
      `brightness ${delta(b?.mean, v.mean)}`,
      `blown out ${delta(b?.blownPct, v.blownPct, 1)}%`,
    ].join('<br>');
    const text = showMain ? `| ${cell} | ${b ? img(mainImg, v.id) : '—'} | ${img(prImg, v.id)} |` : `| ${cell} | ${img(prImg, v.id)} |`;
    const changed = b ? b.calls !== v.calls || Math.abs((v.mean ?? 0) - (b.mean ?? 0)) >= 2 || Math.abs((v.blownPct ?? 0) - (b.blownPct ?? 0)) >= 0.5 : false;
    return { text, rank: over ? 0 : changed ? 1 : 2 };
  });

  const note = '<sub>Brightness is the average of the picture, 0–255. Blown out = share of the picture at pure white. Draw calls are the same on any machine, so a big jump means a heavier frame on phones too. Views and budgets: <code>checks/postcards.json</code> and <code>checks/postcards.d/</code>.</sub>';
  const more = (n) => `${n} more views in the run: ${runUrl}`;
  // What the comment needs besides the rows: the notes, and the "more" line should some rows be left out.
  const reserve = note.length + more(rows.length).length + 8;
  const room = limit - (out.join('\n').length + 1) - reserve;
  const total = rows.reduce((n, r) => n + r.text.length + 1, 0);
  let keep = rows.map(() => true);
  if (total > room) {
    keep = rows.map(() => false);
    let left = room;
    // The views that need a look first (over budget, then changed since main), then the rest, until the room is used.
    for (const i of rows.map((_, k) => k).sort((a, b) => rows[a].rank - rows[b].rank || a - b)) {
      if (rows[i].text.length + 1 > left) break;
      keep[i] = true;
      left -= rows[i].text.length + 1;
    }
  }
  for (let i = 0; i < rows.length; i++) if (keep[i]) out.push(rows[i].text);
  const omitted = keep.filter((k) => !k).length;
  out.push('');
  if (omitted) {
    out.push(more(omitted));
    out.push('');
  }
  out.push(note);
  const text = out.join('\n') + '\n';
  // Cannot happen with the caps above; a last line of defence so the post never fails on length.
  return text.length > limit ? `${text.slice(0, limit - 2)}…\n` : text;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const [metricsPath, basePath, prImg, mainImg, runUrl] = process.argv.slice(2);
  const m = JSON.parse(fs.readFileSync(metricsPath, 'utf8'));
  const base = basePath && basePath !== '-' && fs.existsSync(basePath) ? JSON.parse(fs.readFileSync(basePath, 'utf8')) : null;
  process.stdout.write(buildComment({ m, base, prImg, mainImg, runUrl }));
}
