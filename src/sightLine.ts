// Nobody stands between the camera and Lou: a person on that line is drawn see-through (a dither, like the one people arrive and leave with) and
// is solid again the moment they step out of it. The camera stays where the player put it. Worked out in the people's own shaders, from two
// points main's world sets once a frame, so it costs no work per person here and it covers everyone drawn with either people material.
// Slot machines do the same (interiorKit.ts): in an aisle the backs of a row stood between the camera and Lou and filled the screen.
// No three.js, no DOM: a node test runs `shownShare` beside the shader's text, and both read the same numbers.

/** How far the camera can be from Lou for this to count (metres): a scripted or far shot shows its people whole. */
export const SIGHT_MAX = 12;
/** What is left of a person right in the way (the share of their pixels). */
export const SIGHT_LEFT = 0.2;
/** Metres off the line: all of the fade inside the first, none of it outside the second. */
export const SIGHT_IN = 0.45;
export const SIGHT_OUT = 0.85;
/** A person this much nearer the camera than Lou starts to cover him; behind that they stand beside or behind him. */
export const SIGHT_GAP = 0.35;
/** The top of a tall person's head, and the middle of Lou, above their feet (metres). */
export const SIGHT_HEAD = 1.95;
export const SIGHT_LOU = 0.4;
/** The same three for a slot machine, 0.95 m wide and taller than a person. */
export const SIGHT_SLOT = { in: 0.5, out: 0.85, head: 2.3 } as const;
const PERSON = { in: SIGHT_IN, out: SIGHT_OUT, head: SIGHT_HEAD } as const;

/** Lou as seen from the camera (world axes, camera at 0: exact at any distance, world/worldFrame.ts) and, in `w`, 1 while it counts. Both materials share it. */
export const sightLou = { value: { x: 0, y: 0, z: 0, w: 0 } };
/** Where the camera was then, for `shownShare`. */
const sightCam = { x: 0, y: 0, z: 0 };

type P3 = { x: number; y: number; z: number };

/** Once a frame. `on` is false in a car, on a ride and wherever else the picture is not about him on foot. */
export function setSightLine(cam: P3, lou: P3, on: boolean): void {
  const l = sightLou.value;
  sightCam.x = cam.x;
  sightCam.y = cam.y;
  sightCam.z = cam.z;
  l.x = lou.x - cam.x;
  l.y = lou.y - cam.y;
  l.z = lou.z - cam.z;
  l.w = on && Math.hypot(l.x, l.y, l.z) < SIGHT_MAX ? 1 : 0;
}

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The share of a person (or of a thing of another `size`) standing at `at` to draw: 1 = all of them. The shader's `pplShown`, line for line. */
export function shownShare(at: P3, size: { in: number; out: number; head: number } = PERSON): number {
  const lou = sightLou.value;
  if (lou.w < 0.5) return 1;
  const p = { x: at.x - sightCam.x, y: at.y - sightCam.y, z: at.z - sightCam.z };
  const len = Math.max(Math.hypot(lou.x, lou.z), 0.01);
  const along = (p.x * lou.x + p.z * lou.z) / len;
  const off = Math.abs(p.x * lou.z - p.z * lou.x) / len;
  const eye = (lou.y + SIGHT_LOU) * Math.max(0, Math.min(1, along / len));
  const cover =
    (1 - smooth(size.in, size.out, off)) *
    smooth(-0.6, -0.3, along) *
    (1 - smooth(len - SIGHT_GAP - 0.25, len - SIGHT_GAP, along)) *
    (1 - smooth(p.y + size.head, p.y + size.head + 0.25, eye)) *
    smooth(p.y - 0.4, p.y - 0.1, eye);
  return 1 - (1 - SIGHT_LEFT) * cover;
}

const f = (n: number): string => n.toFixed(3);

/** For the vertex shader's head: `pplShown` takes the feet, from the camera (`cameraRel`), of a person or of a thing of another size. */
export const sightGlsl = (size: { in: number; out: number; head: number }): string => `
uniform vec4 uSightLou;
float pplShown(vec3 p) {
  if (uSightLou.w < 0.5) return 1.0;
  float len = max(length(uSightLou.xz), 0.01);
  float along = dot(p.xz, uSightLou.xz) / len;
  float off = abs(p.x * uSightLou.z - p.z * uSightLou.x) / len;
  float eye = (uSightLou.y + ${f(SIGHT_LOU)}) * clamp(along / len, 0.0, 1.0);
  float cover = (1.0 - smoothstep(${f(size.in)}, ${f(size.out)}, off))
    * smoothstep(-0.6, -0.3, along)
    * (1.0 - smoothstep(len - ${f(SIGHT_GAP + 0.25)}, len - ${f(SIGHT_GAP)}, along))
    * (1.0 - smoothstep(p.y + ${f(size.head)}, p.y + ${f(size.head + 0.25)}, eye))
    * smoothstep(p.y - 0.4, p.y - 0.1, eye);
  return 1.0 - ${f(1 - SIGHT_LEFT)} * cover;
}
`;
export const SIGHT_GLSL = sightGlsl(PERSON);
/** Round a point of a shelf or a rack (metres off the line from the camera to Lou): the window in it is this wide. */
export const SIGHT_WINDOW = { in: 0.5, out: 0.8 } as const;
/** The share left of a point at `at` of something long (a shelf down an aisle), which opens only where the line goes through it. The shader below, line for line. */
export function windowShare(at: P3): number {
  const lou = sightLou.value;
  if (lou.w < 0.5) return 1;
  const p = { x: at.x - sightCam.x, y: at.y - sightCam.y, z: at.z - sightCam.z };
  const to = { x: lou.x, y: lou.y + SIGHT_LOU, z: lou.z };
  const len = Math.max(Math.hypot(to.x, to.y, to.z), 0.01);
  const along = (p.x * to.x + p.y * to.y + p.z * to.z) / len;
  const off = Math.hypot(p.x - (to.x * along) / len, p.y - (to.y * along) / len, p.z - (to.z * along) / len);
  return 1 - (1 - SIGHT_LEFT) * (1 - smooth(SIGHT_WINDOW.in, SIGHT_WINDOW.out, off)) * (1 - smooth(len - SIGHT_GAP - 0.25, len - SIGHT_GAP, along));
}
/** For the head of a lit material's fragment shader, and for its body: `vViewPosition` is the point from the camera, in the camera's axes. */
export const SIGHT_WINDOW_HEAD = 'uniform vec4 uSightLou;';
export const SIGHT_WINDOW_GLSL = `
if (uSightLou.w > 0.5) {
  vec3 sightP = -vViewPosition;
  vec3 sightTo = mat3(viewMatrix) * (uSightLou.xyz + vec3(0.0, ${f(SIGHT_LOU)}, 0.0));
  float sightLen = max(length(sightTo), 0.01);
  float sightAlong = dot(sightP, sightTo) / sightLen;
  float sightOff = length(sightP - sightTo * (sightAlong / sightLen));
  float sightShown = 1.0 - ${f(1 - SIGHT_LEFT)} * (1.0 - smoothstep(${f(SIGHT_WINDOW.in)}, ${f(SIGHT_WINDOW.out)}, sightOff)) * (1.0 - smoothstep(sightLen - ${f(SIGHT_GAP + 0.25)}, sightLen - ${f(SIGHT_GAP)}, sightAlong));
  if (sightShown < 0.97 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= sightShown) discard;
}
`;
/** The fragment shader's half: drops the pixels of what is `shown` in part, in the pattern the people use. */
export const SIGHT_DITHER = `if (vSightShown < 0.97 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= vSightShown) discard;`;
