// Small lamps after dark: points and thin lines of added light, over whatever is behind them. They keep their size on the screen however far off they are,
// so without more ado a wall of four hundred lamps would be four hundred lamps' worth of light on the few pixels it fills from a mile away: City Hall was
// a white blaze seen from the other end of town. A real lamp's light thins out with the way it comes; so do these.

import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';

/** Up to here, in metres, a lamp shows all its light. */
export const FULL_TO = 140;
/** How fast it thins out past that. (2 is what light does; then a lone lamp would be gone at half a mile. With 1.2 it still shows and a wall of them does not blind.) */
export const THINS = 1.2;

/** What is left of a lamp's light at a distance, as the shader has it. */
export const lightLeft = (metres: number): number => Math.min(1, (FULL_TO / Math.max(1, metres)) ** THINS);

const NEEDLE = '#include <project_vertex>';
const THIN = `${NEEDLE}\n\tvColor.rgb *= min( 1.0, pow( ${FULL_TO.toFixed(1)} / max( 1.0, length( mvPosition.xyz ) ), ${THINS.toFixed(2)} ) );`;
function thinOut(shader: { vertexShader: string }): void {
  shader.vertexShader = shader.vertexShader.replace(NEEDLE, THIN);
}
const thinKey = (): string => 'thins-out';

/** Makes a material of lamp points or lines (with colours at its corners) thin out with distance. */
export function thinning<M extends THREE.PointsMaterial | THREE.LineBasicMaterial>(m: M): M {
  m.vertexColors = true;
  m.onBeforeCompile = thinOut;
  m.customProgramCacheKey = thinKey;
  return m;
}

const LAMPS = { vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false } as const;
export const lampPoints = (size = 2.2, fog = false): THREE.PointsMaterial => thinning(new THREE.PointsMaterial({ ...LAMPS, fog, size, sizeAttenuation: false }));
export const lampLines = (): THREE.LineBasicMaterial => thinning(new THREE.LineBasicMaterial(LAMPS));

/** Lines and points of added light, out of the haze's reach, night only: add the returned objects after the bake. */
export class Glow {
  private lines: number[] = [];
  private lineColors: number[] = [];
  private points: number[] = [];
  private pointColors: number[] = [];

  line(a: THREE.Vector3, c: THREE.Vector3, color: THREE.Color): void {
    this.lines.push(a.x, a.y, a.z, c.x, c.y, c.z);
    this.lineColors.push(color.r, color.g, color.b, color.r, color.g, color.b);
  }

  point(x: number, y: number, z: number, color: THREE.Color): void {
    this.points.push(x, y, z);
    this.pointColors.push(color.r, color.g, color.b);
  }

  build(b: DistrictBuilder): THREE.Object3D[] {
    const geo = (pos: number[], col: number[]) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      return b.res.geometry(g);
    };
    const lm = b.res.material(lampLines());
    const pm = b.res.material(lampPoints());
    const out = [new THREE.LineSegments(geo(this.lines, this.lineColors), lm), new THREE.Points(geo(this.points, this.pointColors), pm)];
    b.every((_dt, _t, night) => {
      lm.opacity = 0.9 * night;
      pm.opacity = 0.85 * night;
      for (const o of out) o.visible = night > 0.02;
    });
    return out;
  }
}
