// The Luxor's pyramid from inside, at its true size: 26 floors of galleries that lean in over the atrium, the four great ribs up its corners with their rows of
// openings, and the inclinators that ride along them to the top floor. All numbers are metres from the middle of the pyramid's floor; `place` moves them to the
// old map's numbers, like everything in an inside (src/gameplay/insides.ts).
import * as THREE from 'three';
import type { WorldBuilder } from '../world/builder';
import { luxorCorridorAtlas } from '../world/grandTextures';
import { Kit, glowMat, vcMat } from '../world/interiorKit';
import { decor, looksUsable } from '../world/usable';
import { LUXOR_ATRIUM } from '../gameplay/luxorAtrium.ts';

const { x: OX, z: OZ, deck: DECK, first: FIRST, floors: FLOORS, step: STEP, railing } = LUXOR_ATRIUM;
/** From the railing to the doors of the rooms. */
const GALLERY = 2.4;
export const TOP = FIRST + (FLOORS - 1) * STEP;

const sides: ReadonlyArray<readonly [nx: number, nz: number]> = [[0, 1], [0, -1], [1, 0], [-1, 0]];

function picture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** The underside of a gallery, 3 m of it: plaster, darker towards the doors, with the long lamp near the edge. The second is what glows. */
function ceilings(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const lamp = (g: CanvasRenderingContext2D, color: string): void => {
    g.fillStyle = color;
    g.fillRect(34, 96, 60, 9);
  };
  return [
    picture(128, 128, (g) => {
      const s = g.createLinearGradient(0, 0, 0, 128);
      s.addColorStop(0, '#5a4a36');
      s.addColorStop(1, '#a58c68');
      g.fillStyle = s;
      g.fillRect(0, 0, 128, 128);
      lamp(g, '#ffffff');
    }),
    picture(128, 128, (g) => {
      g.fillStyle = '#1a1208';
      g.fillRect(0, 0, 128, 128);
      const s = g.createRadialGradient(64, 100, 6, 64, 100, 70);
      s.addColorStop(0, '#8a6a3c');
      s.addColorStop(1, 'rgba(26,18,8,0)');
      g.fillStyle = s;
      g.fillRect(0, 0, 128, 128);
      lamp(g, '#fff0cc');
    }),
  ];
}

/** Everything of the pyramid above the attractions level that only has to be seen. */
export function drawPyramid(k: Kit): void {
  const [soffitMap, soffitGlow] = ceilings();
  const soffit = new THREE.MeshStandardMaterial({ map: soffitMap, emissiveMap: soffitGlow, emissive: 0xffffff, emissiveIntensity: 1, roughness: 0.9 });
  const corr = luxorCorridorAtlas();
  const doors = new THREE.MeshStandardMaterial({ map: corr.map, emissiveMap: corr.glow, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.8 });
  // a gallery's front: smooth plaster, lit from the lamps under the one above
  const frontMap = picture(4, 64, (g) => {
    const s = g.createLinearGradient(0, 0, 0, 64);
    s.addColorStop(0, '#f2e2c2');
    s.addColorStop(0.12, '#e2cfaa');
    s.addColorStop(1, '#a88f68');
    g.fillStyle = s;
    g.fillRect(0, 0, 4, 64);
  });
  const front = new THREE.MeshStandardMaterial({ map: frontMap, emissiveMap: frontMap, emissive: 0xffc98a, emissiveIntensity: 0.22, roughness: 0.9 });
  const plaster = vcMat(0.9);

  /** A flat strip along one side between two distances from the middle, mitred at the corners. */
  const strip = (m: THREE.Material, nx: number, nz: number, r0: number, r1: number, y: number, up: boolean, metres: number, color = 0xffffff): void => {
    const at = (r: number, a: number): number[] => [OX - nx * r - nz * a, y, OZ - nz * r + nx * a];
    const p = [at(r0, -r0), at(r0, r0), at(r1, r1), at(r1, -r1)];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => [0, up ? 1 : -1, 0]), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([-r0 / metres, 0, r0 / metres, 0, r1 / metres, 1, -r1 / metres, 1], 2));
    // which way round the four corners go decides which way the strip faces
    const [ax, az, bx, bz] = [p[1][0] - p[0][0], p[1][2] - p[0][2], p[2][0] - p[0][0], p[2][2] - p[0][2]];
    const facesUp = az * bx - ax * bz > 0;
    g.setIndex(facesUp === up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
    k.add(g, m, color);
  };
  /** An upright strip facing the middle. */
  const wall = (m: THREE.Material, nx: number, nz: number, r: number, y0: number, y1: number, u: number, color = 0xffffff): void => {
    const g = new THREE.PlaneGeometry(2 * r, y1 - y0);
    const uv = g.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) - 0.5) * u);
    k.add(g, m, color, OX - nx * r, (y0 + y1) / 2, OZ - nz * r, Math.atan2(nx, nz));
  };

  for (let f = 0; f < FLOORS; f++) {
    const y = FIRST + f * STEP;
    const r = railing(y);
    // out to the doors of the gallery below (the lowest: to the walls round the attractions level)
    const back = f ? railing(y - STEP) + GALLERY : 76;
    for (const [nx, nz] of sides) {
      wall(front, nx, nz, r, y - 0.45, y + 1.1, 1);
      strip(plaster, nx, nz, r, r + 0.3, y + 1.1, true, 3, 0xe2cfaa);
      strip(soffit, nx, nz, r, back, y - 0.45, false, 3);
      strip(plaster, nx, nz, r, r + GALLERY, y, true, 3, 0x6a3a2a);
      wall(doors, nx, nz, r + GALLERY, y, y + STEP - 0.45, (2 * (r + GALLERY)) / 12);
    }
  }
  // above the top floor the four walls close to the lamp room under the tip
  const cap = railing(TOP) + GALLERY;
  for (const [nx, nz] of sides) {
    const g = new THREE.BufferGeometry();
    const y0 = TOP + STEP - 0.45;
    const at = (r: number, a: number, y: number): number[] => [OX - nx * r - nz * a, y, OZ - nz * r + nx * a];
    g.setAttribute('position', new THREE.Float32BufferAttribute([...at(cap, -cap, y0), ...at(cap, cap, y0), ...at(1.6, 1.6, 95.5), ...at(1.6, -1.6, 95.5)], 3));
    g.setIndex([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]);
    g.computeVertexNormals();
    k.add(g, vcMat(0.9), 0x8a7452);
  }
  k.cyl(glowMat(), 0xfff6dc, OX, 95.4, OZ, 1.7, 1.7, 0.2, 16);

  // the ribs: from the floor in the corners to the tip, a row of dark openings up each
  const ribMap = picture(128, 128, (g) => {
    g.fillStyle = '#d8c4a0';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#c4ae88';
    g.fillRect(0, 0, 10, 128);
    g.fillRect(118, 0, 10, 128);
    g.fillStyle = '#efe0c0';
    g.fillRect(42, 34, 44, 62);
    g.fillStyle = '#1c1610';
    g.fillRect(46, 40, 36, 52);
    g.fillStyle = '#ffe2a8';
    g.fillRect(50, 44, 28, 5);
  });
  const rib = new THREE.MeshStandardMaterial({ map: ribMap, emissiveMap: ribMap, emissive: 0xffc98a, emissiveIntensity: 0.16, roughness: 0.9 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const y0 = sx > 0 ? 0 : DECK - 0.5;
    const from = new THREE.Vector3(OX + sx * (railing(y0) - 0.2), y0, OZ + sz * (railing(y0) - 0.2));
    const to = new THREE.Vector3(OX + sx * 0.4, 91.2, OZ + sz * 0.4);
    const len = from.distanceTo(to);
    const dir = to.clone().sub(from).normalize();
    const across = new THREE.Vector3(sz, 0, -sx).normalize();
    const inward = new THREE.Vector3().crossVectors(across, dir).normalize();
    if (inward.y > 0) {
      inward.negate();
      across.negate();
    }
    const turn = new THREE.Matrix4().makeBasis(across, dir, inward).setPosition(from.clone().add(to).multiplyScalar(0.5));
    const face = new THREE.PlaneGeometry(6, len).translate(0, 0, 0.71);
    const uv = face.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * Math.round(len / 5));
    k.add(face.applyMatrix4(turn), rib);
    k.add(new THREE.BoxGeometry(6, len, 1.4).applyMatrix4(turn), plaster, 0xcdb892);
    // the rails the inclinator hangs on
    for (const u of [-0.7, 0.7]) k.add(new THREE.BoxGeometry(0.16, len - 3, 0.16).translate(u, 0, 1.1).applyMatrix4(turn), vcMat(0.35, 0.8), 0x8a8f96);
  }
}

/** What Lou can stand on and bump into up there: the top floor's gallery, where the inclinators end. */
export function solidPyramid(b: WorldBuilder): void {
  const r = railing(TOP);
  const [d, w] = [r + GALLERY, r + GALLERY + 1];
  const ring = (r0: number, r1: number, y0: number, y1: number, wall: boolean): void => {
    b.collider(OX - r1, OX + r1, OZ - r1, OZ - r0, y0, y1, wall);
    b.collider(OX - r1, OX + r1, OZ + r0, OZ + r1, y0, y1, wall);
    b.collider(OX - r1, OX - r0, OZ - r0, OZ + r0, y0, y1, wall);
    b.collider(OX + r0, OX + r1, OZ - r0, OZ + r0, y0, y1, wall);
  };
  ring(r, w, TOP - 0.5, TOP, false);
  ring(r - 0.02, r + 0.2, TOP, TOP + 1.1, true);
  ring(d, w, TOP, TOP + STEP, true);
  for (const [nx, nz] of sides) decor('door', OX - nx * (d - 1.2), OZ - nz * (d - 1.2), 'the doors of the hotel rooms up the pyramid: painted on the gallery wall, there are no rooms behind them');
}

/** The four inclinators. Each goes up and down by itself and waits at both ends; [G] calls it and rides it. */
export function inclinators(b: WorldBuilder, g: THREE.Group): void {
  const rB = railing(TOP) - 1.3;
  const yB = TOP + 0.05;
  const lean = (72.4 - rB) / (yB - 0.2);
  const k = new Kit();
  const cabs = ([[1, 1, 'south-east'], [1, -1, 'north-east'], [-1, 1, 'south-west'], [-1, -1, 'north-west']] as const).map(([sx, sz, name], i) => {
    const yA = sx > 0 ? 0.2 : DECK + 0.2;
    const rA = rB + (yB - yA) * lean;
    // a glass front on a dark cab, a lit ceiling, a brass rail
    const box = new THREE.Group();
    const c = new Kit();
    c.box(vcMat(0.4, 0.5), 0x2a2622, 0, 0.06, 0, 2, 0.12, 2);
    c.box(vcMat(0.4, 0.5), 0x2a2622, 0, 2.45, 0, 2, 0.12, 2);
    c.box(glowMat(), 0xffe6b0, 0, 2.37, 0, 1.5, 0.04, 1.5);
    for (const u of [-0.95, 0.95]) for (const v of [-0.95, 0.95]) c.box(vcMat(0.3, 0.85), 0xd4a640, u, 1.25, v, 0.09, 2.4, 0.09);
    for (const [u, v, w, d] of [[sx * 0.95, 0, 0.06, 1.9], [0, sz * 0.95, 1.9, 0.06]]) c.box(vcMat(0.5), 0x5a2a1a, u, 1.25, v, w, 2.3, d);
    for (const [u, v, w, d] of [[-sx * 0.95, 0, 0.05, 1.9], [0, -sz * 0.95, 1.9, 0.05]]) c.box(vcMat(0.3, 0.85), 0xd4a640, u, 1, v, w, 0.07, d);
    c.flush(box);
    g.add(box);
    // where it stops at the bottom: a brass frame on the floor
    k.box(vcMat(0.3, 0.8), 0xc79a45, OX + sx * rA, yA - 0.14, OZ + sz * rA, 2.6, 0.1, 2.6);
    return { sx, sz, name, box, yA, rA, s: [0, 0.6, 1, 0.3][i], to: [1, 0, 0, 1][i], wait: [2, 0, 5, 0][i], call: -1, dir: 0 };
  });
  k.flush(g);
  type Cab = (typeof cabs)[number];
  const at = (c: Cab, s: number, out: THREE.Vector3): THREE.Vector3 => {
    const r = c.rA + (rB - c.rA) * s;
    return out.set(OX + c.sx * r, c.yA + (yB - c.yA) * s, OZ + c.sz * r);
  };
  const SPEED = 0.048; // of the way in a second: 21 s from end to end
  const p = new THREE.Vector3();
  const go = (c: Cab, end: number, step: number): boolean => {
    const d = end - c.s;
    c.s = Math.abs(d) <= step ? end : c.s + Math.sign(d) * step;
    return c.s === end;
  };
  b.every((dt) => {
    for (const [i, c] of cabs.entries()) {
      if (c.dir) {
        if (go(c, c.dir > 0 ? 1 : 0, dt * SPEED)) {
          c.to = c.s ? 0 : 1;
          c.dir = 0;
          c.wait = 10;
        }
      } else if (c.call >= 0) {
        // called: it comes twice as fast, and holds its doors for the cat
        if (go(c, c.call, dt * SPEED * 2)) {
          c.wait = 14;
          c.to = 1 - c.call;
          c.call = -1;
        }
      } else if (c.wait > 0) c.wait -= dt;
      else if (go(c, c.to, dt * SPEED * 0.8)) {
        c.wait = 8 + i * 1.5;
        c.to = 1 - c.to;
      }
      if (g.visible) c.box.position.copy(at(c, c.s, p));
    }
  });
  for (const [i, c] of cabs.entries()) {
    const { sx, sz } = c;
    const base = at(c, 0, new THREE.Vector3());
    const top = at(c, 1, new THREE.Vector3());
    const upper = (out: THREE.Vector3): THREE.Vector3 => out.set(top.x + sx * 2.6, yB, top.z + sz * 2.6);
    const lower = (out: THREE.Vector3): THREE.Vector3 => out.set(base.x - sx * 2, c.yA, base.z - sz * 2);
    const facing = Math.atan2(sx, sz);
    looksUsable('escalator', base.x, base.z, { to: [top.x + sx * 2.6, top.z + sz * 2.6], y: c.yA, toY: yB }); // ridden with [G]
    const sfx = i ? `-${i + 1}` : '';
    const ride = (up: boolean): void => {
      const end = up ? 1 : 0;
      b.rideables.push({
        id: `luxor-inclinator-${up ? 'up' : 'down'}${sfx}`,
        kind: 'elevator',
        label: `Luxor Inclinator (${c.name} corner)`,
        boardRadius: 3,
        boardPoint: (out) => (up ? out.set(base.x - sx * 0.6, c.yA, base.z - sz * 0.6) : upper(out)),
        seat: (out) => {
          at(c, c.s, out);
          out.y += 0.14;
          return out;
        },
        yaw: () => facing + Math.PI,
        exitPoint: (out) => (c.s > 0.5 ? upper(out) : lower(out)),
        canBoard: () => {
          if (c.dir === 0 && Math.abs(c.s - (1 - end)) <= 0.03) return { ok: true };
          c.call = 1 - end;
          return { ok: false, reason: `The inclinator is on its way ${up ? 'down' : 'up'} to you. Press [G] again when it arrives.` };
        },
        canExit: () => (c.dir ? { ok: false, reason: 'The doors stay shut until it stops.' } : { ok: true }),
        onBoard: () => {
          c.s = 1 - end;
          c.dir = up ? 1 : -1;
          c.call = -1;
        },
        onExit: () => {
          c.dir = 0;
          c.to = c.s > 0.5 ? 0 : 1;
          c.wait = 6;
        },
        wantsExit: () => c.dir === 0,
        boardPrompt: up ? 'Press [G] to ride the inclinator up the pyramid’s corner (39° and climbing)' : 'Press [G] to take the inclinator back down',
        ridingPrompt: up ? 'Up the corner of the pyramid: the whole atrium opens up below' : 'Down the corner of the pyramid',
        view: () => ({ yaw: facing + Math.PI, pitch: 0.5, dist: 5 }),
      });
    };
    ride(true);
    ride(false);
  }
}
