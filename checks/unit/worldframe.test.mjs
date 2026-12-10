// Streaming PR 7b-1: src/world/worldFrame.ts, the one place a shader asks where it is in the world, and the guard that keeps it true.
// The rule (plan section 4): no shader derives a texture coordinate, a noise cell or a distance from a float32 WORLD position
// (`modelMatrix * position` into a varying); at 40 miles that swims by up to 2.8 px. Camera-relative values built from `modelViewMatrix`
// (doubles on the CPU, rounded once) are exact at any distance.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import * as W from '../../src/world/worldFrame.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

/**
 * Files that still read a world x/z for a pattern, with what moves them. PR 7b-2 empties the first block; the Sphere is a single object with its
 * own rebuild (plan section 6) and keeps its own fix there. A file in this list that no longer reads world position FAILS the test: delete its line.
 */
const PENDING = {
  'src/world/facadeShader.ts': '7b-2: beacon phase from where the light stands',
  'src/world/garageFlood.ts': '7b-2: noise lattice on x/z',
  'src/world/grandTextures.ts': '7b-2: cloud noise on x/z',
  'src/world/groundDetail.ts': '7b-2: noise lattices on x/z',
  'src/world/linqPromenade.ts': '7b-2: stripes and bounds in the Linq\'s own x/z',
  'src/world/streetGlow.ts': '7b-2: frontage and lamp rows anchored at fixed x/z',
  'src/world/waterSurface.ts': '7b-2: noise lattices and flow on x/z',
  'src/world/westExtras.ts': '7b-2: comet phase',
  'src/world/sphereShaders.ts': 'the Sphere rebuild (one object, its own frame)',
  'src/world/sphere/skinShaders.ts': 'the Sphere rebuild (one object, its own frame)',
};

/** A world-POSITION read in GLSL: the model matrix times a point, or its translation column. `mat3(modelMatrix)` (a direction) is not one. */
const WORLD_READ = /\bmodelMatrix\s*\*|\bmodelMatrix\s*\[\s*3\s*\]/;

function sourceFiles(dir, out = []) {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) sourceFiles(rel, out);
    else if (e.name.endsWith('.ts')) out.push(rel);
  }
  return out;
}

test('the guard: no shader reads a world position except the files PENDING names, and PENDING has no stale entry', () => {
  const readers = sourceFiles('src').filter((f) => f !== 'src/world/worldFrame.ts' && WORLD_READ.test(strip(read(f))));
  const unlisted = readers.filter((f) => !(f in PENDING));
  assert.deepEqual(unlisted, [], `these shaders read modelMatrix * position: take the value from src/world/worldFrame.ts (camera-relative or height only) or, for a pattern, from a local position plus the district offset:\n${unlisted.join('\n')}`);
  const stale = Object.keys(PENDING).filter((f) => !readers.includes(f));
  assert.deepEqual(stale, [], `no longer reads a world position, delete it from PENDING:\n${stale.join('\n')}`);
});

test('the five shaders 7b-1 moved go through the chunk and their GLSL is what it was', () => {
  assert.equal(W.worldY('transformed'), '(modelMatrix * vec4(transformed, 1.0)).y');
  const from = { 'src/world/flamingoFront.ts': 'worldY', 'src/world/parisIcons.ts': 'worldY', 'src/world/skyLife.ts': 'FLAT_DISTANCE', 'src/world/streetTextures.ts': 'cameraRel' };
  for (const [f, name] of Object.entries(from)) {
    const t = read(f);
    assert.ok(new RegExp(`import \\{[^}]*\\b${name}\\b[^}]*\\} from '\\./worldFrame'`).test(t), `${f} imports ${name} from worldFrame`);
  }
  const sle = read('src/world/skylineExtras.ts');
  assert.ok(/modelViewMatrix \* vec4\(position, 1\.0\)/.test(sle) && /length\(vRel\)/.test(sle) && !/\buCam\b|\bvW\b/.test(sle), 'skylineExtras fades by the view-space length');
  const st = read('src/world/streetTextures.ts');
  assert.ok(/vec3 V = normalize\(vRay\);/.test(st) && !/vWorld\b/.test(st), 'interior mapping takes its ray from the camera-relative varying');
});

// A view matrix as the camera makes it: a rotation (yaw, pitch, roll) and a translation, in doubles; and the float32 round trip three does.
function rotation(yaw, pitch, roll) {
  const [cy, sy, cp, sp, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  const Ry = [[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]];
  const Rx = [[1, 0, 0], [0, cp, -sp], [0, sp, cp]];
  const Rz = [[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]];
  const mul = (A, B) => A.map((row) => [0, 1, 2].map((j) => row[0] * B[0][j] + row[1] * B[1][j] + row[2] * B[2][j]));
  return mul(Rz, mul(Rx, Ry)); // world -> view
}
const apply = (M, v) => [0, 1, 2].map((i) => M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2]);
const T = (M) => [0, 1, 2].map((i) => [M[0][i], M[1][i], M[2][i]]);

test('FLAT_DISTANCE and cameraRel are the old numbers: the same answer as hypot(origin - camera) and (point - camera), to 1e-6 at 40 miles', () => {
  const MI = 1609.34;
  let seed = 7;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  for (let k = 0; k < 400; k++) {
    const dist = k % 4 === 0 ? 0 : [200, 5 * MI, 20 * MI, 40 * MI][k % 4];
    const ang = rnd() * 2 * Math.PI;
    const cam = [Math.cos(ang) * dist + rnd() * 30, 1.7 + rnd() * 600, Math.sin(ang) * dist + rnd() * 30];
    const origin = [cam[0] + (rnd() - 0.5) * 900, rnd() * 300, cam[2] + (rnd() - 0.5) * 900];
    const point = [origin[0] + (rnd() - 0.5) * 40, origin[1] + rnd() * 50, origin[2] + (rnd() - 0.5) * 40];
    const R = rotation((rnd() - 0.5) * 6.28, (rnd() - 0.5) * 3, (rnd() - 0.5) * 0.4); // world -> view; the view translation is -R * cam
    // what the shader holds: view-space vectors (the doubles-computed `modelViewMatrix * v`, here from the exact difference)
    const c = apply(R, [origin[0] - cam[0], origin[1] - cam[1], origin[2] - cam[2]]);
    const up = [R[0][1], R[1][1], R[2][1]]; // viewMatrix[1].xyz: the world's up in view space
    const h = c[0] * up[0] + c[1] * up[1] + c[2] * up[2];
    const flat = Math.sqrt(Math.max(c[0] * c[0] + c[1] * c[1] + c[2] * c[2] - h * h, 0));
    assert.ok(Math.abs(flat - W.flatDistance(cam, origin)) < 1e-6, `flat distance at ${(dist / MI).toFixed(1)} mi`);
    const v = apply(R, [point[0] - cam[0], point[1] - cam[1], point[2] - cam[2]]);
    const back = apply(T(R), v); // transpose(mat3(viewMatrix)) * v
    for (let i = 0; i < 3; i++) assert.ok(Math.abs(back[i] - (point[i] - cam[i])) < 1e-9, 'camera-relative ray in the world axes');
  }
});

test('the GLSL the chunk emits has what a vertex shader needs: modelViewMatrix, viewMatrix, no world position', () => {
  assert.ok(/modelViewMatrix \* vec4\(0\.0, 0\.0, 0\.0, 1\.0\)/.test(W.FLAT_DISTANCE) && /viewMatrix\[1\]\.xyz/.test(W.FLAT_DISTANCE));
  assert.ok(!WORLD_READ.test(W.FLAT_DISTANCE) && !WORLD_READ.test(W.cameraRel('position')));
  assert.equal(W.cameraRel('position'), '(transpose(mat3(viewMatrix)) * (modelViewMatrix * vec4(position, 1.0)).xyz)');
});

test('the file is portable: no import, no Math.random, no clock, no browser global, erasable TypeScript only', () => {
  const text = strip(read('src/world/worldFrame.ts'));
  assert.ok(!/^\s*import\b|\bimport\s*\(|\brequire\s*\(/m.test(text), 'no import');
  assert.ok(!/Math\.random|Date\.now|new Date|performance\.|setTimeout|\bwindow\b|\bdocument\b|\blocation\b|\bnavigator\b|\bprocess\b/.test(text), 'no random, clock or global');
  assert.ok(!/\benum\b|\bnamespace\b|\bconstructor\s*\(\s*(public|private|protected|readonly)\b/.test(text), 'erasable TypeScript only');
});
