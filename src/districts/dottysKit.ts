// A Dotty's from outside, for both of them on the map (heroDottysWest, heroDottysEast): a plain stucco house with one front to the east, a covered walk on
// brick piers along it, black-framed windows with plants behind them, the raised wall with the red script, and the same script on a sign by the road.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Tavern } from '../realMap/dottysFacts.ts';
import { brick, pane, quilt, script } from './dottysArt.ts';
import { Faces, desertBeds, dress, forecourt, outward, tint } from './hallKit.ts';
import type { P } from './hallKit.ts';
import { local, solidRing } from './heroChapelKit.ts';
import type { Glow } from './heroParisKit.ts';
import { Pile } from './heroNynyKit.ts';
import { boards, box, doorOf, hang, inset, leaves, look, stucco, wall } from './roadsideKit.ts';
import { standers } from './standers.ts';

export interface Plan {
  readonly key: string;
  readonly name: string;
  readonly origin: { readonly x: number; readonly z: number };
  readonly tavern: Tavern;
  /** The mapped outline and the height of its walls. */
  readonly house: readonly P[];
  /** What is built of it, where a street's paving reaches into the mapped house. */
  readonly body?: readonly P[];
  readonly top: number;
  /** The east front, from its south end to its north end (as somebody who stands before it reads it). */
  readonly front: readonly P[];
  /** The covered walk: how far out, from z to z; the piers' middles. */
  readonly walk: { readonly out: number; readonly z0: number; readonly z1: number; readonly under: number; readonly top: number };
  readonly piers: readonly P[];
  /** The raised wall with the script: from z to z, its top. */
  readonly crown: { readonly z0: number; readonly z1: number; readonly top: number };
  /** The sign by the road: x, z, the way it is read (ux, uz) and the other side. */
  readonly sign: { readonly x: number; readonly z: number; readonly read: P; readonly top: number };
  readonly beds: readonly (readonly [number, number, number, number])[];
  readonly people: readonly (readonly [number, number, number])[];
  readonly colors: { readonly wall: [string, string, string]; readonly edge: number; readonly band: number; readonly post: 'white' | 'red' };
  /** Words in neon behind the glass, a window each. */
  readonly neon: readonly string[];
}

export const tavernPieces = (p: Plan): ((b: DistrictBuilder, glow: Glow) => Generator<string>)[] => {
  const O = p.origin;
  const X = (x: number) => x - O.x;
  const Z = (z: number) => z - O.z;
  const d = p.tavern.door;
  const face = d.x;
  const body = p.body ?? p.house;
  const WARM = new THREE.Color(0xffd9a0);

  function* house(b: DistrictBuilder): Generator<string> {
    const [plain, edge, trim, panes, bricks] = Array.from({ length: 5 }, () => new Faces(O));
    const sheet = boards(b);
    const [fz0, fz1] = [p.front[0][1], p.front[p.front.length - 1][1]].sort((a, c) => a - c);
    dress(body, 0, p.top, 8, (x, z, nx) => (nx > 0.9 && x > face - 1.2 && z > fz0 - 0.5 && z < fz1 + 0.5 ? null : plain), 8);
    // the front, from south to north: a wall with windows let into it, the door between two of them
    const LOW = 0.35;
    const HIGH = 2.95;
    for (let i = 0; i + 1 < p.front.length; i++) {
      const [a, c] = [p.front[i], p.front[i + 1]];
      const own = d.z < a[1] && d.z > c[1] && Math.abs(a[0] - c[0]) < 1.2 && Math.abs(a[1] - c[1]) > 4;
      wall(plain, a, c, 0, p.top, 8, 8, own ? [{ ...d, h: HIGH }] : []);
    }
    const windows: [number, number][] = [];
    for (let z = d.z - d.half - 0.5; z - 2.6 > fz0 + 0.6; z -= 3.3) windows.push([z - 2.6, z]);
    for (let z = d.z + d.half + 0.5; z + 2.6 < fz1 - 0.6; z += 3.3) windows.push([z, z + 2.6]);
    const at = (z: number): number => {
      const i = p.front.findIndex((q, k) => k + 1 < p.front.length && z <= q[1] && z >= p.front[k + 1][1] && q[1] - p.front[k + 1][1] > 0.5);
      const [a, c] = [p.front[Math.max(0, i)], p.front[Math.max(0, i) + 1]];
      return a[0] + ((c[0] - a[0]) * (z - a[1])) / (c[1] - a[1]);
    };
    windows.forEach(([z0, z1], i) => {
      const mid = (z0 + z1) / 2;
      hang(sheet, O, sheet.cell(170, 170, pane(2.6, p.neon[i] ?? '', 7 + i * 5)), [at(mid) + 0.05, (LOW + HIGH) / 2, mid], 0, -1, z1 - z0, HIGH - LOW);
    });
    yield 'front';
    doorOf(d, panes, trim);
    hang(sheet, O, sheet.cell(160, 34, (g, w, h, dark) => {
      g.fillStyle = '#18181a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = dark ? '#ff5a4a' : '#e8e2d4';
      g.font = 'bold 20px Arial, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('COME ON IN', w / 2, h / 2, w * 0.86);
    }), [face + 0.02, (d.h + 0.12 + HIGH) / 2, d.z], 0, -1, d.half * 2 + 0.2, HIGH - d.h - 0.1);
    // the edge of the roof, and the raised wall over the door
    const rim = inset(outward(body), -0.12);
    edge.band(rim, p.top - 0.4, p.top + 0.05, 4, 4, { closed: true });
    edge.deck(rim, p.top + 0.05, 4);
    edge.deck(rim, p.top - 0.4, 4, true);
    const c = p.crown;
    box(plain, face - 0.5, face + 0.16, c.z0, c.z1, p.top - 0.5, c.top, 8);
    box(edge, face - 0.6, face + 0.26, c.z0 - 0.12, c.z1 + 0.12, c.top, c.top + 0.28);
    const cz = (c.z0 + c.z1) / 2 + 0.7;
    const w = Math.min(9, (c.z1 - c.z0) * 0.8);
    hang(sheet, O, sheet.cell(620, 190, script), [face + 0.2, p.walk.top + (c.top - p.walk.top) * 0.5, cz], 0, -1, w, (w * 190) / 620);
    hang(sheet, O, sheet.cell(120, 120, quilt), [face + 0.2, p.walk.top + (c.top - p.walk.top) * 0.52, c.z0 + 0.95], 0, -1, 1.2, 1.2);
    yield 'crown';
    plain.mesh(b, stucco(b, `${p.key} stucco`, p.colors.wall[0], p.colors.wall[1], p.colors.wall[2], 'rgba(255,214,150,0.3)'));
    tint(b, edge, p.colors.edge);
    tint(b, trim, 0x18181a);
    tint(b, bricks, 0xe8e2d6);
    panes.mesh(b, leaves(b, `${p.key} doors`, '#18181a', '#ffd88a'), false);
    solidRing(b, local(body, O), 0, p.top);
    const [[x0, x1], [z0, z1]] = [body.map((q) => q[0]), body.map((q) => q[1])].map((q) => [Math.min(...q), Math.max(...q)]);
    b.building(X((x0 + x1) / 2), Z((z0 + z1) / 2), x1 - x0, z1 - z0, p.colors.wall[0], p.name);
    yield 'solid house';
  }

  function* walk(b: DistrictBuilder, glow: Glow): Generator<string> {
    const [roof, band, under, piers, lampsF, paved, board] = Array.from({ length: 7 }, () => new Faces(O));
    const sheet = boards(b);
    const k = p.walk;
    const ring: P[] = [[face - 0.1, k.z0], [face + k.out, k.z0], [face + k.out, k.z1], [face - 0.1, k.z1]];
    roof.deck(ring, k.top, 4);
    under.deck(ring, k.under, 4, true);
    band.band(outward(ring), k.under, k.top - 0.24, 4, 4, { closed: true });
    roof.band(inset(outward(ring), -0.08), k.top - 0.24, k.top + 0.06, 4, 4, { closed: true });
    b.collider(X(face), X(face + k.out), Z(k.z0), Z(k.z1), k.under, k.top);
    for (const [x, z] of p.piers) {
      box(piers, x - 0.28, x + 0.28, z - 0.28, z + 0.28, 0, k.under, 2);
      b.collider(X(x) - 0.29, X(x) + 0.29, Z(z) - 0.29, Z(z) + 0.29, 0, k.under, true);
    }
    for (let z = k.z0 + 1.4; z < k.z1; z += 2.8) {
      lampsF.deck([[face + k.out / 2 - 0.16, z - 0.16], [face + k.out / 2 + 0.16, z - 0.16], [face + k.out / 2 + 0.16, z + 0.16], [face + k.out / 2 - 0.16, z + 0.16]], k.under - 0.02, 4, true);
      glow.point(X(face + k.out / 2), k.under - 0.3, Z(z), WARM);
    }
    paved.deck([[face - 0.05, k.z0 - 0.2], [face + k.out + 0.5, k.z0 - 0.2], [face + k.out + 0.5, k.z1 + 0.2], [face - 0.05, k.z1 + 0.2]], 0.03, 4);
    yield 'walk';
    // the sign by the road: two brick feet and a lit box with the script on both sides
    const s = p.sign;
    const [ux, uz] = s.read;
    const [half, thick] = [1.7, 0.22];
    for (const t of [-1.1, 1.1]) {
      box(piers, s.x + ux * t - 0.22, s.x + ux * t + 0.22, s.z + uz * t - 0.22, s.z + uz * t + 0.22, 0, s.top - 1.9, 2);
      b.collider(X(s.x + ux * t) - 0.23, X(s.x + ux * t) + 0.23, Z(s.z + uz * t) - 0.23, Z(s.z + uz * t) + 0.23, 0, s.top - 1.9, true);
    }
    board.bar(s.x, s.z, ux, uz, half, thick, s.top - 1.9, s.top, 4);
    const cell = sheet.cell(360, 190, (g, w, h, dark) => {
      g.fillStyle = dark ? '#c8b88c' : '#f4ecd8';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#c8281e';
      g.lineWidth = 9;
      g.strokeRect(5, 5, w - 10, h - 10);
      script2(g, w, h, dark);
    });
    for (const t of [1, -1]) hang(sheet, O, cell, [s.x - uz * t * (thick + 0.03), s.top - 0.95, s.z + ux * t * (thick + 0.03)], ux * t, uz * t, half * 2 - 0.08, 1.82);
    tint(b, roof, p.colors.edge);
    tint(b, band, p.colors.band);
    tint(b, under, 'soffit');
    tint(b, lampsF, 'lamp');
    tint(b, board, p.colors.edge);
    piers.mesh(b, look(b, `${p.key} brick`, 128, 256, p.colors.post === 'white' ? brick(['#f0ece2', '#e6e0d4', '#f6f2ea', '#dcd4c6'], '#b8b0a2') : brick(['#a8523a', '#944632', '#b86248', '#863c2a'], '#c8b8a4')));
    paved.mesh(b, forecourt(b, '#cdc8bc', '#a49e92'));
    yield 'sign';
    desertBeds(b, O, p.beds);
    yield 'beds';
    const poses = ['phone', 'talk', 'free'] as const;
    standers(b, `${p.key}-people`, p.people.map(([x, z, yaw], i) => ({ x: X(x), y: 0, z: Z(z), yaw, pose: poses[i % 3] })));
    // an ash bin by the door, as everywhere
    const bin = new Pile();
    bin.add(new THREE.CylinderGeometry(0.2, 0.18, 0.8, 10), X(face + 0.4), 0.4, Z(d.z + d.half + 0.5));
    tint(b, bin, 0x2a2a2c);
    b.collider(X(face + 0.4) - 0.2, X(face + 0.4) + 0.2, Z(d.z + d.half + 0.5) - 0.2, Z(d.z + d.half + 0.5) + 0.2, 0, 0.8, true);
    yield 'people';
    yield* boards(b).build(0.1, 0.95, { roughness: 0.5, alphaTest: 0.4 });
  }
  return [house, walk];
};

const script2 = (g: CanvasRenderingContext2D, w: number, h: number, dark: boolean): void => {
  g.fillStyle = dark ? '#d8281c' : '#c8281e';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `italic bold ${Math.round(h * 0.46)}px 'Segoe Script', 'Brush Script MT', cursive`;
  g.fillText('Dotty’s', w / 2, h * 0.4, w * 0.84);
  g.font = `bold ${Math.round(h * 0.13)}px Arial, sans-serif`;
  g.fillText('GAMING & SPIRITS  •  24 HOURS', w / 2, h * 0.8, w * 0.84);
};
