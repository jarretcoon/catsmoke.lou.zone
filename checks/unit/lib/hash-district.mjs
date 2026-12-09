// Prints the sha256 of the canonical dump of the fixture district: run in a fresh process by the determinism test (B3).
import { fixtureDistrict, hashOf } from './roadgen-lib.mjs';

process.stdout.write(`${hashOf(fixtureDistrict())}\n`);
