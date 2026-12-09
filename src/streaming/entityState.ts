// Sparse state of the things in districts (streaming PR 2; plan section 2 "state is sparse deltas", section 0.2).
//
// A district is rebuilt from its data every time it loads, so anything a player changed (a door left open, a machine that paid out, a
// cigarette picked up, a seat taken) cannot live in the meshes: it is kept here as a small delta, keyed by (district id, entity id), and
// applied again after the next build. An entity id is a name that does not change between builds: the OSM way id, the tenant's slug, a
// street address, the index in a seeded list. NEVER the order the build happened to create things in (adding one building would renumber
// every one after it and the deltas would land on the wrong things). `entityId(kind, key)` writes the usual form: `way:123456`.
//
// The store is plain data: it can be written out (`snapshot`) and read back (`restore`) in a fixed order, so a save and a server tick
// agree. It does not know what a delta means; the district's own build code does.
//
// Rules for everything under src/streaming/*: plain data and pure functions, no Math.random, no clock, no import, erasable TypeScript only.

/** The id of a thing inside a district: `kind:key`, for example `way:123456` or `tenant:the-cosmopolitan`. */
export function entityId(kind: string, key: string | number): string {
  const k = String(key);
  if (!/^[a-z][a-z0-9-]*$/.test(kind)) throw new Error(`entityState: an entity kind is lower-case words (${JSON.stringify(kind)})`);
  if (k === '' || /[\s\u0000-\u001f]/.test(k)) throw new Error(`entityState: an entity key is a name without spaces (${JSON.stringify(k)})`);
  return `${kind}:${k}`;
}

const sane = (what: string, s: string): string => {
  if (typeof s !== 'string' || s === '' || /[\s\u0000-\u001f]/.test(s)) throw new Error(`entityState: a ${what} is a name without spaces (${JSON.stringify(s)})`);
  return s;
};

/** What `snapshot` writes: district id to entity id to value, with every key in sorted order. */
export type EntitySnapshot<T> = { [districtId: string]: { [id: string]: T } };

export interface EntityStateStore<T> {
  get(districtId: string, id: string): T | undefined;
  set(districtId: string, id: string, value: T): void;
  delete(districtId: string, id: string): boolean;
  /** Every delta of one district, in entity-id order (what a build applies after it has made the district). */
  forDistrict(districtId: string): Array<[string, T]>;
  /** Forgets a district's deltas (its tile was regenerated from new data and the ids no longer mean the same things). */
  clearDistrict(districtId: string): number;
  readonly size: number;
  /** The whole store in a fixed order (JSON-safe when T is). */
  snapshot(): EntitySnapshot<T>;
  /** Replaces everything with a snapshot. */
  restore(snap: EntitySnapshot<T>): void;
}

const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

export function createEntityState<T>(): EntityStateStore<T> {
  const byDistrict = new Map<string, Map<string, T>>();
  let size = 0;
  return {
    get: (d, id) => byDistrict.get(d)?.get(id),
    set(d, id, value) {
      sane('district id', d);
      sane('entity id', id);
      let m = byDistrict.get(d);
      if (!m) byDistrict.set(d, (m = new Map()));
      if (!m.has(id)) size++;
      m.set(id, value);
    },
    delete(d, id) {
      const m = byDistrict.get(d);
      if (!m || !m.delete(id)) return false;
      size--;
      if (m.size === 0) byDistrict.delete(d);
      return true;
    },
    forDistrict(d) {
      const m = byDistrict.get(d);
      return m ? [...m].sort((a, b) => cmp(a[0], b[0])) : [];
    },
    clearDistrict(d) {
      const m = byDistrict.get(d);
      if (!m) return 0;
      byDistrict.delete(d);
      size -= m.size;
      return m.size;
    },
    get size() {
      return size;
    },
    snapshot() {
      const out: EntitySnapshot<T> = {};
      for (const d of [...byDistrict.keys()].sort(cmp)) {
        const inner: { [id: string]: T } = {};
        for (const [id, v] of [...(byDistrict.get(d) as Map<string, T>)].sort((a, b) => cmp(a[0], b[0]))) inner[id] = v;
        out[d] = inner;
      }
      return out;
    },
    restore(snap) {
      byDistrict.clear();
      size = 0;
      for (const d of Object.keys(snap)) for (const id of Object.keys(snap[d])) this.set(d, id, snap[d][id]);
    },
  };
}
