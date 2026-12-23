/** The signs' typefaces. The browser looks one up the first time words are measured in it, 15 to 120 ms each, and that was in the middle of a drive. */
const FACES = [
  'bold # Arial, sans-serif', '# Arial, sans-serif', 'bold # Georgia, serif', '# Georgia, serif', 'italic bold # Georgia, serif', 'bold # system-ui, sans-serif',
  "bold # 'Segoe UI', sans-serif", "900 # 'Arial Black', sans-serif", '# Impact, sans-serif', "italic bold # 'Brush Script MT', 'Segoe Script', cursive",
  "italic 700 # 'Segoe Script', 'Brush Script MT', cursive", "bold # 'Rockwell Extra Bold', Rockwell, 'Roboto Slab', Georgia, serif", "bold # 'Times New Roman', serif",
  "bold # 'Arial Narrow', Arial, sans-serif", "bold # 'Bodoni MT', Didot, 'Times New Roman', serif", "bold # 'Helvetica Neue', Helvetica, Arial, sans-serif",
  "# 'Avenir Next', 'Segoe UI Light', Arial, sans-serif", "bold # 'Courier New', monospace", "bold # 'Comic Sans MS', 'Marker Felt', cursive",
];

/** Looks them all up while the game loads, one at a time with a breath between. */
export function warmFonts(): void {
  const g = document.createElement('canvas').getContext('2d');
  let i = 0;
  const next = (): void => {
    if (!g || i >= FACES.length) return;
    g.font = FACES[i++].replace('#', '100px');
    g.measureText('LAS VEGAS Strip & 24');
    setTimeout(next, 20);
  };
  next();
}
