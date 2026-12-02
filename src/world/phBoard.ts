import * as THREE from 'three';

/**
 * A Planet Hollywood LED board (12 m tall, centred at y 7.5, eastSide.ts) in pieces, so the casino's Strip door
 * (planetHollywoodInterior.ts) stays open under it: from local x `a` to `c` the board is cut below y 4.8 and it
 * carries on either side. Local x runs along +z from the board's centre, local y up.
 */
export function phClippedBoard(map: THREE.Texture, w: number, a: number, c: number): THREE.Group {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ map });
  const half = w / 2;
  const piece = (x0: number, x1: number, y0: number, y1: number): void => {
    if (x1 - x0 < 0.01) return;
    const pg = new THREE.PlaneGeometry(x1 - x0, y1 - y0);
    const uv = pg.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + half + uv.getX(i) * (x1 - x0)) / w, (y0 + 6 + uv.getY(i) * (y1 - y0)) / 12);
    const mesh = new THREE.Mesh(pg, m);
    mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0);
    g.add(mesh);
  };
  piece(-half, Math.min(a, half), -6, 6);
  piece(Math.max(a, -half), Math.min(c, half), 4.8 - 7.5, 6);
  piece(Math.max(c, -half), half, -6, 6);
  return g;
}
