// What hangs on the walls of the Paradise Pet Hospital: the pictures of the waiting room, the posters, the X-rays, the names of the doors, the card over Lou's bed.
import type { Fitout } from '../world/newFloorKit';
import { fitText } from '../world/themedKit';
import type { Px } from '../world/themedKit';

const SANS = '"Helvetica Neue", Arial, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
type G = CanvasRenderingContext2D;

const dot = (g: G, c: string, x: number, y: number, rx: number, ry = rx, turn = 0): void => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  g.fill();
};
const poly = (g: G, c: string, pts: readonly (readonly [number, number])[]): void => {
  g.fillStyle = c;
  g.beginPath();
  for (const [x, y] of pts) g.lineTo(x, y);
  g.closePath();
  g.fill();
};
const pawPrint = (g: G, c: string, x: number, y: number, s: number): void => {
  dot(g, c, x, y + s * 0.2, s * 0.3, s * 0.24);
  for (const [dx, dy] of [[-0.4, -0.08], [-0.15, -0.34], [0.15, -0.34], [0.4, -0.08]]) dot(g, c, x + dx * s, y + dy * s, s * 0.12, s * 0.17, dx * 0.6);
};

/** A tabby on a stool with a ball of white wool. */
function catPicture(g: G, w: number, h: number): void {
  const wall = g.createLinearGradient(0, 0, 0, h);
  wall.addColorStop(0, '#e6e3da');
  wall.addColorStop(1, '#c9c2b2');
  g.fillStyle = wall;
  g.fillRect(0, 0, w, h);
  poly(g, '#5a2a22', [[w * 0.14, h * 0.78], [w * 0.88, h * 0.78], [w * 0.88, h * 0.86], [w * 0.14, h * 0.86]]);
  for (const x of [0.2, 0.8]) poly(g, '#451f1a', [[w * x, h * 0.86], [w * (x + 0.05), h * 0.86], [w * (x + 0.05), h], [w * x, h]]);
  dot(g, '#f3f0ea', w * 0.72, h * 0.66, h * 0.125);
  g.strokeStyle = '#d8d2c6';
  g.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.ellipse(w * 0.72, h * 0.66, h * 0.11, h * (0.02 + i * 0.018), i * 0.5, 0, Math.PI * 2);
    g.stroke();
  }
  dot(g, '#7a6d5c', w * 0.36, h * 0.6, w * 0.24, h * 0.18);
  dot(g, '#7a6d5c', w * 0.2, h * 0.7, w * 0.1, h * 0.09);
  g.strokeStyle = '#3f372d';
  g.lineWidth = h * 0.02;
  for (let i = 0; i < 7; i++) {
    g.beginPath();
    g.moveTo(w * (0.2 + i * 0.052), h * 0.45);
    g.quadraticCurveTo(w * (0.22 + i * 0.052), h * 0.56, w * (0.185 + i * 0.052), h * 0.68);
    g.stroke();
  }
  const [x, y, r] = [w * 0.57, h * 0.47, h * 0.13];
  for (const s of [-1, 1]) poly(g, '#6b5f50', [[x + s * r * 0.95, y - r * 0.2], [x + s * r * 0.8, y - r * 1.45], [x + s * r * 0.1, y - r * 0.8]]);
  dot(g, '#83756a', x, y, r, r * 0.9);
  dot(g, '#e6dccb', x, y + r * 0.42, r * 0.5, r * 0.36);
  for (const s of [-1, 1]) {
    dot(g, '#a8c24e', x + s * r * 0.42, y - r * 0.05, r * 0.2, r * 0.19);
    dot(g, '#141414', x + s * r * 0.42, y - r * 0.05, r * 0.07, r * 0.17);
  }
  poly(g, '#c47a74', [[x - r * 0.1, y + r * 0.24], [x + r * 0.1, y + r * 0.24], [x, y + r * 0.36]]);
}
/** A brown and white dog who has left the ground. */
function dogPicture(g: G, w: number, h: number): void {
  const sky = g.createLinearGradient(0, 0, 0, h);
  [['#cfe2ea', 0], ['#e9f1f2', 0.32], ['#7cc0cf', 0.36], ['#a9d9de', 0.62], ['#e6dfcf', 0.68], ['#d9cfb8', 1]].forEach(([c, at]) => sky.addColorStop(at as number, c as string));
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,0.7)';
  g.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.moveTo(0, h * (0.42 + i * 0.05));
    g.bezierCurveTo(w * 0.3, h * (0.4 + i * 0.05), w * 0.6, h * (0.45 + i * 0.05), w, h * (0.42 + i * 0.05));
    g.stroke();
  }
  dot(g, 'rgba(90,80,60,0.35)', w * 0.5, h * 0.93, w * 0.2, h * 0.02);
  const [W, B] = ['#f6f2ea', '#5c3a26'];
  g.lineCap = 'round';
  for (const [x0, y0, x1, y1, c] of [[0.42, 0.62, 0.24, 0.74, W], [0.45, 0.64, 0.31, 0.8, W], [0.62, 0.6, 0.76, 0.78, W], [0.6, 0.62, 0.68, 0.82, W], [0.66, 0.5, 0.82, 0.36, B]] as const) {
    g.strokeStyle = c;
    g.lineWidth = h * 0.055;
    g.beginPath();
    g.moveTo(w * x0, h * y0);
    g.lineTo(w * x1, h * y1);
    g.stroke();
  }
  dot(g, W, w * 0.52, h * 0.55, w * 0.17, h * 0.13, 0.12);
  dot(g, B, w * 0.57, h * 0.5, w * 0.1, h * 0.085, 0.12);
  const [x, y, r] = [w * 0.35, h * 0.36, h * 0.125];
  for (const s of [-1, 1]) dot(g, B, x + s * r * 1.15, y - r * 0.45, r * 0.62, r * 0.3, s * -0.7);
  dot(g, B, x, y, r, r * 0.98);
  dot(g, W, x, y + r * 0.08, r * 0.36, r * 0.94);
  dot(g, W, x, y + r * 0.45, r * 0.6, r * 0.42);
  dot(g, '#c4545e', x, y + r * 0.78, r * 0.2, r * 0.24);
  dot(g, '#17130f', x, y + r * 0.28, r * 0.17, r * 0.12);
  for (const s of [-1, 1]) dot(g, '#17130f', x + s * r * 0.45, y - r * 0.12, r * 0.12);
}

export interface VetArt {
  logo: Px;
  cat: Px;
  dog: Px;
  tv: Px;
  exams: readonly [Px, Px];
  back: Px;
  anatomy: Px;
  shots: Px;
  xray: Px;
  card: Px;
  exit: Px;
  weigh: Px;
  screen: Px;
  /** Holiday cards and lost and found. */
  board: Px;
  papers: Px;
  clock: Px;
}
export function vetArt(f: Fitout): VetArt {
  const { sheet } = f;
  const frames = (g: G, w: number, h: number): void => {
    for (let i = 0; i < 3; i++) {
      const x = (i * w) / 3;
      g.fillStyle = '#3a2a1e';
      g.fillRect(x + 6, 6, w / 3 - 12, h - 12);
      g.fillStyle = '#f6f1e2';
      g.fillRect(x + 14, 14, w / 3 - 28, h - 28);
      g.fillStyle = '#5a4a3a';
      fitText(g, ['Doctor of', 'State of Nevada', 'Employee'][i], x + w / 6, h * 0.36, 13, w / 3 - 44, SERIF);
      fitText(g, ['VETERINARY MEDICINE', 'LICENSE', 'OF THE YEAR'][i], x + w / 6, h * 0.52, 15, w / 3 - 40, SERIF);
      if (i === 2) pawPrint(g, '#8a5a3a', x + w / 6, h * 0.74, 34);
      else dot(g, i ? '#c8a24a' : '#b0402e', x + w / 6, h * 0.75, 11);
    }
  };
  const plate = (s: string, w = 260): Px => sheet.text(w, 56, s, '#f4efe6', '#4b3126', SERIF);
  return {
    logo: sheet.add(300, 340, (g, w, h) => {
      g.fillStyle = '#cfd6d4';
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.fillRect(6, 6, w - 12, h - 12);
      dot(g, '#5a3c2e', w / 2, h * 0.34, w * 0.3);
      pawPrint(g, '#e8ece8', w / 2, h * 0.34, w * 0.36);
      g.fillStyle = '#3f2a20';
      fitText(g, 'Paradise', w / 2, h * 0.72, 62, w - 40, SERIF);
      fitText(g, 'PET HOSPITAL', w / 2, h * 0.88, 30, w - 48, SERIF);
    }),
    board: sheet.add(330, 220, (g, w, h) => {
      g.fillStyle = '#7a5230';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#c69a66';
      g.fillRect(9, 9, w - 18, h - 18);
      const notes: [number, number, number, number, number, string, string][] = [[24, 24, 92, 112, -0.05, '#ffffff', 'LOST'], [132, 20, 78, 60, 0.04, '#ffe9a0', 'Kittens!'], [226, 26, 84, 104, 0.05, '#ffffff', 'FOUND'], [128, 96, 84, 96, -0.03, '#d8ecff', 'Flu shots'], [30, 150, 80, 48, 0.05, '#ffd6de', 'Thank you'], [228, 146, 76, 52, -0.06, '#e2f4d2', 'Dog walks']];
      for (const [x, y, a, c, turn, paper, say] of notes) {
        g.save();
        g.translate(x + a / 2, y + c / 2);
        g.rotate(turn);
        g.fillStyle = paper;
        g.fillRect(-a / 2, -c / 2, a, c);
        g.fillStyle = say === 'LOST' ? '#c02a2a' : '#33475a';
        fitText(g, say, 0, -c / 2 + 15, 17, a - 10, SANS);
        if (c > 90) {
          dot(g, say === 'LOST' ? '#4a4a4e' : say === 'FOUND' ? '#d88a3a' : '#3f8a86', 0, 4, a * 0.24, c * 0.2);
          if (say !== 'Flu shots') for (const s of [-1, 1]) poly(g, say === 'LOST' ? '#4a4a4e' : '#d88a3a', [[s * a * 0.22, -2], [s * a * 0.2, -c * 0.27], [s * a * 0.04, -c * 0.16]]);
        }
        g.fillStyle = '#8a93a0';
        for (let i = 0; i < 2; i++) g.fillRect(-a * 0.34, c / 2 - 16 + i * 7, a * 0.68, 2.5);
        g.restore();
        dot(g, '#d03a3a', x + a / 2, y + 4, 4);
      }
    }),
    papers: sheet.add(390, 110, frames),
    clock: sheet.add(110, 110, (g, w, h) => {
      dot(g, '#20262c', w / 2, h / 2, w * 0.5);
      dot(g, '#fbfaf6', w / 2, h / 2, w * 0.44);
      g.strokeStyle = '#20262c';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g.lineWidth = i % 3 ? 2 : 5;
        g.beginPath();
        g.moveTo(w / 2 + Math.sin(a) * w * 0.4, h / 2 - Math.cos(a) * h * 0.4);
        g.lineTo(w / 2 + Math.sin(a) * w * 0.34, h / 2 - Math.cos(a) * h * 0.34);
        g.stroke();
      }
      for (const [a, l, t] of [[3.9, 0.22, 5], [4.92, 0.32, 3.4]]) {
        g.lineWidth = t;
        g.beginPath();
        g.moveTo(w / 2, h / 2);
        g.lineTo(w / 2 + Math.sin(a) * w * l, h / 2 - Math.cos(a) * h * l);
        g.stroke();
      }
    }),
    cat: sheet.add(330, 250, catPicture),
    dog: sheet.add(360, 250, dogPicture),
    tv: sheet.add(256, 144, (g, w, h) => {
      g.fillStyle = '#6f93b8';
      g.fillRect(0, 0, w, h);
      dot(g, '#f6f3ee', w * 0.5, h * 0.84, w * 0.2, h * 0.3);
      const [x, y, r] = [w * 0.5, h * 0.42, h * 0.24];
      for (const s of [-1, 1]) {
        poly(g, '#f6f3ee', [[x + s * r, y], [x + s * r * 0.95, y - r * 1.3], [x + s * r * 0.15, y - r * 0.8]]);
        poly(g, '#e8b8b2', [[x + s * r * 0.85, y - r * 0.3], [x + s * r * 0.82, y - r], [x + s * r * 0.38, y - r * 0.76]]);
      }
      dot(g, '#faf8f4', x, y, r * 1.05, r * 0.95);
      for (const s of [-1, 1]) {
        dot(g, '#5a90c8', x + s * r * 0.42, y, r * 0.22);
        dot(g, '#101418', x + s * r * 0.42, y, r * 0.12, r * 0.17);
      }
      dot(g, '#d88a8a', x, y + r * 0.34, r * 0.1, r * 0.07);
      g.fillStyle = 'rgba(20,30,40,0.75)';
      g.fillRect(0, h - 24, w, 24);
      g.fillStyle = '#ffffff';
      fitText(g, 'KITTEN CHECKUPS EVERY TUESDAY', w / 2, h - 11, 13, w - 14, SANS);
    }),
    exams: [plate('EXAM 1'), plate('EXAM 2')],
    back: plate('TREATMENT & RECOVERY', 420),
    anatomy: sheet.add(280, 380, (g, w, h) => {
      g.fillStyle = '#f4f1e6';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#35556a';
      g.fillRect(0, 0, w, 46);
      g.fillStyle = '#ffffff';
      fitText(g, 'KNOW YOUR CAT', w / 2, 24, 26, w - 24, SANS);
      const [x, y] = [w * 0.5, h * 0.5];
      dot(g, '#c98d58', x, y + 34, 74, 62);
      dot(g, '#c98d58', x - 62, y - 46, 38, 35);
      for (const s of [-1, 1]) poly(g, '#b0743f', [[x - 62 + s * 34, y - 58], [x - 62 + s * 28, y - 106], [x - 62 + s * 4, y - 78]]);
      for (const s of [-1, 1]) dot(g, '#1c1c1c', x - 62 + s * 14, y - 48, 4.5, 6);
      for (const u of [-46, -20, 24, 50]) dot(g, '#b0743f', x + u, y + 96, 13, 20);
      g.strokeStyle = '#b0743f';
      g.lineWidth = 13;
      g.beginPath();
      g.moveTo(x + 66, y + 30);
      g.quadraticCurveTo(x + 118, y - 10, x + 88, y - 74);
      g.stroke();
      g.strokeStyle = '#35556a';
      g.fillStyle = '#20313c';
      g.lineWidth = 1.5;
      g.textBaseline = 'middle';
      for (const [s, tx, ty, px, py] of [['regret (none)', 0.68, 0.24, -50, -70], ['dinner', 0.8, 0.44, 8, 24], ['second dinner', 0.76, 0.61, 26, 48], ['motor', 0.17, 0.68, -34, 10], ['do not touch', 0.3, 0.86, -4, 74]] as const) {
        g.beginPath();
        g.moveTo(w * tx, h * ty);
        g.lineTo(x + px, y + py);
        g.stroke();
        g.fillStyle = '#f4f1e6';
        g.fillRect(w * tx - 44, h * ty - 9, 88, 18);
        g.fillStyle = '#20313c';
        fitText(g, s, w * tx, h * ty, 15, 86, SANS);
      }
    }),
    shots: sheet.add(280, 200, (g, w, h) => {
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2f7f6a';
      g.fillRect(0, 0, w, 40);
      g.fillStyle = '#ffffff';
      fitText(g, 'IS YOUR PET UP TO DATE?', w / 2, 21, 20, w - 20, SANS);
      g.fillStyle = '#24333a';
      ['Rabies', 'Distemper', 'Heartworm', 'Manners'].forEach((s, i) => {
        g.fillStyle = i === 3 ? '#b3242e' : '#2f7f6a';
        g.fillRect(24, 58 + i * 34, 18, 18);
        g.fillStyle = '#24333a';
        g.textAlign = 'left';
        g.font = `bold 20px ${SANS}`;
        g.textBaseline = 'middle';
        g.fillText(s, 56, 68 + i * 34);
      });
      pawPrint(g, '#d6e6e0', w * 0.8, h * 0.62, 74);
    }),
    xray: sheet.add(360, 220, (g, w, h) => {
      g.fillStyle = '#0b1c2a';
      g.fillRect(0, 0, w, h);
      dot(g, 'rgba(120,170,200,0.22)', w * 0.5, h * 0.56, w * 0.33, h * 0.24);
      dot(g, 'rgba(120,170,200,0.25)', w * 0.18, h * 0.42, w * 0.1, h * 0.16);
      g.strokeStyle = '#d6ecf6';
      g.lineCap = 'round';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(w * 0.24, h * 0.44);
      g.quadraticCurveTo(w * 0.5, h * 0.28, w * 0.78, h * 0.44);
      g.quadraticCurveTo(w * 0.93, h * 0.5, w * 0.95, h * 0.2);
      g.stroke();
      g.lineWidth = 2.6;
      for (let i = 0; i < 9; i++) {
        const x = w * (0.32 + i * 0.03);
        g.beginPath();
        g.moveTo(x, h * 0.37);
        g.quadraticCurveTo(x + 9, h * 0.55, x - 3, h * 0.69);
        g.stroke();
      }
      g.lineWidth = 5;
      for (const [a, c, e] of [[0.32, 0.6, 0.3], [0.37, 0.62, 0.38], [0.74, 0.5, 0.7], [0.78, 0.5, 0.79]]) {
        g.beginPath();
        g.moveTo(w * a, h * c);
        g.lineTo(w * (a + 0.02), h * 0.76);
        g.lineTo(w * e, h * 0.92);
        g.stroke();
      }
      dot(g, '#d6ecf6', w * 0.17, h * 0.4, w * 0.062, h * 0.11);
      dot(g, '#0b1c2a', w * 0.155, h * 0.39, w * 0.02, h * 0.035);
      // what he had for breakfast
      g.strokeStyle = '#ffffff';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(w * 0.55, h * 0.6);
      g.lineTo(w * 0.65, h * 0.54);
      g.stroke();
      g.fillStyle = '#ffffff';
      g.fillRect(w * 0.6, h * 0.62, 17, 17);
      g.fillStyle = '#0b1c2a';
      for (const [a, c] of [[4, 4], [11, 11], [4, 11], [11, 4]]) g.fillRect(w * 0.6 + a, h * 0.62 + c, 3, 3);
      g.fillStyle = '#d6ecf6';
      fitText(g, 'LOU  M  11 LB', w * 0.84, h * 0.9, 15, 110, SANS);
    }),
    card: sheet.add(300, 100, (g, w, h) => {
      g.fillStyle = '#fbf9f2';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#b3242e';
      g.fillRect(0, 0, w, 10);
      g.fillStyle = '#24282c';
      fitText(g, 'LOU', w * 0.17, h * 0.42, 40, 90, SANS);
      g.textAlign = 'left';
      g.font = `14px ${SANS}`;
      g.textBaseline = 'middle';
      g.fillText('Tabby, gray-brown. Bites when woken.', w * 0.33, h * 0.32, w * 0.63);
      g.fillText('Next of kin: MOM (texts a lot)', w * 0.33, h * 0.52, w * 0.63);
      g.fillStyle = '#7a7f84';
      g.fillText('LIVES', 14, h * 0.8);
    }),
    exit: sheet.text(120, 48, 'EXIT', '#ff4a3a', '#141416', SANS),
    weigh: sheet.text(240, 60, 'PLEASE WEIGH IN', '#f4efe6', '#35556a', SANS),
    screen: sheet.add(200, 130, (g, w, h) => {
      g.fillStyle = '#e8f0f2';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#35556a';
      g.fillRect(0, 0, w, 22);
      for (let i = 0; i < 6; i++) {
        g.fillStyle = i % 2 ? '#cfdde2' : '#ffffff';
        g.fillRect(8, 30 + i * 16, w - 16, 14);
        g.fillStyle = '#8aa0ab';
        g.fillRect(14, 35 + i * 16, 40 + ((i * 37) % 60), 4);
      }
    }),
  };
}
