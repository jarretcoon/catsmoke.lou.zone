// The Las Vegas valley round what is built of it on `?map=real`, as it looks from high up: from the High Roller, the Strat, the plane over the Strip. The desert
// floor gets the valley's half-mile grid of avenues, blocks of tile roofs with their yards and pools, big flat roofs in their parking lots, parks, and at
// night its carpet of lights. All in the floor's own shader and only while the camera is high: from the street it is the sand it always was.
import * as THREE from 'three';
import { SIGN_X, SIGN_Z } from '../realScale.ts';

const uniforms = {
  uValleyNight: { value: 0 },
  /** An avenue's crossing: the grid is laid from it. */
  uValleyAt: { value: new THREE.Vector2(SIGN_X, SIGN_Z) },
};
/** How dark it is, 0 to 1. */
export function valleyNight(night: number): void {
  uniforms.uValleyNight.value = night;
}

const PARS = /* glsl */ `
uniform float uValleyNight;
uniform vec2 uValleyAt;
// how much of a band 2h wide round a line shows at distance d from it, w to a pixel
float vaBand(float d, float h, float w) { return clamp((h - d) / max(w, 0.001) + 0.5, 0.0, 1.0) * min(1.0, 2.0 * h / max(w, 0.001)); }
// lamps on a grid of cells: a soft dot each, as big as a pixel at least and dimmer for it
float vaLamps(vec2 p, vec2 cell, float r, vec2 w, float keep) {
  vec2 c = floor(p / cell);
  vec2 f = (fract(p / cell) - 0.5 - (gdHash2(c + 3.7) - 0.5) * 0.5) * cell;
  vec2 s = max(vec2(r), w * 0.8);
  vec2 q = f / s;
  return exp(-dot(q, q)) * min(1.0, r * r / (s.x * s.y)) * step(gdHash(c + 0.9), keep);
}
`;

const CITY = /* glsl */ `
{
  // (from a resort's middle floors only what is far off: near the edge of the city there are real houses, and a floor painted with roofs would show for what it is)
  float vaUp = max(smoothstep(45.0, 150.0, cameraPosition.y), smoothstep(9.0, 26.0, cameraPosition.y) * smoothstep(230.0, 360.0, length(vGdWorld.xz - cameraPosition.xz)));
  if (vaUp > 0.0) {
    vec2 g = vGdWorld.xz - uValleyAt;
    vec2 perX = dFdx(g);
    vec2 perY = dFdy(g);
    vec2 w = abs(perX) + abs(perY) + 0.02;
    float px = max(w.x, w.y);
    const float HALF = 804.67;
    vec2 q = g / HALF;
    vec2 id = floor(q);
    vec2 in0 = (q - id) * HALF;          // metres into the half-mile block
    vec2 edge = min(in0, HALF - in0);
    float kind = gdHash(id + 17.0);
    // the airfield and the desert at the foot of the mountains are left as they are
    vec2 field = abs(vGdWorld.xz - vec2(1880.0, 3200.0)) - vec2(1720.0, 1560.0);
    float open = 1.0 - smoothstep(-60.0, 60.0, max(field.x, field.y));
    // (North Las Vegas goes on a good five miles past downtown, so that way the circle is drawn out)
    open = max(open, smoothstep(9000.0, 12500.0, length(vec2(g.x, g.y < 0.0 ? g.y * 0.7 : g.y)) + 1800.0 * (texture2D(uGdNoise, g * 0.00007).r - 0.5)));
    float show = vaUp * (1.0 - open);

    vec3 sand = vec3(0.47, 0.40, 0.31);
    vec3 col = sand;
    vec3 far = sand;                     // what the block is on average, for where its parts are smaller than a pixel
    float lit = 0.0;
    float litFar = 0.0;
    vec3 glow = vec3(1.0, 0.72, 0.42);
    float low = (1.0 - smoothstep(60.0, 140.0, cameraPosition.y)) * (1.0 - smoothstep(0.06, 0.2, cameraPosition.y / max(1.0, length(vGdWorld.xz - cameraPosition.xz))));
    float fine = 1.0 - smoothstep(2.0, 7.0, px);
    // every quarter of the block is laid out one way or the other
    vec2 part = floor(in0 / (HALF * 0.5));
    float way = step(0.5, gdHash(id * 3.0 + part + 5.0));
    vec2 p = way > 0.5 ? in0.yx : in0;
    vec2 pw = way > 0.5 ? w.yx : w;
    if (kind < 0.74) {
      // ---- houses: a street every 66 m, two rows between, a lot every 17 m
      const float ROW = 66.0;
      const float LOT = 17.0;
      float bend = 9.0 * sin(p.x * 0.011 + gdHash(id) * 6.0) ;
      float r = (p.y + bend) / ROW;
      float ri = floor(r);
      float ry = (r - ri) * ROW;
      float street = 1.0 - vaBand(abs(ry - ROW * 0.5), ROW * 0.5 - 5.0, pw.y);
      float side = step(ROW * 0.5, ry);
      float d = min(ry, ROW - ry) - 5.0;  // into the lot from the curb
      float li = floor(p.x / LOT);
      float lx = p.x - li * LOT;
      vec2 lot = vec2(li, ri * 2.0 + side) + id * 57.0;
      float h = gdHash(lot + 2.0);
      float h2 = gdHash(lot + 8.0);
      vec3 yard = mix(vec3(0.50, 0.44, 0.35), vec3(0.42, 0.38, 0.33), h2);
      yard = mix(yard, vec3(0.23, 0.31, 0.15), step(0.72, gdHash(lot + 4.0)) * 0.8);
      col = yard;
      // the pool behind the house
      float pool = step(0.8, h2) * vaBand(abs(lx - 8.0) , 2.6, pw.x) * vaBand(abs(d - 23.5), 1.7, pw.y);
      col = mix(col, vec3(0.13, 0.52, 0.62), pool);
      // a tree or two
      vec2 tr = vec2(lx - 3.0 - 11.0 * h, d - 3.0 - 20.0 * gdHash(lot + 6.0));
      col = mix(col, vec3(0.13, 0.19, 0.09), smoothstep(2.6 + pw.x, 1.6, length(tr)));
      // the roof: hipped, one slope in the sun and one out of it
      vec2 half2 = vec2(5.6 + h * 1.2, 7.0 + h2 * 1.4);
      vec2 rp = vec2(lx - LOT * 0.5, d - 12.0);
      float roof = vaBand(abs(rp.x), half2.x, pw.x) * vaBand(abs(rp.y), half2.y, pw.y);
      float along = step(abs(rp.y) / half2.y, abs(rp.x) / half2.x);
      float lean = along > 0.5 ? sign(rp.x) : sign(rp.y) * 0.55;
      vec3 tile = h < 0.45 ? vec3(0.43, 0.27, 0.19) : h < 0.75 ? vec3(0.46, 0.37, 0.29) : vec3(0.34, 0.30, 0.28);
      col = mix(col, tile * (1.0 + 0.2 * lean) * (0.86 + 0.28 * h2), roof);
      // its shade on the ground
      col = mix(col, vec3(0.245, 0.24, 0.235), street);
      far = vec3(0.39, 0.33, 0.27) * (0.93 + 0.14 * gdHash(id + part + 1.0));
      // windows, porches, and a lamp on every other corner
      vec2 hc = vec2(LOT, ROW * 0.5);
      lit = 0.8 * vaLamps(vec2(p.x, p.y + bend), hc, 1.0, pw, 0.42) + 1.5 * vaLamps(vec2(p.x, p.y + bend + ROW * 0.5), vec2(68.0, ROW), 1.5, pw, 0.85);
      litFar = 0.0042;
      // from a middle floor a far block is not its ground but what stands on it, roof behind roof and tree before wall, each patch as small as a pixel still shows
      if (low > 0.0) {
        vec2 patch0 = floor(g / (LOT * exp2(ceil(max(log2(w * 1.4 / LOT), vec2(0.0))))));
        float s1 = gdHash(patch0 + 3.0);
        vec3 stands = s1 < 0.34 ? vec3(0.15, 0.20, 0.10) : s1 < 0.6 ? vec3(0.43, 0.28, 0.20) : s1 < 0.84 ? vec3(0.44, 0.36, 0.29) : vec3(0.53, 0.47, 0.39);
        far = mix(far, stands * (0.8 + 0.35 * gdHash(patch0 + 11.0)), low * 0.85);
        litFar += 0.09 * low * step(0.9, gdHash(patch0 + 21.0));
      }
    } else if (kind < 0.9) {
      // ---- stores and warehouses: flat pale roofs in their parking lots
      const float B = 134.11;
      vec2 b = floor(p / B);
      vec2 f = p - b * B;
      float h = gdHash(b + id * 31.0);
      float h2 = gdHash(b + id * 31.0 + 9.0);
      col = vec3(0.27, 0.265, 0.26);
      float bay = vaBand(abs(fract(f.x / 2.8) - 0.5) * 2.8, 0.1, pw.x) * vaBand(abs(fract(f.y / 17.0) - 0.5) * 17.0, 5.0, pw.y);
      col = mix(col, vec3(0.62), bay * 0.5);
      float car = step(0.45, gdHash(floor(vec2(f.x / 2.8 + 0.5, f.y / 5.6)) + b * 13.0)) * vaBand(abs(fract(f.x / 2.8 + 0.5) - 0.5) * 2.8, 0.9, pw.x) * vaBand(abs(fract(f.y / 17.0) - 0.5) * 17.0, 4.6, pw.y);
      col = mix(col, mix(vec3(0.16), vec3(0.6), gdHash(floor(f / 2.8) + 4.0)), car * 0.7);
      vec2 half2 = vec2(26.0 + 28.0 * h, 16.0 + 26.0 * h2);
      vec2 rp = f - vec2(B * 0.5, B * 0.42);
      float roof = vaBand(abs(rp.x), half2.x, pw.x) * vaBand(abs(rp.y), half2.y, pw.y);
      vec3 top = mix(vec3(0.56, 0.54, 0.50), vec3(0.40, 0.385, 0.37), h2);
      float unit = step(0.84, gdHash(floor(f / 7.0) + b)) * vaBand(abs(fract(f.x / 7.0) - 0.5) * 7.0, 1.4, pw.x) * vaBand(abs(fract(f.y / 7.0) - 0.5) * 7.0, 1.1, pw.y);
      col = mix(col, top * (1.0 - 0.35 * unit), roof);
      far = vec3(0.37, 0.355, 0.335);
      lit = 2.2 * vaLamps(p, vec2(30.0, 34.0), 2.0, pw, 0.6) * (1.0 - roof);
      litFar = 0.012;
      // (the same: pale fronts and roofs, the lots before them, trees along the curbs)
      if (low > 0.0) {
        vec2 patch0 = floor(g / (24.0 * exp2(ceil(max(log2(w * 1.4 / 24.0), vec2(0.0))))));
        float s1 = gdHash(patch0 + 3.0);
        vec3 stands = s1 < 0.22 ? vec3(0.15, 0.20, 0.10) : s1 < 0.48 ? vec3(0.27, 0.265, 0.26) : s1 < 0.78 ? vec3(0.55, 0.50, 0.43) : vec3(0.40, 0.36, 0.32);
        far = mix(far, stands * (0.8 + 0.35 * gdHash(patch0 + 11.0)), low * 0.85);
        litFar += 0.12 * low * step(0.88, gdHash(patch0 + 21.0));
      }
      glow = vec3(1.0, 0.9, 0.74);
    } else if (kind < 0.96) {
      // ---- a park, a golf course, a school's fields
      float n = texture2D(uGdNoise, g * 0.004).r;
      col = mix(vec3(0.17, 0.26, 0.10), vec3(0.22, 0.31, 0.13), n);
      col = mix(col, vec3(0.56, 0.50, 0.39), smoothstep(0.62, 0.66, texture2D(uGdNoise, g * 0.0022 + 0.3).g));
      col = mix(col, vec3(0.10, 0.15, 0.07), smoothstep(0.60, 0.68, texture2D(uGdNoise, g * 0.03).r) * fine);
      far = col;
    }
    vec3 city = mix(far, col, fine);
    // the avenues round the block: six lanes, their medians, and paler walks
    float road = max(vaBand(edge.x, 15.0, w.x), vaBand(edge.y, 15.0, w.y));
    float mid = max(vaBand(edge.x, 1.6, w.x), vaBand(edge.y, 1.6, w.y));
    vec2 half1 = abs(in0 - HALF * 0.5);
    float cross1 = max(vaBand(half1.x, 8.0, w.x), vaBand(half1.y, 8.0, w.y));
    city = mix(city, vec3(0.25, 0.245, 0.24), max(road, cross1));
    city = mix(city, vec3(0.42, 0.37, 0.29), mid * 0.8);
    float macro1 = texture2D(uGdNoise, g * 0.0009).r - 0.5;
    city = mix(vec3(dot(city, vec3(0.3, 0.6, 0.1))), city, 1.25) * 0.5; // (written as they look; this is what the light needs)
    diffuseColor.rgb = mix(diffuseColor.rgb, city * (1.0 + macro1 * 0.35), show);
    if (uValleyNight > 0.01) {
      // rows of lamps down the avenues, and the cars between them
      float lane = 0.0;
      lane += vaLamps(vec2(in0.y, edge.x - 13.0 + 9.0), vec2(52.0, 18.0), 2.2, w.yx, 1.0) * step(edge.x, 22.0);
      lane += vaLamps(vec2(in0.x, edge.y - 13.0 + 9.0), vec2(52.0, 18.0), 2.2, w, 1.0) * step(edge.y, 22.0);
      vec3 night = glow * mix(litFar, lit, 1.0 - smoothstep(6.0, 26.0, px)) * 1.7;
      night += vec3(1.0, 0.66, 0.32) * (lane * 4.0 + road * 0.07);
      // where the lamps are smaller than a pixel their average is next to black; what is seen from up here is points of light, each a pixel or two wide
      float dots = smoothstep(6.0, 22.0, px) * (1.0 - low);
      float area = perX.x * perY.y - perX.y * perY.x;
      if (dots > 0.0 && abs(area) > 0.001) {
        float size = exp2(ceil(log2(px * 1.4)));
        for (int k = 0; k < 4; k++) {
          vec2 at = g / size + float(k) * vec2(0.37, 0.61);
          vec2 cell = floor(at) + float(k) * 131.0;
          vec2 off = (fract(at) - 0.25 - 0.5 * gdHash2(cell + 5.0)) * size;
          vec2 pixels = vec2(off.x * perY.y - off.y * perY.x, off.y * perX.x - off.x * perX.y) / area;
          float on = step(kind < 0.74 ? 0.35 : kind < 0.9 ? 0.1 : 0.93, gdHash(cell + 41.0));
          night += mix(vec3(1.0, 0.6, 0.28), vec3(1.0, 0.9, 0.76), gdHash(cell + 77.0)) * on * exp(-1.3 * dot(pixels, pixels)) * (0.3 + 1.1 * pow(gdHash(cell + 63.0), 3.0)) * dots;
        }
        night += vec3(1.0, 0.66, 0.32) * road * 0.1 * dots;
      }
      totalEmissiveRadiance += night * uValleyNight * show;
    }
  }
}
`;

/** `m` is the desert floor's material, with its ground detail already on (src/world/groundDetail.ts: the world position and the noise are its own). */
export function addValley(m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const before = m.onBeforeCompile;
  const key = m.customProgramCacheKey;
  m.onBeforeCompile = (shader, renderer) => {
    before.call(m, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${PARS}\nvoid main() {`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${CITY}`);
  };
  m.customProgramCacheKey = () => `${key.call(m)}|valley`;
  return m;
}
