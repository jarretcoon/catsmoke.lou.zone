import { SKIN_FRAG as OLD_SKIN_FRAG } from '../sphereShaders';

/**
 * What plays on the outside of the true-size Sphere (the real-size map). Fourteen pictures of our own, drawn by a formula per light: the eye
 * that follows Lou, a ball of yarn, the Earth, folded triangles, a fish bowl with a paw in it, the Moon, slot reels, a tie-dye swirl, Lou
 * himself, a mirror ball, falling stars, a basketball, a lava lamp and fireworks. Six of them (eye, Earth, Moon, ball, cat, fireworks) are
 * the ones the old map's dome shows, taken from its text; the others are new. No brand's picture is copied.
 *
 * Every picture is a shader of its own (skin.ts draws the dome with the one that is on). All fourteen in one program took the graphics driver on
 * Windows 22 to 33 s to build, in one frame, the first time the dome came into view. At a change the new one comes in light by light behind a moving
 * edge, so a light still costs one picture, not two.
 */

/** One function out of a shader text, by its first line: out of the old map's when no other is named. */
function pick(head: string, text = OLD_SKIN_FRAG): string {
  const from = text.indexOf(head);
  const line = text.slice(from, text.indexOf('\n', from));
  const to = line.endsWith('}') ? from + line.length - 2 : text.indexOf('\n}\n', from);
  if (from < 0 || to < 0) throw new Error(`skinShows: "${head}" is gone`);
  return text.slice(from, to + 3);
}

const HEAD = OLD_SKIN_FRAG.slice(0, OLD_SKIN_FRAG.indexOf('vec3 showEye('));

const OWN = /* glsl */ `
/** Longitude measured from the front (0 = the side that faces the Strip). */
float frontLon(vec3 n) { return atan(dot(n, uRight), dot(n, uFront)); }

vec3 showYarn(vec3 n, float t) {
  vec3 col = vec3(0.10, 0.01, 0.03);
  vec3 q = rotY(n, t * 0.12);
  float tilt = t * 0.09;
  q.yz = rot2(tilt) * q.yz;
  for (int i = 0; i < 9; i++) {
    float fi = float(i);
    // each layer is a belt of strands round its own axis; the later ones lie on top
    vec3 ax = normalize(vec3(sin(fi * 2.4), cos(fi * 1.7) * 0.9, sin(fi * 3.9 + 1.0)));
    float off = 0.42 * sin(fi * 5.1);
    float lat = dot(q, ax) - off;
    float wide = 0.17 + 0.07 * sin(fi * 7.3);
    float inBelt = smoothstep(wide, wide - 0.006, abs(lat));
    float s = lat * 23.0;
    float x = fract(s) * 2.0 - 1.0;
    float round_ = sqrt(max(0.0, 1.0 - x * x));
    vec3 e1 = normalize(cross(ax, vec3(0.31, 0.9, 0.2)));
    float al = atan(dot(q, cross(ax, e1)), dot(q, e1));
    float ply = 0.72 + 0.28 * sin(al * 150.0 + x * 2.6);
    float edge = smoothstep(wide * 1.25, wide * 0.9, abs(lat));
    vec3 c = mix(vec3(0.95, 0.10, 0.22), vec3(1.0, 0.32, 0.30), fract(fi * 0.37)) * (0.18 + 0.95 * round_) * ply;
    col = mix(col, col * 0.35, smoothstep(wide * 1.22, wide, abs(lat)));
    col = mix(col, c * edge, inBelt);
  }
  return col * (0.55 + 0.6 * max(dot(n, normalize(uFront + uUp * 0.8)), 0.0));
}

vec3 showFacets(vec3 n, float t) {
  float el = asin(clamp(n.y, -1.0, 1.0));
  float bf = el * 5.2 + 40.0;
  float b = floor(bf);
  float v = fract(bf);
  float nb = max(4.0, floor(28.0 * cos((b + 0.5 - 40.0) / 5.2)));
  float u = (atan(n.z, n.x) / TAU + 0.5) * nb + 0.5 * mod(b, 2.0);
  float up = step(abs(fract(u) - 0.5) * 2.0, 1.0 - v); // the triangle that stands on the ring, or the one that hangs from the next
  vec2 cell = vec2(up > 0.5 ? floor(u) : floor(u + 0.5) + 0.5, b + up * 0.5);
  cell.x = mod(cell.x, nb);
  float h = hash12(cell + 3.1);
  float swing = 0.5 + 0.5 * sin(t * (0.5 + h) + h * 40.0);
  vec3 c = mix(vec3(0.20, 0.03, 0.55), vec3(0.95, 0.10, 0.55), h);
  c = mix(c, vec3(0.10, 0.22, 0.95), step(0.72, hash12(cell + 9.7)));
  // a fold down the middle of each one, so it looks like a paper pyramid
  float side = up > 0.5 ? fract(u) - 0.5 : fract(u + 0.5) - 0.5;
  c *= 0.25 + 0.95 * swing * (side > 0.0 ? 1.0 : 0.55) * mix(0.6, 1.1, up > 0.5 ? v : 1.0 - v);
  float d = min(abs(abs(side) * 2.0 - (up > 0.5 ? 1.0 - v : v)), up > 0.5 ? v : 1.0 - v);
  c *= smoothstep(0.015, 0.06, d);
  // the seam of light that opens round the whole dome
  float seam = abs(el - 0.25 - 0.22 * sin(frontLon(n) * 2.0 + t * 0.5) - 0.08 * sin(frontLon(n) * 5.0 - t * 0.8));
  c += vec3(1.6, 0.95, 0.45) * exp(-seam * 34.0) + vec3(0.7, 0.12, 0.35) * exp(-seam * 7.0);
  return c;
}

vec3 showBowl(vec3 n, vec2 p, float facing, float t) {
  float lon = frontLon(n);
  float top = 0.70 + 0.012 * sin(lon * 9.0 + t * 1.6) + 0.01 * sin(lon * 17.0 - t * 2.1);
  float deep = clamp((top - n.y) * 0.75, 0.0, 1.0);
  vec3 col = mix(vec3(0.10, 0.62, 0.78), vec3(0.01, 0.14, 0.38), deep);
  // light through the waves
  float ca = abs(vnoise3(n * 7.0 + vec3(0.0, t * 0.5, t * 0.3)) - 0.5);
  col += vec3(0.35, 0.65, 0.6) * (1.0 - smoothstep(0.0, 0.07, ca)) * (1.0 - deep) * 0.7;
  // weed and coloured gravel
  float w = lon * 22.0;
  float wid = floor(w);
  float hgt = -0.10 + 0.34 * hash12(vec2(wid, 4.0)) * step(0.45, hash12(vec2(wid, 8.0)));
  float sway = 0.22 * sin(n.y * 9.0 + t * 1.3 + wid) * (n.y + 0.42);
  col = mix(col, vec3(0.04, 0.42, 0.12) * (0.6 + 0.7 * fract(w)), step(abs(fract(w) - 0.5 + sway), 0.17) * step(n.y, hgt));
  float grav = -0.27 + 0.03 * sin(lon * 7.0);
  vec2 gq = vec2(lon * 24.0, n.y * 30.0);
  col = mix(col, 0.35 + 0.65 * cos(TAU * (hash12(floor(gq)) + vec3(0.0, 0.33, 0.67))), step(n.y, grav) * (1.0 - smoothstep(0.38, 0.5, length(fract(gq) - 0.5))));
  // five goldfish that swim round
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float dir = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0;
    float fl = mod(fi * 1.31 + dir * t * (0.10 + 0.025 * fi) + PI_, TAU) - PI_;
    float fy = 0.02 + 0.115 * fi + 0.04 * sin(t * 0.7 + fi * 2.0);
    float dl = mod(lon - fl + PI_, TAU) - PI_;
    vec2 q = vec2(dl * sqrt(max(0.0, 1.0 - fy * fy)) * dir, n.y - fy) / (0.135 + 0.02 * mod(fi, 3.0));
    if (abs(q.x) < 2.3 && abs(q.y) < 1.2) {
      float beat = sin(t * 7.0 + fi * 2.0 - q.x * 2.0);
      float body = length(q / vec2(1.0, 0.56));
      vec2 tq = vec2(-q.x - 0.85, q.y + 0.18 * beat * smoothstep(-0.8, -1.8, q.x));
      float tail = step(0.0, tq.x) * step(tq.x, 0.95) * step(abs(tq.y), 0.10 + tq.x * 0.62) * step(tq.x, 0.95 - 0.3 * (1.0 - min(1.0, abs(tq.y) * 2.0)));
      float fin = step(abs(q.x + 0.05), 0.42) * step(0.35, q.y) * step(q.y, 0.86 - 0.5 * abs(q.x + 0.15));
      vec3 gold = mix(vec3(1.25, 0.36, 0.03), vec3(1.3, 0.75, 0.15), clamp(-q.y + 0.35, 0.0, 1.0));
      if (tail > 0.5 || fin > 0.5) col = gold * (0.65 + 0.3 * sin(q.y * 26.0));
      if (body < 1.0) {
        float sc = length(fract(vec2(q.x * 5.0, q.y * 5.0 + 0.5 * mod(floor(q.x * 5.0), 2.0))) - 0.5);
        col = gold * (0.8 + 0.35 * smoothstep(0.2, 0.55, sc));
        if (length(q - vec2(0.62, 0.12)) < 0.15) col = vec3(1.2);
        if (length(q - vec2(0.65, 0.12)) < 0.08) col = vec3(0.01);
      }
    }
  }
  // above the water: the room, and the paw that comes in after the fish
  if (n.y > top) col = mix(vec3(0.95, 0.78, 0.62), vec3(0.75, 0.42, 0.45), clamp((n.y - top) * 3.0, 0.0, 1.0));
  col += vec3(0.7) * (1.0 - smoothstep(0.0, 0.012, abs(n.y - top)));
  if (facing > 0.0) {
    float reach_ = smoothstep(3.0, 4.2, t) * (1.0 - smoothstep(8.6, 9.6, t));
    vec2 c = vec2(0.10 + 0.10 * sin(t * 1.9), mix(1.25, 0.46 + 0.07 * sin(t * 3.7), reach_));
    vec2 q = p - c;
    vec3 fur = vec3(0.50, 0.45, 0.39);
    float arm = step(abs(q.x - q.y * 0.18), 0.105) * step(0.0, q.y);
    if (arm > 0.5) col = mix(fur, vec3(0.19, 0.15, 0.13), smoothstep(0.35, 0.7, sin(q.y * 32.0))) * (0.8 + 0.3 * vnoise2(q * 70.0));
    if (length(q / vec2(0.16, 0.13)) < 1.0) {
      col = vec3(0.90, 0.85, 0.78);
      if (length((q + vec2(0.0, 0.0)) / vec2(0.06, 0.045)) < 1.0) col = vec3(0.95, 0.50, 0.55);
      for (int i = 0; i < 4; i++) {
        float a = -2.55 + float(i) * 0.66;
        if (length(q - vec2(cos(a) * 0.108, sin(a) * 0.088)) < 0.024) col = vec3(0.95, 0.50, 0.55);
      }
    }
  }
  return col;
}

/** One reel picture in a square from -1 to 1: 0 seven, 1 cherries, 2 diamond, 3 cat, 4 bell. */
vec3 reelSign(vec2 q, float id, vec3 bg) {
  vec3 col = bg;
  if (id < 0.5) {
    float s = max(box2(q, vec2(0.0, 0.56), vec2(0.56, 0.16)), step(abs(q.x - 0.10 - q.y * 0.52), 0.17) * step(abs(q.y + 0.05), 0.72));
    float o = max(box2(q, vec2(0.0, 0.56), vec2(0.66, 0.26)), step(abs(q.x - 0.10 - q.y * 0.52), 0.28) * step(abs(q.y + 0.05), 0.82));
    col = mix(col, vec3(1.2, 0.80, 0.12), o);
    col = mix(col, vec3(0.95, 0.02, 0.04), s);
  } else if (id < 1.5) {
    if (segDist(q, vec2(-0.36, -0.1), vec2(0.18, 0.72)) < 0.055 || segDist(q, vec2(0.38, -0.05), vec2(0.18, 0.72)) < 0.055) col = vec3(0.10, 0.45, 0.10);
    if (length(q - vec2(-0.36, -0.35)) < 0.34 || length(q - vec2(0.38, -0.28)) < 0.34) col = vec3(0.90, 0.02, 0.10);
    if (length(q - vec2(-0.46, -0.22)) < 0.08 || length(q - vec2(0.28, -0.15)) < 0.08) col = vec3(1.3);
  } else if (id < 2.5) {
    float d = abs(q.x) * 1.1 + abs(q.y) * 0.85;
    if (d < 0.74) col = mix(vec3(0.15, 0.55, 1.1), vec3(0.75, 1.0, 1.25), step(0.0, q.x + q.y * 0.4) * 0.6 + step(q.y, 0.1) * 0.3);
  } else if (id < 3.5) {
    vec2 a = vec2(abs(q.x), q.y);
    if (length(q / vec2(0.62, 0.52)) < 1.0 || insideTri(a, vec2(0.12, 0.42), vec2(0.60, 0.12), vec2(0.52, 0.80)) > 0.5) col = vec3(0.03, 0.03, 0.05);
    if (length((a - vec2(0.24, 0.06)) / vec2(0.13, 0.09)) < 1.0) col = vec3(0.75, 1.1, 0.15);
    if (length((a - vec2(0.24, 0.06)) / vec2(0.03, 0.08)) < 1.0) col = vec3(0.0);
    if (insideTri(q, vec2(-0.07, -0.12), vec2(0.07, -0.12), vec2(0.0, -0.20)) > 0.5) col = vec3(0.95, 0.45, 0.5);
  } else {
    float w = 0.24 + 0.36 * smoothstep(0.35, -0.5, q.y);
    if (abs(q.x) < w && abs(q.y - 0.05) < 0.55) col = vec3(1.15, 0.72, 0.10);
    if (length(q - vec2(0.0, -0.60)) < 0.13) col = vec3(0.75, 0.38, 0.04);
  }
  return col;
}

vec3 showReels(vec3 n, vec2 p, float facing, float t) {
  float lon = frontLon(n);
  float rf = (lon / TAU + 0.5) * 11.0;
  float reel = floor(rf);
  float x = fract(rf) * 2.0 - 1.0;
  float from = abs(reel - 5.0); // the three at the front stop first
  float stop_ = 4.6 + from * 0.9 + 0.4 * step(5.5, reel);
  // spins fast, then runs down onto a whole number
  float left = max(0.0, stop_ - t);
  float y = asin(clamp(n.y, -1.0, 1.0)) * 1.62 - 0.55 + left * (2.2 + 0.4 * from) * smoothstep(0.0, 1.0, left) + 0.12 * sin(left * 9.0) * step(left, 0.35) * left;
  float k = floor(y + 0.5);
  float id = abs(k) < 0.5 ? 0.0 : floor(hash12(vec2(k * 1.7, reel * 3.3 + 1.0)) * 4.99);
  vec2 q = vec2(x * 1.12, (fract(y + 0.5) - 0.5) * 2.1);
  float bulge = 0.62 + 0.38 * sqrt(max(0.0, 1.0 - x * x));
  float blur = smoothstep(0.4, 2.0, left);
  vec3 bg = vec3(0.92, 0.88, 0.80);
  vec3 col = mix(reelSign(q, id, bg), mix(bg, vec3(0.75, 0.25, 0.18), 0.5 + 0.5 * sin(y * TAU)), blur * 0.7);
  col *= bulge;
  col = mix(vec3(0.95, 0.62, 0.10), col, smoothstep(1.0, 0.93, abs(x)));
  float won = step(6.0, t) * step(abs(k), 0.5) * step(from, 1.5);
  col *= 1.0 + won * (0.35 + 0.35 * sin(t * 12.0));
  col = mix(col * 0.32, col, max(1.0 - step(6.0, t), max(won, step(1.5, from) * 0.6)));
  // the gold cap with its chasing bulbs, and the band under the reels
  float cap = smoothstep(0.80, 0.805, n.y);
  float bl = lon * 40.0 / TAU;
  float bulb = 1.0 - smoothstep(0.18, 0.32, length(vec2(fract(bl) - 0.5, (n.y - 0.84) * 14.0)));
  vec3 gold = mix(vec3(0.62, 0.05, 0.10), vec3(0.32, 0.02, 0.08), smoothstep(0.86, 1.0, n.y));
  gold += vec3(1.6, 1.2, 0.5) * bulb * (0.35 + 0.65 * step(0.5, fract((floor(bl) - floor(t * 6.0)) / 3.0)));
  col = mix(col, gold, cap);
  float vis = smoothstep(0.1, 0.35, facing) * smoothstep(6.0, 6.4, t);
  col = mix(col, vec3(1.5, 1.2, 0.3) * (0.7 + 0.3 * sin(t * 10.0)), textRow(p, 0.0, vec2(0.0, -0.02), 1.25) * vis);
  return col;
}

vec3 showSwirl(vec3 n, float t) {
  float r = acos(clamp(dot(n, uFront), -1.0, 1.0));
  float a = atan(dot(n, uUp), dot(n, uRight));
  float w = fbm3(n * 3.0 + vec3(0.0, 0.0, t * 0.08));
  float arm = a * 5.0 / TAU + r * 1.15 + w * 1.1 - t * 0.10;
  float k = floor(arm * 2.0) / 2.0 + smoothstep(0.35, 0.65, fract(arm * 2.0)) * 0.5;
  vec3 c = 0.52 + 0.55 * cos(TAU * (k * 0.4 + vec3(0.02, 0.36, 0.68)));
  float bleed = fbm3(n * 11.0 + w * 3.0);
  c = mix(c, vec3(1.0), smoothstep(0.60, 0.78, bleed) * 0.75);
  return c * (0.75 + 0.35 * bleed);
}

vec3 showMirror(vec3 n, float t) {
  vec3 q = rotY(n, t * 0.22);
  float el = asin(clamp(q.y, -1.0, 1.0));
  float rf = el * 13.0;
  float row = floor(rf);
  float nb = max(6.0, floor(82.0 * cos((row + 0.5) / 13.0)));
  float u = (atan(q.z, q.x) / TAU + 0.5) * nb;
  vec2 id = vec2(floor(u), row);
  vec2 f = abs(vec2(fract(u), fract(rf)) - 0.5);
  float h = hash12(id + 7.0);
  vec3 K = normalize(uFront + uUp * 0.9 - uRight * 0.4);
  float dif = max(dot(n, K), 0.0);
  vec3 col = mix(vec3(0.10, 0.11, 0.16), vec3(0.62, 0.66, 0.80), dif * (0.45 + 0.55 * h));
  // coloured lamps that sweep over it
  col += vec3(1.2, 0.10, 0.75) * pow(max(0.0, sin(dot(n, vec3(2.2, 1.0, 1.4)) * 2.0 + t * 0.9)), 6.0) * h;
  col += vec3(0.05, 0.75, 1.2) * pow(max(0.0, sin(dot(n, vec3(-1.6, 1.7, 2.0)) * 2.0 - t * 1.1)), 6.0) * fract(h * 7.0);
  col += vec3(2.4, 2.3, 2.1) * step(0.965, fract(h * 13.0 + t * 0.16)) * smoothstep(0.0, 0.5, dif + 0.35);
  return col * smoothstep(0.5, 0.42, max(f.x, f.y)) + 0.01;
}

vec3 showStars(vec3 n, float t) {
  float el = asin(clamp(n.y, -1.0, 1.0));
  float lon = atan(n.z, n.x);
  vec3 col = mix(vec3(0.01, 0.05, 0.20), vec3(0.0, 0.004, 0.04), smoothstep(-0.4, 1.1, el));
  // slow curtains of ice blue
  float veil = fbm2(vec2(sin(lon) * 3.0 + t * 0.06, cos(lon) * 3.0)) ;
  float cur = 0.5 + 0.5 * sin(lon * 6.0 + veil * 9.0 + t * 0.3);
  col += vec3(0.05, 0.45, 0.75) * pow(cur, 4.0) * smoothstep(-0.45, 0.2, el) * smoothstep(1.25, 0.3, el) * 0.75;
  // the fall: every line of longitude lets a star go, over and over
  float L = 130.0;
  float lf = (lon / TAU + 0.5) * L;
  float id = floor(lf);
  float sp = 0.16 + 0.22 * hash12(vec2(id, 2.0));
  float hd = 1.5 - fract(t * sp + hash12(vec2(id, 5.0))) * 2.3;
  float tail = el - hd;
  float thin = 1.0 - smoothstep(0.02, 0.10, abs(fract(lf) - 0.5) * max(cos(el), 0.1));
  col += vec3(0.65, 0.90, 1.20) * thin * step(0.0, tail) * exp(-tail * 5.0) * 1.5;
  // the still ones
  vec3 sc = n * 46.0;
  float st = step(0.985, hash13(floor(sc))) * (1.0 - smoothstep(0.1, 0.42, length(fract(sc) - 0.5)));
  col += vec3(1.5) * st * (0.5 + 0.5 * sin(t * 3.0 + hash13(floor(sc) + 2.0) * 40.0));
  return col;
}

vec3 showLava(vec3 n, float t) {
  vec3 col = mix(vec3(0.32, 0.02, 0.26), vec3(0.02, 0.02, 0.16), clamp(n.y * 0.7 + 0.35, 0.0, 1.0));
  float field = 0.0;
  for (int i = 0; i < 10; i++) {
    float fi = float(i);
    float y = -0.55 + 1.5 * (0.5 + 0.5 * sin(t * (0.16 + 0.03 * mod(fi, 4.0)) + fi * 1.9));
    float a = fi * 2.399 + 0.25 * sin(t * 0.2 + fi);
    float r = sqrt(max(0.05, 1.0 - y * y));
    vec3 c = normalize(vec3(cos(a) * r, y, sin(a) * r));
    float d = 1.0 - dot(n, c);
    field += (0.018 + 0.010 * mod(fi, 3.0)) / (d + 0.006);
  }
  field += 0.55 * smoothstep(-0.12, -0.36, n.y) + 0.35 * smoothstep(0.90, 1.0, n.y);
  float body = smoothstep(0.86, 0.94, field);
  vec3 wax = mix(vec3(1.25, 0.16, 0.02), vec3(1.35, 0.85, 0.12), smoothstep(0.9, 2.4, field));
  col += vec3(0.75, 0.10, 0.12) * smoothstep(0.30, 0.90, field) * 0.55;
  return mix(col, wax, body);
}
`;

/** The order they play in, with what each one throws on the ground round the dome (its average colour, 0 to 1). */
export const REAL_SHOWS: ReadonlyArray<{ name: string; spill: readonly [number, number, number] }> = [
  { name: 'eye', spill: [0.78, 0.74, 0.7] },
  { name: 'yarn', spill: [0.75, 0.14, 0.17] },
  { name: 'earth', spill: [0.14, 0.26, 0.5] },
  { name: 'facets', spill: [0.55, 0.14, 0.62] },
  { name: 'bowl', spill: [0.12, 0.52, 0.68] },
  { name: 'moon', spill: [0.5, 0.5, 0.5] },
  { name: 'reels', spill: [0.8, 0.52, 0.3] },
  { name: 'swirl', spill: [0.62, 0.56, 0.56] },
  { name: 'cat', spill: [0.72, 0.2, 0.62] },
  { name: 'mirror', spill: [0.4, 0.34, 0.6] },
  { name: 'stars', spill: [0.06, 0.26, 0.5] },
  { name: 'ball', spill: [0.75, 0.32, 0.08] },
  { name: 'lava', spill: [0.7, 0.18, 0.16] },
  { name: 'fireworks', spill: [0.34, 0.24, 0.4] },
];

/** The words the shows carry (the title sheet's four rows). */
export const REAL_ROWS: ReadonlyArray<readonly [string, string]> = [
  ['JACKPOT', '900 104px Impact, "Arial Black", sans-serif'],
  ['', 'bold 96px Arial, sans-serif'],
  ['SMOKING CAT SIMULATOR', '900 84px Impact, "Arial Black", sans-serif'],
  ['', 'bold 96px Arial, sans-serif'],
];

/** Each picture's own functions and the call that draws it, in the order of REAL_SHOWS. */
const DRAW: ReadonlyArray<readonly [fns: string, call: string]> = [
  [pick('vec3 showEye('), 'showEye(n, t)'],
  [pick('vec3 showYarn(', OWN), 'showYarn(n, t)'],
  [pick('vec3 showEarth('), 'showEarth(n, t, ndv)'],
  [pick('vec3 showFacets(', OWN), 'showFacets(n, t)'],
  [pick('vec3 showBowl(', OWN), 'showBowl(n, p, facing, t)'],
  [pick('vec3 showMoon('), 'showMoon(n, t, ndv)'],
  [pick('vec3 reelSign(', OWN) + pick('vec3 showReels(', OWN), 'showReels(n, p, facing, t)'],
  [pick('vec3 showSwirl(', OWN), 'showSwirl(n, t)'],
  [pick('vec3 showCat('), 'showCat(n, p, facing, t)'],
  [pick('vec3 showMirror(', OWN), 'showMirror(n, t)'],
  [pick('vec3 showStars(', OWN), 'showStars(n, t)'],
  [pick('vec3 showBall('), 'showBall(n, t)'],
  [pick('vec3 showLava(', OWN), 'showLava(n, t)'],
  [pick('vec3 showFireworks('), 'showFireworks(n, t)'],
];

/** The shader text of one picture alone: what they all use, its own functions and `show`. */
export function realLib(i: number): string {
  const [fns, call] = DRAW[i];
  return /* glsl */ `
${HEAD}
const float PI_ = 3.14159265359;
${pick('float frontLon(', OWN)}
${fns}
const int MINE = ${i};
vec3 show(vec3 n, float t, float ndv) {
  vec2 p = vec2(dot(n, uRight), dot(n, uUp));
  float facing = dot(n, uFront);
  return ${call};
}
`;
}

/** One picture per light: behind the moving edge the next one, ahead of it the one that is going. A light that is the other picture's is left to the other's mesh. */
export const REAL_PICK = `  float edgeAt = 0.5 + 0.42 * dot(ns, normalize(vec3(uRight.x, 0.55, uRight.z))) + 0.10 * (hash13(floor(nc * 90.0)) - 0.5);
  bool nextOne = uMix > 0.001 && edgeAt < uMix * 1.2 - 0.1;
  if ((nextOne ? uShowB : uShowA) != MINE) discard;
  vec3 img = show(ns, nextOne ? uTB : uTA, ndv);
  img += vec3(0.9, 0.95, 1.0) * uMix * (1.0 - uMix) * 4.0 * exp(-abs(edgeAt - (uMix * 1.2 - 0.1)) * 60.0);
`;
