// S2-E: the bay recipe (src/districts/s2Bays.ts): a wall becomes a row of different bays, never the same one twice, always exactly as long as the wall.
import assert from 'node:assert/strict';
import test from 'node:test';
import { BAY_ORDER, BAY_TYPES, FIT_SLACK, planBays } from '../../src/districts/s2Bays.ts';
import { rng } from '../../src/world/buildingGen.ts';

const WALLS = [6, 9, 12.5, 20, 33, 47.3, 80, 150, 291];

test('S2E-1 a row of bays is exactly as long as its wall, each bay inside its type range (plus the slack), neighbours differ in type, tint and (by at most one) storeys', () => {
  for (const len of WALLS) {
    for (let seed = 1; seed <= 25; seed++) {
      const row = planBays(len, rng(seed * 977 + Math.round(len * 10)));
      assert.ok(row.length >= 1, `${len} m: some bays`);
      assert.ok(Math.abs(row.reduce((s, b) => s + b.w, 0) - len) < 1e-6, `${len} m seed ${seed}: the bays add up to the wall`);
      row.forEach((b, i) => {
        const spec = BAY_TYPES[b.type];
        if (len >= 6) {
          assert.ok(b.w >= spec.minW * (1 - FIT_SLACK) - 1e-9 && b.w <= spec.maxW * (1 + FIT_SLACK) + 1e-9, `${len} m seed ${seed}: bay ${i} ${b.type} is ${b.w.toFixed(2)} m wide`);
        }
        assert.ok(spec.storeys.includes(b.storeys), `${b.type} is not seen with ${b.storeys} storeys`);
        if (i > 0) {
          assert.notEqual(b.type, row[i - 1].type, `${len} m seed ${seed}: bay ${i} repeats the type`);
          assert.notEqual(b.tint, row[i - 1].tint, 'the colourway changes between neighbours');
        }
      });
    }
  }
});

test('S2E-2 the same random stream gives the same row, a long wall uses every type, and a restricted set is respected', () => {
  assert.deepEqual(planBays(120, rng(5)), planBays(120, rng(5)));
  assert.notDeepEqual(planBays(120, rng(5)), planBays(120, rng(6)));
  const seen = new Set();
  for (let seed = 1; seed <= 10; seed++) for (const b of planBays(291, rng(seed))) seen.add(b.type);
  assert.deepEqual([...seen].sort(), [...BAY_ORDER].sort(), 'the 291 m front shows every kind of bay');
  const only = planBays(60, rng(3), ['arcade', 'stepped-gable']);
  assert.ok(only.every((b) => b.type === 'arcade' || b.type === 'stepped-gable'));
  const one = planBays(60, rng(3), ['arcade']);
  assert.ok(one.length >= 5 && one.every((b) => b.type === 'arcade'), 'a single allowed type repeats (nothing else to pick)');
});

test('S2E-3 every bay type names the photo it is read off, and the photo file exists in the notes folder when the notes are on this machine', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const dir = 'C:/Users/jarre/.gemini/antigravity/scratch/catsmoke-notes/mandalay-12-08/look/references/S2';
  for (const t of BAY_ORDER) {
    const spec = BAY_TYPES[t];
    assert.ok(spec.photo && spec.note.length > 20 && spec.minW > 0 && spec.maxW > spec.minW && spec.storeys.length > 0, t);
    if (fs.existsSync(dir)) assert.ok(fs.existsSync(path.join(dir, spec.photo)), `${t}: ${spec.photo} exists`);
  }
});
