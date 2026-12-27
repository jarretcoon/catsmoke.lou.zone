// Mirror glass for the towers west of the Strip and by Sahara Avenue (Trump International, the Rio, Allure): a wall of panes that hold the sky, each hung a
// hair's breadth out of true as real ones are, with frames that do not shine, lamps in some rooms after dark and the light thrown up from the foot.
// On these walls u counts panes and v counts floors, so each picture may hold as many of either as its detail needs.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Faces, P2 } from './heroFaces.ts';
import { carry } from './heroNynyKit.ts';
import { picture, std } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';

/** A picture of `cols` panes by `rows` floors, `w` by `h` pixels; `paint` gets the size of one pane by one floor in pixels, floors counted from the top. */
export interface Panes {
  cols: number;
  rows: number;
  w: number;
  h: number;
  paint(g: Ctx, pw: number, ph: number): void;
}

export interface Curtain {
  day: Panes;
  /** What glows after dark. */
  night: Panes;
  /** How the surface is: `shine(roughness, metalness)` as a colour. Drawn over a sheet that is all glass. */
  surface?: Panes;
  /** Of the glass; with a `surface` these are its full scale. */
  rough: number;
  metal: number;
  /** How far the panes are out of true (0.02 is a good deal), and how strongly the sky stands in them. */
  lean?: number;
  sky?: readonly [day: number, night: number];
  /** The light at the foot after dark: its colour, where it stands and how far up it carries. */
  foot?: { color: number; y: number; reach: number };
  /** How strongly the lamps burn. */
  lamp?: number;
}

/** A place on the surface picture: roughness and metalness, each 0 to 1 of the glass's own. */
export const shine = (rough: number, metal: number): string => `rgb(0,${Math.round(rough * 255)},${Math.round(metal * 255)})`;

const laid = (t: THREE.Texture, p: Panes, colour: boolean): THREE.Texture => {
  t.repeat.set(1 / p.cols, 1 / p.rows);
  if (!colour) t.colorSpace = THREE.NoColorSpace;
  return t;
};

export function curtain(b: DistrictBuilder, c: Curtain): THREE.MeshStandardMaterial {
  const sheet = (p: Panes, colour = true): THREE.Texture => laid(picture(b, p.w, p.h, (g) => p.paint(g, p.w / p.cols, p.h / p.rows), true), p, colour);
  const lean = c.lean ?? 0.012;
  const even = 8;
  const tilt: Panes = {
    cols: 16,
    rows: 16,
    w: 16 * even,
    h: 16 * even,
    paint(g, pw, ph) {
      for (let j = 0; j < 16; j++) {
        for (let i = 0; i < 16; i++) {
          const [x, y] = [128 + (b.rand() - 0.5) * lean * 510, 128 + (b.rand() - 0.5) * lean * 510];
          g.fillStyle = `rgb(${Math.round(x)},${Math.round(y)},255)`;
          g.fillRect(i * pw, j * ph, pw, ph);
        }
      }
    },
  };
  const surface = c.surface && sheet(c.surface, false);
  const m = std(b, {
    map: sheet(c.day),
    emissive: 0xffffff,
    emissiveMap: sheet(c.night),
    emissiveIntensity: 0,
    normalMap: sheet(tilt, false),
    roughness: c.rough,
    metalness: c.metal,
    ...(surface ? { roughnessMap: surface, metalnessMap: surface } : {}),
    vertexColors: true,
  });
  const foot = { color: new THREE.Color(c.foot?.color ?? 0), y: c.foot?.y ?? 0, reach: c.foot?.reach ?? 1 };
  // (three.js reads the sky's strength from the scene: a material has none of its own)
  const [bright, dim] = c.sky ?? [1, 1];
  const sky = { value: bright };
  if (bright !== dim) b.every((_dt, _t, night) => (sky.value = bright + (dim - bright) * night));
  m.onBeforeCompile = (sh) => {
    sh.uniforms.skyGain = sky;
    sh.uniforms.footColor = { value: foot.color };
    sh.uniforms.footAt = { value: new THREE.Vector2(foot.y, foot.reach) };
    sh.vertexShader = `varying float vUp;\n${sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = position.y;')}`;
    // `emissive` is white times the night factor: it switches the light at the foot as well
    sh.fragmentShader = `varying float vUp;\nuniform vec3 footColor;\nuniform vec2 footAt;\nuniform float skyGain;\n${sh.fragmentShader.replace(
      '#include <lights_fragment_maps>',
      '#include <lights_fragment_maps>\n#ifdef RE_IndirectSpecular\nradiance *= skyGain;\n#endif',
    ).replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance += footColor * diffuseColor.rgb * emissive.r * exp(-max(0.0, vUp - footAt.x) / footAt.y);',
    )}`;
    sh.fragmentShader = carry(sh.fragmentShader);
  };
  m.customProgramCacheKey = () => 'tower-glass';
  return b.nightGlow(m, 0, c.lamp ?? 1);
}

/** The walls of an outline, its panes counted whole on every side, floors from `base` up. `look` tints a side by its length and place, or leaves it out (null). */
export function glazed(f: Faces, ring: readonly P2[], y0: number, y1: number, o: { pane: number; floor: number; base: number }, look: (len: number, i: number) => number | null = () => 0xffffff): void {
  const loop = clockwise(ring);
  const v = (y: number): number => (y - o.base) / o.floor;
  loop.forEach((p, i) => {
    const q = loop[(i + 1) % loop.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 0.05) return;
    const c = look(len, i);
    if (c === null) return;
    f.wall([p, q], y0, y1, { c, m: len / Math.max(1, Math.round(len / o.pane)), v0: v(y0), v1: v(y1) });
  });
}

/** An outline turned so that `Faces.wall` along it looks outward. */
export function clockwise(ring: readonly P2[]): readonly P2[] {
  let area = 0;
  ring.forEach((p, i) => (area += p[0] * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * p[1]));
  return area > 0 ? ring : [...ring].reverse();
}

/** Rooms behind the panes with somebody at home: `each` draws one, `span` panes wide. */
export function rooms(b: DistrictBuilder, p: Panes, span: number, share: number, each: (x: number, y: number, w: number, h: number, k: number) => void, pw: number, ph: number): void {
  for (let j = 0; j < p.rows; j++) {
    for (let i = 0; i < p.cols; i += span) {
      const [on, k] = [b.rand() < share, b.rand()];
      if (on) each(i * pw, j * ph, span * pw, ph, k);
    }
  }
}

/** Tubes of light in the colours of their corners: pale by day, on after dark, with a slow wave running up them. */
export function neon(b: DistrictBuilder, strength = 0.95, wave = 0.22): THREE.MeshStandardMaterial {
  const m = std(b, { color: 0xb9bec8, roughness: 0.4, vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0 });
  const clock = { value: 0 };
  b.every((_dt, t) => (clock.value = t));
  m.onBeforeCompile = (sh) => {
    sh.uniforms.clock = clock;
    sh.vertexShader = `varying float vUp;\n${sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = position.y;')}`;
    // the corners' colours are the light's, not the tube's
    sh.fragmentShader = `varying float vUp;\nuniform float clock;\n${sh.fragmentShader.replace('#include <color_fragment>', '').replace(
      '#include <emissivemap_fragment>',
      `totalEmissiveRadiance *= vColor.rgb * (1.0 - ${wave.toFixed(2)} * (0.5 + 0.5 * sin(vUp * 0.07 - clock * 1.3)));`,
    )}`;
    sh.fragmentShader = carry(sh.fragmentShader);
  };
  m.customProgramCacheKey = () => `tower-neon-${wave}`;
  return b.nightGlow(m, 0, strength);
}
