# data/osm: OpenStreetMap data, licence and how it is made

Everything under `data/osm/` is derived from OpenStreetMap and is used under the Open Database Licence (ODbL) 1.0.

> © OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright

- `manifest.json` lists every raw capture the chunks were built from: file, sha256, size, bounding box, the pinned request (name and sha256 of its text in `scripts/osm/queries/`), capture date, endpoint and the OSM base timestamp where the endpoint reports one. The raw files themselves are not committed (they are large); they are kept in an archive (interim: the notes folder, later the private R2 bucket `smoking-cat`, keys `osm-raw/<date>/...`, copied there by `node scripts/osm-upload.mjs`) under the same names, and `node scripts/osm-frame.mjs verify --cache <dir>` checks each one against the manifest.
- `chunks/<area>/` holds the generated chunks (the Derived Database): one JSON file per 1 mile cell plus an `index.json`. The first two keys of every chunk are `_license` and `_source` (the manifest and the sha256 of each raw file the chunk came from). `node scripts/osm-frame.mjs check` rebuilds them from the archive and fails on any difference.
- `south-roads.json` is the south corridor road study's table (203 roads, 32 interchanges), trimmed; it is the study's own text, with OSM as one of its sources.

The game shows the credit "© OpenStreetMap contributors" in its credits (credits.html). Do not remove it.

Re-running the capture is a manual step (`scripts/osm-fetch.mjs`, one request every 1.5 seconds against the OSM API, never from CI). OSM data changes daily: a new capture goes in a new dated folder and a new manifest entry; an old capture is never overwritten.
