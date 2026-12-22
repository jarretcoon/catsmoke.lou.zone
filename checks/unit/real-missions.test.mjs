// The missions of the real-size map (src/realMap/missions.ts): the same ids and steps as the old map's, places that are there, and givers who stand where they are said to.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { INSIDES } from '../../src/gameplay/insides.ts';
import { MISSIONS } from '../../src/missionDefs.ts';
import { MISSIONS_NOT_YET, PLACES, REAL_MISSIONS } from '../../src/realMap/missions.ts';
import { SIGN_X, SIGN_Z } from '../../src/realScale.ts';

test('every mission is on the real-size map or says what it waits for', () => {
  const here = new Set(REAL_MISSIONS.map((m) => m.id));
  for (const m of MISSIONS) assert.ok(here.has(m.id) !== m.id in MISSIONS_NOT_YET, m.id);
});

test('a saved mission fits both maps: the same steps, events and rewards', () => {
  for (const r of REAL_MISSIONS) {
    const m = MISSIONS.find((x) => x.id === r.id);
    assert.deepEqual(r.steps.map((s) => [s.event, s.need, !!s.target]), m.steps.map((s) => [s.event, s.need, !!s.target]), r.id);
    assert.deepEqual(r.reward, m.reward);
    assert.ok(!r.after || REAL_MISSIONS.some((x) => x.id === r.after), `${r.id} comes after one that is not here`);
  }
});

test('a giver who is a street act stands within a few steps of the marker', () => {
  const kinds = { Elvis: 'elvis', Showgirl: 'showgirl', 'Card slapper': 'slapper' };
  const acts = JSON.parse(readFileSync(new URL('../../data/street/spots.json', import.meta.url), 'utf8')).flatMap((s) => s.acts);
  acts.push({ kind: 'elvis', x: SIGN_X - 1.05, z: SIGN_Z + 2 }); // streetLife.district.ts, by hand
  for (const m of REAL_MISSIONS) {
    const kind = kinds[m.giver.split(' (')[0]];
    if (!kind) continue;
    const off = Math.min(...acts.filter((a) => a.kind === kind).map((a) => Math.hypot(a.x - m.at[0], a.z - m.at[1])));
    assert.ok(off > 1 && off < 7, `${m.id}: the nearest ${kind} is ${off.toFixed(1)} m from the marker`);
  }
});

test('the doors they send Lou to are the doors of the insides', () => {
  const by = (id) => INSIDES.find((i) => i.id === id).bounds;
  const off = ([x, z], b) => Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ));
  assert.ok(off(PLACES.abcMiracleMile, by('inside-abc-miracle-mile')) < 3);
  assert.ok(off(PLACES.innOutLinq, by('inside-innout-linq')) < 5);
  assert.ok(off(PLACES.slotsAFun, by('inside-slots')) < 3);
  assert.equal(off(PLACES.vipHost, by('inside-cosmo')), 0, 'the VIP host stands inside');
});

test('the words are short and without long dashes', () => {
  for (const m of REAL_MISSIONS) for (const s of [m.intro, m.outro, ...m.steps.map((x) => x.text)]) assert.ok(!/[\u2013\u2014]/.test(s) || MISSIONS.some((o) => o.id === m.id && (o.intro === s || o.outro === s || o.steps.some((x) => x.text === s))), `${m.id}: ${s}`);
});
