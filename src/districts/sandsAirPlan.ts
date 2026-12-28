// The Las Vegas Sands' own hangar on Haven Street: silver ribbed walls with the teal, blue, tan and navy bands that fan out where they meet the doors. Its outline is the
// map's (way/531156752); the blocks it is made of and their heights are after photographs. World metres. How it looks: heroSandsAir.district.ts.
export interface Block { readonly x0: number; readonly x1: number; readonly z0: number; readonly z1: number; readonly h: number }
export const SANDS_AIR = { id: 'hero-sands-air', zone: 'Sands Aviation', origin: { x: 472, z: 2818 }, site: { x0: 416, x1: 520, z0: 2736, z1: 2898 } } as const;
export const SANDS_AIR_ID = 'way/531156752';
/** The offices along the street, the tall corner south of them, what rises behind the offices, the hangar, and the slab its doors slide in, longer than the hangar at both ends. */
export const OFFICE: Block = { x0: 440, x1: 452, z0: 2751, z1: 2826, h: 9.4 };
export const CORNER: Block = { x0: 440, x1: 470, z0: 2826, z1: 2879.2, h: 16 };
export const BEHIND: Block = { x0: 452, x1: 470, z0: 2751, z1: 2826, h: 13.4 };
export const HANGAR: Block = { x0: 470, x1: 499.2, z0: 2756.3, z1: 2879.2, h: 18.2 };
export const DOORS: Block = { x0: 499.2, x1: 504.1, z0: 2748.7, z1: 2886.6, h: 19.2 };
export const BLOCKS: readonly Block[] = [OFFICE, CORNER, BEHIND, HANGAR, DOORS];
/** The bands round the south and west walls: from y, to y, colour. The last is the broad one. */
export const BANDS: readonly (readonly [number, number, number])[] = [[8.55, 8.95, 0x1b8fb4], [7.85, 8.3, 0x1d6cab], [7.2, 7.65, 0x1f4f9c], [6.55, 6.95, 0xb99a78], [4.7, 6.2, 0x123b86]];
/** Where three of them climb to the doors on the south wall: from this x to the slab, and how high each ends. */
export const FAN = { x: 491.6, ends: [[13.2, 15.4], [10.2, 12], [7.3, 8.9]] } as const;
/** The glass doors of the offices, on the street side: their middle, and how wide. */
export const WAY_IN = { z: 2820.6, wide: 4.4 } as const;
/** The cars' yard along the street side, and the stalls against the offices. */
export const YARD: Block = { x0: 419, x1: 440, z0: 2751, z1: 2886, h: 0 };
export const ROW = { x: 438.6, z0: 2754, z1: 2812, deep: 5.2, wide: 2.75 } as const;
export const TREES: readonly (readonly [number, number, number])[] = [[437.4, 2830, 4.6], [437.2, 2843, 5.1], [437.5, 2857, 4.4], [437.2, 2870, 4.9], [448, 2884, 4.7], [462, 2884.4, 5.2], [477, 2884, 4.5]];
export const ROCKS: readonly (readonly [number, number])[] = [[437, 2850], [436.8, 2863.6], [455, 2884.6], [470, 2884.2], [484, 2884]];
