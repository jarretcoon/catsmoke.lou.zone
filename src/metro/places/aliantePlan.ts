// Aliante in numbers, world metres. The outlines are the map's (way/747408645 the casino and the hotel in one, way/747408646 the garage, way/747407316 the cinema, way/978016421 the pool);
// how the roofs divide the house, the slabs of the hotel, the drives, the beds and the two road signs are taken from the aerial.
// Heights: the hotel is 127 feet high with nine floors (SkyscraperPage's entry), that is 38.7 metres to the top of its roof. Everything else is measured in photographs against that roof,
// the doors and the lamps; the cinema and the garage by their shadows in the aerial. The garage holds 3,300 cars: five levels at its size.
import { DOOR } from '../../realMap/alianteFacts.ts';
import type { P2 } from '../../districts/heroFaces.ts';

export const ALIANTE = {
  id: 'valley-aliante',
  /** (without the word casino: where a zone has it in its name the game takes the car park for a room, builder.ts INDOOR_ZONE) */
  zone: 'Aliante',
  origin: { x: -650, z: -19735 },
  site: { x0: -890, x1: -396, z0: -19914, z1: -19546 },
  /** The whole of it as the map has it, canopies and all. */
  house: [
    [-521.41, -19734.98], [-556.82, -19735.06], [-556.89, -19701.49], [-564.14, -19697.95], [-563.14, -19696.2], [-568.45, -19693.22], [-567.54, -19691.6], [-593.81, -19676.9], [-590.1, -19670.33],
    [-635.34, -19645.02], [-630.78, -19636.94], [-693.98, -19601.58], [-712.93, -19635.26], [-724.43, -19629.06], [-728.31, -19635.02], [-741.04, -19628.84], [-739.94, -19650.17], [-725.58, -19657.63],
    [-744.66, -19691.39], [-749.5, -19692.6], [-762.82, -19685.44], [-769.49, -19697.77], [-765.65, -19699.83], [-776.65, -19703.95], [-787.32, -19723.42], [-772.85, -19731.28], [-777.15, -19739.14],
    [-775.79, -19745.4], [-787.09, -19747.85], [-782.84, -19767.2], [-765.4, -19763.4], [-761, -19783.47], [-749.19, -19790.09], [-735.77, -19786.88], [-738.67, -19792.19], [-725.15, -19799.53],
    [-722.6, -19794.88], [-676.36, -19820], [-678.06, -19824.12], [-528.27, -19823.82], [-528.58, -19792.2], [-509.91, -19792.3], [-509.83, -19778.32], [-527.79, -19778.22], [-527.7, -19759.76],
    [-520.82, -19759.79], [-521.36, -19758.91],
  ] as readonly P2[],
  /** The casino under its high roof; the wall behind the canopy is the one with the doors. (A notch of one metre beside them is left out.) */
  main: [
    [-787.32, -19723.42], [-772.85, -19731.28], [-637, -19804.6], [-528.4, -19804.6], [-528.58, -19792.2], [-527.79, -19778.22], [-527.7, -19759.76], [-521.36, -19758.91], [-521.41, -19734.98],
    [-556.82, -19735.06], [-556.89, -19701.49], [-564.14, -19697.95], [-563.14, -19696.2], [-568.45, -19693.22], [-567.54, -19691.6], [-593.81, -19676.9], [-590.1, -19670.33], [-635.34, -19645.02],
    [-630.78, -19636.94], [-669.2, -19615.5], [-706.2, -19679], [-726.07, -19667.9], [-730, -19665.67], [-744.66, -19691.39], [-755.8, -19689.2], [-762.46, -19701.6],
    [-765.65, -19699.83], [-776.65, -19703.95],
  ] as readonly P2[],
  /** The lower strip along its northwest side; the rooms between the drive and the hotel's foot. */
  low: [
    [-772.85, -19731.28], [-777.15, -19739.14], [-775.79, -19745.4], [-765.4, -19763.4], [-761, -19783.47], [-749.19, -19790.09], [-735.77, -19786.88], [-722.6, -19794.88], [-676.36, -19820],
    [-678.06, -19824.12], [-528.27, -19823.82], [-528.4, -19804.6], [-637, -19804.6],
  ] as readonly P2[],
  garage: [[-678.06, -19824.12], [-677.9, -19897.02], [-674.58, -19901.48], [-674.49, -19910.98], [-490.54, -19909.24], [-485.06, -19903.45], [-484.83, -19887.65], [-485.09, -19881.93], [-459.1, -19881.88], [-459.21, -19823.68]] as readonly P2[],
  cinema: [
    [-401.19, -19758.7], [-401.24, -19735.05], [-413.36, -19735.06], [-413.38, -19722.8], [-431.42, -19722.84], [-431.44, -19714.07], [-443.04, -19714.09], [-443.05, -19709.01], [-473.8, -19709.08],
    [-473.81, -19701.32], [-556.89, -19701.49], [-556.82, -19735.06], [-521.41, -19734.98], [-521.36, -19758.91],
  ] as readonly P2[],
  walls: { main: 9.6, low: 7, lobby: 6.4, podium: 5, cinema: 10.4, pitch: 3.05, decks: 4, panel: 12.2, block: 15.6 },
  /** The hotel: two slabs side by side, both askew. Their numbers run from the house's corner at `at`: `a` south by southeast along the slabs, `e` across them to the east. `glass` and `rows`:
   *  where the eight floors of rooms start and how high each one is. */
  tower: {
    at: { x: -693.98, z: -19601.58 }, out: [-0.872, 0.49],
    north: { a0: -73.5, a1: -40.3, e0: 4.5, e1: 27.3 }, south: { a0: -39.5, a1: 11.4, e0: 6.2, e1: 28.4 },
    glass: 9.8, pitch: 2.95, rows: 8, edge: 34.5, crown: 37.1, eave: 37, top: 38.7,
  },
  /** The steel canopy before the doors, looking out like them: half its width, how deep it is, its underside and its top. */
  canopy: { x: -766.15, z: -19691.6, half: 7, deep: 8, under: 4.2, top: 5.5, yaw: Math.atan2(DOOR.out[0], DOOR.out[1]) },
  /** The roof over the drive before the hotel, in the tower's numbers (a, and metres out to the west). */
  porch: { ring: [[-38.9, 0], [-38.9, 13.1], [-46, 13.55], [-46.8, 27.7], [-64.9, 16.3], [-64.9, 0]] as readonly P2[], under: 4.7, top: 5.9 },
  /** Roofs over the two side entrances: one to the northwest, one to the east. */
  sheds: [[[-775.79, -19745.4], [-787.09, -19747.85], [-782.84, -19767.2], [-765.4, -19763.4]], [[-528.58, -19792.2], [-509.91, -19792.3], [-509.83, -19778.32], [-527.79, -19778.22]]] as readonly (readonly P2[])[],
  /** Private drives: round the front from the avenue in the north to the south car park, the loop under the hotel's roof, the avenue's two sides, the way to the garage. */
  drives: [
    { wide: 8, line: [[-757, -19813], [-768, -19799.5], [-781, -19785], [-790.8, -19768], [-795.4, -19748], [-796.2, -19728], [-794.6, -19710], [-790, -19694], [-783.4, -19681], [-775, -19671], [-766, -19661], [-757, -19649.6], [-749.8, -19639.6], [-746.2, -19629], [-748, -19617.4], [-756, -19606], [-766, -19597]] },
    { wide: 6, line: [[-751, -19646.6], [-744.4, -19648], [-736.6, -19646.2], [-731.9, -19639.4], [-731.2, -19630], [-735.6, -19622.6], [-744.6, -19619.6]] },
    { wide: 8, line: [[-798, -19875], [-783.5, -19850], [-765.6, -19819], [-763.6, -19807]] },
    { wide: 8, line: [[-787.6, -19877], [-772.2, -19850], [-756.4, -19822.6], [-755.4, -19812]] },
    { wide: 7.4, line: [[-757, -19812], [-741, -19812.6], [-726, -19820.6], [-712, -19829.6]] },
  ] as readonly { readonly wide: number; readonly line: readonly P2[] }[],
  /** The ramp up the garage's northwest corner, its foot first. */
  ramp: [[-708.6, -19831.4], [-704.6, -19843], [-701.4, -19856], [-698.2, -19870], [-693.4, -19882], [-686.4, -19891], [-678.2, -19896.2]] as readonly P2[],
  /** The brick court before the canopy, rounded to the drive. */
  court: [[-769.49, -19697.77], [-762.82, -19685.44], [-757.8, -19681.6], [-764.6, -19675], [-769.6, -19673.4], [-774, -19676.6], [-778.6, -19682.4], [-782.6, -19689], [-785, -19696], [-778, -19699.6]] as readonly P2[],
  pool: {
    water: [[-748.49, -19575.71], [-740.03, -19580.46], [-742, -19583.92], [-728.48, -19591.53], [-726.7, -19588.4], [-719.14, -19592.65], [-715.75, -19586.68], [-723.4, -19582.39], [-721.55, -19579.12], [-735.13, -19571.49], [-736.71, -19574.28], [-745.02, -19569.6]] as readonly P2[],
    /** The middle of the water; everything round it in the same slanted numbers as the hotel: u south by southeast, v west by southwest. */
    at: { x: -732.1, z: -19581.1 },
    deck: [[-24, -42.9], [-24, -24], [-20.6, -8], [-19.5, 4], [-14, 14], [-6, 24], [4, 25.5], [15.4, 18], [15.4, -26], [10, -36], [6, -42.9]] as readonly P2[],
    fence: [[-35.4, -36.4], [-27.5, -26], [-23.6, -8], [-22.4, 5], [-16, 16.6], [-7.4, 27.4], [5, 29], [19, 20], [19, -28], [13, -39], [12.6, -49]] as readonly P2[],
    spa: { u: 0, v: 21.4, half: 1.9 },
    /** The bar on the hotel's foot, its front to the water. */
    bar: { u: -17.2, half: 5, deep: 3.4, high: 5.2 },
  },
  /** The sign by the light on Aliante Parkway stands along the drive; the tall one by the 215 along the hotel. */
  signs: [{ x: -873.6, z: -19656.6, out: [-0.7, -0.714], half: 5.8, top: 20.4 }, { x: -664, z: -19588, out: [-0.872, 0.49], half: 8, top: 27 }] as readonly { readonly x: number; readonly z: number; readonly out: readonly [number, number]; readonly half: number; readonly top: number }[],
} as const;
