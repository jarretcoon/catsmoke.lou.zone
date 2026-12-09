// Builds the two device-probe pages into public/probes/ (one self-contained file each, three.js bundled in, about 550 KB).
//   bun scripts/probes/build.mjs
// The pages store and send nothing (the memory ramp keeps one number in the phone's own localStorage). Sources: report.js, depth-probe.js, tile-probe.js.
import fs from 'node:fs';
import path from 'node:path';

const here = import.meta.dirname;
const outDir = path.join(here, '..', '..', 'public', 'probes');
fs.mkdirSync(outDir, { recursive: true });

const css =
  'body{margin:0;padding:12px;background:#111;color:#e8e8e8;font:14px/1.35 system-ui,sans-serif}h1{font-size:18px;margin:0 0 6px}p{margin:4px 0 8px;color:#aaa}' +
  'pre{white-space:pre-wrap;word-break:break-word;font:12px/1.4 ui-monospace,Menlo,Consolas,monospace;background:#000;border:1px solid #333;padding:10px;border-radius:6px}' +
  'button{font-size:18px;padding:12px 22px;border-radius:8px;border:0;background:#f4c542;color:#111}button:disabled{opacity:.45}canvas{width:100%;height:220px;display:block;background:#000;margin:8px 0}';

const wrap = (title, intro, body, js) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title><style>${css}</style></head><body><h1>${title}</h1><p>${intro}</p>${body}<pre id="out">Starting...</pre><script type="module">${js.replace(/<\/script/gi, '<\/script')}</script></body></html>`;

const bundle = async (file) => {
  const r = await Bun.build({ entrypoints: [path.join(here, file)], target: 'browser', minify: true });
  if (!r.success) throw new Error(r.logs.join('\n'));
  return r.outputs[0].text();
};

const depth = await bundle('depth-probe.js');
const tile = await bundle('tile-probe.js');
fs.writeFileSync(
  path.join(outDir, 'depth.html'),
  wrap(
    'Smoking Cat probe 1: depth at distance, and what the far ring costs',
    'Runs by itself (about 40 seconds, the phone may get warm; keep the screen on and the page in front). When it says DONE, tap "Copy result" and paste it into the chat: the first line says SEND THIS TO THE LEAD. Nothing is stored or sent anywhere.',
    '',
    depth,
  ),
);
fs.writeFileSync(
  path.join(outDir, 'tile.html'),
  wrap(
    'Smoking Cat probe 2: tile decode and draw',
    'Tap Run (about 40 seconds, the phone may get warm), wait for DONE, tap "Copy result" and paste it into the chat. Nothing is sent anywhere. The optional memory ramp keeps adding memory until the phone says no (the page may reload: that is the answer, it keeps one number on the phone to tell you how far it got).',
    '<canvas id="cv"></canvas><p><button id="go">Run</button> <button id="ramp" style="margin-left:10px;background:#9bb">Memory ramp (optional)</button></p>',
    tile,
  ),
);
console.log('depth.html', fs.statSync(path.join(outDir, 'depth.html')).size, 'tile.html', fs.statSync(path.join(outDir, 'tile.html')).size);
