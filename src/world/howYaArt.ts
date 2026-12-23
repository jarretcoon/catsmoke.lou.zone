// The drawings How Ya Dough'n is known by, for its front at BLVD and the room behind it: the fat black letters with a white tube in them, and the white paper
// with pizza faces and slices drawn in black ink that covers its walls, its soffit and the film on its windows. After photographs of 2026. Plain canvas.

type Ctx = CanvasRenderingContext2D;
const FAT = "900 $px 'Arial Rounded MT Bold', 'Arial Black', Arial, sans-serif";
const set = (g: Ctx, font: string, px: number): void => {
  g.font = font.replace('$', String(Math.round(px)));
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
};

/** The name as it hangs on the front: letters in black with the white line inside, the words about the dough under them. */
export function howYaName(g: Ctx, w: number, h: number): void {
  const word = "HOW YA DOUGH'N?";
  // each letter leans its own way
  set(g, FAT, h * 0.52);
  const wide = [...word].map((c) => g.measureText(c).width * 0.97);
  const all = wide.reduce((a, c) => a + c, 0);
  const fit = Math.min(1, (w * 0.94) / all);
  for (const pass of [0, 1, 2]) {
    let x = (w - all * fit) / 2;
    [...word].forEach((c, i) => {
      g.save();
      g.translate(x + (wide[i] * fit) / 2, h * 0.36 + (i % 2 ? h * 0.02 : -h * 0.015));
      g.rotate((((i * 7) % 5) - 2) * 0.035);
      g.scale(fit, 1);
      g.strokeStyle = pass ? '#ffffff' : '#0d0d0f';
      g.fillStyle = '#0d0d0f';
      g.lineWidth = h * (pass ? 0.05 : 0.17);
      if (pass < 2) g.strokeText(c, 0, 0);
      else g.fillText(c, 0, 0);
      g.restore();
      x += wide[i] * fit;
    });
  }
  set(g, "bold $px 'Courier New', monospace", h * 0.24);
  g.strokeStyle = '#0d0d0f';
  g.lineWidth = h * 0.12;
  g.strokeText('Better with sourdough pizza.', w / 2, h * 0.83, w * 0.92);
  g.fillStyle = '#ffffff';
  g.fillText('Better with sourdough pizza.', w / 2, h * 0.83, w * 0.92);
}

/** One round pizza with a face, or a slice with toppings: ink lines only. */
function pie(g: Ctx, x: number, y: number, r: number, kind: number): void {
  g.save();
  g.translate(x, y);
  g.rotate((kind % 5) * 0.3 - 0.6);
  g.lineWidth = r * 0.07;
  g.strokeStyle = g.fillStyle = '#17171a';
  const spot = (px: number, py: number, s: number, full = false): void => {
    g.beginPath();
    g.arc(px * r, py * r, s * r, 0, 7);
    if (full) g.fill();
    else g.stroke();
  };
  if (kind % 3 === 2) {
    // a slice, its crust on top
    g.beginPath();
    g.moveTo(-r * 0.75, -r * 0.6);
    g.quadraticCurveTo(0, -r * 1.05, r * 0.75, -r * 0.6);
    g.lineTo(0, r);
    g.closePath();
    g.stroke();
    g.beginPath();
    g.moveTo(-r * 0.66, -r * 0.38);
    g.quadraticCurveTo(0, -r * 0.8, r * 0.66, -r * 0.38);
    g.stroke();
    for (const [px, py] of [[-0.25, -0.25], [0.25, -0.2], [0, 0.2]]) spot(px, py, 0.13, true);
  } else {
    // round, the crust a second wobbly ring, eyes and a mouth or dark glasses
    for (const s of [1, 0.8]) {
      g.beginPath();
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const q = r * s * (1 + 0.035 * Math.sin(a * 5 + kind));
        if (i) g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
        else g.moveTo(Math.cos(a) * q, Math.sin(a) * q);
      }
      g.stroke();
    }
    for (const s of [-1, 1]) spot(s * 0.27, -0.18, kind % 2 ? 0.17 : 0.08, true);
    if (kind % 2) g.fillRect(-r * 0.3, -r * 0.26, r * 0.6, r * 0.08);
    g.beginPath();
    g.arc(0, r * 0.12, r * 0.32, 0.2, Math.PI - 0.2);
    g.closePath();
    g.stroke();
    spot(0.52, 0.2, 0.09);
    spot(-0.5, 0.22, 0.08);
    spot(0.05, -0.55, 0.09);
  }
  g.restore();
}

/** The paper: pizzas, slices and HYD, thrown about; it meets itself at the left and right edges. `ground` '' leaves the glass clear between the lines. */
export function howYaPaper(g: Ctx, w: number, h: number, ground: string): void {
  if (ground) {
    g.fillStyle = ground;
    g.fillRect(0, 0, w, h);
  }
  const cell = h / 3;
  const across = Math.round(w / cell);
  for (let j = 0; j < 3; j++) {
    for (let i = -1; i <= across; i++) {
      const n = ((i + across) % across) * 4 + j * 7;
      const [x, y] = [((i + 0.5 + (j % 2) * 0.5) * w) / across, (j + 0.5) * cell];
      if (n % 4 === (j === 1 ? 0 : 3)) {
        g.save();
        g.translate(x, y);
        g.rotate(-0.45);
        set(g, FAT, cell * 0.36);
        g.fillStyle = '#17171a';
        g.fillText('HYD', 0, 0);
        g.restore();
      } else pie(g, x, y, cell * 0.37, n);
    }
  }
}
