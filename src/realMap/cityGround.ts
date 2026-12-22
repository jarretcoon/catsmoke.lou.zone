// What the valley looks like from high up by day (`?map=real`): the bare floor under everything (streets.ts) turns into city as the camera climbs. On the
// ground the map draws (public/realmap.json) it shows the real roads, lots, lawns and water in small; past it the valley's own mile grid, with side streets,
// roofs, trees and an empty lot here and there, the freeways, downtown's tilted blocks and the curved tracts of the north-west, thinning out into desert
// before the mountains. The colours are those of photographs from the Strat's deck: tan and grey, pale roofs, dark specks of trees, hardly a lawn. All of it is
// painted by the floor's own shader:
// not one draw more, and on the street the floor is the plain sand it was.
import * as THREE from 'three';
import * as R from '../world/realScale.ts';
import { cameraRel } from '../world/worldFrame.ts';
import type { RealMapData } from './mapDrawing.ts';

/** Plain sand below this, all city from HIGH_M up. */
const LOW_M = 45;
const HIGH_M = 130;
/** The drawing's scale, pixels to a metre (a side street is a pixel and a half). */
const PX_M = 0.22;

/** The valley drawing: how far it reaches from its middle (m), and its size in pixels. */
const VALLEY_M = 14000;
const VALLEY_PX = 1200;
const MID = [250, 900] as const;
/** The freeways past the mapped ground, about where they run: I-15 north, US 95 north-west and south-east, the 215 round the west and the north. */
const FREEWAYS: readonly (readonly (readonly [number, number])[])[] = [
  [[-343, -2785], [332, -4450], [1366, -6502], [3075, -7224], [4919, -8557], [6626, -10777], [8422, -13109]],
  [[1366, -6502], [-658, -6336], [-3177, -6115], [-5156, -6504], [-6325, -7559], [-6773, -10555], [-8029, -13774]],
  [[1366, -6502], [3121, -6004], [4920, -5450], [6451, -4563], [7712, -2789], [8434, -570], [10148, 2091], [12404, 5528], [15112, 8520]],
  [[-1380, 5093], [-3812, 5425], [-7416, 5534], [-10567, 4310], [-12636, 1755], [-13081, -1685], [-13975, -5016]],
];
/** Golf courses and the bigger parks: the middle, how long and how wide, and which way they lie. */
const GREENS = [[4743, -1510, 520, 260, 0.2], [6449, -6782, 460, 240, 1.2], [-1558, -7335, 480, 300, 0.5], [-10735, -6121, 640, 260, 0.9], [-11631, -8896, 520, 230, 2.2], [2300, -8300, 260, 170, 0]] as const;

const uniforms = { uCity: { value: 0 }, uNight: { value: 0 }, uBase: { value: null as THREE.Texture | null }, uValley: { value: null as THREE.Texture | null }, uBox: { value: new THREE.Vector4(0, 0, 1, 1) } };

/** Teaches a floor's material the city, before its shader is compiled: the bare floor under everything, or (`tile`) the paving or sand a tile of the Strip
 *  lays over it, which keeps its own look near the mapped streets and turns into city only past them. Gives the material back. */
export function cityGround<M extends THREE.MeshStandardMaterial>(m: M, tile = false): M {
  if (!uniforms.uBase.value) {
    const blank = new THREE.DataTexture(new Uint8Array([128, 118, 102, 255]), 1, 1);
    blank.colorSpace = THREE.SRGBColorSpace;
    blank.needsUpdate = true;
    uniforms.uBase.value = blank;
    const none = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    none.needsUpdate = true;
    uniforms.uValley.value = none;
  }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCityP;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvCityP = ${cameraRel('position')}.xz;`);
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        varying vec2 vCityP; // from the camera
        uniform float uCity;
        uniform float uNight;
        vec3 cityLit = vec3(0.0); // what the streets and porches past the mapped ground give off at night
        uniform sampler2D uBase;
        uniform vec4 uBox;
        uniform sampler2D uValley; // red: freeways; green: golf courses; blue: how much the ground is the mapped one
        float cityHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        // how much of a pixel (f metres wide) a street w metres to each side of its line covers, d metres from the line
        float cityRoad(float d, float w, float f) { return clamp((w - d) / f + 0.5, 0.0, 1.0) * min(1.0, 2.0 * w / f + 0.15); }
        float cityLine(float x, float every) { return abs(fract(x / every + 0.5) - 0.5) * every; }
        // lamps every 50 m along a road: pools of light near by, their mean where they run together
        float cityPools(float along, float f) { return mix(2.6 * (1.0 - smoothstep(0.0, 17.0, cityLine(along, 50.0))), 0.9, smoothstep(9.0, 30.0, f)); }
        vec3 cityColor(vec2 w, vec2 dx, vec2 dy, vec3 own) {
          vec3 sand = ${tile ? 'vec3(0.434, 0.342, 0.202)' : 'own'};
          vec2 p = w - vec2(${R.WELCOME_X.toFixed(1)}, 0.0);
          float f = max(length(abs(dx) + abs(dy)) * 0.7, 0.3);
          const float MILE = ${R.MILE_M.toFixed(2)};
          vec2 part = floor(p / (MILE * 0.25));
          float kind = cityHash(part + 7.0);
          float out_ = length(w - vec2(${MID[0].toFixed(1)}, ${MID[1].toFixed(1)})) / 13500.0;
          vec2 v = (w - vec2(${MID[0].toFixed(1)}, ${MID[1].toFixed(1)})) / ${(2 * VALLEY_M).toFixed(1)} + 0.5;
          vec3 valley = textureGrad(uValley, vec2(v.x, 1.0 - v.y), dx / ${(2 * VALLEY_M).toFixed(1)}, dy / ${(2 * VALLEY_M).toFixed(1)}).rgb * step(abs(v.x - 0.5), 0.5) * step(abs(v.y - 0.5), 0.5);
          // houses, shops, or nothing yet; ever less of it toward the edge
          float built = step(0.05 + 0.75 * smoothstep(0.55, 1.0, out_ + (cityHash(part + 3.0) - 0.5) * 0.25), kind);
          float shops = step(0.8, kind) * (1.0 - smoothstep(0.5, 0.8, out_));
          float dark = step(cityHash(part + 19.0), 0.05); // quarters without lamps
          bool turned = cityHash(part + 11.0) > 0.5;
          vec2 q = turned ? p.yx : p;
          // side streets every 80 m, houses back to back between them; shops stand on bigger plots
          vec2 plot = mix(vec2(20.0, 40.0), vec2(100.0, 80.0), shops);
          vec2 cell = floor(q / plot);
          vec2 in_ = fract(q / plot) * plot;
          float h = cityHash(cell + 5.0);
          float h2 = cityHash(cell + 41.0);
          // the lamps keep to the plain grid above (at night one sees only them); by day the streets bend in many quarters, most of all in the newer west and
          // north-west, and downtown lies askew
          vec2 bent = p;
          float tract = step(cityHash(part + 31.0), w.x < -3500.0 || w.y < -9000.0 ? 0.75 : 0.18) * (1.0 - shops);
          float bend = cityHash(part + 57.0) * 6.28;
          bent += tract * (vec2(34.0, 30.0) * sin(p.yx * 0.0145 + bend) + vec2(13.0, 11.0) * sin(p.yx * 0.041 + bend * 2.0));
          float down = 1.0 - smoothstep(1250.0, 1300.0, length(w - vec2(2650.0, -5750.0)));
          bent = mix(bent, mat2(0.876, -0.482, 0.482, 0.876) * p, down);
          vec2 s = turned ? bent.yx : bent;
          float big_ = max(shops, down);
          vec2 lot = mix(mix(vec2(20.0, 40.0), vec2(100.0, 80.0), shops), vec2(46.0, 60.0), down);
          vec2 yard2 = floor(s / lot);
          vec2 at = fract(s / lot) * lot;
          float a = cityHash(yard2 + 5.0);
          float a2 = cityHash(yard2 + 41.0);
          // roofs: tan and brown on the houses, one in three pale; shops and sheds nearly white or grey
          vec3 roof = mix(vec3(0.31, 0.25, 0.19), vec3(0.43, 0.37, 0.3), a2);
          roof = mix(roof, vec3(0.5, 0.49, 0.46), step(0.68, a));
          roof = mix(roof, mix(vec3(0.33, 0.32, 0.31), vec3(0.62, 0.61, 0.58), a2 * a2 + 0.25), big_);
          vec3 yard = mix(vec3(0.33, 0.28, 0.21), vec3(0.25, 0.235, 0.21), step(0.5, a2));
          yard = mix(yard, vec3(0.2, 0.195, 0.19), big_);
          vec2 edge = min(at - vec2(2.6, 7.0 + 5.0 * a2) * (1.0 + big_ * 1.6), lot - vec2(2.6, 9.0) * (1.0 + big_ * 1.2) - at);
          float house = clamp(min(edge.x, edge.y) / f + 0.5, 0.0, 1.0) * step(0.06 + 0.12 * big_, a);
          float flatten_ = smoothstep(10.0, 40.0, f / (1.0 + big_ * 3.0)); // too far to tell one from the next: their mean
          vec3 town = mix(mix(yard, roof, house), mix(vec3(0.33, 0.285, 0.225), vec3(0.37, 0.36, 0.34), big_), flatten_);
          // every eighth of a mile a little more pink, more grey, darker or lighter than the next
          vec2 eighth = floor(p / (MILE * 0.125));
          town *= mix(vec3(1.07, 0.99, 0.9), vec3(0.93, 0.97, 1.02), cityHash(eighth + 23.0)) * (0.86 + 0.28 * cityHash(eighth + 2.0));
          // trees: dark specks, many in the older quarters
          float woods = (0.12 + 0.42 * cityHash(part + 67.0)) * (1.0 - 0.75 * big_) * (1.0 - 0.5 * smoothstep(0.35, 0.8, out_));
          vec2 stem = floor(bent / 11.0);
          vec2 off = fract(bent / 11.0) - 0.5 - 0.5 * (vec2(cityHash(stem + 3.0), cityHash(stem + 71.0)) - 0.5);
          float crown = 2.0 + 2.6 * cityHash(stem + 13.0);
          float speck = step(cityHash(stem + 29.0), woods) * clamp((crown - length(off) * 11.0) / f + 0.5, 0.0, 1.0);
          vec3 olive = vec3(0.095, 0.105, 0.06);
          town = mix(town, olive, mix(speck, woods * 0.42, smoothstep(4.0, 14.0, f)) * 0.9);
          vec3 empty_ = sand * (0.78 + 0.24 * cityHash(part));
          vec3 c = mix(empty_, town, built);
          // a school's field or a small park, a few in the whole valley
          vec2 field = abs(fract(p / (MILE * 0.25)) - vec2(0.3, 0.35)) * MILE * 0.25 - vec2(75.0, 55.0);
          float lawn = max(step(cityHash(part + 91.0), 0.07) * built * clamp(-max(field.x, field.y) / f + 0.5, 0.0, 1.0), valley.g);
          c = mix(c, mix(vec3(0.17, 0.185, 0.095), olive, step(0.72, cityHash(floor(p / 26.0) + 9.0)) * (1.0 - smoothstep(12.0, 40.0, f)) * 0.8), lawn);
          vec3 tar = vec3(0.17, 0.168, 0.165);
          float lane = cityRoad(cityLine(s.y, lot.y * (shops > 0.5 || down > 0.5 ? 1.0 : 2.0)), 4.0, f) * built * (1.0 - lawn) * (1.0 - shops);
          lane = max(lane, cityRoad(cityLine(s.x, 184.0), 5.0, f) * down);
          // half of the quarter-mile streets go through, the others stop at the next big one
          float goX = step(0.45, cityHash(vec2(floor(p.x / (MILE * 0.25) + 0.5), floor(p.y / (MILE * 0.5))) + 17.0));
          float goY = step(0.45, cityHash(vec2(floor(p.x / (MILE * 0.5)), floor(p.y / (MILE * 0.25) + 0.5)) + 37.0));
          lane = max(lane, max(cityRoad(cityLine(p.x, MILE * 0.25), 6.0, f) * goX, cityRoad(cityLine(p.y, MILE * 0.25), 6.0, f) * goY) * built * (1.0 - down));
          float big = max(cityRoad(cityLine(p.x, MILE * 0.5), 10.0, f), cityRoad(cityLine(p.y, MILE * 0.5), 10.0, f));
          big = max(big, max(cityRoad(cityLine(p.x, MILE), 15.0, f), cityRoad(cityLine(p.y, MILE), 15.0, f)));
          c = mix(c, tar, max(lane, big * (1.0 - smoothstep(0.92, 1.05, out_)) * (1.0 - 0.8 * down)) * 0.8);
          c = mix(c, vec3(0.29, 0.285, 0.275), smoothstep(0.12, 0.6, valley.r));
          float street = cityRoad(cityLine(q.y, 80.0), 4.0, f) * built * (1.0 - dark) * (1.0 - shops);
          street = max(street, max(cityRoad(cityLine(p.x, MILE * 0.25), 6.0, f), cityRoad(cityLine(p.y, MILE * 0.25), 6.0, f)) * built);
          float gone = max(step(1900.0, w.x) * step(w.x, 4300.0) * step(2000.0, w.y) * step(w.y, 5300.0), smoothstep(0.93, 1.04, out_));
          // a lamp somewhere about two houses in three, one brighter than the next, spread thinner the smaller it is on the screen
          float spot = max(3.5, f * 1.1);
          vec2 lamp = in_ - plot * (0.15 + 0.7 * vec2(h2, cityHash(cell + 83.0)));
          cityLit = vec3(1.0, 0.62, 0.3) * (0.1 * street + 0.13 * max(cityRoad(cityLine(p.x, MILE * 0.5), 12.0, f) * cityPools(p.y, f), cityRoad(cityLine(p.y, MILE * 0.5), 12.0, f) * cityPools(p.x, f))) + mix(vec3(1.0, 0.6, 0.28), vec3(0.8, 0.9, 1.0), shops + step(0.9, h2)) * step(0.35, h) * (0.35 + 1.3 * fract(h * 7.0)) * built * (1.0 - dark) * (2.2 + 4.0 * shops) * (1.0 - smoothstep(0.0, spot, length(lamp))) * (12.25 / (spot * spot));
          // the airport's sand, and past the last houses the desert
          c = mix(c, sand, gone);
          // the ground that is mapped: it comes in softly, and a little of the pattern stays in it
          vec2 t = (w - uBox.xy) / (uBox.zw - uBox.xy);
          vec3 base = textureGrad(uBase, vec2(t.x, 1.0 - t.y), dx / (uBox.zw - uBox.xy), dy / (uBox.zw - uBox.xy)).rgb;
          cityLit *= (1.0 - gone) * (1.0 - smoothstep(0.55, 0.65, valley.b));
          return ${tile ? 'mix(c, mix(own, base, 0.7), valley.b)' : 'mix(c, base, 0.92 * valley.b)'};
        }`,
      )
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 cityDx = dFdx(vCityP), cityDy = dFdy(vCityP); // out here, so that down on the street the branch is truly skipped
        if (uCity > 0.001) diffuseColor.rgb = mix(diffuseColor.rgb, cityColor(vCityP + cameraPosition.xz, cityDx, cityDy, diffuseColor.rgb), uCity);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += cityLit * uCity * uNight;');
  };
  m.customProgramCacheKey = () => (tile ? 'city-tile' : 'city-ground');
  return m;
}

/** The mapped ground, painted small from the map's own data. */
export function paintCity(data: RealMapData): void {
  const [x0, z0, x1, z1] = data.box;
  const c = document.createElement('canvas');
  c.width = Math.round((x1 - x0) * PX_M);
  c.height = Math.round((z1 - z0) * PX_M);
  const g = c.getContext('2d');
  if (!g) return;
  g.setTransform(PX_M, 0, 0, PX_M, -x0 * PX_M, -z0 * PX_M);
  const trace = (p: readonly number[]): void => {
    g.beginPath();
    g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  };
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.fillStyle = '#9a8f80';
  g.fillRect(x0, z0, x1 - x0, z1 - z0);
  for (const [layer, color] of [['lots', '#5c5b5a'], ['green', '#6f7a4c'], ['water', '#3f7f96']] as const) {
    g.fillStyle = color;
    for (const ring of data[layer]) {
      trace(ring);
      g.fill();
    }
  }
  g.strokeStyle = '#4a4a4d';
  for (const [w, p] of data.roads) {
    g.lineWidth = w + 3;
    trace(p);
    g.stroke();
  }
  g.fillStyle = '#a49a8a';
  for (const ring of data.buildings) {
    trace(ring);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  uniforms.uBase.value = t;
  uniforms.uBox.value.set(x0, z0, x1, z1);
  paintValley(data);
}

/** The whole valley in small: the freeways, the golf courses, and how far the mapped streets reach (the box they lie in is bigger). */
function paintValley(data: RealMapData): void {
  const c = document.createElement('canvas');
  c.width = c.height = VALLEY_PX;
  const g = c.getContext('2d');
  if (!g) return;
  const k = VALLEY_PX / (2 * VALLEY_M);
  g.fillStyle = '#000';
  g.fillRect(0, 0, VALLEY_PX, VALLEY_PX);
  g.setTransform(k, 0, 0, k, (VALLEY_M - MID[0]) * k, (VALLEY_M - MID[1]) * k);
  g.globalCompositeOperation = 'lighter';
  g.lineCap = g.lineJoin = 'round';
  // three strokes of a third each, every one of them drawn as one line so that it does not add to itself
  g.strokeStyle = 'rgb(0, 0, 86)';
  for (const wide of [240, 380, 560]) {
    g.lineWidth = wide;
    g.beginPath();
    for (const [, p] of data.roads) for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]);
    g.stroke();
  }
  g.strokeStyle = '#f00';
  g.lineWidth = 52;
  g.beginPath();
  for (const way of FREEWAYS) {
    g.moveTo(...way[0]);
    // round through the middles between the points, so that it swings and has no corners
    for (let i = 1; i < way.length - 1; i++) g.quadraticCurveTo(...way[i], (way[i][0] + way[i + 1][0]) / 2, (way[i][1] + way[i + 1][1]) / 2);
    g.lineTo(...way[way.length - 1]);
  }
  g.stroke();
  g.fillStyle = '#0f0';
  for (const [x, z, long, wide, turn] of GREENS) {
    g.beginPath();
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const r = 0.8 + 0.2 * Math.sin(a * 3 + turn * 5) + 0.12 * Math.sin(a * 7 + turn);
      const [u, v] = [Math.cos(a) * long * r, Math.sin(a) * wide * r];
      g[i ? 'lineTo' : 'moveTo'](x + u * Math.cos(turn) - v * Math.sin(turn), z + u * Math.sin(turn) + v * Math.cos(turn));
    }
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  uniforms.uValley.value = t;
}

/** Once a frame: how high the camera is and how dark the night. */
export function cityFrom(height: number, night: number): void {
  uniforms.uNight.value = night * night;
  uniforms.uCity.value = THREE.MathUtils.smoothstep(height, LOW_M, HIGH_M);
}
