/**
 * The haboob: a rolling wall of dust standing on the horizon upwind of the city, rising with the dust in the air.
 *
 * It is drawn in two places that share this one function, so they always agree: the sky dome (the wall over the open
 * sky) and the ranges (the mountains in its bearing sink into it, and the peaks that stand taller than its crest
 * clear above). Neither adds a draw call.
 */
import type { WeatherState } from './weather';

/** 0..1: how much of a wall there is (none in ordinary haze, the full wall when the dust is thick). */
export function haboobAmount(w: Pick<WeatherState, 'dust' | 'overcast'>): number {
  const t = Math.min(1, Math.max(0, (w.dust - 0.35) / 0.5));
  return t * t * (3 - 2 * t) * (1 - 0.5 * Math.min(1, w.overcast));
}

/** The wall's bearing (the sky's angle: x = cos, z = sin): upwind, where the wind comes from. */
export function haboobBearing(w: Pick<WeatherState, 'wind'>): number {
  return Math.atan2(-w.wind.y, -w.wind.x);
}

/**
 * GLSL: `vec2 haboobWall(vec3 d, float az, float amt, float time)` for a unit view direction d (y up).
 * x = how much of the wall covers this pixel (0..1), y = how high up it (0 at the foot, 1 at the crest) for the shading.
 * `haboobColor(base, v, sunCol, sunUp, night)` is the wall's colour: base is the haze colour, dark at the foot where the
 * dust is thickest, lit by the sun on the rolls near the crest, orange-brown from the city's glow at night.
 */
export const HABOOB_GLSL = /* glsl */ `
  float hbNoise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
    float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
    float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
    float e = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
    return mix(mix(a, b, u.x), mix(c, e, u.x), u.y);
  }
  vec2 haboobWall(vec3 d, float az, float amt, float time) {
    float elev = asin(clamp(d.y, -1.0, 1.0));
    float du = atan(d.z, d.x) - az;
    du = mod(du + 3.14159265, 6.2831853) - 3.14159265;
    du *= cos(elev);
    float halfW = 0.55 + 0.4 * amt;
    float ends = 1.0 - smoothstep(0.5, 1.0, abs(du) / halfW);      // the wall thins and drops away at both ends
    // the crest rolls: big lobes, smaller curls riding them, all drifting slowly along the wall
    float lobes = hbNoise(vec2(du * 7.0 + time * 0.012, 3.0)) * 0.55 + hbNoise(vec2(du * 21.0 - time * 0.025, 8.0)) * 0.3
                + hbNoise(vec2(du * 60.0, 1.0)) * 0.15;
    float crest = (0.06 + 0.19 * amt) * (0.5 + 0.85 * lobes) * (0.3 + 0.7 * ends);
    float v = elev / max(crest, 1e-3);
    float roll = hbNoise(vec2(du * 34.0, elev * 34.0 + time * 0.04)) * 0.6 + hbNoise(vec2(du * 85.0, elev * 85.0 - time * 0.02)) * 0.4;
    float body = 1.0 - smoothstep(0.72, 1.02, v + (roll - 0.5) * 0.4);   // a billowing top edge, not a ruled line
    float foot = smoothstep(-0.02, 0.012, elev);
    float cov = body * foot * smoothstep(0.0, 0.18, ends + 0.1) * smoothstep(0.02, 0.45, amt) * 0.96;
    return vec2(cov, clamp(v, 0.0, 1.0) * (0.78 + 0.45 * roll));
  }
  vec3 haboobColor(vec3 base, float v, vec3 sunCol, float sunUp, float night) {
    vec3 wall = base * vec3(1.04, 0.96, 0.82);
    vec3 foot = wall * 0.58;
    vec3 crest = wall * 1.1 + sunCol * (0.16 * sunUp);
    vec3 col = mix(foot, crest, smoothstep(0.15, 1.0, v));
    col += night * vec3(0.2, 0.1, 0.05) * (1.1 - v);
    return col;
  }
`;
