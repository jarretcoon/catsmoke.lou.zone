import { SKIN_FRAG as OLD_SKIN_FRAG } from '../sphereShaders';
import { SHELL, bandHeight, m } from './spec';

/**
 * The Exosphere's shaders (true size). One draw: a spherical zone from the skin's lower edge over the top, lit like the real thing:
 *
 *  - by day a dark charcoal mesh (the unlit LED pucks and their frames, a fine grid you only see as moire from afar), over it the steel
 *    diagrid (triangles about 58 ft a side in 10 horizontal ring bands) whose ribs catch the sun in streaks;
 *  - by night the pucks light up (8.3 in apart, resolved only when close enough to tell them apart) with the show on them (slice S1b).
 *
 * Everything geometric is computed from the direction from the dome's centre, so nothing here is a texture and the dome can be any size.
 */

const R = m(SHELL.R);
const E0 = -Math.asin((SHELL.centreY - SHELL.skinFromY) / SHELL.R); // the lower edge's elevation (radians, negative)
const SIDE = (m(bandHeight()) * 2) / Math.sqrt(3);
const NL = Math.round((2 * Math.PI * R) / m(SHELL.puckPitch));

const f = (n: number): string => n.toFixed(5);

/**
 * The show library: the old skin shader up to its `main` (uniforms, noise, the eight shows, `showById`). It stays the one copy until the
 * cutover (slice S8) deletes sphereShaders.ts and moves this text here.
 */
const LIB = OLD_SKIN_FRAG.slice(0, OLD_SKIN_FRAG.indexOf('void main()'));

export const SKIN_VERT = /* glsl */ `
varying vec3 vDir;
varying vec3 vWPos;
#include <fog_pars_vertex>
void main() {
  vDir = normalize(position);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWPos = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

/** What the skin shader needs to know about the dome: everything else is computed from the direction from its centre. */
export interface SkinGeom {
  /** The dome's radius (m). */
  R: number;
  /** The skin's lower edge as an elevation (rad, negative). */
  E0: number;
  /** Rings of triangles from the lower edge to the top. */
  bands: number;
  /** The diagrid triangle's side (m). */
  side: number;
  /** Pucks around a great circle. */
  nl: number;
  /** Half the width of a diagonal rib and of a ring member (m). */
  ribW: number;
  ringW: number;
}

/** The Exosphere's fragment shader for a dome of this size: the true-size one is `SKIN_FRAG`; today's smaller dome (sphere.ts) calls this with its own radius. */
export function skinFrag(g: SkinGeom): string {
  return /* glsl */ `
${LIB}
uniform vec3 uSun;
uniform float uFine; // 1: by day the dome as it photographs, a fine grey lattice with the big steel faint. Unset (0) leaves it as it was
const float PI = 3.14159265359;
const float R = ${f(g.R)};          // the shell's radius (m)
const float E0 = ${f(g.E0)};        // the skin's lower edge, as an elevation (rad)
const float BANDS = ${f(g.bands)};
const float SIDE = ${f(g.side)};    // the diagrid triangle's side (m)
const float NL = ${f(g.nl)};        // pucks around a great circle
const float RIBW = ${f(g.ribW)};          // half the width of a diagonal steel rib (m): dark steel between the lit triangles
const float RINGW = ${f(g.ringW)};         // half the width of a ring member (m)

void main() {
  vec3 n = normalize(vDir);
  vec3 V = normalize(uCam - vWPos);
  float ndv = max(dot(n, V), 0.0);
  float e = asin(clamp(n.y, -1.0, 1.0));
  float lon = atan(n.z, n.x);

  // ---- the pucks: rings of latitude, each ring holding as many as fit (even spacing like the real skin)
  float rowF = e * NL / TAU;
  float row = floor(rowF);
  float latc = (row + 0.5) * TAU / NL;
  float nr = max(8.0, floor(NL * cos(latc)));
  float uF = (lon / TAU + 0.5) * nr;
  float lon2 = atan(-n.z, -n.x);
  float dLon = min(fwidth(lon), fwidth(lon2));
  float px = max(dLon * nr / TAU, fwidth(rowF)); // pixels per puck
  float vis = clamp(0.5 / max(px, 1e-4) - 1.2, 0.0, 1.0); // 1 when the pucks can be told apart
  vec2 pf = vec2(fract(uF) - 0.5, fract(rowF) - 0.5);
  float aa = clamp(px * 1.2, 0.03, 0.3);
  float puck = 1.0 - smoothstep(0.3 - aa, 0.3 + aa, length(pf));

  // ---- the diagrid: ring bands, each a row of triangles (the rings are offset half a cell from band to band)
  float span = PI * 0.5 - E0;
  float bandF = (e - E0) / span * BANDS;
  float band = clamp(floor(bandF), 0.0, BANDS - 1.0);
  float v = clamp(bandF - band, 0.0, 1.0);
  float ec = E0 + (band + 0.5) * span / BANDS;
  float nb = max(5.0, floor(TAU * R * cos(ec) / SIDE + 0.5));
  float W = TAU * R * cos(ec) / nb;  // a cell's width (m)
  float H = span * R / BANDS;        // a band's height (m)
  float u = (lon / TAU + 0.5) * nb - 0.5 * mod(band, 2.0);
  float k = sqrt(H * H + 0.25 * W * W);
  float d1 = abs(fract(u - 0.5 * v + 0.5) - 0.5) * W * H / k; // the "/" ribs
  float d2 = abs(fract(u + 0.5 * v + 0.5) - 0.5) * W * H / k; // the "\\" ribs
  float dr = min(d1, d2);
  float dring = min(v, 1.0 - v) * H;
  float aaR = fwidth(dr) * 0.8 + 1e-4;
  float aaG = fwidth(dring) * 0.8 + 1e-4;
  float rib = 1.0 - smoothstep(RIBW - aaR, RIBW + aaR, dr);
  float seam = 1.0 - smoothstep(RINGW - aaG, RINGW + aaG, dring);
  float steelM = max(rib, seam);

  // ---- the fine mesh: the pucks' extrusions read from afar as a grid of small diamonds, and each band is faintly panelled
  float cell = 1.3; // m
  float u2 = lon * R * cos(e) / cell;
  float v2 = e * R / cell;
  float fm1 = abs(fract((u2 + v2) * 0.5 + 0.5) - 0.5);
  float fm2 = abs(fract((u2 - v2) * 0.5 + 0.5) - 0.5);
  float fineAA = fwidth(v2) * 0.9 + 1e-3;
  float fine = (1.0 - smoothstep(0.06, 0.06 + fineAA, min(fm1, fm2))) * (1.0 - smoothstep(0.35, 0.8, fwidth(v2)));
  float sub = abs(fract(bandF * 7.0 + 0.5) - 0.5) * H / 7.0; // the LED panel rows: seven faint seams in every band
  float subM = (1.0 - smoothstep(0.07, 0.07 + fwidth(sub) * 0.9 + 1e-3, sub)) * (1.0 - smoothstep(0.35, 0.8, fwidth(v2)));

  // ---- the surface: dark LED glass in aluminium frames (resolved close up, an average from afar), steel over it
  vec3 pk = vec3(0.030, 0.032, 0.037);
  vec3 frame = vec3(0.150, 0.155, 0.165);
  vec3 surf = mix(frame, pk, puck);
  surf = mix(mix(frame, pk, 0.64), surf, vis);
  surf = mix(surf, surf * 1.6 + 0.015, max(fine * 0.4, subM * 0.3));
  vec3 steel = mix(vec3(0.20, 0.21, 0.225), vec3(0.25, 0.26, 0.28), seam);
  vec3 glass = surf; // the dark LED glass alone
  surf = mix(surf, steel, steelM);

  // ---- daylight: the sun on a sphere, sky from above, streaks of sun on the ribs. The glass stays gloss black (it mirrors the sky only at the rim); the steel is what the sun shows
  float lit = max(dot(n, uSun), 0.0);
  float sky = 0.38 + 0.62 * (0.5 + 0.5 * n.y);
  vec3 col = mix(glass * (0.05 + 0.26 * lit), steel * (0.40 + 1.30 * lit), steelM) * sky * uDay;
  // a lattice six times finer than the big triangles, which gives way to its own average when it is under a pixel
  float q1 = abs(fract((u - 0.5 * v) * 6.0 + 0.5) - 0.5) * W * H / k / 6.0;
  float q2 = abs(fract((u + 0.5 * v) * 6.0 + 0.5) - 0.5) * W * H / k / 6.0;
  float q3 = abs(fract(v * 6.0 + 0.5) - 0.5) * H / 6.0;
  float qd = min(min(q1, q2), q3);
  float wire = 1.0 - smoothstep(0.07, 0.07 + fwidth(qd) * 0.9 + 1e-3, qd);
  wire = mix(wire, 0.16, smoothstep(0.25, 0.9, fwidth(q3)));
  // the floors behind the mesh show as broad pale and dark hoops
  float hoop = smoothstep(0.55, 0.8, 0.5 + 0.5 * sin(v * TAU)) * (1.0 - smoothstep(0.5, 1.5, fwidth(v) * TAU));
  vec3 grey = mix(vec3(0.052, 0.055, 0.062) * (1.0 + 0.55 * hoop), vec3(0.19, 0.20, 0.22), max(wire, steelM * 0.12));
  col = mix(col, grey * (0.42 + 1.15 * lit) * sky, uFine * uDay);
  vec3 Rf = reflect(-uSun, n);
  float spec = pow(max(dot(Rf, V), 0.0), 5.0);
  col += vec3(1.0, 0.96, 0.88) * spec * (0.01 + 0.30 * steelM * (1.0 - 0.8 * uFine) + 0.05 * fine + 0.02 * subM) * uDay * (0.6 + 0.4 * lit);

  // ---- the show on the pucks (by day it is drowned: uBright is low), seen through the gaps of the steel
  float lonc = ((floor(uF) + 0.5) / nr - 0.5) * TAU;
  vec3 nc = vec3(cos(latc) * cos(lonc), sin(latc), cos(latc) * sin(lonc));
  vec3 ns = normalize(mix(n, nc, vis));
  vec3 img = showById(uShowA, ns, uTA, ndv);
  if (uMix > 0.001) img = mix(img, showById(uShowB, ns, uTB, ndv), uMix);
  img = max(img, vec3(0.0));
  float fill = mix(1.0, puck * 1.9, vis);
  // at night the glowing pucks cover the steel behind them (the real dome is one continuous picture after dark; the dark triangles some shows paint are content)
  float steelN = steelM * uDay;
  col += img * uBright * fill * (1.0 - steelN);
  col += img * uBright * 0.05 * steelN; // by day the steel catches a little of the light of the panels beside it
  col += surf * 0.06 * (1.0 - uDay);

  // The glass over the LEDs mirrors the sky at grazing angles (fogColor is the sky tint)
  #ifdef USE_FOG
  col += fogColor * pow(1.0 - ndv, 4.0) * uDay * 0.22;
  #endif
  col = min(col, vec3(3.0));
  gl_FragColor = vec4(col, 1.0);
  #ifdef USE_FOG
  #ifdef FOG_EXP2
    float fd = vFogDepth * fogDensity * 0.45;
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 1.0 - exp(-fd * fd));
  #endif
  #endif
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
}

/** The true-size skin (the lab). */
export const SKIN_FRAG = skinFrag({ R, E0, bands: SHELL.ringBands, side: SIDE, nl: NL, ribW: 0.4, ringW: 0.55 });
