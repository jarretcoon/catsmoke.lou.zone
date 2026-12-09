// FNV-1a over a string: the seed of everything the S1 generators draw from an OSM id or a way's name (no Math.random, no clock).
export const hash32 = (s: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
};
