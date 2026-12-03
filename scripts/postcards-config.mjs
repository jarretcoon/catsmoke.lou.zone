// Loads the check's views. checks/postcards.json holds the settings and the older views; every file in
// checks/postcards.d/*.json (a JSON array of views, or { "views": [...] }) adds more, in file-name order.
// A slice puts its new postcards in its own file there (checks/postcards.d/<branch>.json), so two pull
// requests never edit the same lines and merging one no longer conflicts the others.
import fs from 'node:fs';
import path from 'node:path';

export function loadPostcards(root) {
  const cfg = JSON.parse(fs.readFileSync(path.join(root, 'checks', 'postcards.json'), 'utf8'));
  const dir = path.join(root, 'checks', 'postcards.d');
  if (!fs.existsSync(dir)) return cfg;
  const seen = new Set(cfg.views.map((v) => v.id));
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
    const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const v of Array.isArray(j) ? j : j.views) {
      if (seen.has(v.id)) throw new Error(`checks/postcards.d/${f}: the view id "${v.id}" is already used`);
      seen.add(v.id);
      cfg.views.push(v);
    }
  }
  return cfg;
}
