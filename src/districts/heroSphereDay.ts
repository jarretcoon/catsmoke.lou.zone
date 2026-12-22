// The Sphere by day as it photographs: a fine grey lattice on dark charcoal, the big triangles of the steel faint and the floors
// showing as broad hoops. The dome's shader is shared with the Sphere lab and the old map, which keep it as it is: this patches the
// copy the district's own dome compiles. checks/unit/herosphere-day.test.mjs fails if a line it hangs on changes.
import type * as THREE from 'three';
import { BRIDGE, FRONT, Y } from '../world/sphere/inside/plan.ts';
import { SHELL, m } from '../world/sphere/spec.ts';

export const DAY_ANCHORS = ['  vec3 Rf = reflect(-uSun, n);', '(0.01 + 0.30 * steelM + 0.05 * fine', 'float steelN = steelM * uDay;'] as const;

const LATTICE = `  // a lattice six times finer than the big triangles, which gives way to its own average when it is under a pixel
  {
    float q1 = abs(fract((u - 0.5 * v) * 6.0 + 0.5) - 0.5) * W * H / k / 6.0;
    float q2 = abs(fract((u + 0.5 * v) * 6.0 + 0.5) - 0.5) * W * H / k / 6.0;
    float q3 = abs(fract(v * 6.0 + 0.5) - 0.5) * H / 6.0;
    // in the photographs one set of diagonals carries, the other is weaker and the level lines hardly show
    float w1 = 1.0 - smoothstep(0.045, 0.045 + fwidth(q1) * 0.9 + 1e-3, q1);
    float w2 = 1.0 - smoothstep(0.045, 0.045 + fwidth(q2) * 0.9 + 1e-3, q2);
    float w3 = 1.0 - smoothstep(0.045, 0.045 + fwidth(q3) * 0.9 + 1e-3, q3);
    float wire = max(max(w1, 0.5 * w2), 0.22 * w3);
    wire = mix(wire, 0.1, smoothstep(0.25, 0.9, fwidth(q3)));
    // the floors behind the mesh show as broad pale and dark hoops
    float hoop = smoothstep(0.55, 0.8, 0.5 + 0.5 * sin(v * TAU)) * (1.0 - smoothstep(0.5, 1.5, fwidth(v) * TAU));
    // (up close the rows of LED dots are what the dark is made of)
    vec3 dark = vec3(0.044, 0.046, 0.053) * (1.0 + 0.75 * hoop) * mix(1.0, 0.62 + 0.9 * puck, vis);
    vec3 grey = mix(dark, vec3(0.135, 0.142, 0.158), max(wire, steelM * 0.1));
    col = mix(col, grey * (0.42 + 1.15 * lit) * sky, uDay);
  }
`;

const TOWARD = FRONT + BRIDGE.phi;
const f = (x: number): string => x.toFixed(4);
const HOLE = `{
    vec3 p = normalize(vDir) * ${f(m(SHELL.R))};
    float up = p.y + ${f(m(SHELL.centreY))};
    if (up > ${f(Y.l2 - 0.4)} && up < ${f(Y.l2 + 3.4)} && abs(p.z * ${f(Math.cos(TOWARD))} - p.x * ${f(Math.sin(TOWARD))}) < 3.25 && p.x * ${f(Math.cos(TOWARD))} + p.z * ${f(Math.sin(TOWARD))} > 0.0) discard;
  }`;

export function fineByDay(mat: THREE.ShaderMaterial): void {
  const [sheen, steel, frame] = DAY_ANCHORS;
  if (!DAY_ANCHORS.every((a) => mat.fragmentShader.includes(a))) throw new Error('heroSphere: the skin shader changed under its day lattice');
  // (the sheen on the big steel is turned down with it)
  mat.fragmentShader = mat.fragmentShader.replace(sheen, LATTICE + sheen).replace(steel, '(0.01 + 0.06 * steelM + 0.05 * fine')
    // and the big triangles do not cut a picture up by day either
    .replace(frame, 'float steelN = steelM * uDay * 0.22;')
    // the footbridge goes in through the skin
    .replace('void main() {\n', `void main() {\n  ${HOLE}\n`);
  mat.needsUpdate = true;
}
