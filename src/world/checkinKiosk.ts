import * as THREE from 'three';
import { homeOf } from '../gameplay/homes.ts';
import type { HotelRoom } from '../gameplay/hotelRooms.ts';
import type { WorldBuilder } from './builder';
import { glowMat, Kit, vcMat } from './interiorKit';
import { canvasTex, fitText, mapGlow } from './themedKit';

/** The machine that checks people in by itself, by the door of a hotel whose front desk the map does not have: a slim post with a lit screen on both sides of it. */
export function buildCheckin(r: HotelRoom): (b: WorldBuilder) => void {
  return (b) => {
    const k = new Kit(), dark = vcMat(0.35, 0.2), home = homeOf(r.id);
    k.box(dark, 0x23262b, 0, 0.03, 0, 0.62, 0.06, 0.46);
    k.box(dark, 0x2e3238, 0, 0.62, -0.02, 0.44, 1.14, 0.24);
    k.box(vcMat(0.3, 0.7), r.look.metal, 0, 1.12, 0.03, 0.56, 0.05, 0.36);
    k.box(dark, 0x16181c, 0, 1.52, 0, 0.6, 0.78, 0.09, 0, -0.12);
    k.box(glowMat(), 0xffffff, 0, 0.92, 0.105, 0.16, 0.012, 0.01);
    const face = mapGlow(canvasTex(384, 512, (g, w, h) => {
      const c = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;
      g.fillStyle = c(r.look.accent);
      g.fillRect(0, 0, w, h);
      g.fillStyle = c(r.look.runner);
      g.fillRect(0, 0, w, 92);
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      fitText(g, r.hotel.toUpperCase(), w / 2, 48, 40, w - 40);
      fitText(g, home ? 'HOMES FOR SALE' : 'CHECK IN HERE', w / 2, 170, 46, w - 60);
      g.font = '600 24px Arial, sans-serif';
      g.fillText(home ? 'Four rooms. Four legs welcome.' : 'No line. No desk. No dogs.', w / 2, 222);
      g.fillRect(62, 280, w - 124, 78);
      g.strokeStyle = '#ffffff';
      g.lineWidth = 4;
      g.strokeRect(62, 380, w - 124, 78);
      fitText(g, home ? 'My home' : 'My room', w / 2, 420, 34, 200);
      g.fillStyle = c(r.look.accent);
      fitText(g, home ? 'Buy one' : 'Rent a room', w / 2, 320, 34, 220);
    }));
    k.quad(face, 0xffffff, 0, 1.525, 0.052, 0.54, 0.72, 0, undefined, -0.12);
    k.flush(b.root);
    b.collider(-0.32, 0.32, -0.24, 0.24, 0, 1.9, true);
    b.shopSpots.push({ kind: 'store', catalog: `kiosk-${r.id}`, position: new THREE.Vector3(0, 0, 0.85), radius: 1.3, label: home ? `${r.hotel} residences` : `${r.hotel} check-in`, hint: home ? 'a home up there, for sale' : 'a room for the night' });
  };
}
