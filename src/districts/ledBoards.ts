// Moving LED signs for the real-size map. A sign is given a few pages; each page is painted once, while the district is built, into one picture the
// whole district shares, and the shader does the rest: it holds a page, changes to the next one (wipe, push, blinds, blocks...), and keeps the page
// alive in between (water, light rays, sparkles). Nothing is painted or uploaded while the game runs. All of a district's signs are one mesh with
// one material: one draw call. The clock runs only while one of the signs is on screen and near enough to see it move; everything is made through
// `b.res`, so it goes when the district does.
//
//   const screen = led(b, { w: 14, h: 22, px: 20, pages: [show({...}), show({...})] });   // while building
//   screen.face(x, y, z, turn);                                                            // as many faces as show the same pages
//   yield* finishLeds(b);                                                                  // last, after the district's own merging
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { putUp } from './signLetters.ts';
import { CHANGE_S, LOOP_S, MAX_PAGES, pack } from './ledPlan.ts';

export type Ctx = CanvasRenderingContext2D;

/** How a page moves while it is up. */
export const MOVE = { still: 0, water: 1, rays: 2, sparkle: 3, flow: 4, bars: 5, drift: 6, reef: 7 } as const;
/** How the sign goes on from a page to the next. */
export const CHANGE = { cut: 0, fade: 1, wipe: 2, rise: 3, push: 4, blinds: 5, blocks: 6, iris: 7, doors: 8 } as const;

export interface LedPage {
  /** Paints the page, `w` by `h` texels. Bright parts (letters) stay steady; the movement plays over the darker parts. */
  /** A picture with thousands of strokes paints in slices: it returns a generator, and each yield may wait for the next frame. */
  paint: (g: Ctx, w: number, h: number) => void | Generator<void, void, void>;
  move?: keyof typeof MOVE;
  change?: keyof typeof CHANGE;
  /** Shown only by day or only after dark (a sign with one such page needs both kinds). Left out: always. */
  when?: 'day' | 'night';
}

export interface LedSign {
  /** Metres. */
  w: number;
  h: number;
  pages: readonly LedPage[];
  /** Texels to a metre. */
  px: number;
  /** Seconds a page stays: 6, 7 or 8 (ledPlan.ts, LOOP_S). */
  hold?: 6 | 7 | 8;
  /** Seconds ahead of the district's clock. Left out, neighbours do not change together; parts of one sign are given the same number. */
  ahead?: number;
}

export interface Led {
  /** A flat face centred at (x, y, z), turned `turn` about the upright. `w` and `h`: another size than the sign's own. */
  face(x: number, y: number, z: number, turn: number, w?: number, h?: number): Led;
  /** Any other shape (a curve, a wrap round a mast): its uv runs 0 to 1 across the sign. In the district's own numbers. */
  on(g: THREE.BufferGeometry): Led;
}

interface Made {
  sign: LedSign;
  geos: THREE.BufferGeometry[];
}

const waiting = new WeakMap<DistrictBuilder, Made[]>();

/** Farther than this a page change is a flicker of a few pixels: the signs hold still. */
const NEAR_M = 900;
/** The clock runs on this long after a sign was last drawn: the world may take several steps to a picture. */
const SEEN_S = 0.3;
/** Picture widths tried; the first that keeps it no taller than wide. */
const WIDTHS = [512, 1024, 2048];

export function led(b: DistrictBuilder, sign: LedSign): Led {
  const made: Made = { sign, geos: [] };
  let list = waiting.get(b);
  if (!list) waiting.set(b, (list = []));
  list.push(made);
  const out: Led = {
    face(x, y, z, turn, w = sign.w, h = sign.h) {
      const g = new THREE.PlaneGeometry(w, h);
      g.rotateY(turn);
      g.translate(x, y, z);
      return out.on(g);
    },
    on(g) {
      made.geos.push(g);
      return out;
    },
  };
  return out;
}

const VERTEX_HEAD = /* glsl */ `
#define PAGES ${MAX_PAGES}
attribute vec4 ledSign;
uniform float ledClock;
uniform float ledNight;
uniform vec4 ledBox[PAGES];
uniform vec2 ledKind[PAGES];
varying vec2 vLed;
flat varying vec4 vLedA;
flat varying vec4 vLedB;
flat varying vec4 vLedDo;
flat varying float vLedAge;`;

// ledSign: first page, pages (+ 64 for each one that is for the day only: those come first, the rest are for the night), seconds ahead, hold
const VERTEX = /* glsl */ `
vLed = uv;
{
  float at = ledClock + ledSign.z;
  float turn = floor(at / ledSign.w);
  // (whole numbers: mod(3.0, 3.0) is 3.0 on some cards)
  int first = int(ledSign.x + 0.5);
  int pages = int(ledSign.y + 0.5);
  int day = pages / 64;
  pages -= day * 64;
  if (day > 0) {
    if (ledNight < 0.5) pages = day;
    else { first += day; pages -= day; }
  }
  int a = first + int(turn + 0.5) % pages;
  int c = first + (int(turn + 0.5) + 1) % pages;
  float into = at - turn * ledSign.w;
  vLedA = ledBox[a];
  vLedB = ledBox[c];
  vLedAge = into;
  float q = pages > 1 ? clamp((into - (ledSign.w - ${CHANGE_S.toFixed(2)})) / ${CHANGE_S.toFixed(2)}, 0.0, 1.0) : 0.0;
  vLedDo = vec4(ledKind[a].x, ledKind[c].x, ledKind[a].y, q);
}`;

const FRAGMENT_HEAD = /* glsl */ `
uniform sampler2D ledArt;
uniform vec2 ledTexels;
uniform float ledClock;
uniform float ledGain;
uniform float ledFar;
varying vec2 vLed;
flat varying vec4 vLedA;
flat varying vec4 vLedB;
flat varying vec4 vLedDo;
flat varying float vLedAge;
float ledHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// one page at a point of the sign. box: where it is in the picture; move: how it moves; age: seconds it has been up
vec3 ledPage(vec4 box, float move, float age, vec2 at, vec2 dx, vec2 dy) {
  vec2 size = box.zw * ledTexels;
  float shape = size.x / size.y;
  float closer = move > 0.5 ? 1.0 / (1.0 + 0.006 * age) : 1.0;
  vec2 p = clamp((at - 0.5) * closer + 0.5, 0.5 / size, 1.0 - 0.5 / size);
  vec3 c = textureGrad(ledArt, box.xy + p * box.zw, dx * box.zw, dy * box.zw).rgb;
  if (move > 0.5 && move < 1.5) {
    // water: the picture itself sways a little, but not its lettering
    p.x = clamp(p.x + 0.004 * sin(p.y * 34.0 + ledClock * 2.1), 0.5 / size.x, 1.0 - 0.5 / size.x);
    vec3 sway = textureGrad(ledArt, box.xy + p * box.zw, dx * box.zw, dy * box.zw).rgb;
    vec3 luma = vec3(0.2126, 0.7152, 0.0722);
    c = mix(sway, c, smoothstep(0.22, 0.5, max(dot(c, luma), dot(sway, luma))));
  }
  float dark = 1.0 - smoothstep(0.22, 0.5, dot(c, vec3(0.2126, 0.7152, 0.0722)));
  vec2 m = vec2(at.x * shape, at.y);
  if (move < 0.5) return c;
  if (move < 1.5) {
    float w = sin(m.x * 15.0 + 2.2 * sin(m.y * 9.0 + ledClock * 0.9) + ledClock) * sin(m.y * 21.0 - ledClock * 1.4 + 1.7 * sin(m.x * 7.0));
    c += dark * (c * 0.7 + vec3(0.02, 0.07, 0.09)) * smoothstep(0.35, 1.0, w);
  } else if (move < 2.5) {
    vec2 d = m - vec2(shape * 0.5, 0.46);
    float r = sin(atan(d.y, d.x) * 9.0 + ledClock * 0.8);
    c *= 1.0 + dark * 0.75 * smoothstep(-0.2, 0.7, r) - dark * 0.2;
  } else if (move < 3.5) {
    vec2 g = m * 17.0;
    vec2 id = floor(g);
    float h = ledHash(id);
    vec2 f = fract(g) - 0.5 - 0.3 * vec2(h - 0.5, fract(h * 7.0) - 0.5);
    float tw = pow(max(0.0, sin(ledClock * (1.0 + 2.0 * h) + h * 40.0)), 6.0);
    c += dark * vec3(1.0, 0.86, 0.55) * tw * smoothstep(0.17, 0.03, length(f));
  } else if (move < 4.5) {
    float s = 0.5 + 0.5 * sin((m.x + m.y) * 4.2 - ledClock * 1.3);
    c = mix(c, c * (0.55 + 0.9 * s) + c.gbr * 0.35 * (1.0 - s), dark);
  } else if (move < 5.5) {
    float n = floor(m.x * 15.0);
    float tall = 0.05 + 0.23 * abs(sin(ledClock * (2.1 + ledHash(vec2(n, 3.0)) * 3.0) + n * 1.7));
    float on = step(at.y, tall) * step(0.16, fract(m.x * 15.0)) * step(0.25, fract(at.y * 34.0));
    c += dark * on * mix(vec3(0.05, 0.55, 0.7), vec3(0.75, 0.12, 0.45), at.y * 3.6);
  } else if (move > 6.5) {
    // a sea floor: the reef leans in the swell, light from the surface runs over it, jellyfish climb past
    p.x += (0.012 * sin(ledClock * 0.8 + m.x * 9.0 + at.y * 7.0) + 0.004 * sin(ledClock * 1.9 + at.y * 23.0)) / shape;
    p.y += 0.007 * sin(ledClock * 0.7 + m.x * 13.0);
    p = clamp(p, 0.5 / size, 1.0 - 0.5 / size);
    c = textureGrad(ledArt, box.xy + p * box.zw, dx * box.zw, dy * box.zw).rgb;
    float ray = sin(m.x * 5.0 + at.y * 1.6 + ledClock * 0.35) * sin(m.x * 11.0 + at.y * 2.6 - ledClock * 0.5);
    c += vec3(0.03, 0.16, 0.36) * smoothstep(0.2, 1.0, ray) * at.y;
    c *= 0.72 + 0.6 * smoothstep(-0.3, 1.0, sin(m.x * 2.4 - ledClock * 0.9 + at.y * 1.5));
    // (gone where one of them would be a pixel or two)
    float near = 1.0 - smoothstep(0.012, 0.03, abs(dx.x) * shape + abs(dy.y) + abs(dx.y) + abs(dy.x) * shape);
    if (near > 0.0) for (int i = 0; i < 2; i++) {
      float k = i == 0 ? 3.4 : 5.6;
      vec2 g = m * k + vec2(ledClock * (i == 0 ? 0.05 : -0.08), -ledClock * (i == 0 ? 0.16 : 0.11));
      vec2 id = floor(g);
      float h = ledHash(id + float(i) * 17.0);
      if (h < 0.7) continue;
      vec2 d = fract(g) - vec2(0.5, 0.56) - 0.16 * vec2(fract(h * 37.0) - 0.5, 0.0);
      float beat = sin(ledClock * 2.0 + h * 40.0);
      d.x /= 1.0 + 0.16 * beat;
      float r = length(d);
      float bell = d.y > -0.03 ? 0.45 * smoothstep(0.05, 0.0, abs(r - 0.15)) + 0.5 * smoothstep(0.17, 0.02, r) : 0.0;
      float arm = 0.0;
      if (d.y < 0.0 && d.y > -0.42) {
        float x = d.x + 0.03 * sin(d.y * 24.0 + ledClock * 2.6 + h * 9.0);
        arm = step(abs(x), 0.14) * smoothstep(0.32, 0.05, abs(fract(x * 14.0) - 0.5)) * (1.0 + d.y / 0.42);
      }
      c += near * mix(vec3(0.25, 0.85, 1.0), vec3(0.75, 0.55, 1.0), fract(h * 11.0)) * (bell * 0.75 + arm * 0.42) * (i == 0 ? 1.0 : 0.65);
    }
    return c;
  }
  // now and then a band of light runs over the lettering
  float run = fract(ledClock * 0.23) * 3.4 - 0.7;
  c *= 1.0 + 0.32 * (1.0 - dark) * smoothstep(0.16, 0.0, abs(at.x + at.y * 0.35 - run));
  return c;
}
vec3 ledShow() {
  vec2 dx = dFdx(vLed);
  vec2 dy = dFdy(vLed);
  float q = vLedDo.w;
  if (q <= 0.0) return ledPage(vLedA, vLedDo.x, vLedAge, vLed, dx, dy);
  float e = q * q * (3.0 - 2.0 * q);
  float kind = vLedDo.z;
  vec2 a = vLed;
  vec2 n = vLed;
  float over = 0.0;
  float edge = 0.0;
  if (kind < 0.5) over = step(0.5, q);
  else if (kind < 1.5) over = e;
  else if (kind < 2.5) {
    float line = e * 1.2 - 0.1 - (vLed.x + 0.12 * vLed.y - 0.06);
    over = step(0.0, line);
    edge = smoothstep(0.05, 0.0, abs(line));
  } else if (kind < 3.5) {
    over = step(vLed.y, e);
    a.y -= e;
    n.y += 1.0 - e;
  } else if (kind < 4.5) {
    over = step(1.0 - e, vLed.x);
    a.x += e;
    n.x -= 1.0 - e;
  } else if (kind < 5.5) over = step(fract(vLed.x * 9.0), e * 1.15 - 0.15 * vLed.x);
  else if (kind < 6.5) over = step(ledHash(floor(vLed * vec2(14.0, 14.0 * vLedA.w * ledTexels.y / (vLedA.z * ledTexels.x)))) * 0.98, e);
  else if (kind < 7.5) {
    vec2 d = (vLed - 0.5) * vec2(vLedA.z * ledTexels.x / (vLedA.w * ledTexels.y), 1.0);
    float line = e * 0.52 * length(vec2(vLedA.z * ledTexels.x / (vLedA.w * ledTexels.y), 1.0)) - length(d);
    over = step(0.0, line);
    edge = smoothstep(0.03, 0.0, abs(line));
  } else over = step(abs(vLed.x - 0.5), e * 0.5);
  vec3 c = over <= 0.0 ? ledPage(vLedA, vLedDo.x, vLedAge, a, dx, dy) : ledPage(vLedB, vLedDo.y, 0.0, n, dx, dy);
  if (kind > 0.5 && kind < 1.5) c = mix(ledPage(vLedA, vLedDo.x, vLedAge, vLed, dx, dy), c, over);
  return c + edge * 0.25;
}`;

const FRAGMENT = /* glsl */ `
{
  vec3 c = ledShow();
  // the lamps themselves, near enough to tell them apart
  vec2 lamp = vLed * vLedA.zw * ledTexels;
  vec2 wide = fwidth(lamp);
  float seen = 1.0 - smoothstep(0.12, 0.34, max(wide.x, wide.y));
  if (seen > 0.0) c *= mix(1.0, 1.28 * smoothstep(0.52, 0.3, length(fract(lamp) - 0.5)), seen * 0.75);
  diffuseColor.rgb = min(c, vec3(1.0)) * ledGain;
}`;

/** Haze takes less from a sign than from a wall: at night a screen is seen for miles. */
const FOG = /* glsl */ `#include <fog_fragment>
#ifdef USE_FOG
gl_FragColor.rgb += diffuseColor.rgb * fogFactor * ledFar;
#endif`;

/** Paints the pages and hangs the signs: the last step of a district's build. Nothing at all in a district without LED signs. */
export function* finishLeds(b: DistrictBuilder): Generator<string, void, void> {
  putUp(b);
  const list = (waiting.get(b) ?? []).filter((m) => m.geos.length);
  waiting.delete(b);
  if (!list.length) return;
  // pages for the day first, then those for the night
  const order = { day: 0, night: 1 };
  for (const m of list) {
    const timed = m.sign.pages.filter((p) => p.when).length;
    if (timed && timed !== m.sign.pages.length) throw new Error('led: say of every page of a sign when it is up, or of none');
    if (timed) m.sign = { ...m.sign, pages: [...m.sign.pages].sort((p, q) => order[p.when!] - order[q.when!]) };
  }
  const pages = list.flatMap((m) => m.sign.pages.map((page) => ({ page, w: Math.round(m.sign.w * m.sign.px), h: Math.round(m.sign.h * m.sign.px) })));
  if (pages.length > MAX_PAGES) throw new Error(`led: ${pages.length} pages in one district (at most ${MAX_PAGES})`);
  const sizes = pages.map((p): [number, number] => [p.w, p.h]);
  const widest = Math.max(...sizes.map((s) => s[0])) + 16;
  const plan = WIDTHS.filter((w) => w >= widest).map((w) => pack(sizes, w)).find((p, i, all) => p.h <= p.w * 1.1 || i === all.length - 1);
  if (!plan) throw new Error(`led: a page ${widest} texels wide`);
  const canvas = b.res.canvas(plan.w, plan.h);
  const g = canvas.getContext('2d') as Ctx;
  const boxes = Array.from({ length: MAX_PAGES }, () => new THREE.Vector4());
  const kinds = Array.from({ length: MAX_PAGES }, () => new THREE.Vector2());
  for (const [i, { page, w, h }] of pages.entries()) {
    const at = plan.boxes[i];
    g.save();
    g.beginPath();
    g.rect(at.x, at.y, w, h);
    g.clip();
    g.translate(at.x, at.y);
    const slices = page.paint(g, w, h);
    if (slices) for (const _ of slices) yield 'led page';
    g.restore();
    // the picture is upside down to the GPU: v counts from its foot
    boxes[i].set(at.x / plan.w, 1 - (at.y + h) / plan.h, w / plan.w, h / plan.h);
    kinds[i].set(MOVE[page.move ?? 'drift'], CHANGE[page.change ?? 'fade']);
    yield 'led page';
  }
  const art = b.res.texture(new THREE.CanvasTexture(canvas));
  art.colorSpace = THREE.SRGBColorSpace;
  art.anisotropy = 8;

  const pos: number[] = [];
  const uvs: number[] = [];
  const signs: number[] = [];
  let first = 0;
  list.forEach((m, i) => {
    const hold = m.sign.hold ?? 7;
    const day = m.sign.pages.filter((p) => p.when === 'day').length;
    for (const geo of m.geos) {
      const p = geo.getAttribute('position');
      const t = geo.getAttribute('uv');
      const n = geo.index?.count ?? p.count;
      for (let k = 0; k < n; k++) {
        const v = geo.index ? geo.index.getX(k) : k;
        pos.push(p.getX(v), p.getY(v), p.getZ(v));
        uvs.push(t.getX(v), t.getY(v));
        // neighbours do not change together
        signs.push(first, m.sign.pages.length + 64 * day, m.sign.ahead ?? (i * 2.6) % hold, hold);
      }
      geo.dispose();
    }
    first += m.sign.pages.length;
  });
  const geometry = b.res.geometry(new THREE.BufferGeometry());
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('ledSign', new THREE.Float32BufferAttribute(signs, 4));

  const uniforms = {
    ledArt: { value: art },
    ledTexels: { value: new THREE.Vector2(plan.w, plan.h) },
    ledClock: { value: 0 },
    ledNight: { value: 0 },
    ledGain: { value: 1 },
    ledFar: { value: 0.3 },
    ledBox: { value: boxes },
    ledKind: { value: kinds },
  };
  const material = b.res.material(new THREE.MeshBasicMaterial());
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERTEX}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT_HEAD}`)
      .replace('#include <map_fragment>', FRAGMENT)
      .replace('#include <fog_fragment>', FOG);
  };
  material.customProgramCacheKey = () => 'led-boards';
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'led-boards';
  geometry.computeBoundingSphere();
  const middle = new THREE.Vector3();
  let seen = 0;
  mesh.onBeforeRender = (_r, _s, camera) => {
    const ball = geometry.boundingSphere!;
    middle.copy(ball.center).applyMatrix4(mesh.matrixWorld);
    // (the far camera of `?map=real` is the same eye)
    const e = camera.matrixWorld.elements;
    if (Math.hypot(e[12] - middle.x, e[13] - middle.y, e[14] - middle.z) < NEAR_M + ball.radius) seen = SEEN_S;
  };
  b.every((dt, _t, night) => {
    // white stays under what the bloom picks up, so letters keep their edges after dark
    uniforms.ledGain.value = 1 - 0.36 * night;
    uniforms.ledFar.value = 0.3 + 0.35 * night;
    uniforms.ledNight.value = night;
    if (seen <= 0) return;
    seen -= dt;
    uniforms.ledClock.value = (uniforms.ledClock.value + dt) % LOOP_S;
  });
  b.root.add(mesh);
  yield 'led signs';
}
