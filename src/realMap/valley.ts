// The Las Vegas valley where nothing is built, as it looks from high up on the real map: from the High Roller, the Strat, a plane or a helicopter. The desert floor wears a picture
// of the whole valley from above (public/valley.png: every street, roof, lot, park and golf course where it lies, painted by scripts/metro-picture.mjs from the map the streets and
// houses are built from), and at night the light that stands over each: rows of lamps, windows, car parks. Only while the camera is high: from the street the floor is the sand it
// always was. The picture is fetched when somebody first goes up.
import * as THREE from 'three';
import { viewer } from '../world/builder.ts';
import { PICTURE } from './valleyPicture.ts';

const uniforms = {
  uValleyNight: { value: 0 },
  uValleyPic: { value: null as THREE.Texture | null },
  /** 0 until the picture is here, then up to 1. */
  uValleyHas: { value: 0 },
  /** Its north-west corner, and one over how far it goes. */
  uValleyAt: { value: new THREE.Vector3(PICTURE.minX, PICTURE.minZ, 1 / PICTURE.size) },
};
/** From this high the floor begins to show it (the shader starts a little higher). */
const UP_M = 8;
let asked = false;
/** Once a frame: how dark it is, 0 to 1, and whether the picture is wanted. */
export function valleyFrame(dt: number, night: number): void {
  uniforms.uValleyNight.value = night;
  if (uniforms.uValleyPic.value && uniforms.uValleyHas.value < 1) uniforms.uValleyHas.value = Math.min(1, uniforms.uValleyHas.value + dt / 1.5);
  if (asked || viewer.cam.y < UP_M) return;
  asked = true;
  void fetchPicture().catch(() => window.setTimeout(() => { asked = false; }, 20000)); // (asked for again in a while)
}
async function fetchPicture(): Promise<void> {
  const res = await fetch('/valley.png');
  if (!res.ok) throw new Error(`valley.png: ${res.status}`);
  // (its alpha is light, not cover: colours must not be multiplied by it)
  const image = await createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const t = new THREE.Texture(image);
  t.flipY = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  uniforms.uValleyPic.value = t;
}

const PARS = /* glsl */ `
uniform float uValleyNight;
uniform sampler2D uValleyPic;
uniform float uValleyHas;
uniform vec3 uValleyAt;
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
if (uValleyHas > 0.0) {
  float away = length(vGdWorld.xz - cameraPosition.xz);
  // (from a resort's middle floors only what is far off: near by the real streets are there, and a floor painted with roofs would show for what it is)
  float vaUp = max(smoothstep(45.0, 150.0, cameraPosition.y), smoothstep(9.0, 26.0, cameraPosition.y) * smoothstep(230.0, 360.0, away));
  if (vaUp > 0.0) {
    vec2 g = vGdWorld.xz - uValleyAt.xy;
    vec2 perX = dFdx(g);
    vec2 perY = dFdy(g);
    vec2 w = abs(perX) + abs(perY) + 0.02;
    float px = max(w.x, w.y);
    vec2 uv = g * uValleyAt.z;
    vec2 edge = min(uv, 1.0 - uv);
    vec4 pic = textureGrad(uValleyPic, uv, perX * uValleyAt.z, perY * uValleyAt.z);
    // nothing but desert: the floor's own sand
    float show = vaUp * uValleyHas * smoothstep(0.0, 0.01, min(edge.x, edge.y)) * smoothstep(0.004, 0.045, pic.a);
    float light = max(0.0, pic.a - 0.05) / 0.95;
    vec3 city = pic.rgb;
    float low = (1.0 - smoothstep(60.0, 140.0, cameraPosition.y)) * (1.0 - smoothstep(0.06, 0.2, cameraPosition.y / max(1.0, away)));
    float built = smoothstep(0.06, 0.14, pic.a);
    // from a middle floor a far block is not its ground but what stands on it, roof behind roof and tree before wall, each patch as small as a pixel still shows
    vec2 patch0 = floor(g / (17.0 * exp2(ceil(max(log2(w * 1.4 / 17.0), vec2(0.0))))));
    if (low > 0.0) {
      float s1 = gdHash(patch0 + 3.0);
      vec3 stands = s1 < 0.3 ? vec3(0.035, 0.05, 0.02) : s1 < 0.55 ? vec3(0.17, 0.08, 0.045) : s1 < 0.8 ? vec3(0.17, 0.12, 0.075) : vec3(0.27, 0.21, 0.14);
      city = mix(city, stands * (0.8 + 0.35 * gdHash(patch0 + 11.0)), low * 0.7 * built);
    }
    city *= 0.9 + 0.4 * (texture2D(uGdNoise, g * 0.012).r - 0.25);
    diffuseColor.rgb = mix(diffuseColor.rgb, city, show);
    if (uValleyNight > 0.01) {
      vec3 night = vec3(1.0, 0.72, 0.42) * light * (3.2 * vaLamps(g, vec2(38.0, 34.0), 1.7, w, 0.75) + 0.010);
      night += vec3(1.0, 0.66, 0.32) * smoothstep(0.6, 0.95, pic.a) * 0.06; // the avenues' own glow
      night += vec3(1.0, 0.72, 0.42) * low * built * 0.09 * step(0.9, gdHash(patch0 + 21.0));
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
          float on = step(1.0 - min(0.9, light * 1.7), gdHash(cell + 41.0));
          night += mix(vec3(1.0, 0.6, 0.28), vec3(1.0, 0.9, 0.76), gdHash(cell + 77.0)) * on * exp(-1.3 * dot(pixels, pixels)) * (0.3 + 1.1 * pow(gdHash(cell + 63.0), 3.0)) * dots;
        }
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
  m.customProgramCacheKey = () => `${key.call(m)}|valley2`;
  return m;
}
