import * as THREE from 'three';
import { moonLitFraction } from './sunPath';
import type { WeatherState } from './weather';
import { HABOOB_GLSL, haboobAmount, haboobBearing } from './haboob';

/** Everything the sky needs to know for one frame. */
export interface SkyFrame {
  top: THREE.Color;
  horizon: THREE.Color;
  /** The sun's real direction (below the horizon at night: the dusk and dawn glow hang on it). */
  sunDir: THREE.Vector3;
  sunColor: THREE.Color;
  /** The moon's direction (may be below the horizon) and its age in days. */
  moonDir: THREE.Vector3;
  moonAge: number;
  night: number;
  sunset: number;
  time: number;
  weather: WeatherState;
}

/**
 * The sky dome, drawn after the opaque scene so its shader only runs on the pixels you can actually see sky in
 * (a street-level view is mostly buildings, the dome used to shade every pixel and then be painted over).
 *
 *  - the sun: a hot disc with a limb, a corona and a glare, reddened and swollen near the horizon, hidden by cloud and
 *    dulled by dust; a warm glow on the sun's side of the horizon at dusk and a pink band opposite it;
 *  - the moon: the real phase for the date (a lit limb pointing at the sun, a dim earthshine on the rest), a halo
 *    scaled by how much of it is lit, behind the clouds;
 *  - two cloud layers that drift with the wind (`WeatherState.cloudOffset`): high wind-combed streaks and a deck of
 *    cumulus with lit tops and shadowed bases (a second sample toward the sun gives the lighting), orange-pink under
 *    them at sunset, dark and city-lit at night, and a heavy storm deck with flashes of lightning inside it;
 *  - light-polluted stars: only the brightest few, none through cloud.
 */
const WORLD_UP = new THREE.Vector3(0, 1, 0);

export class SkyDome {
  readonly mesh: THREE.Mesh;
  private readonly uniforms = {
    top: { value: new THREE.Color(0x2b6fd0) },
    horizon: { value: new THREE.Color(0xbcd8f0) },
    sunDir: { value: new THREE.Vector3(0.4, 0.6, 0.3).normalize() },
    sunColor: { value: new THREE.Color(0xfff2d0) },
    moonDir: { value: new THREE.Vector3(0.45, 0.42, 0.78).normalize() },
    moonRight: { value: new THREE.Vector3(1, 0, 0) },
    moonUp: { value: new THREE.Vector3(0, 1, 0) },
    moonL: { value: new THREE.Vector3(0, 0, 1) },
    moonLit: { value: 1 },
    night: { value: 0 },
    sunset: { value: 0 },
    time: { value: 0 },
    cover: { value: 0.1 },
    overcast: { value: 0 },
    dust: { value: 0 },
    lightning: { value: 0 },
    anvil: { value: 0 },
    anvilAz: { value: 3.46 },
    wall: { value: 0 },
    wallAz: { value: 3.64 },
    cloudOff: { value: new THREE.Vector2() },
    octaves: { value: 4 },
  };
  private readonly moonDirOut = new THREE.Vector3();

  constructor(radius = 480) {
    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_Position = p.xyww;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 top; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 sunColor;
        uniform vec3 moonDir; uniform vec3 moonRight; uniform vec3 moonUp; uniform vec3 moonL; uniform float moonLit;
        uniform float night; uniform float sunset; uniform float time;
        uniform float cover; uniform float overcast; uniform float dust; uniform float lightning;
        uniform float anvil; uniform float anvilAz; uniform float wall; uniform float wallAz;
        uniform vec2 cloudOff; uniform float octaves;
        varying vec3 vDir;
        float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453); }
        float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x), u.y);
        }
        float fbm(vec2 p) {
          float v = 0.0; float a = 0.5;
          for (int i = 0; i < 5; i++) {
            if (float(i) >= octaves) break;
            v += a * noise(p); p = p * 2.03 + vec2(17.1, 9.3); a *= 0.5;
          }
          return v;
        }
        // angle between two unit vectors, accurate for the tiny angles of a sun disc
        float angBetween(vec3 a, vec3 b) { return sqrt(max(2.0 * (1.0 - dot(a, b)), 0.0)); }

        ${HABOOB_GLSL}

        // A thunderhead on the horizon: a cauliflower tower that spreads into a flat anvil at the top of the storm.
        // d is the view direction, az the cell's bearing, topH its height and spread the anvil's half-width (radians).
        // Returns the density; vf is this pixel's height as a fraction of the cell's top, rim how near the edge it is, shaft
        // the rain curtain hanging from the base.
        float thunderhead(vec3 d, float az, float topH, float spread, out float vf, out float rim, out float shaft, out float lat) {
          float elev = asin(clamp(d.y, -1.0, 1.0));
          float du = atan(d.z, d.x) - az;
          du = mod(du + 3.14159265, 6.2831853) - 3.14159265;
          du *= cos(elev);
          vf = elev / topH;
          rim = 0.0; shaft = 0.0; lat = 0.0;
          if (vf < -0.02 || vf > 1.2 || abs(du) > spread * 1.4) return 0.0;
          float f = clamp(vf, 0.0, 1.0);
          float tower = 0.12 + 0.045 * smoothstep(0.0, 0.7, f);
          float halfW = mix(tower, spread, smoothstep(0.6, 0.9, f));
          float billow = fbm(vec2(du * 22.0, elev * 22.0) + vec2(time * 0.012, 0.0));
          float lump = noise(vec2(du * 55.0, elev * 55.0));
          float w = halfW * (0.78 + 0.5 * billow) * (0.94 + 0.12 * lump);
          float side = abs(du) / max(w, 1e-3);
          rim = smoothstep(0.35, 1.0, side);
          lat = clamp(du / max(w, 1e-3), -1.0, 1.0);
          // the rain curtain under the cell: grey streaks hanging from its base, inside the tower's width
          shaft = (1.0 - smoothstep(0.0, 0.42, f)) * (1.0 - smoothstep(0.75, 1.1, abs(du) / (tower * 1.15)))
                * (0.35 + 0.65 * noise(vec2(du * 90.0, elev * 5.0 + time * 0.05)));
          // the flat top: cut off sharply where the storm meets the tropopause
          return (1.0 - smoothstep(0.7, 1.0, side)) * (1.0 - smoothstep(0.93, 1.0, f + 0.05 * billow)) * smoothstep(-0.02, 0.02, vf);
        }

        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, -0.2, 1.0);
          float hp = max(h, 0.0);
          vec3 sd = normalize(sunDir);
          float s = dot(d, sd);
          float dayAmt = 1.0 - night;

          // ---- gradient: haze thickens toward the horizon, much more with dust in the air
          vec3 col = mix(horizon, top, pow(hp, mix(0.55, 0.32, dust)));
          // city glow on the horizon at night (the Strip lights up the haze); a storm deck bounces it back down
          #ifdef TRUE_SIZE
          // as night photos of Las Vegas: near black overhead, the city's warm glow lying low on the horizon
          col += night * vec3(0.23, 0.13, 0.058) * pow(1.0 - hp, 12.0) * (1.0 + overcast * 0.6);
          #else
          col += night * vec3(0.32, 0.16, 0.28) * pow(1.0 - hp, 6.0) * (1.0 + overcast * 0.6);
          #endif
          // a layer of haze lying in the valley: a pale, slightly warm ribbon with a soft top edge, over the feet of the ranges
          float ribbon = exp(-pow((h - 0.04) / 0.05, 2.0));
          col = mix(col, horizon * 1.1 + vec3(0.04, 0.025, 0.0), ribbon * (0.3 + 0.4 * dust) * dayAmt * (1.0 - overcast * 0.6));
          // dusk: a warm glow on the sun's side of the horizon, the pink Belt of Venus opposite it
          float horizonBand = exp(-hp * 5.0);
          col += sunColor * pow(max(s, 0.0), 3.0) * horizonBand * sunset * 0.55;
          col += vec3(0.42, 0.24, 0.36) * pow(max(-s, 0.0), 1.5) * exp(-hp * 7.0) * sunset * 0.5 * (1.0 - overcast);
          // the broad bright patch around the sun, widening in dust
          float sunUp = smoothstep(-0.16, 0.06, sd.y);
          col += sunColor * (pow(max(s, 0.0), 12.0) * 0.35 + pow(max(s, 0.0), 3.0) * dust * 0.28) * sunUp * dayAmt;

          // ---- the sun: disc, limb, corona, glare (the disc swells and reddens low down)
          float sAng = angBetween(d, sd);
          float rs = mix(0.011, 0.018, pow(1.0 - clamp(sd.y * 1.6, 0.0, 1.0), 2.0));
          float disc = 1.0 - smoothstep(rs * 0.9, rs, sAng);
          float limb = 1.0 - 0.3 * pow(clamp(sAng / rs, 0.0, 1.0), 2.0);
          float corona = exp(-sAng * 14.0) * 0.55 + exp(-sAng * 4.0) * 0.14;
          float sunVis = smoothstep(-0.012, 0.02, d.y) * sunUp * (1.0 - dust * 0.55) * (1.0 - overcast);
          vec3 sunLight = sunColor * (disc * limb * 9.0 + corona * 1.6) * sunVis;

          // ---- the moon: phase from the date, lit limb toward the sun, earthshine on the dark part
          vec3 moonCol = vec3(0.0);
          float mAng = angBetween(d, moonDir);
          float mr = 0.021;
          float moonUpMask = smoothstep(-0.01, 0.03, d.y);
          if (mAng < mr * 6.0) {
            vec2 q = vec2(dot(d, moonRight), dot(d, moonUp)) / mr;
            float r2 = dot(q, q);
            float edge = 1.0 - smoothstep(0.93, 1.0, sqrt(r2));
            vec3 n = vec3(q, sqrt(max(1.0 - r2, 0.0)));
            float litSide = smoothstep(-0.04, 0.1, dot(n, moonL));
            float maria = 0.78 + 0.22 * noise(q * 2.6 + 3.0) * (0.6 + 0.4 * noise(q * 7.0));
            float limbDark = 0.78 + 0.22 * n.z;
            vec3 face = vec3(1.0, 0.97, 0.9) * (0.035 + litSide * 1.9) * maria * limbDark;
            moonCol += face * edge;
          }
          // halo: scaled by how much of the moon is lit
          moonCol += vec3(0.25, 0.23, 0.3) * pow(max(dot(d, moonDir), 0.0), 260.0) * moonLit;
          moonCol += vec3(0.05, 0.045, 0.065) * pow(max(dot(d, moonDir), 0.0), 28.0) * moonLit;
          moonCol *= night * moonUpMask * (1.0 - dust * 0.4);

          // ---- stars: light pollution leaves only the brightest few, none low down, none through cloud
          vec3 cell = floor(d * 230.0);
          float r = hash(cell);
          float starOn = step(0.9985, r) * smoothstep(0.14, 0.6, h);
          float magn = hash(cell + 3.0);
          float bright = (magn > 0.85 ? 1.0 : 0.22 + 0.25 * magn);
          float tw = 0.65 + 0.35 * sin(time * (2.0 + 3.0 * hash(cell + 2.0)) + hash(cell + 1.0) * 30.0);
          vec3 tint = mix(vec3(0.8, 0.88, 1.0), vec3(1.0, 0.9, 0.78), hash(cell + 5.0));
          vec3 stars = tint * starOn * bright * tw * night * 0.85;
          float moonClear = smoothstep(mr * 2.0, mr * 6.0, mAng);

          vec3 behind = col + sunLight + (moonCol + stars * moonClear);

          // ---- clouds (over everything above)
          float cloudA = 0.0;
          vec3 cloudCol = vec3(0.0);
          if (h > -0.02) {
            float ph = max(h, 0.0);
            // high streaks: wind-combed cirrus
            vec2 cp = d.xz / (ph + 0.08) * 0.9 + cloudOff * 0.45;
            float c1 = fbm(cp * vec2(1.0, 2.6));
            float cirrus = smoothstep(0.55 - cover * 0.1, 0.85, c1) * smoothstep(0.02, 0.25, ph) * (0.35 + 0.35 * cover);
            // the main deck: cumulus with lit tops and shaded bases
            vec2 mp = d.xz / (ph + 0.13) * 0.62 + cloudOff;
            // billowy: the big shapes plus a crisp little-lump octave so the edges curl instead of fading
            float f = fbm(mp) + (noise(mp * 6.3 + 2.0) - 0.5) * 0.2;
            float thresh = mix(0.74, 0.34, cover);
            float dens = smoothstep(thresh, thresh + 0.11, f) * smoothstep(0.0, 0.14, ph);
            vec2 toSun = normalize(sd.xz + vec2(1e-4, 0.0));
            float f2 = fbm(mp + toSun * 0.09) + (noise((mp + toSun * 0.09) * 6.3 + 2.0) - 0.5) * 0.2;
            float thick = smoothstep(thresh, thresh + 0.3, f);
            float shade = clamp(0.62 + (f - f2) * 5.0, 0.0, 1.0);
            // lit side (sun, sky), shaded base (sky ambient dimmed), the rim brightest right by the sun
            vec3 ambient = mix(top, horizon, 0.55) * 0.95;
            vec3 litCol = mix(vec3(1.0), sunColor, 0.35) * (1.0 + pow(max(s, 0.0), 6.0) * 0.8);
            vec3 dayCloud = mix(ambient * (0.86 - thick * 0.22), litCol * 1.1, shade);
            dayCloud = mix(dayCloud, horizon * 1.25 + sunColor * 0.25, sunset * (0.65 - shade * 0.25) * (0.5 + 0.5 * exp(-ph * 2.0)));
            dayCloud = mix(dayCloud, vec3(dot(dayCloud, vec3(0.333))) * vec3(1.0, 0.97, 0.9), dust * 0.4);
            // night: dark cloud lit from below by the Strip, a silver edge from the moon
            vec3 nightCloud = vec3(0.045, 0.04, 0.07) + vec3(0.2, 0.1, 0.17) * exp(-ph * 2.4) * (0.45 + thick * 0.5);
            nightCloud += vec3(0.5, 0.52, 0.6) * pow(max(dot(d, moonDir), 0.0), 14.0) * moonLit * (1.0 - thick * 0.5) * 0.5;
            vec3 deckCol = mix(dayCloud, nightCloud, night);
            float deckA = dens * mix(0.82, 0.96, cover);
            cloudCol = deckCol;
            cloudA = deckA;
            // cirrus rides above: brighter and thinner than the deck
            vec3 cirrCol = mix(mix(vec3(1.0), sunColor, 0.35) * (1.0 + pow(max(s, 0.0), 6.0) * 0.6), vec3(0.16, 0.1, 0.16), night);
            cirrCol = mix(cirrCol, horizon * 1.3, sunset * 0.5);
            float cirrA = cirrus * (1.0 - deckA) * mix(0.55, 0.35, night);
            cloudCol = (cloudCol * deckA + cirrCol * cirrA) / max(deckA + cirrA, 1e-4);
            cloudA = deckA + cirrA;

            // storm: a heavy dark deck over the whole sky, thinner at the horizon where the rain shafts are
            float storm = overcast * smoothstep(-0.02, 0.18, h);
            if (storm > 0.001) {
              float sv = fbm(d.xz / (ph + 0.2) * 0.45 + cloudOff * 0.7);
              vec3 stormDay = mix(vec3(0.22, 0.24, 0.29), vec3(0.5, 0.52, 0.56), sv) * (0.35 + 0.65 * dayAmt);
              vec3 stormNight = vec3(0.045, 0.04, 0.065) + vec3(0.2, 0.1, 0.17) * exp(-ph * 1.6) * (0.4 + sv * 0.6);
              vec3 stormCol = mix(stormDay, stormNight, night);
              stormCol = mix(stormCol, horizon * 0.85, sunset * 0.35);
              float stormA = storm * 0.94;
              cloudCol = mix(cloudCol, stormCol, stormA / max(cloudA + stormA * (1.0 - cloudA), 1e-4));
              cloudA = cloudA + stormA * (1.0 - cloudA);
            }
            // thunderheads on the horizon: a big cell over the Spring Mountains (the monsoon builds there) and a smaller one far off
            if (anvil > 0.01) {
              float vf; float rim; float shaft; float lat;
              for (int k = 0; k < 2; k++) {
                float az = anvilAz + (k == 0 ? 0.0 : 2.2);
                float sz = k == 0 ? 1.0 : 0.55;
                float hd = thunderhead(d, az, (0.13 + 0.17 * anvil) * sz, (0.2 + 0.2 * anvil) * sz, vf, rim, shaft, lat);
                float headA = max(hd * min(1.0, anvil * 1.4), shaft * anvil * (0.25 + 0.5 * overcast) * 0.7);
                if (headA > 0.002) {
                  float lightF = smoothstep(0.05, 1.0, vf);
                  float facing = 0.5 + 0.5 * dot(normalize(d.xz + 1e-4), normalize(sd.xz + 1e-4)); // 1: the cell is toward the sun
                  // which flank the sun is on: that side of the tower is lit, the other in its own shade
                  float sdu = mod(atan(sd.z, sd.x) - az + 3.14159265, 6.2831853) - 3.14159265;
                  float sideLit = 0.5 + 0.5 * lat * (sdu > 0.0 ? 1.0 : -1.0);
                  float bl = fbm(vec2(atan(d.z, d.x) * 26.0, ph * 26.0 + 7.0));
                  vec3 headDay = mix(vec3(0.27, 0.29, 0.36), vec3(1.0, 0.98, 0.95) * (1.0 - overcast * 0.25), lightF * (0.65 + 0.35 * (1.0 - facing * 0.6)));
                  headDay *= (0.82 + 0.3 * bl) * (0.78 + 0.22 * sideLit);
                  headDay = mix(headDay, vec3(0.2, 0.21, 0.27), overcast * (1.0 - lightF) * 0.7);
                  headDay += sunColor * pow(rim, 2.0) * facing * facing * 0.35 * lightF;           // the silver edge, sun behind
                  // dusk: a purple-grey body, a rosy top, and the flank toward the low sun burning orange
                  vec3 body = mix(vec3(0.19, 0.13, 0.23), vec3(0.46, 0.3, 0.4), lightF);
                  vec3 sunHit = mix(sunColor, horizon * 1.3, 0.2) * 1.25;
                  vec3 duskHead = mix(body, sunHit, sideLit * sideLit * (0.25 + 0.75 * lightF) * 0.75) * (0.9 + 0.2 * bl);
                  duskHead += sunHit * pow(rim, 1.5) * (0.25 + 0.75 * facing) * (0.3 + 0.7 * lightF) * 0.55;   // a bright rim: the cell is backlit
                  headDay = mix(headDay, duskHead, sunset * 0.88);
                  vec3 headNight = vec3(0.04, 0.038, 0.06) + vec3(0.2, 0.1, 0.17) * (1.0 - lightF) * 0.8 * (0.5 + 0.5 * bl);
                  vec3 headCol = mix(headDay, headNight, night);
                  headCol = mix(headCol, vec3(0.2, 0.22, 0.27) * (1.0 - 0.8 * night), shaft * 0.6);   // the rain curtain
                  headCol += lightning * vec3(0.6, 0.66, 1.0) * (0.3 + 0.7 * bl) * 1.2;               // lightning inside the cell
                  headA *= 0.95;
                  cloudCol = mix(cloudCol, headCol, headA / max(cloudA + headA * (1.0 - cloudA), 1e-4));
                  cloudA = cloudA + headA * (1.0 - cloudA);
                }
              }
            }
            // lightning flashes light the cloud from inside
            cloudCol += lightning * vec3(0.55, 0.6, 0.95) * (0.35 + 0.65 * fbm(d.xz / (ph + 0.2) * 1.4 + time * 0.3));
            cloudA = min(1.0, cloudA + lightning * 0.25);
          }
          vec3 outCol = mix(behind, cloudCol, cloudA);
          // the haboob: a wall of dust on the horizon upwind, in front of everything in the sky
          if (wall > 0.01) {
            vec2 hw = haboobWall(d, wallAz, wall, time);
            if (hw.x > 0.003) {
              vec3 wallCol = haboobColor(horizon, hw.y, sunColor, sunUp, night);
              wallCol += lightning * vec3(0.4, 0.4, 0.5) * 0.5;
              outCol = mix(outCol, wallCol, hw.x);
            }
          }
          // behind the cloud the stars and moon dim by the same amount: mix() above did that; add the flash to the open sky too
          outCol += lightning * vec3(0.18, 0.2, 0.3) * smoothstep(-0.05, 0.3, h) * (1.0 - cloudA);
          gl_FragColor = vec4(outCol, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), material);
    this.mesh.frustumCulled = false;
    // Drawn after every opaque surface: the dome's depth is the far plane, so it only shades the pixels nothing else covers.
    this.mesh.renderOrder = 1e6;
    this.mesh.userData.farLayer = true; // with ?farring= the far pass draws it (src/farRing.ts)
  }

  /** Where the moon is drawn (unit vector toward it; y < 0 while it is down). The night key light shines from here when it is up. */
  get moonDir(): Readonly<THREE.Vector3> {
    return this.uniforms.moonDir.value;
  }

  /** The true-size map's night (`?map=real`, `?district=`): a warm, low city glow instead of the old map's violet one. Call before the first frame. */
  useTrueSizeNight(): void {
    const m = this.mesh.material as THREE.ShaderMaterial;
    m.defines = { ...m.defines, TRUE_SIZE: '' };
    m.needsUpdate = true;
  }

  /** Cloud detail: 5 octaves of noise on a good GPU, 3 on a phone. */
  setDetail(octaves: number): void {
    this.uniforms.octaves.value = octaves;
  }

  set(f: SkyFrame): void {
    const u = this.uniforms;
    u.top.value.copy(f.top);
    u.horizon.value.copy(f.horizon);
    u.sunDir.value.copy(f.sunDir).normalize();
    u.sunColor.value.copy(f.sunColor);
    u.night.value = f.night;
    u.sunset.value = f.sunset;
    u.time.value = f.time;
    const w = f.weather;
    u.cover.value = w.cloud;
    u.overcast.value = w.overcast;
    u.dust.value = w.dust;
    u.lightning.value = w.lightning;
    u.cloudOff.value.copy(w.cloudOffset);
    // thunderheads build over the Spring Mountains when the sky clouds up: some in a cloudy sky, big ones before and in a storm
    u.anvil.value = THREE.MathUtils.smoothstep(w.cloud, 0.3, 0.7) * (0.55 + 0.45 * w.overcast);
    u.anvilAz.value = 3.46 + w.cloudOffset.x * 0.02;
    u.wall.value = haboobAmount(w);
    u.wallAz.value = haboobBearing(w);
    // the moon's disc frame: right and up across the sky from where it hangs, and the light on it (phase + sun side)
    const md = this.moonDirOut.copy(f.moonDir).normalize();
    u.moonDir.value.copy(md);
    // screen right = forward x up, screen up = right x forward (looking along md)
    const right = u.moonRight.value.copy(md).cross(WORLD_UP);
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
    right.normalize();
    const up = u.moonUp.value.copy(right).cross(md).normalize();
    const sd = f.sunDir;
    const cx = sd.dot(right);
    const cy = sd.dot(up);
    const len = Math.max(Math.hypot(cx, cy), 1e-4);
    const lit = moonLitFraction(f.moonAge);
    const cosA = lit * 2 - 1;
    const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    u.moonL.value.set((cx / len) * sinA, (cy / len) * sinA, cosA);
    u.moonLit.value = lit;
  }

  follow(camera: THREE.Camera): void {
    this.mesh.position.copy(camera.position);
  }
}
