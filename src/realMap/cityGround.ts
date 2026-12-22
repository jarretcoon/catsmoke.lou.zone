// What the valley looks like from high up by day (`?map=real`): the bare floor under everything (streets.ts) turns into city as the camera climbs. On the
// ground the map draws (public/realmap.json) it shows the real roads, lots, lawns and water in small; past it the valley's own mile grid, with side streets,
// roofs, trees and a park or an empty lot here and there, thinning out into desert before the mountains. All of it is painted by the floor's own shader:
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

const uniforms = { uCity: { value: 0 }, uNight: { value: 0 }, uBase: { value: null as THREE.Texture | null }, uBox: { value: new THREE.Vector4(0, 0, 1, 1) } };

/** Teaches a floor's material the city, before its shader is compiled: the bare floor under everything, or (`tile`) the paving or sand a tile of the Strip
 *  lays over it, which keeps its own look near the mapped streets and turns into city only past them. Gives the material back. */
export function cityGround<M extends THREE.MeshStandardMaterial>(m: M, tile = false): M {
  if (!uniforms.uBase.value) {
    const blank = new THREE.DataTexture(new Uint8Array([128, 118, 102, 255]), 1, 1);
    blank.colorSpace = THREE.SRGBColorSpace;
    blank.needsUpdate = true;
    uniforms.uBase.value = blank;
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
          float out_ = length(w - vec2(250.0, 900.0)) / 13500.0;
          // houses, shops, a park, or nothing yet; ever less of it toward the edge
          float built = step(0.05 + 0.75 * smoothstep(0.55, 1.0, out_ + (cityHash(part + 3.0) - 0.5) * 0.25), kind);
          float shops = step(0.8, kind) * (1.0 - smoothstep(0.5, 0.8, out_));
          float park = step(cityHash(part + 19.0), 0.05);
          bool turned = cityHash(part + 11.0) > 0.5;
          vec2 q = turned ? p.yx : p;
          // side streets every 80 m, houses back to back between them; shops stand on bigger plots
          vec2 plot = mix(vec2(20.0, 40.0), vec2(100.0, 80.0), shops);
          vec2 cell = floor(q / plot);
          vec2 in_ = fract(q / plot) * plot;
          float h = cityHash(cell + 5.0);
          float h2 = cityHash(cell + 41.0);
          vec3 roof = mix(vec3(0.27, 0.2, 0.15), vec3(0.42, 0.35, 0.28), h2);
          roof = mix(roof, mix(vec3(0.55, 0.54, 0.5), vec3(0.34, 0.33, 0.32), h2), max(shops, step(0.86, h)));
          vec3 yard = mix(vec3(0.34, 0.29, 0.21), vec3(0.1, 0.15, 0.06), step(0.5, h) * 0.8);
          yard = mix(yard, vec3(0.12, 0.12, 0.125), shops);
          vec2 edge = min(in_ - vec2(2.6, 7.0 + 5.0 * h2) * (1.0 + shops * 4.0), plot - vec2(2.6, 9.0) * (1.0 + shops * 2.0) - in_);
          float house = clamp(min(edge.x, edge.y) / f + 0.5, 0.0, 1.0) * step(0.06, h);
          float flatten_ = smoothstep(10.0, 40.0, f / (1.0 + shops * 3.0)); // too far to tell one from the next: their mean
          vec3 town = mix(mix(yard, roof, house), mix(vec3(0.27, 0.23, 0.18), vec3(0.3, 0.29, 0.28), shops), flatten_);
          town *= 0.88 + 0.24 * cityHash(floor(p / (MILE * 0.125)) + 2.0);
          vec3 green = vec3(0.09, 0.16, 0.05) * (0.85 + 0.3 * cityHash(floor(p / 60.0)));
          vec3 c = mix(sand * (0.9 + 0.2 * cityHash(part)), town, built);
          c = mix(c, green, park * built);
          vec3 tar = vec3(0.1, 0.1, 0.105);
          float street = cityRoad(cityLine(q.y, 80.0), 4.0, f) * built * (1.0 - park) * (1.0 - shops);
          street = max(street, max(cityRoad(cityLine(p.x, MILE * 0.25), 6.0, f), cityRoad(cityLine(p.y, MILE * 0.25), 6.0, f)) * built);
          float big = max(cityRoad(cityLine(p.x, MILE * 0.5), 10.0, f), cityRoad(cityLine(p.y, MILE * 0.5), 10.0, f));
          big = max(big, max(cityRoad(cityLine(p.x, MILE), 17.0, f), cityRoad(cityLine(p.y, MILE), 17.0, f)));
          c = mix(c, tar, max(street, big * (1.0 - smoothstep(0.92, 1.05, out_))) * 0.85);
          float gone = max(step(1900.0, w.x) * step(w.x, 4300.0) * step(2000.0, w.y) * step(w.y, 5300.0), smoothstep(0.93, 1.04, out_));
          // a lamp somewhere about two houses in three, one brighter than the next, spread thinner the smaller it is on the screen
          float spot = max(3.5, f * 1.1);
          vec2 lamp = in_ - plot * (0.15 + 0.7 * vec2(h2, cityHash(cell + 83.0)));
          cityLit = vec3(1.0, 0.62, 0.3) * (0.1 * street + 0.13 * max(cityRoad(cityLine(p.x, MILE * 0.5), 12.0, f) * cityPools(p.y, f), cityRoad(cityLine(p.y, MILE * 0.5), 12.0, f) * cityPools(p.x, f))) + mix(vec3(1.0, 0.6, 0.28), vec3(0.8, 0.9, 1.0), shops + step(0.9, h2)) * step(0.35, h) * (0.35 + 1.3 * fract(h * 7.0)) * built * (1.0 - park) * (2.2 + 4.0 * shops) * (1.0 - smoothstep(0.0, spot, length(lamp))) * (12.25 / (spot * spot));
          // the airport's sand, and past the last houses the desert
          c = mix(c, sand, gone);
          // the ground that is mapped
          vec2 t = (w - uBox.xy) / (uBox.zw - uBox.xy);
          float on = step(0.0, t.x) * step(t.x, 1.0) * step(0.0, t.y) * step(t.y, 1.0);
          vec4 base = textureGrad(uBase, vec2(t.x, 1.0 - t.y), dx / (uBox.zw - uBox.xy), dy / (uBox.zw - uBox.xy));
          cityLit *= (1.0 - gone) * (1.0 - on * base.a);
          return ${tile ? 'mix(c, own, on * base.a)' : 'mix(c, base.rgb, on * base.a)'};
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
  // the ground between: as far as the mapped streets reach, for the box they lie in is bigger
  g.strokeStyle = '#8b8274';
  g.lineWidth = 260;
  for (const [, p] of data.roads) {
    trace(p);
    g.stroke();
  }
  for (const [layer, color] of [['lots', '#5c5b5a'], ['green', '#5f7a3c'], ['water', '#3f7f96']] as const) {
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
}

/** Once a frame: how high the camera is and how dark the night. */
export function cityFrom(height: number, night: number): void {
  uniforms.uNight.value = night * night;
  uniforms.uCity.value = THREE.MathUtils.smoothstep(height, LOW_M, HIGH_M);
}
