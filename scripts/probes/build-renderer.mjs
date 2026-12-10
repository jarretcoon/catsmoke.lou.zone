// Builds the third device-probe page, public/probes/renderer.html (the game's renderer start-up without its world; three.js bundled in).
//   bun scripts/probes/build-renderer.mjs
// Kept apart from build.mjs so rebuilding this page does not touch depth.html and tile.html. The page stores one small log in the phone's localStorage and sends nothing.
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

const js = await bundle('renderer-probe.js');
fs.writeFileSync(
  path.join(outDir, 'renderer.html'),
  wrap(
    "Smoking Cat probe 3: the game's renderer start-up",
    'Pick a level, tap "Run all in game order" (about 10 seconds). Every step is saved on this phone before it runs: if the page is killed, open it again and the top box says which step it died in. Nothing is sent anywhere.',
    '',
    js,
  ),
);
console.log('renderer.html', fs.statSync(path.join(outDir, 'renderer.html')).size);
