/**
 * What goes badly wrong, for whoever deals with it (src/crashes.ts fills this in): something hits the ground hard or burns. The planes, the flying cars and the wrecks
 * on the road all report here, so none of them has to know about the fire, the engine that comes for it or the people who run.
 */
export type Wreck = 'car' | 'heli' | 'jet' | 'liner';
export const trouble = {
  /** Something came down at (x, y, z) at (vx, vz) metres a second and is no more. */
  down: (_what: Wreck, _x: number, _y: number, _z: number, _vx: number, _vz: number, _paint: number): void => {},
};
