// The one world frame of the true-size map (FRAMES.md): a rigid east/north frame about the Welcome sign. x grows east, z south, in metres.
//   x = SIGN_X + eastMiles * MILE_M,  z = SIGN_Z - northMiles * MILE_M
// Erasable TypeScript only (Node imports this file as it is).

export const SIGN_X = -8;
export const SIGN_Z = 3644;
export const MILE_M = 1609.344;
