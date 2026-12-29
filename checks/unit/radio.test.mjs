// The radio in the cars (src/radio.ts) and what the news on it says (src/radioNews.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { solidsOf } from './lib/districts-headless.mjs';

const { game } = await solidsOf([], '?map=real', ['radio.ts', 'radioNews.ts', 'state.ts']);
const kept = new Map();
globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => void kept.set(k, v) };
const desk = (over = {}) => ({ stats: game.defaultState().stats, homes: 0, cars: 0, stars: 0, place: 'Fremont Street', night: true, weather: '', toMidnight: null, ...over });
function make(rand = () => 0.5) {
  kept.clear();
  const told = [], shown = [];
  const music = { state: { song: 0 }, tune: (to) => void told.push(to) };
  return { radio: new game.Radio(music, (t) => void shown.push(t), rand), told, shown, music };
}

test('RD1 a car he took plays its owner\'s station, his own the one he left on, and off stays off', () => {
  const { radio, told, shown } = make(() => 0.99);
  const [theirs, his] = [{}, {}];
  radio.frame(0.1, theirs, false, desk);
  assert.equal(radio.station.id, game.STATIONS.at(-1).id);
  assert.match(radio.turn(), /off/i);
  assert.equal(told.at(-1), 'off');
  radio.frame(0.1, his, true, desk);
  assert.equal(radio.station, null, 'he had turned it off');
  assert.match(radio.turn(), /^88\.1/);
  radio.frame(0.1, null, false, desk);
  assert.equal(told.at(-1), null, 'out of the car the street has its own music again');
  assert.equal(shown.at(-1), null);
  radio.frame(0.1, theirs, false, desk);
  assert.notEqual(radio.station.id, 'jazz');
  radio.frame(0.1, his, true, desk);
  assert.equal(radio.station.id, 'jazz');
});

test('RD2 the knob goes past every station once, and each has something to play', () => {
  const { radio, told } = make(() => 0);
  radio.frame(0.1, {}, false, desk);
  const seen = [radio.station.id];
  while (radio.turn() !== 'Radio off') seen.push(radio.station.id);
  assert.deepEqual(seen, game.STATIONS.map((s) => s.id));
  assert.equal(new Set(game.STATIONS.map((s) => s.at)).size, game.STATIONS.length);
  for (const s of game.STATIONS) {
    assert.ok(s.plays === 'news' || s.songs.length >= 4, s.id);
    for (const song of s.songs) assert.match(song, /^[^|—]+ \| [^|—]+$/, song);
  }
  assert.ok(told.includes('rock') && told.includes('fiesta'));
});

test('RD3 the next song has its own title', () => {
  const { radio, shown, music } = make(() => 0);
  radio.frame(0.1, {}, false, desk);
  const first = shown.at(-1).text;
  music.state.song = 1;
  radio.frame(0.1, null, false, desk);
  music.state.song = 0;
  const car = {};
  radio.frame(0.1, car, false, desk);
  radio.frame(0.1, car, false, desk);
  assert.equal(shown.at(-1).text, first);
  music.state.song = 1;
  radio.frame(0.1, car, false, desk);
  assert.notEqual(shown.at(-1).text, first);
});

test('RD4 the news: what he just did, once; then nothing twice in a row', () => {
  const room = new game.Newsroom();
  const stats = game.defaultState().stats;
  stats.busted = 3; // (old news)
  room.begin(stats);
  const now = { ...stats, carsStolen: 1, burgersEaten: 2 };
  const said = [room.next(desk({ stats: now })), room.next(desk({ stats: now }))];
  assert.ok(said.some((l) => /taken from its owner/.test(l)) && said.some((l) => /2 burgers/.test(l)), said.join(' / '));
  let last = '';
  for (let i = 0; i < 300; i++) {
    const l = room.next(desk({ stats: now }));
    assert.ok(l !== last && l.length > 20 && l.length < 170 && !/—|undefined|NaN/.test(l) && !/taken from its owner/.test(l), l);
    last = l;
  }
  const wanted = [...Array(60)].map(() => room.next(desk({ stats: now, stars: 5 })));
  assert.ok(wanted.some((l) => /sirens near Fremont Street/.test(l)));
  assert.ok([...Array(80)].map(() => room.next(desk({ stats: now, toMidnight: 12 }))).some((l) => /12 minutes to midnight/.test(l)));
});

test('RD5 a line of the news is on the display long enough to be read', () => {
  const { radio, shown } = make(() => 0.999);
  const car = {};
  radio.frame(0.05, car, false, desk);
  assert.equal(radio.station.id, 'news');
  const lines = [];
  for (let t = 0; t < 60; t += 0.05) {
    radio.frame(0.05, car, false, desk);
    const text = shown.at(-1).text;
    if (!text) continue;
    if (lines.at(-1)?.text !== text) lines.push({ text, t: 0 });
    lines.at(-1).t += 0.05;
  }
  assert.ok(lines.length >= 4, `${lines.length} lines in a minute`);
  for (const l of lines.slice(0, -1)) assert.ok(l.t > 3 && l.text.length / l.t < 19, `${l.t.toFixed(1)} s for: ${l.text}`);
});
