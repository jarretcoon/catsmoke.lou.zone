/** Small pictures of what the Sphere's counters sell, painted for the boards over them (signs.ts). */
type G = CanvasRenderingContext2D;

const dot = (g: G, x: number, y: number, r: number, c: string): void => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
};
const shape = (g: G, pts: ReadonlyArray<readonly [number, number]>, c: string): void => {
  g.fillStyle = c;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
};
const line = (g: G, w: number, c: string, pts: ReadonlyArray<readonly [number, number]>): void => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
};
/** A tall glass, what is in it, and its straw. */
const cup = (g: G, c: string, foam = '', lid = false): void => {
  line(g, 5, '#ff5a7a', [[56, 8], [50, 34]]);
  shape(g, [[26, 24], [74, 24], [67, 92], [33, 92]], 'rgba(220,240,255,0.35)');
  shape(g, [[28, 34], [72, 34], [66, 90], [34, 90]], c);
  if (foam) for (const x of [32, 42, 52, 62, 69]) dot(g, x, 32, 8, foam);
  if (lid) {
    g.fillStyle = 'rgba(235,245,255,0.6)';
    g.beginPath();
    g.arc(50, 26, 25, Math.PI, 0);
    g.fill();
  }
  shape(g, [[34, 40], [40, 40], [42, 82], [38, 82]], 'rgba(255,255,255,0.35)');
};

/** In a box 100 by 100. */
const ART: Record<string, (g: G) => void> = {
  'Iced tea': (g) => cup(g, '#b5561a'),
  Lemonade: (g) => {
    cup(g, '#ffe04a', '', true);
    dot(g, 74, 30, 15, '#ffd21a');
    dot(g, 74, 30, 11, '#fff3a0');
  },
  'Agua fresca': (g) => {
    cup(g, '#ff5d6c');
    shape(g, [[62, 12], [94, 22], [70, 40]], '#2fa04a');
    shape(g, [[65, 16], [88, 23], [71, 36]], '#ff4a5c');
  },
  'Soft drinks': (g) => cup(g, '#7a2412', '', true),
  'Blue Dome': (g) => {
    shape(g, [[14, 26], [86, 26], [50, 64]], '#2aa8ff');
    line(g, 6, '#dcecff', [[50, 62], [50, 88]]);
    line(g, 6, '#dcecff', [[32, 90], [68, 90]]);
    dot(g, 72, 22, 10, '#ffb02a');
  },
  'Zero Gravity': (g) => {
    cup(g, '#a45cff', '#efe2ff');
    dot(g, 18, 34, 6, '#c79bff');
    dot(g, 84, 52, 5, '#c79bff');
  },
  'Draft beer': (g) => {
    line(g, 9, '#e8eef6', [[72, 42], [90, 42], [90, 72], [72, 72]]);
    shape(g, [[24, 26], [74, 26], [74, 92], [24, 92]], '#f0a020');
    for (const x of [27, 40, 53, 67]) dot(g, x, 25, 11, '#fff8e6');
    for (const x of [36, 49, 62]) line(g, 4, 'rgba(255,240,190,0.6)', [[x, 44], [x, 82]]);
  },
  Pretzel: (g) => {
    g.strokeStyle = '#b5651d';
    g.lineWidth = 12;
    g.lineCap = 'round';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.arc(50 + s * 19, 42, 19, 0, Math.PI * 2);
      g.stroke();
    }
    g.beginPath();
    g.arc(50, 44, 38, 0.25, Math.PI - 0.25);
    g.stroke();
    for (const [x, y] of [[24, 28], [38, 24], [66, 25], [79, 32], [26, 66], [50, 80], [73, 66]]) dot(g, x, y, 2.6, '#fff');
  },
  Popcorn: (g) => {
    for (const [x, y] of [[26, 34], [40, 24], [54, 20], [68, 26], [78, 36], [50, 34], [34, 40], [64, 38]]) dot(g, x, y, 11, y % 4 ? '#fff4c8' : '#ffe08a');
    shape(g, [[20, 42], [80, 42], [72, 94], [28, 94]], '#e0302a');
    for (const x of [32, 50, 68]) shape(g, [[x - 5, 42], [x + 5, 42], [50 + (x - 50) * 0.75 + 4, 94], [50 + (x - 50) * 0.75 - 4, 94]], '#fff');
  },
  'Hot dog': (g) => {
    line(g, 38, '#d9964a', [[26, 56], [74, 56]]);
    line(g, 20, '#a8321a', [[16, 50], [84, 50]]);
    line(g, 5, '#ffd21a', [[18, 50], [28, 43], [38, 55], [48, 43], [58, 55], [68, 43], [80, 50]]);
  },
  Nachos: (g) => {
    for (const [x, y] of [[26, 46], [42, 34], [60, 32], [76, 46], [50, 48], [34, 54], [66, 54]]) shape(g, [[x - 16, y + 12], [x + 16, y + 10], [x + 2, y - 16]], y % 4 ? '#f2b03a' : '#ffc95a');
    for (const [x, y] of [[36, 46], [54, 40], [66, 50]]) dot(g, x, y, 8, '#ff9a1a');
    dot(g, 48, 52, 4, '#3f9a3a');
    dot(g, 62, 38, 4, '#d8302a');
    shape(g, [[10, 62], [90, 62], [78, 90], [22, 90]], '#d83a2a');
  },
  'Chicken tenders': (g) => {
    for (const [x, a] of [[24, -8], [40, 3], [56, -4], [72, 7]]) line(g, 17, '#c9822e', [[x + a, 20], [x, 62]]);
    for (const x of [22, 41, 57, 73]) line(g, 4, '#e8ae5c', [[x, 28], [x, 50]]);
    shape(g, [[10, 58], [90, 58], [78, 92], [22, 92]], '#e8e4da');
    shape(g, [[10, 58], [90, 58], [87, 67], [13, 67]], '#d83a2a');
  },
  Fries: (g) => {
    for (let i = 0; i < 8; i++) line(g, 8, i % 2 ? '#ffd04a' : '#f2b42a', [[24 + i * 7.4, 14 + ((i * 7) % 5) * 4], [30 + i * 5.6, 60]]);
    shape(g, [[20, 48], [80, 48], [72, 94], [28, 94]], '#d8302a');
    dot(g, 50, 70, 10, '#ffd21a');
  },
  'Cheese slice': (g) => {
    shape(g, [[12, 22], [88, 22], [50, 94]], '#ffc23a');
    line(g, 13, '#b8651f', [[13, 21], [87, 21]]);
    for (const [x, y] of [[36, 42], [60, 44], [49, 64]]) dot(g, x, y, 7, '#ffdc7a');
  },
  'Pepperoni slice': (g) => {
    ART['Cheese slice'](g);
    for (const [x, y] of [[34, 40], [62, 42], [49, 66], [48, 38]]) dot(g, x, y, 8.5, '#c22a1a');
  },
  Tacos: (g) => {
    for (const [x, y] of [[60, 44], [38, 58]]) {
      for (const k of [-24, -10, 4, 18]) dot(g, x + k, y - 14 + Math.abs(k) * 0.35, 9, k % 4 ? '#4aa83a' : '#d8402a');
      g.fillStyle = '#f0b84a';
      g.beginPath();
      g.arc(x, y + 22, 34, Math.PI, 0);
      g.fill();
      g.fillStyle = 'rgba(160,90,20,0.35)';
      for (const [a, b] of [[-14, 10], [6, 2], [16, 14]]) dot(g, x + a, y + b, 3, '#cf8f2c');
    }
  },
  Churros: (g) => {
    for (const [x, a] of [[34, -10], [48, 0], [62, 9]]) {
      line(g, 13, '#a8622a', [[x + a, 10], [50 + (x - 50) * 0.5, 66]]);
      line(g, 3, '#e6b878', [[x + a, 14], [50 + (x - 50) * 0.5, 62]]);
    }
    shape(g, [[24, 48], [76, 48], [50, 96]], '#f4f0e4');
    shape(g, [[24, 48], [76, 48], [72, 56], [28, 56]], '#e84a7a');
  },
};

/** Paints it with its box's corner at (x, y), `size` wide. */
export function foodArt(g: G, name: string, x: number, y: number, size: number): void {
  const art = ART[name];
  if (!art) throw new Error(`Sphere: no picture of ${name}`);
  g.save();
  g.translate(x, y);
  g.scale(size / 100, size / 100);
  art(g);
  g.restore();
}
