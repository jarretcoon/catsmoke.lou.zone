// The players card (src/comps.ts): what a casino gives back for what he bets.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AGAIN, cardLine, compsFor } from '../../src/comps.ts';
import { HOTEL_ROOMS } from '../../src/hotelRooms.ts';

test('CP1 each step is given once, whatever the size of the bets', () => {
  for (const bet of [5, 25, 100, 370]) {
    const got = [];
    let played = 0;
    while (played < AGAIN * 2 + 400) {
      got.push(...compsFor('Sahara', played, bet).map((c) => c.at));
      played += bet;
    }
    assert.deepEqual(got, [100, 500, 1500, AGAIN, AGAIN * 2], `bets of ${bet}`);
  }
});

test('CP2 one enormous bet gets all of it, and a bet of nothing gets nothing', () => {
  assert.deepEqual(compsFor('Sahara', 0, 1600).map((c) => c.at), [100, 500, 1500]);
  assert.equal(compsFor('Sahara', 99, 0).length, 0);
  assert.equal(compsFor('', 0, 500).length, 0);
  assert.ok(compsFor('Sahara', 0, 1e9).length <= 6);
});

test('CP3 a hotel whose rooms he can rent gives a night; another gives free play', () => {
  for (const r of HOTEL_ROOMS) assert.equal(compsFor(r.hotel, 1400, 100)[0].room, r.id, r.hotel);
  const other = compsFor('Golden Nugget', 1400, 100)[0];
  assert.equal(other.room, null);
  assert.equal(other.cash, 60);
});

test('CP4 it is no way to make money: less comes back than the games keep', () => {
  let cash = 0;
  for (let played = 0; played < 40000; played += 25) cash += compsFor('Sahara', played, 25).reduce((n, c) => n + c.cash, 0);
  assert.ok(cash / 40000 < 0.05, `${cash} back for 40000`);
});

test('CP5 the card says how far it is to the next thing', () => {
  assert.equal(cardLine('Bellagio', 0), 'Players card: play $100 here for a saucer of water and a warm towel.');
  assert.equal(cardLine('Bellagio', 340), 'Players card: $340 played here. $160 more for dinner on the house.');
  assert.match(cardLine('Bellagio', 600), /\$900 more for a free night upstairs/);
  assert.match(cardLine('Rio', 5200), /\$4,800 more/);
  assert.equal(cardLine('', 50), '');
});
