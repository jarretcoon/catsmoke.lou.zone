import type { WorldBuilder } from './builder';
import { statue } from './flamingoBirds';
import { glowMat, vcMat, type Kit } from './interiorKit';
import { Fitout, carpet } from './newFloorKit';
import { bench, neonSign } from './props';
import { gateOf, pottedPalm } from './walkinKit';

/*
 * The two ways into the Flamingo's garden: the hall from the casino's north door, past the gift shop and a snack counter, and the short passage from the LINQ
 * Promenade. The halls themselves (floor, walls, ceiling) are insideNorthKit's; this is what stands in them.
 */

export const gardenCarpet = () =>
  carpet('flamingo-garden', '#e9a9b9', (c, S, wrap) => {
    // big pale feathers, a darker line between
    c.lineWidth = 3;
    for (let i = 0; i < 9; i++) {
      const [x, y, a] = [((i * 0.382) % 1) * S, ((i * 0.618) % 1) * S, i * 1.9];
      wrap(x, y, 90, (px, py) => {
        c.save();
        c.translate(px, py);
        c.rotate(a);
        c.fillStyle = i % 2 ? 'rgba(255,232,238,0.6)' : 'rgba(214,84,132,0.45)';
        c.beginPath();
        c.moveTo(-78, 0);
        c.quadraticCurveTo(0, -34, 78, 0);
        c.quadraticCurveTo(0, 34, -78, 0);
        c.fill();
        c.strokeStyle = 'rgba(168,44,96,0.5)';
        c.beginPath();
        c.moveTo(-78, 0);
        c.lineTo(78, 0);
        c.stroke();
        c.restore();
      });
    }
  });

/** Pictures of the garden's birds in frames along a wall (facing +z when `out` is 1). */
function frames(k: Kit, xs: readonly number[], z: number, out: 1 | -1, from = 0): void {
  const colors = [0x9ed0c0, 0xf6c0a8, 0xbfe0ec, 0xf4d58e];
  xs.forEach((x, n) => {
    const i = n + from;
    k.box(vcMat(0.4, 0.5), 0xc9a25a, x, 2.15, z, 1.5, 1.9, 0.06);
    k.box(vcMat(0.8), colors[i % 4], x, 2.15, z + out * 0.035, 1.3, 1.7, 0.02);
    statue(k, x - 0.1, 1.42, z + out * 0.05, (Math.PI / 2) * (i % 2 ? 1 : -1), 1.05, i % 3 === 1 ? 0.8 : 0, 0xe85a92);
  });
}

/** The hall from the casino (old map numbers of the Flamingo's row: the leg from its door, then the long one east to the garden's wall). */
export function casinoWay(b: WorldBuilder): void {
  const [z0, z1] = [-118, -111.8];
  const f = new Fitout(b, 'Flamingo', [1024, 256]);
  f.shop(68, z0 + 0.62, 0, 9, 3.6, 0xd8437c, { text: 'FLAMINGO GIFTS', fg: '#ffffff', bg: '#c22a6a', family: 'Georgia, serif' }, 'flamingo-gifts', 'Flamingo Gift Shop', 'plush birds, pool floats, a boa', 0xffe6ee);
  f.food(90, z0 + 0.45, 0, 7, 3.6, 0xb8325f, { text: 'GARDEN SNACKS', fg: '#fff4f8', bg: '#8c1c48' }, 'flamingo-snacks', 'Garden Snacks', 'pink lemonade, a pretzel, soft serve', 0xffb0cc, [0xf48fb1, 0xf6e3c0], { shirt: 0xf6b8cc, vest: 0x8c1c48 });
  f.draw((k) => frames(k, [77.5, 80.4, 99.5, 102.6, 112], z0 + 0.45, 1));
  f.draw((k) => frames(k, [60, 73.4, 84, 95, 108], z1 - 0.45, -1));
  for (const [x, z] of [[56, z1 - 1], [103.9, z0 + 1], [118.6, z0 + 1.1], [118.6, z1 - 1.1], [47, -103]] as const) {
    f.draw((k) => pottedPalm(k, x, z, 2.6));
    b.collider(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 0, 1.6, true);
  }
  f.draw((k) => k.box(glowMat(), 0xff8ab8, 84, 5.02, z1 - 0.46, 66, 0.06, 0.05));
  for (const x of [66.6, 88, 102]) {
    const s = bench();
    s.position.set(x, 0, z1 - 0.9);
    s.rotation.y = Math.PI;
    b.add(s);
  }
  // where the first leg meets the long one: which way the birds are
  const sign = neonSign('WILDLIFE HABITAT', '#7a1a44', '#ffd0e2', 5.4, 1.1, 'FLAMINGOS  •  THIS WAY  →', 0.12);
  sign.position.set(50, 3.3, z0 + 0.5);
  b.add(sign);
  b.crowd.tourists.push({ pts: [[60, -114.2], [116, -114.4], [116, -115.6], [60, -115.4]], prop: 'bag' }, { pts: [[71, -114.8], [92, -115]], prop: 'none' });
  f.finish('flamingo-garden-way', gateOf(45.9, 121, z0, -94.6, 5.4, [{ side: 'south', at: 50, width: 7 }, { side: 'east', at: -114.9, width: 6 }]));
}

/** What stands at the garden's other door, on the LINQ Promenade: two pink birds as tall as a car is long. World numbers. */
export function promenadeGate(b: WorldBuilder): void {
  const f = new Fitout(b, 'Flamingo', [64, 64]);
  for (const [x, yaw] of [[102.2, 0.5], [109.6, -0.5]] as const) {
    f.draw((k) => {
      k.box(vcMat(0.6), 0xe9ddca, x, 0.2, -275.6, 1.3, 0.4, 1.1);
      statue(k, x, 0.4, -275.6, Math.PI + yaw, 2.3, 0);
    });
    b.collider(x - 0.65, x + 0.65, -276.15, -275.05, 0, 0.42);
    b.collider(x - 0.3, x + 0.3, -275.9, -275.3, 0, 3, true);
  }
  // inside: pictures all the way down, on both walls in turn
  f.draw((k) => {
    for (let i = 0; i < 11; i++) k.at(105.8 + (i % 2 ? 1.66 : -1.66), 0, -270 + i * 3.9, i % 2 ? -Math.PI / 2 : Math.PI / 2, () => frames(k, [(i * 7) % 4 ? 0 : 0.2], 0, 1, i));
  });
  // and a rail of painted reeds along both walls
  f.draw((k) => {
    for (let z = -272.6; z < -229; z += 0.55) {
      const h = 0.7 + ((Math.round(z * 20) * 37) % 11) * 0.09;
      for (const s of [-1, 1]) k.box(vcMat(0.8), [0x5f8f4a, 0x7aa85c, 0x4c7a40][Math.abs(Math.round(z * 2)) % 3], 105.8 + s * 1.67, h / 2 + 0.1, z, 0.03, h, 0.1, 0, (h - 1) * 0.12);
    }
  });
  f.finish('flamingo-promenade-way', gateOf(103.7, 107.9, -276.5, -228.1, 4.6, [{ side: 'north', at: 105.8, width: 9 }, { side: 'south', at: 105.8, width: 5 }]));
}
