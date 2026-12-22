// Rooms with depth behind flat panes. A pane that carries a picture of a room shows it as a wall some metres back, with a floor and a ceiling running to it,
// and the people of a second sheet stand between: walking past, they shift against the wall as they would behind real glass. No geometry, two more reads of a
// picture. Both sheets are cut in the same even squares, one room a square.
import * as THREE from 'three';

export interface DeepRooms {
  /** How many squares the sheet has, across and down (may be broken). */
  across: number;
  down: number;
  /** Metres from the glass to the wall with the picture. */
  deep: number;
  /** Metres from the glass to the people. */
  people: number;
  /** The people alone, clear around them, in the same squares. */
  folk: THREE.Texture;
}

const num = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));

const HEAD = /* glsl */ `
uniform sampler2D folkMap;
`;

const ROOM = (o: DeepRooms): string => /* glsl */ `
vec3 roomLight;
{
  vec2 cells = vec2(${num(o.across)}, ${num(o.down)});
  vec2 at = vec2(vMapUv.x, 1.0 - vMapUv.y) * cells;
  vec2 cell = floor(at);
  vec2 f = at - cell;
  // metres for one square of the sheet, along and down the pane
  vec3 p = -vViewPosition;
  vec3 px = dFdx(p), py = dFdy(p);
  vec2 ax = dFdx(at), ay = dFdy(at);
  float det = ax.x * ay.y - ax.y * ay.x;
  det = abs(det) < 1e-12 ? 1e-12 : det;
  vec3 T = (px * ay.y - py * ax.y) / det;
  vec3 B = (py * ax.x - px * ay.x) / det;
  vec3 n = normalize(cross(T, B));
  vec3 ray = normalize(p);
  vec2 slope = vec2(dot(ray, T) / dot(T, T), dot(ray, B) / dot(B, B)) / max(abs(dot(ray, n)), 0.15);
  // back to the wall, or until the floor or the ceiling stops the look
  float deep = ${num(o.deep)};
  float end = slope.y > 0.0 ? 0.985 - f.y : 0.015 - f.y;
  float go = min(deep, max(0.0, end / (abs(slope.y) < 1e-4 ? 1e-4 : slope.y)));
  vec2 wall = f + slope * go;
  wall.x = abs(mod(wall.x + 1.0, 2.0) - 1.0);
  vec2 back = (cell + clamp(wall, 0.006, 0.994)) / cells;
  vec2 gx = ax / cells, gy = ay / cells;
  roomLight = textureGrad(map, vec2(back.x, 1.0 - back.y), vec2(gx.x, -gx.y), vec2(gy.x, -gy.y)).rgb * mix(1.0, 0.8, go / deep);
  vec2 who = f + slope * ${num(o.people)};
  who.x = abs(mod(who.x + 1.0, 2.0) - 1.0);
  if (who.y > 0.004 && who.y < 0.996) {
    vec2 stand = (cell + vec2(clamp(who.x, 0.006, 0.994), who.y)) / cells;
    vec4 folk = textureGrad(folkMap, vec2(stand.x, 1.0 - stand.y), vec2(gx.x, -gx.y), vec2(gy.x, -gy.y));
    roomLight = mix(roomLight, folk.rgb, folk.a);
  }
}
diffuseColor.rgb *= roomLight;
`;

/** Turns a material whose map and glow are one sheet of rooms into panes one looks through. */
export function deepRooms(m: THREE.MeshStandardMaterial, o: DeepRooms): THREE.MeshStandardMaterial {
  m.onBeforeCompile = (s) => {
    s.uniforms.folkMap = { value: o.folk };
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>${HEAD}`)
      .replace('#include <map_fragment>', ROOM(o))
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= roomLight;');
  };
  m.customProgramCacheKey = () => `rooms-${o.across}-${o.down}-${o.deep}-${o.people}`;
  return m;
}
