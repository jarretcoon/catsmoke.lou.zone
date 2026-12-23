// The hero district loader (src/streaming/heroLoader.ts): finds a district file by name, imports it once, has it register its districts. What it proves:
// names come from the file paths; a name is found in any case or by a prefix that names one file; a file is imported and registered once however often it
// is asked for (and at once, while the first import is still running); a file that does not export register, throws, or is unknown fails by name; a
// failure is not remembered; with no files (today) nothing is found and the error says there are none.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as H from '../../src/streaming/heroLoader.ts';
import * as G from '../../src/streaming/registry.ts';

const P = (name) => `../districts/${name}.district.ts`;
const district = (id) => ({ id, bounds: { minX: 0, maxX: 10, minZ: 0, maxZ: 10 }, estimate: { vertices: 1 }, build: function* () {} });

function make(files) {
  const registry = G.createRegistry();
  const imports = [];
  const importers = {};
  for (const [name, mod] of Object.entries(files)) {
    importers[P(name)] = async () => {
      imports.push(name);
      await Promise.resolve();
      if (mod instanceof Error) throw mod;
      return typeof mod === 'function' ? mod(registry) : mod;
    };
  }
  return { registry, imports, loader: H.createHeroLoader(importers, registry) };
}
const addsOne = (id) => ({ register: (reg) => (reg.add(district(id)), [id]) });

test('heroName takes the name from the path and nothing else', () => {
  assert.equal(H.heroName('../districts/s1Boulevard.district.ts'), 's1Boulevard');
  assert.equal(H.heroName('/src/districts/a.b.district.ts'), 'a.b');
  assert.equal(H.heroName('C:\\game\\src\\districts\\strip.district.js'), 'strip');
  assert.equal(H.heroName('../districts/notes.ts'), null);
  assert.equal(H.heroName('../districts/x.district.json'), null);
});

test('names are sorted; find takes any case, or a prefix that names exactly one file', () => {
  const { loader } = make({ s1Boulevard: addsOne('s1'), airport: addsOne('a'), s2Wynn: addsOne('w') });
  assert.deepEqual(loader.names(), ['airport', 's1Boulevard', 's2Wynn']);
  assert.equal(loader.find('airport'), 'airport');
  assert.equal(loader.find('AIRPORT'), 'airport');
  assert.equal(loader.find('s1'), 's1Boulevard', 'a prefix of one');
  assert.equal(loader.find('S2'), 's2Wynn');
  assert.equal(loader.find('s'), null, 'a prefix of two is not a name');
  assert.equal(loader.find('zzz'), null);
  assert.equal(loader.find(''), null, 'nothing is not a prefix of everything');
});

test('a prefix starts the name: a piece from the middle is not a name, and nothing is not a name even when there is one file', () => {
  const { loader } = make({ s1Boulevard: addsOne('s1') });
  assert.equal(loader.find('s1B'), 's1Boulevard');
  assert.equal(loader.find('boulevard'), null);
  assert.equal(loader.find('oulevard'), null);
  assert.equal(loader.find(''), null);
});

test('an exact name wins over a prefix that is also another file', () => {
  const { loader } = make({ s1: addsOne('a'), s1Boulevard: addsOne('b') });
  assert.equal(loader.find('s1'), 's1');
  assert.equal(loader.find('s1b'), 's1Boulevard');
});

test('load imports the file, has it register, answers with its ids; once, however often it is asked for', async () => {
  const { registry, imports, loader } = make({ s1Boulevard: addsOne('s1-a') });
  const first = loader.load('s1');
  const second = loader.load('S1BOULEVARD');
  assert.equal(second, first, 'asked again while it is loading: the same promise');
  assert.deepEqual(await first, ['s1-a']);
  assert.deepEqual(await loader.load('s1Boulevard'), ['s1-a']);
  assert.deepEqual(imports, ['s1Boulevard'], 'imported once');
  assert.equal(registry.size, 1, 'registered once (a second add of the same id would have thrown)');
  assert.deepEqual(loader.loaded(), ['s1Boulevard']);
});

test('register may be async (it loads its data first) and the ids come back as one frozen list', async () => {
  const ids = ['x'];
  const { loader } = make({ a: { register: async () => ids } });
  const got = await loader.load('a');
  assert.deepEqual(got, ['x']);
  assert.throws(() => got.push('y'), TypeError, 'a caller cannot change what the others will be told');
  ids.push('z'); // the file's own list is not the answer either
  assert.deepEqual(await loader.load('a'), ['x']);
});

test('an unknown name fails by name and lists what there is; with no files it says there are none', async () => {
  const { loader } = make({ airport: addsOne('a'), strip: addsOne('s') });
  await assert.rejects(loader.load('nope'), /no district file is called "nope" \(airport, strip\)/);
  const none = make({}).loader;
  assert.deepEqual(none.names(), []);
  await assert.rejects(none.load('s1'), /there are none/);
  assert.deepEqual(none.loaded(), []);
});

test('a file with no register, a file whose register throws, and a file that cannot be imported fail by name, and are not remembered', async () => {
  let ok = false;
  const { imports, loader } = make({
    bare: { somethingElse: 1 },
    boom: { register: () => { if (!ok) throw new Error('data missing'); return ['b']; } },
    gone: new Error('chunk 404'),
  });
  await assert.rejects(loader.load('bare'), /bare\.district\.ts does not export register/);
  await assert.rejects(loader.load('gone'), /chunk 404/);
  await assert.rejects(loader.load('boom'), /data missing/);
  assert.deepEqual(loader.loaded(), []);
  ok = true;
  assert.deepEqual(await loader.load('boom'), ['b'], 'asking again tries again');
  assert.deepEqual(imports.filter((n) => n === 'boom'), ['boom', 'boom']);
  assert.deepEqual(loader.loaded(), ['boom']);
});

test('a path that is not a district file, or two files with one name, is refused when the loader is made', () => {
  const registry = G.createRegistry();
  assert.throws(() => H.createHeroLoader({ '../districts/notes.ts': async () => ({ register: () => [] }) }, registry), /not a district file/);
  assert.throws(
    () => H.createHeroLoader({ '../districts/a.district.ts': async () => ({ register: () => [] }), '../other/a.district.ts': async () => ({ register: () => [] }) }, registry),
    /two district files are named a/,
  );
});

test('the loader stays pure: no clock, no random, no browser, and its only imports are its siblings', async () => {
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../../src/streaming/heroLoader.ts', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(src, /Math\.random|Date\.now|performance\.|setTimeout|window|document|navigator|localStorage/);
  for (const m of src.matchAll(/from '([^']+)'/g)) assert.match(m[1], /^\.\/[A-Za-z]+\.ts$/);
});

test('fetchAll asks for every file at once and registers nothing; a file that fails is reported by load', async () => {
  const asked = [];
  const registered = [];
  const file = (name) => () => { asked.push(name); return Promise.resolve({ register: () => { registered.push(name); return [name]; } }); };
  const heroes = H.createHeroLoader({ '../districts/a.district.ts': file('a'), '../districts/b.district.ts': file('b'), '../districts/c.district.ts': () => Promise.reject(new Error('offline')) }, {});
  heroes.fetchAll();
  assert.deepEqual(asked, ['a', 'b']);
  await Promise.resolve();
  assert.deepEqual(registered, []);
  assert.deepEqual([...(await heroes.load('a')), ...(await heroes.load('b'))], ['a', 'b']);
  await assert.rejects(heroes.load('c'), /offline/);
});
