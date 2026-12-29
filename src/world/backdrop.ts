import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { tower } from './buildings';
import { makeDesertTexture, rng } from './textures';
import { basic, mat, mesh, neonSign } from './props';
import { STRIP } from './strip';
import { CUT } from './i15Cut';
import { moonLitFraction } from './sunPath';
import type { SkyFrame } from './sky';
import { HABOOB_GLSL, haboobAmount, haboobBearing } from './haboob';

/** What the mountains need of the sky each frame (shared with the ranges' shader): the real sun and moon. */
const mountainSky = {
  uSunDir: { value: new THREE.Vector3(0.4, 0.6, 0.3).normalize() },
  uSunCol: { value: new THREE.Color(0xfff2d0) },
  uSunset: { value: 0 },
  uMoonDir: { value: new THREE.Vector3(0, -1, 0) },
  uMoonLit: { value: 0 },
  uDust: { value: 0 },
  uRain: { value: 0 },
  uWall: { value: 0 },
  uWallAz: { value: 3.64 },
  uTime: { value: 0 },
};

/** Light the ranges from the sky's own sun and moon (call with the frame handed to the dome). */
export function setMountainsSky(f: SkyFrame): void {
  mountainSky.uSunDir.value.copy(f.sunDir).normalize();
  mountainSky.uSunCol.value.copy(f.sunColor);
  mountainSky.uSunset.value = f.sunset;
  mountainSky.uMoonDir.value.copy(f.moonDir).normalize();
  mountainSky.uMoonLit.value = moonLitFraction(f.moonAge);
  // dust and rain thicken the air between here and the ranges; a haboob wall stands over the ones in its bearing
  const w = f.weather;
  mountainSky.uDust.value = w.dust;
  mountainSky.uRain.value = Math.max(w.rain, w.overcast * 0.5);
  mountainSky.uWall.value = haboobAmount(w);
  mountainSky.uWallAz.value = haboobBearing(w);
  mountainSky.uTime.value = f.time;
}

/** A size x size ground plane centred on the origin, lying flat, with a rectangular hole; UVs match PlaneGeometry's. */
function desertWithHole(size: number, hx0: number, hx1: number, hz0: number, hz1: number): THREE.BufferGeometry {
  const h = size / 2;
  const rects: Array<[number, number, number, number]> = [
    [-h, hx0, -h, h],
    [hx1, h, -h, h],
    [hx0, hx1, -h, hz0],
    [hx0, hx1, hz1, h],
  ];
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (const [x0, x1, z0, z1] of rects) {
    const k = pos.length / 3;
    for (const [x, z] of [
      [x0, z0],
      [x0, z1],
      [x1, z1],
      [x1, z0],
    ]) {
      pos.push(x, 0, z);
      uv.push((x + h) / size, (h - z) / size);
    }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill([0, 1, 0]).flat(), 3));
  g.setIndex(idx);
  return g;
}

/**
 * Everything past the playable corridor: the rest of the real skyline (in its real directions,
 * compressed), I-15, the Spring Mountains to the west and Frenchman Mountain to the east,
 * desert to the horizon — plus the invisible edge of the map.
 */
export function buildBackdrop(b: WorldBuilder): void {
  // Desert to the horizon (under the paved corridor)
  const desert = new THREE.MeshStandardMaterial({ map: makeDesertTexture(), roughness: 1, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 4 });
  // The plane has a rectangular hole over the I-15 trench at Tropicana, so the sunken freeway shows.
  const ground = new THREE.Mesh(desertWithHole(3000, CUT.westX - 0.7, CUT.eastX + 0.7, CUT.zA, CUT.zD), desert);
  ground.position.y = -0.35;
  ground.receiveShadow = true;
  b.add(ground);

  // ---- West: off-Strip resorts beyond Dean Martin Dr (interstate.ts builds playable I-15) ----
  tower(b, { x: -330, z: 40, w: 34, d: 18, h: 46, facade: { wall: '#2a4e9a', mullion: '#d8364a', glass: '#1a2e5a', lit: '#ffd0e0', cols: 10, rows: 24, style: 1, seed: 270 }, collide: false, cast: false }); // Rio
  tower(b, { x: -360, z: -60, w: 20, d: 30, h: 50, facade: { wall: '#c8b8a0', mullion: '#e0d4c0', glass: '#4a5560', lit: '#ffe6b0', cols: 10, rows: 26, seed: 280 }, collide: false, cast: false }); // Palms
  b.add(neonSign('RIO', '#140818', '#ff3b5c', 12, 4), -312.8, 40, 40, Math.PI / 2);

  // ---- Mountains: noise-displaced ridgelines ringing the valley (they ride with the camera, like the sky) ----
  buildMountains(b);

  // ---- Invisible map edge (low landscaping walls you can see) ----
  const edgeMat = mat(0x6b5a46, 0.95);
  const xW = STRIP.flamingoWest + 2;
  const xE = STRIP.flamingoEast - 2;
  const zN = STRIP.north - 4;
  const zS = STRIP.south + 4;
  b.box((xW + xE) / 2, 0, zN, xE - xW, 0.8, 1.2, edgeMat, false, false);
  b.box((xW + xE) / 2, 0, zS, xE - xW, 0.8, 1.2, edgeMat, false, false);
  // The west edge opens into T-Mobile Arena, I-15 bridges & Dean Martin Dr's bay (deanMartin.ts walls it)
  const bayWN = -196;
  const bayWS = 605;
  b.box(xW, 0, (zN + bayWN) / 2, 1.2, 0.8, bayWN - zN, edgeMat, false, false);
  b.box(xW, 0, (bayWS + zS) / 2, 1.2, 0.8, zS - bayWS, edgeMat, false, false);
  // The east edge opens into the Sphere district's bay (Sands Ave, Manhattan St, Hughes Center: sphereDistrict.ts walls it)
  const bayN = -550;
  const bayS = -180;
  b.box(xE, 0, (zN + bayN) / 2, 1.2, 0.8, bayN - zN, edgeMat, false, false);
  // (open where Harmon Ave carries on east as scenery: harmonAve.ts; the collider below still closes the edge)
  b.box(xE, 0, (bayS + 205.4) / 2, 1.2, 0.8, 205.4 - bayS, edgeMat, false, false);
  b.box(xE, 0, (224.2 + zS) / 2, 1.2, 0.8, zS - 224.2, edgeMat, false, false);
  b.collider(xW - 50, xE + 50, zN - 50, zN - 0.6, 0, 60, true);
  b.collider(xW - 50, xE + 50, zS + 0.6, zS + 50, 0, 60, true);
  b.collider(xW - 50, xW - 0.6, zN - 50, bayWN, 0, 60, true);
  b.collider(-213.4, xW - 0.6, bayWS, zS + 50, 0, 60, true); // west of -214 is deanMartin.ts's walkable annex
  b.collider(xE + 0.6, xE + 50, zN - 50, bayN, 0, 60, true);
  b.collider(xE + 0.6, xE + 50, bayS, zS + 50, 0, 60, true);
}

interface Range {
  /** Compass span in degrees, world-angle convention: 0 = east, 90 = south, 180 = west, 270 = north. */
  a0: number;
  a1: number;
  r: number;
  depth: number;
  peak: number;
  rock: number;
  haze: number;
  seed: number;
  /** Optional sharp summit (degrees) and snowline (m). */
  summit?: number;
  snow?: number;
  redBand?: boolean;
}

const RANGES: Range[] = [
  { a0: 0, a1: 360, r: 1480, depth: 50, peak: 60, rock: 0x6a5e58, haze: 0.7, seed: 1 }, // far low ring: always a horizon
  { a0: 148, a1: 248, r: 1260, depth: 230, peak: 135, rock: 0x5e5048, haze: 0.4, seed: 2 }, // Spring Mountains
  { a0: 162, a1: 214, r: 1060, depth: 130, peak: 88, rock: 0x7a5040, haze: 0.34, seed: 3, redBand: true }, // Red Rock escarpment
  { a0: 210, a1: 254, r: 1420, depth: 150, peak: 150, rock: 0x585058, haze: 0.52, seed: 4, summit: 232, snow: 150 }, // Mt Charleston
  { a0: 248, a1: 300, r: 1400, depth: 120, peak: 112, rock: 0x5a5048, haze: 0.58, seed: 5 }, // Sheep Range
  { a0: -38, a1: 38, r: 1050, depth: 150, peak: 92, rock: 0x6e5646, haze: 0.32, seed: 6, summit: -6 }, // Frenchman / Sunrise Mountain
  { a0: 55, a1: 140, r: 1340, depth: 120, peak: 84, rock: 0x5e5250, haze: 0.56, seed: 7 }, // McCullough Range
];

/** How far below the ground the ranges begin: from a plane half a mile up there was sky to be seen between their feet and the edge of the desert floor. */
const FOOT = -240;

function valueNoise(seed: number): (x: number) => number {
  const R = rng(seed * 977 + 13);
  const table = Array.from({ length: 256 }, () => R());
  return (x: number) => {
    const i = Math.floor(x);
    const f = x - i;
    const a = table[i & 255];
    const c = table[(i + 1) & 255];
    const t = f * f * (3 - 2 * f);
    return a + (c - a) * t;
  };
}

/**
 * One merged mesh of ridge strips, shaded from baked normals and vertex colours, with aerial haze that
 * follows the fog colour by day and a dark silhouette at night. One draw call for every range.
 */
export function buildMountains(b: WorldBuilder): void {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const hz: number[] = [];
  const idx: number[] = [];
  const L = new THREE.Vector3(0.45, 0.72, 0.5).normalize();
  const tmp = new THREE.Color();
  const snowC = new THREE.Color(0xf4f6fa);
  const bajada = new THREE.Color(0xa08a70);
  const red = new THREE.Color(0x94583a);
  for (const rg of RANGES) {
    const n1 = valueNoise(rg.seed);
    const n2 = valueNoise(rg.seed + 50);
    const a0 = THREE.MathUtils.degToRad(rg.a0);
    const a1 = THREE.MathUtils.degToRad(rg.a1);
    const span = a1 - a0;
    const full = rg.a1 - rg.a0 >= 359;
    // the far ring is a low line in the haze; a range that is looked at has a point every five metres and slopes with spurs and gullies
    const cols = Math.max(24, Math.round((span * rg.r) / (full ? 11 : 5)));
    const rows = full ? 5 : 14;
    const base = pos.length / 3;
    const rowLen = rows + 2; // front rows 0..rows (crest), then one back row
    const crest = (u: number) => {
      const x = ((u * span * rg.r) / 11) * (full ? 0.09 : 0.042);
      // ridged multi-octave noise: sharp crests, rounded valleys
      let h = 0;
      let amp = 1;
      let f = 1;
      let norm = 0;
      for (let o = 0; o < (full ? 4 : 6); o++) {
        const v = 1 - Math.abs(2 * n1(x * f + o * 17.3) - 1);
        // long shoulders with a few summits: only the first two octaves make peaks, the rest just roughen the line
        h += (full ? v * v : o < 2 ? v * (0.45 + 0.55 * v) : v) * amp;
        norm += amp;
        amp *= full ? 0.5 : 0.42;
        f *= 2.1;
      }
      h /= norm;
      const env = full ? 1 : Math.pow(Math.sin(Math.PI * u), 0.55);
      let peak = rg.peak * env * (0.35 + 0.75 * h);
      if (rg.summit !== undefined) {
        const da = THREE.MathUtils.degToRad(rg.summit) - (a0 + u * span);
        peak += rg.peak * 0.25 * Math.exp(-(da * da) / 0.006);
      }
      return peak;
    };
    for (let i = 0; i <= cols; i++) {
      const u = i / cols;
      const a = a0 + u * span;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const top = crest(u);
      const arc = u * span * rg.r;
      /** 1 on the back of a spur, 0 in the gully beside it: wide ones from the crest down, each parting into narrower ones towards its foot. */
      const spur = (t: number): number => {
        const lean = (n2(arc / 130 + 40) - 0.5) * 210 * (1 - t); // they do not run straight down
        const wide = 1 - Math.abs(2 * n1((arc + lean) / 74 + 90) - 1);
        const narrow = 1 - Math.abs(2 * n2((arc + lean * 1.5) / 27 + t * 1.1) - 1);
        const fine = 1 - Math.abs(2 * n1((arc + lean * 1.9) / 12 + t * 3.1 + 30) - 1);
        const k = Math.min(1, 1.6 * (1 - t));
        return wide * (1 - 0.34 * k) + narrow * 0.24 * k + fine * 0.1 * k;
      };
      for (let j = 0; j < rowLen; j++) {
        let r: number;
        let y: number;
        if (j <= rows) {
          const t = j / rows;
          if (full) {
            r = rg.r - rg.depth / 2 + rg.depth * 0.55 * t + (j > 0 && j < rows ? (n2(i * 0.31 + j * 7.1) - 0.5) * rg.depth * 0.16 : 0);
            // concave slope with gullies cut into the middle rows
            const gully = j > 0 && j < rows ? (n2(i * 0.47 + j * 3.3) - 0.5) * 0.18 : 0;
            y = j === 0 ? FOOT : top * (Math.pow(t, 1.35) + gully);
          } else {
            // the slope: gentle where the gravel fans out at the foot, steep under the crest; a spur stands out of it, the gully between two is cut in
            const cut = Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.03)), 0.7);
            const s = spur(t);
            r = rg.r - rg.depth / 2 + rg.depth * 0.55 * t - (s - 0.45) * rg.depth * 0.24 * cut;
            y = j === 0 ? FOOT : top * Math.pow(t, 1.3) * (1 + (s - 0.55) * 0.5 * cut) + (n2(i * 0.9 + j * 5.7) - 0.5) * top * 0.03 * cut;
          }
        } else {
          r = rg.r + rg.depth / 2;
          y = FOOT;
        }
        pos.push(ca * r, y, sa * r);
        const low = j <= rows ? 1 - (j / rows) * (full ? 1 : 3.4) : 0; // the haze lies in the valley
        hz.push(Math.min(0.95, rg.haze + (full ? (j === 0 ? 0.3 : j === 1 ? 0.14 : 0) : 0.3 * Math.max(0, low))));
        col.push(0, 0, 0);
      }
    }
    const first = idx.length;
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rowLen - 1; j++) {
        const p = base + i * rowLen + j;
        const q = p + rowLen;
        // faces point back toward the valley centre (the camera)
        idx.push(p, q, p + 1, p + 1, q, q + 1);
      }
    }
    // colours from a temporary normal pass over this range
    const g = new THREE.BufferGeometry();
    const sub = pos.slice(base * 3);
    g.setAttribute('position', new THREE.Float32BufferAttribute(sub, 3));
    g.setIndex(idx.slice(first).map((v) => v - base));
    g.computeVertexNormals();
    const nrm = g.attributes.normal as THREE.BufferAttribute;
    const rock = new THREE.Color(rg.rock);
    for (let v = 0; v < nrm.count; v++) {
      const j = v % rowLen;
      const y = sub[v * 3 + 1];
      nor.push(nrm.getX(v), nrm.getY(v), nrm.getZ(v));
      // Only a little of the light is baked (it keeps the gullies and ribs readable); the sun, the dusk glow and the moon
      // are applied in the shader from the real sky (setMountainsSky), so the ranges light up with the time of day.
      const lit = Math.max(0, nrm.getX(v) * L.x + nrm.getY(v) * L.y + nrm.getZ(v) * L.z);
      tmp.copy(rock).multiplyScalar(0.78 + 0.32 * lit);
      if (j <= rows * 0.2) tmp.lerp(bajada, 0.45);
      if (!full) tmp.multiplyScalar(0.9 + 0.2 * n1(y / 7 + n2(v * 0.011) * 2)); // the beds of the rock, level across every spur
      if (rg.redBand && j >= rows * 0.2 && j <= rows * 0.65) tmp.lerp(red, 0.2 + 0.2 * lit);
      if (rg.snow !== undefined && y > rg.snow + (n2(v * 0.37) - 0.5) * 30) tmp.lerp(snowC, Math.min(1, (y - rg.snow) / 40 + 0.45) * (0.6 + 0.4 * lit));
      col[(base + v) * 3] = tmp.r;
      col[(base + v) * 3 + 1] = tmp.g;
      col[(base + v) * 3 + 2] = tmp.b;
    }
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('haze', new THREE.Float32BufferAttribute(hz, 1));
  geo.setIndex(idx);
  geo.computeBoundingSphere();

  const uniforms = {
    uHaze: { value: new THREE.Color(0xbcd8f0) },
    uNight: { value: 0 },
    uNightCol: { value: new THREE.Color(0x07060f) },
    ...mountainSky,
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexColors: true,
    fog: false,
    vertexShader: /* glsl */ `
      attribute float haze;
      varying vec3 vCol;
      varying vec3 vN;
      varying float vHaze;
      varying float vY;
      varying vec3 vP;
      void main() {
        vCol = color;
        vN = normal;
        vHaze = haze;
        vY = position.y;
        vP = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uHaze;
      uniform float uNight;
      uniform vec3 uNightCol;
      uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uSunset;
      uniform vec3 uMoonDir; uniform float uMoonLit;
      uniform float uDust; uniform float uRain; uniform float uWall; uniform float uWallAz; uniform float uTime;
      ${HABOOB_GLSL}
      varying vec3 vCol;
      varying vec3 vN;
      varying float vHaze;
      varying float vY;
      varying vec3 vP;
      void main() {
        vec3 n = normalize(vN);
        float lum = dot(vCol, vec3(0.3, 0.5, 0.2));
        // the real sun lights the faces turned toward it; the ranges on the sun's side of the sky stay in shade
        float sunUp = smoothstep(-0.04, 0.14, uSunDir.y);
        float lit = max(dot(n, uSunDir), 0.0) * sunUp;
        vec3 lightCol = vec3(0.4, 0.42, 0.5) * (0.45 + 0.55 * sunUp) + uSunCol * (0.95 * lit);
        // alpenglow: at dusk the faces that look toward the low sun burn orange-pink
        float glow = uSunset * pow(lit, 1.4);
        vec3 rock = vCol * lightCol + vec3(0.55, 0.2, 0.09) * glow * (0.5 + lum * 2.0);
        // a haze band lying in the valley: the feet of the ranges melt into it, the crests stand clear above
        float band = (1.0 - smoothstep(-10.0, 105.0, vY)) * 0.26;
        float hz = clamp(vHaze + band, 0.0, 0.95);
        // dust and rain in the air: the ranges sink into it (the nearer ones last)
        hz = hz + (1.0 - hz) * clamp(uDust * 0.62 + uRain * 0.5, 0.0, 0.92);
        vec3 hazeCol = uHaze + uSunCol * pow(lit, 2.0) * 0.06;
        vec3 day = mix(rock, hazeCol, hz);
        // the haboob wall: the ranges in its bearing stand behind it (the peaks above its crest stay clear)
        if (uWall > 0.01) {
          vec3 wd = normalize(vec3(vP.x, vP.y - cameraPosition.y, vP.z));
          vec2 hw = haboobWall(wd, uWallAz, uWall, uTime);
          day = mix(day, haboobColor(uHaze, hw.y, uSunCol, sunUp, 0.0), hw.x);
        }
        // night: a dark silhouette; a moon above the horizon edges the faces that look toward it
        float moonUp = smoothstep(-0.02, 0.16, uMoonDir.y);
        float ml = max(dot(n, uMoonDir), 0.0) * moonUp * uMoonLit * smoothstep(-40.0, 14.0, vY); // (not on what lies below the ground)
        vec3 night = uNightCol * (0.7 + 1.6 * lum) + uHaze * hz * 0.12 + vec3(0.2, 0.23, 0.34) * ml * (0.25 + lum * 1.6);
        if (uWall > 0.01) {
          vec3 wd = normalize(vec3(vP.x, vP.y - cameraPosition.y, vP.z));
          vec2 hw = haboobWall(wd, uWallAz, uWall, uTime);
          night = mix(night, haboobColor(uHaze, hw.y, uSunCol, 0.0, 1.0), hw.x);
        }
        gl_FragColor = vec4(mix(day, night, uNight), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mountains = new THREE.Mesh(geo, material);
  mountains.frustumCulled = false;
  mountains.matrixAutoUpdate = false;
  mountains.renderOrder = -0.5;
  mountains.userData.farLayer = true; // with ?farring= the far pass draws them (src/farRing.ts)
  // Distant ranges sit at "infinity": keep them centred on the camera so they ring every corner of the map.
  mountains.onBeforeRender = (_r, _s, camera) => {
    mountains.position.set(camera.position.x, mountains.position.y, camera.position.z); // (the true-size map lifts them with the camera: realMap/farView.ts)
    mountains.updateMatrix();
    mountains.updateMatrixWorld(true);
  };
  b.scene.add(mountains);
  const fogFallback = new THREE.Color(0xbcd8f0);
  b.every((_dt, _t, night) => {
    const fog = b.scene.fog as THREE.Fog | THREE.FogExp2 | null;
    uniforms.uHaze.value.copy(fog ? fog.color : fogFallback);
    uniforms.uNight.value = night;
  });
}
