// Lou's shell fur is desktop-only (src/furGate.ts): the touch path asks for the Low fur level, and the Low level draws zero shells.
// Plain node --test, no browser: node scripts/check.mjs runs it in shard 1, `bun run unit` runs it by hand.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { furQualityFor } from '../../src/furGate.ts';

const LEVELS = ['low', 'medium', 'high', 'ultra'];

test('a phone or a tablet gets the Low fur level at every graphics level', () => {
  for (const device of ['phone', 'tablet']) for (const q of LEVELS) assert.equal(furQualityFor(q, device), 'low', `${device} at ${q}`);
});

test('a desktop keeps the level it asked for', () => {
  for (const q of LEVELS) assert.equal(furQualityFor(q, 'desktop'), q);
});

test('the Low fur level draws zero shells, and main.ts asks for the gated level', () => {
  const look = readFileSync(new URL('../../src/catLook.ts', import.meta.url), 'utf8');
  assert.match(look, /const SHELLS: Record<FurQuality, number> = \{[^}]*\blow: 0\b/);
  assert.match(look, /this\.shell\.visible = n > 0;/);
  const main = readFileSync(new URL('../../src/main.ts', import.meta.url), 'utf8');
  assert.ok(main.includes('setFurQuality(furQualityFor(quality, deviceClass()));'), 'main.ts must pass the quality through furQualityFor');
  assert.ok(!/setFurQuality\(quality\)/.test(main), 'no ungated setFurQuality(quality) call is left');
});
