// The Sphere likeness rig: for every view in checks/sphere-likeness.json, the real photo and the game's shot side by side (same camera:
// position, aim and field of view), plus the view's checklist as a sheet to tick. The lead scores; this only makes the pairs.
//
//   bun run build:check && node tools/sphere-likeness.mjs [--views=checks/sphere-likeness.json] [--out=likeness-out] [--only=id] [--gpu] [--time=day|night]
//
// A view: { id, photo (a URL or a local path; reference only, never copied into the repo), time, at, look, fov (feet from the dome's centre,
// vertical degrees: see scripts/sphere-lab.mjs), size: [w, h] (the shot's size, the photo's aspect), checklist: [..items] }.
// The photo's own camera is rarely known: `at` and `look` are fitted by eye (compare the dome's width, the horizon and the base in both halves)
// and written back into the views file; a better fit is a one-line change.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { openLab } from '../scripts/sphere-lab.mjs';

const args = process.argv.slice(2);
const arg = (n) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const out = path.resolve(arg('out') ?? 'likeness-out');
const only = arg('only')?.split(',');
const timeOverride = arg('time');
const views = JSON.parse(fs.readFileSync(path.resolve(arg('views') ?? 'checks/sphere-likeness.json'), 'utf8')).views.filter((v) => !only || only.includes(v.id));
fs.mkdirSync(out, { recursive: true });

const src = (p) => (/^https?:|^data:/.test(p) ? p : pathToFileURL(path.resolve(p)).href);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const lab = await openLab({ gpu: args.includes('--gpu'), width: 1280, height: 720 });
const sheet = await lab.browser.newPage();
try {
  for (const v of views) {
    const [w, h] = v.size ?? [1280, 853];
    await lab.page.setViewportSize({ width: w, height: h });
    // the game resizes its canvas and camera on the next frames: let that happen before the shot (else the picture is stretched)
    await lab.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
    const shot = await lab.view({ ...v, time: timeOverride ?? v.time });
    const game = `data:image/jpeg;base64,${shot.jpg.toString('base64')}`;
    const html = `<body style="margin:0;background:#111;color:#ddd;font:14px sans-serif"><div style="display:flex;gap:6px;padding:6px">
      <div><div style="padding:2px 4px">REAL: ${esc(v.id)}</div><img src="${esc(src(v.photo))}" style="width:${Math.round(w / 2)}px;height:${Math.round(h / 2)}px;object-fit:contain;background:#000"></div>
      <div><div style="padding:2px 4px">GAME: ${shot.calls} calls, ${(shot.tris / 1e6).toFixed(2)} M tris</div><img src="${game}" style="width:${Math.round(w / 2)}px;height:${Math.round(h / 2)}px;background:#000"></div></div></body>`;
    await sheet.setViewportSize({ width: w + 18, height: Math.ceil(h / 2 + 40) });
    await sheet.setContent(html, { waitUntil: 'load' });
    await sheet.screenshot({ path: path.join(out, `${v.id}.png`) });
    const md = [`# ${v.id}`, '', `Photo: ${v.photo}`, `Camera: at ${JSON.stringify(v.at)} ft, looking at ${JSON.stringify(v.look)}, fov ${v.fov}, ${timeOverride ?? v.time}`, '', 'Tick each item against the photo (a 5 needs every box):', '', ...(v.checklist ?? []).map((c) => `- [ ] ${c}`), ''].join('\n');
    fs.writeFileSync(path.join(out, `${v.id}.md`), md);
    console.log(`${v.id}: ${path.join(out, `${v.id}.png`)}`);
  }
} finally {
  const errs = [...new Set(lab.errors)];
  if (errs.length) console.error('console errors:', errs.slice(0, 5).join(' | '));
  await lab.close();
}
