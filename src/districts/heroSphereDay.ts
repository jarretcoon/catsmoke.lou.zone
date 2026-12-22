// The Sphere by day as it photographs: a fine grey lattice on dark charcoal, the big triangles of the steel faint and the floors
// showing as broad hoops. The dome's shader is shared with the Sphere lab and the old map, which keep it as it is: this patches the
// copy the district's own dome compiles. checks/unit/herosphere-day.test.mjs fails if a line it hangs on changes.
import type * as THREE from 'three';

export const DAY_ANCHORS = ['  vec3 Rf = reflect(-uSun, n);', '(0.01 + 0.30 * steelM + 0.05 * fine'] as const;

const LATTICE = `  // a lattice six times finer than the big triangles, which gives way to its own average when it is under a pixel
  {
    float q1 = abs(fract((u - 0.5 * v) * 6.0 + 0.5) - 0.5) * W * H / k / 6.0;
    float q2 = abs(fract((u + 0.5 * v) * 6.0 + 0.5) - 0.5) * W * H / k / 6.0;
    float q3 = abs(fract(v * 6.0 + 0.5) - 0.5) * H / 6.0;
    float qd = min(min(q1, q2), q3);
    float wire = 1.0 - smoothstep(0.07, 0.07 + fwidth(qd) * 0.9 + 1e-3, qd);
    wire = mix(wire, 0.16, smoothstep(0.25, 0.9, fwidth(q3)));
    // the floors behind the mesh show as broad pale and dark hoops
    float hoop = smoothstep(0.55, 0.8, 0.5 + 0.5 * sin(v * TAU)) * (1.0 - smoothstep(0.5, 1.5, fwidth(v) * TAU));
    vec3 grey = mix(vec3(0.052, 0.055, 0.062) * (1.0 + 0.55 * hoop), vec3(0.19, 0.20, 0.22), max(wire, steelM * 0.12));
    col = mix(col, grey * (0.42 + 1.15 * lit) * sky, uDay);
  }
`;

export function fineByDay(mat: THREE.ShaderMaterial): void {
  const [sheen, steel] = DAY_ANCHORS;
  if (!DAY_ANCHORS.every((a) => mat.fragmentShader.includes(a))) throw new Error('heroSphere: the skin shader changed under its day lattice');
  // (the sheen on the big steel is turned down with it)
  mat.fragmentShader = mat.fragmentShader.replace(sheen, LATTICE + sheen).replace(steel, '(0.01 + 0.06 * steelM + 0.05 * fine');
  mat.needsUpdate = true;
}
