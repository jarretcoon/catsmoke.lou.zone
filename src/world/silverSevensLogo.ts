/** The name as Silver Sevens writes it: out of the V of both words a tall 7 grows. In a box `w` by `h` round (cx, cy), on one line or two. */
export function sevensLogo(g: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, ink: string, seven: string, lines: 1 | 2 = 2, edge?: string): void {
  const words = [['SIL', 'V', 'ER'], ['SE', 'V', 'ENS']];
  const rows = lines === 2 ? words : [[...words[0], ' ', ...words[1]]];
  const face = (px: number): void => { g.font = `bold ${px}px Georgia, 'Times New Roman', serif`; };
  const width = (row: readonly string[]): number => row.reduce((sum, s) => sum + g.measureText(s).width, 0);
  g.save();
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.lineJoin = 'round';
  face(100);
  // (the 7 stands 0.42 of a letter's height over the others)
  const px = Math.min(...rows.map((r) => (w * 100) / width(r)), h / (lines === 2 ? 2.35 : 1.16));
  face(px);
  rows.forEach((row, i) => {
    let x = cx - width(row) / 2;
    const y = lines === 2 ? cy + (i ? 1.16 : -0.04) * px : cy + px * 0.5;
    for (const s of row) {
      if (edge) {
        g.strokeStyle = edge;
        g.lineWidth = px * 0.12;
        g.strokeText(s, x, y);
      }
      g.fillStyle = ink;
      g.fillText(s, x, y);
      if (s === 'V') {
        // a bar across, and a stem down to the foot of the V along its right arm
        const foot = x + g.measureText('V').width * 0.5;
        g.beginPath();
        for (const [k, [a, c]] of [[-0.42, -1.1], [0.62, -1.1], [0.62, -1], [0.1, 0.02], [-0.1, 0.02], [0.36, -0.92], [-0.24, -0.92], [-0.34, -0.76], [-0.42, -0.76]].entries()) g[k ? 'lineTo' : 'moveTo'](foot + a * px, y + c * px);
        g.closePath();
        if (edge) g.stroke();
        g.fillStyle = seven;
        g.fill();
      }
      x += g.measureText(s).width;
    }
  });
  g.restore();
}
