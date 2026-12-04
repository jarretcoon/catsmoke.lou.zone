// Run with `bun scripts/sphere-spec-check.ts`: the Sphere's true-size numbers (src/world/sphere/spec.ts) must agree with each other and
// with the published figures. Prints the summary the PR body quotes; exits 1 on any contradiction.
import { checkSpec, specSummary } from '../src/world/sphere/spec';

for (const line of specSummary()) console.log(line);
const bad = checkSpec();
if (bad.length) {
  for (const b of bad) console.error(`FAIL ${b}`);
  process.exit(1);
}
console.log('sphere spec: ok');
