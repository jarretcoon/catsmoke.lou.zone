import type { WorldBuilder } from './builder';
import { GUEST_SHIRTS, type Kit, type PeopleLists } from './interiorKit';
import { prng } from './themedKit';
import { SignSheet, storefront } from './walkinKit';
import './fashionEastCatalogs';

/*
 * Nine more shops on the Fashion Show mall's east wall (north-a16), the wall the atrium doors are in: three on the stretch north of the
 * doors and six on the long stretch south of them (the directory board stands at its north end). The shops are on the official directory
 * (fslv.com): Abercrombie & Fitch, Aerie, Ann Taylor, Anthropologie, Artem Galerie, Bellami, Chico's, Crocs and Dr. Martens. Each door answers F
 * with the shop's own menu (fashionEastCatalogs.ts); the fronts are the same storefront the south wall's tenants use, turned to face west.
 * The directory puts several of them on Level 2; the game's mall is one floor, so they stand here. The fronts are drawn by the mall's own lazy interior build
 * (eastWall returns the function that does it), so they add no draw-call groups of their own beyond one sign sheet.
 */

const IX1 = -51.2; // the mall's east inner face
const IZ0 = -474.1;
const IZ1 = -421.2;
const NORTH_END = -459.5; // the atrium door opens at z −459…−451
const SOUTH_START = -447.4; // just past the directory board (z −449.8…−447.8)
const FACE = -Math.PI / 2; // local +z (into the mall) points west

interface Tenant {
  name: string;
  sub?: string;
  fg: string;
  bg: string;
  frame: number;
  glass?: number;
  font: string;
  catalog: string;
  label: string;
  hint: string;
}

const SERIF = 'Georgia, serif';
const SANS = 'Arial, sans-serif';
/** North to south: the three north of the doors, then the six south of them. */
const TENANTS: Tenant[] = [
  { name: 'ABERCROMBIE & FITCH', fg: '#e8e4dc', bg: '#161412', frame: 0x24201c, font: SERIF, catalog: 'fm3-abercrombie', label: 'Abercrombie & Fitch', hint: 'a hoodie, Fierce cologne, a trucker cap' },
  { name: 'AERIE', fg: '#ffffff', bg: '#6aa8d8', frame: 0x4a7aa8, glass: 0xf4f8ff, font: SANS, catalog: 'fm3-aerie', label: 'Aerie', hint: 'soft leggings, a cloud sweatshirt, socks' },
  { name: 'ANN TAYLOR', fg: '#f4f0e8', bg: '#14161a', frame: 0x24262a, font: SERIF, catalog: 'fm3-anntaylor', label: 'Ann Taylor', hint: 'a blazer, work pants, a silk scarf' },
  { name: 'ANTHROPOLOGIE', fg: '#f4ecd8', bg: '#344a3a', frame: 0x2a382e, glass: 0xfff4e0, font: SERIF, catalog: 'fm3-anthropologie', label: 'Anthropologie', hint: 'a candle, a painted mug, a ceramic knob' },
  { name: 'ARTEM GALERIE', sub: 'FINE ART • BRONZES • MARBLE', fg: '#e8d090', bg: '#14100a', frame: 0x2a2014, glass: 0xffe8c0, font: SERIF, catalog: 'fm3-artem', label: 'Artem Galerie', hint: 'a print, carved marble, a bronze figurine' },
  { name: 'BELLAMI', sub: 'HAIR EXTENSIONS • BEAUTY BAR', fg: '#f8d8e4', bg: '#2a1a24', frame: 0x3a2430, font: SANS, catalog: 'fm3-bellami', label: 'Bellami Hair', hint: 'a clip-in set, an install, a cut' },
  { name: 'CHICO’S', fg: '#ffffff', bg: '#6a1a4a', frame: 0x4a1034, font: SERIF, catalog: 'fm3-chicos', label: 'Chico’s', hint: 'a jacket, a print blouse, a statement necklace' },
  { name: 'CROCS', fg: '#ffffff', bg: '#3aa84a', frame: 0x2a8a3a, glass: 0xf4fff4, font: SANS, catalog: 'fm3-crocs', label: 'Crocs', hint: 'a classic clog, Jibbitz charms' },
  { name: 'DR. MARTENS', fg: '#111111', bg: '#f2c618', frame: 0x1a1a1a, font: SANS, catalog: 'fm3-drmartens', label: 'Dr. Martens', hint: '1460 boots, Jadon platforms, laces' },
];

/** The z of each tenant's centre and its width: three on the north stretch, six on the south one. */
function slots(): Array<{ z: number; w: number }> {
  const out: Array<{ z: number; w: number }> = [];
  const nPitch = (NORTH_END - IZ0 - 0.4) / 3;
  for (let i = 0; i < 3; i++) out.push({ z: IZ0 + 0.2 + nPitch * (i + 0.5), w: nPitch - 0.1 });
  const sPitch = (IZ1 - 0.2 - SOUTH_START) / 6;
  for (let i = 0; i < 6; i++) out.push({ z: SOUTH_START + sPitch * (i + 0.5), w: sPitch - 0.12 });
  return out;
}

/** Returns the dressing: call it inside the mall's own lazy interior build, with that build's kit and people lists. */
export function eastWall(b: WorldBuilder): (k: Kit, ppl: PeopleLists) => void {
  const at = slots();
  const sheet = new SignSheet([1024, 704]);
  const signs = TENANTS.map((t, i) => {
    const w = at[i].w;
    const px = Math.round(Math.min(w - 0.8, 5.2) * 130); // the sign quad is (w − 0.8) × 0.8 m
    return sheet.text(px, 104, t.name, t.fg, t.bg, t.font, t.sub);
  });
  return (k, ppl) => {
    const rnd = prng(616);
    TENANTS.forEach((t, i) => {
      storefront(k, sheet, signs[i], IX1, at[i].z, FACE, at[i].w, 6.4, t.frame, t.glass, undefined, { b, catalog: t.catalog, label: t.label, hint: t.hint });
    });
    // a few shoppers in front of the shops
    for (let i = 0; i < 12; i++) {
      const j = Math.floor(rnd() * at.length);
      ppl.standing.push({ x: IX1 - 2.6 - rnd() * 1.6, z: at[j].z + (rnd() - 0.5) * 2.4, rot: -FACE + (rnd() - 0.5) * 1.2, shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] });
    }
  };
}
