// Nobody stands between the camera and Lou: a person on that line is drawn see-through (a dither, like the one people arrive and leave with) and
// is solid again the moment they step out of it. The camera stays where the player put it. Worked out in the people's own shaders, from two
// points main's world sets once a frame, so it costs no work per person here and it covers everyone drawn with either people material.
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

/** The two ends of the line, shared by both materials: xyz and, in `lou.w`, 1 while it counts. */
export const sightCam = { value: { x: 0, y: 0, z: 0 } };
export const sightLou = { value: { x: 0, y: 0, z: 0, w: 0 } };

type P3 = { x: number; y: number; z: number };

/** Once a frame. `on` is false in a car, on a ride and wherever else the picture is not about him on foot. */
export function setSightLine(cam: P3, lou: P3, on: boolean): void {
  const c = sightCam.value;
  const l = sightLou.value;
  c.x = cam.x;
  c.y = cam.y;
  c.z = cam.z;
  l.x = lou.x;
  l.y = lou.y;
  l.z = lou.z;
  l.w = on && Math.hypot(cam.x - lou.x, cam.y - lou.y, cam.z - lou.z) < SIGHT_MAX ? 1 : 0;
}

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The share of a person standing at `p` (their feet) to draw: 1 = all of them. The shader's `pplShown`, line for line. */
export function shownShare(p: P3, cam: P3 = sightCam.value, lou: P3 & { w: number } = sightLou.value): number {
  if (lou.w < 0.5) return 1;
  const dx = lou.x - cam.x;
  const dz = lou.z - cam.z;
  const len = Math.max(Math.hypot(dx, dz), 0.01);
  const rx = p.x - cam.x;
  const rz = p.z - cam.z;
  const along = (rx * dx + rz * dz) / len;
  const off = Math.abs(rx * dz - rz * dx) / len;
  const eye = cam.y + (lou.y + SIGHT_LOU - cam.y) * Math.max(0, Math.min(1, along / len));
  const cover =
    (1 - smooth(SIGHT_IN, SIGHT_OUT, off)) *
    smooth(-0.6, -0.3, along) *
    (1 - smooth(len - SIGHT_GAP - 0.25, len - SIGHT_GAP, along)) *
    (1 - smooth(p.y + SIGHT_HEAD, p.y + SIGHT_HEAD + 0.25, eye)) *
    smooth(p.y - 0.4, p.y - 0.1, eye);
  return 1 - (1 - SIGHT_LEFT) * cover;
}

const f = (n: number): string => n.toFixed(3);

/** For the vertex shader's head. */
export const SIGHT_GLSL = `
uniform vec3 uSightCam;
uniform vec4 uSightLou;
float pplShown(vec3 p) {
  if (uSightLou.w < 0.5) return 1.0;
  vec2 d = uSightLou.xz - uSightCam.xz;
  float len = max(length(d), 0.01);
  vec2 r = p.xz - uSightCam.xz;
  float along = dot(r, d) / len;
  float off = abs(r.x * d.y - r.y * d.x) / len;
  float eye = mix(uSightCam.y, uSightLou.y + ${f(SIGHT_LOU)}, clamp(along / len, 0.0, 1.0));
  float cover = (1.0 - smoothstep(${f(SIGHT_IN)}, ${f(SIGHT_OUT)}, off))
    * smoothstep(-0.6, -0.3, along)
    * (1.0 - smoothstep(len - ${f(SIGHT_GAP + 0.25)}, len - ${f(SIGHT_GAP)}, along))
    * (1.0 - smoothstep(p.y + ${f(SIGHT_HEAD)}, p.y + ${f(SIGHT_HEAD + 0.25)}, eye))
    * smoothstep(p.y - 0.4, p.y - 0.1, eye);
  return 1.0 - ${f(1 - SIGHT_LEFT)} * cover;
}
`;
