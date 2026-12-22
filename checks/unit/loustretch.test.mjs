// Lou's skin must not tear: every clip of the shipped model is posed here (Draco mesh, skin and animations read from the glb) and no
// triangle edge of his body may be pulled into a blade. 12-22: leg weights jumped from belly to leg between two neighbouring vertices,
// and sit, jump, run, beg and drive each pulled that one triangle 20 cm out into a black shard under him.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { Matrix4, Quaternion, Vector3 } from 'three';

const LONGEST = 0.09; // m, at model scale 1: the longest a stretched edge may get
const SAMPLES = 12; // poses per clip

/** three's plain-JS Draco decoder, loaded without a bundler. */
async function draco() {
  const file = fileURLToPath(new URL('../../node_modules/three/examples/jsm/libs/draco/gltf/draco_decoder.js', import.meta.url));
  const make = new Function('require', '__dirname', '__filename', 'module', 'exports', `${readFileSync(file, 'utf8')};return DracoDecoderModule;`);
  const module = { exports: {} };
  return make(createRequire(import.meta.url), '.', file, module, module.exports)({});
}

function readGlb(path) {
  const glb = readFileSync(new URL(path, import.meta.url));
  const jsonLength = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + jsonLength).toString('utf8'));
  const bin = glb.subarray(28 + jsonLength);
  const view = (i) => bin.subarray(json.bufferViews[i].byteOffset ?? 0, (json.bufferViews[i].byteOffset ?? 0) + json.bufferViews[i].byteLength);
  const floats = (i) => {
    const a = json.accessors[i];
    assert.equal(a.componentType, 5126, 'animation and bind data are floats');
    const width = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const bytes = view(a.bufferView);
    const stride = json.bufferViews[a.bufferView].byteStride ?? width * 4;
    const out = [];
    for (let k = 0; k < a.count; k++) for (let c = 0; c < width; c++) out.push(bytes.readFloatLE((a.byteOffset ?? 0) + k * stride + c * 4));
    return { out, width };
  };
  return { json, view, floats };
}

function decodeBody(mod, glb) {
  const node = glb.json.nodes.find((n) => n.name === 'CatBody');
  const ext = glb.json.meshes[node.mesh].primitives[0].extensions.KHR_draco_mesh_compression;
  const bytes = glb.view(ext.bufferView);
  const decoder = new mod.Decoder();
  const buffer = new mod.DecoderBuffer();
  buffer.Init(new Int8Array(bytes), bytes.length);
  const mesh = new mod.Mesh();
  assert.ok(decoder.DecodeBufferToMesh(buffer, mesh).ok(), 'the body decodes');
  const points = mesh.num_points();
  const attribute = (name, width) => {
    const values = new mod.DracoFloat32Array();
    decoder.GetAttributeFloatForAllPoints(mesh, decoder.GetAttributeByUniqueId(mesh, ext.attributes[name]), values);
    const out = new Float64Array(points * width);
    for (let i = 0; i < out.length; i++) out[i] = values.GetValue(i);
    mod.destroy(values);
    return out;
  };
  const position = attribute('POSITION', 3);
  const joints = attribute('JOINTS_0', 4);
  const weights = attribute('WEIGHTS_0', 4);
  for (let p = 0; p < points; p++) {
    const sum = weights[p * 4] + weights[p * 4 + 1] + weights[p * 4 + 2] + weights[p * 4 + 3];
    for (let c = 0; c < 4; c++) weights[p * 4 + c] /= sum;
  }
  const edges = new Map();
  const face = new mod.DracoInt32Array();
  for (let f = 0; f < mesh.num_faces(); f++) {
    decoder.GetFaceFromMesh(mesh, f, face);
    for (let c = 0; c < 3; c++) {
      const a = face.GetValue(c);
      const b = face.GetValue((c + 1) % 3);
      edges.set(a < b ? `${a},${b}` : `${b},${a}`, [a, b]);
    }
  }
  return { position, joints, weights, edges: [...edges.values()], points, skin: glb.json.skins[node.skin] };
}

/** The joint matrices of one clip at time t. */
function pose(glb, body, clip, t) {
  const local = glb.json.nodes.map((n) => ({
    t: new Vector3(...(n.translation ?? [0, 0, 0])),
    r: new Quaternion(...(n.rotation ?? [0, 0, 0, 1])),
    s: new Vector3(...(n.scale ?? [1, 1, 1])),
  }));
  for (const channel of clip.channels) {
    const sampler = clip.samplers[channel.sampler];
    const times = glb.floats(sampler.input).out;
    const { out, width } = glb.floats(sampler.output);
    let k = 0;
    while (k < times.length - 2 && times[k + 1] < t) k++;
    const mix = times.length > 1 ? Math.min(1, Math.max(0, (t - times[k]) / (times[k + 1] - times[k] || 1))) : 0;
    const at = (i) => out.slice(i * width, i * width + width);
    const a = at(k);
    const b = at(Math.min(k + 1, times.length - 1));
    const node = local[channel.target.node];
    const path = channel.target.path;
    if (path === 'rotation') node.r.fromArray(a).slerp(new Quaternion().fromArray(b), mix);
    else if (path === 'translation') node.t.fromArray(a).lerp(new Vector3().fromArray(b), mix);
    else if (path === 'scale') node.s.fromArray(a).lerp(new Vector3().fromArray(b), mix);
  }
  const parent = new Map();
  glb.json.nodes.forEach((n, i) => (n.children ?? []).forEach((c) => parent.set(c, i)));
  const world = new Map();
  const worldOf = (i) => {
    if (world.has(i)) return world.get(i);
    const m = new Matrix4().compose(local[i].t, local[i].r, local[i].s);
    if (parent.has(i)) m.premultiply(worldOf(parent.get(i)));
    world.set(i, m);
    return m;
  };
  const bind = glb.floats(body.skin.inverseBindMatrices).out;
  return body.skin.joints.map((j, k) => new Matrix4().multiplyMatrices(worldOf(j), new Matrix4().fromArray(bind, k * 16)).elements);
}

function skinned(body, matrices, out) {
  const { position: p, joints, weights } = body;
  for (let i = 0; i < body.points; i++) {
    const x = p[i * 3];
    const y = p[i * 3 + 1];
    const z = p[i * 3 + 2];
    let X = 0;
    let Y = 0;
    let Z = 0;
    for (let c = 0; c < 4; c++) {
      const w = weights[i * 4 + c];
      if (!w) continue;
      const m = matrices[joints[i * 4 + c]];
      X += w * (m[0] * x + m[4] * y + m[8] * z + m[12]);
      Y += w * (m[1] * x + m[5] * y + m[9] * z + m[13]);
      Z += w * (m[2] * x + m[6] * y + m[10] * z + m[14]);
    }
    out[i * 3] = X;
    out[i * 3 + 1] = Y;
    out[i * 3 + 2] = Z;
  }
  return out;
}

const length = (v, a, b) => Math.hypot(v[a * 3] - v[b * 3], v[a * 3 + 1] - v[b * 3 + 1], v[a * 3 + 2] - v[b * 3 + 2]);

test('no clip pulls a triangle of his body into a shard', async () => {
  const mod = await draco();
  for (const file of ['../../public/models/tabby_cat.glb', '../../public/models/tabby_cat_lite.glb']) {
    const glb = readGlb(file);
    const body = decodeBody(mod, glb);
    const rest = body.edges.map(([a, b]) => length(body.position, a, b));
    const now = new Float64Array(body.points * 3);
    assert.ok(glb.json.animations.length >= 16, 'every clip is there');
    const torn = [];
    for (const clip of glb.json.animations) {
      const end = Math.max(...clip.samplers.map((s) => glb.json.accessors[s.input].max[0]));
      let worst = 0;
      for (let k = 0; k < SAMPLES; k++) {
        skinned(body, pose(glb, body, clip, (end * k) / SAMPLES), now);
        body.edges.forEach(([a, b], i) => {
          const l = length(now, a, b);
          if (l > 4 * rest[i] && l > worst) worst = l;
        });
      }
      if (worst > LONGEST) torn.push(`${clip.name} ${worst.toFixed(3)} m`);
    }
    assert.deepEqual(torn, [], `${file}: torn edges`);
  }
});
