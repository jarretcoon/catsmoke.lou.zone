import type { SoundFX } from './audio';
import { BALLS, CLUBS, FEE, MIDDLE, PRIZES, TARGETS, TRENCH, hit, prizeFor, worth } from './golfTargets.ts';
import type { Club, Shot } from './golfTargets.ts';

/*
 * Topgolf: ten balls from a bay, drawn in the shop dialog as Lou sees the field from the deck. Lou picks a club, then two clicks a ball: lock the
 * line as the needle swings, then lock the power. The ball flies where golfTargets.ts says it does, which is where the targets stand on the real
 * field outside, and a good card pays.
 */

export interface GolfCallbacks {
  getCash: () => number;
  addCash: (n: number) => void;
  degen: (points: number, label: string) => void;
  toast: (msg: string) => void;
}

const W = 640;
const H = 420;
/** The eye: this many yards over the field and behind the edge of the bay, up under the roof and back a way, so that the far targets do not lie on one line. */
const EYE_UP = 30;
const EYE_BACK = 40;
const HORIZON = 90;
const ZOOM = 620;

type Phase = 'idle' | 'aim' | 'power' | 'flying' | 'landed' | 'done';

const css = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;

export class GolfRange {
  private readonly dialog: HTMLDialogElement;
  private ctx: CanvasRenderingContext2D | null = null;
  private field: HTMLCanvasElement | null = null;
  private phase: Phase = 'idle';
  private club: Club = CLUBS[1];
  private left = 0;
  private card: { points: number; on: string | null }[] = [];
  private lying: { out: number; across: number }[] = [];
  private swingT = 0;
  private aim = 0;
  private power = 0;
  private shot: Shot | null = null;
  private flown = 0;
  private flash = { t: 0, text: '', color: '#ffffff' };
  private status = '';
  private raf = 0;
  private label = 'Topgolf';
  private last = 0;

  constructor(
    private readonly sfx: SoundFX,
    private readonly cb: GolfCallbacks
  ) {
    this.dialog = document.createElement('dialog');
    this.dialog.className = 'casino-dialog food-dialog golf-dialog';
    this.dialog.style.width = 'min(780px, 94vw)';
    this.dialog.style.maxWidth = '94vw';
    this.dialog.setAttribute('closedby', 'any');
    document.getElementById('game-root')!.append(this.dialog);
    this.dialog.addEventListener('close', () => {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    });
    this.dialog.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code === 'KeyF' || e.code === 'Enter') {
        // (a button under the keyboard's focus answers for itself)
        if (e.code !== 'KeyF' && (e.target as HTMLElement).closest?.('button')) return;
        e.preventDefault();
        if (!e.repeat) this.press();
      } else if (/^Digit[1-3]$/.test(e.code)) this.pick(CLUBS[Number(e.code[5]) - 1]);
    });
  }

  isOpen(): boolean {
    return this.dialog.open;
  }

  private points(): number {
    return this.card.reduce((s, c) => s + c.points, 0);
  }

  open(label = 'Topgolf'): void {
    this.label = label;
    this.phase = 'idle';
    this.card = [];
    this.lying = [];
    this.left = 0;
    this.shot = null;
    const best = [...PRIZES].reverse().map((p) => `${p.from}+ pays $${p.cash}`).join(', ');
    this.status = `$${FEE} for ${BALLS} balls. The middle of a target counts double. ${best}.`;
    this.dialog.innerHTML = `
      <div class="casino-header"><div><h1>${label}</h1><p class="casino-sub">Ground floor bay • ${BALLS} balls • one small club for a small cat</p></div>
      <div class="casino-bank-wrap"><span class="stat-label">Cash</span><strong class="casino-bank" data-cash>$${this.cb.getCash()}</strong></div></div>
      <canvas width="${W}" height="${H}" style="display:block;margin:0 auto;background:#0b1230;border-radius:8px;width:min(100%, 720px, 84vh);max-height:56vh;object-fit:contain;cursor:pointer" aria-label="The field, seen from the bay"></canvas>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:10px 0 6px" role="group" aria-label="Club">
        ${CLUBS.map((c, i) => `<button type="button" class="action-btn" data-club="${c.id}">${i + 1}. ${c.name} (to ${c.max} yd)</button>`).join('')}
        <button type="button" class="action-btn" data-go>Rent the bay ($${FEE})</button>
      </div>
      <p class="casino-result" data-status aria-live="polite" style="text-align:center"></p>
      <form method="dialog" class="casino-footer"><button type="submit" class="action-btn">Leave the bay</button></form>`;
    const canvas = this.dialog.querySelector('canvas')!;
    this.ctx = canvas.getContext('2d');
    this.field ??= this.paintField();
    canvas.addEventListener('click', () => this.press());
    this.dialog.querySelector<HTMLButtonElement>('[data-go]')!.addEventListener('click', () => this.press());
    for (const c of CLUBS) this.dialog.querySelector<HTMLButtonElement>(`[data-club="${c.id}"]`)!.addEventListener('click', () => this.pick(c));
    this.refresh();
    if (!this.dialog.open) this.dialog.showModal();
    this.last = performance.now();
    const loop = (now: number): void => {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.tick(dt);
      this.draw();
      this.raf = requestAnimationFrame(loop);
    };
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(loop);
  }

  private pick(c: Club): void {
    if (this.phase === 'power' || this.phase === 'flying') return; // (the swing has begun)
    this.club = c;
    this.refresh();
  }

  private refresh(): void {
    const q = <T extends HTMLElement>(s: string): T | null => this.dialog.querySelector<T>(s);
    const [s, c, go] = [q('[data-status]'), q('[data-cash]'), q<HTMLButtonElement>('[data-go]')];
    if (s) s.textContent = this.status;
    if (c) c.textContent = `$${this.cb.getCash()}`;
    if (go) {
      go.textContent = this.phase === 'idle' ? `Rent the bay ($${FEE})` : this.phase === 'done' ? `Ten more ($${FEE})` : this.phase === 'aim' ? 'Lock the line' : this.phase === 'power' ? 'Swing!' : this.phase === 'landed' ? 'Next ball' : 'In the air';
      go.setAttribute('aria-disabled', String(this.phase === 'flying')); // (switched off for real it would lose the keyboard, and the next ball with it)
    }
    for (const b of this.dialog.querySelectorAll<HTMLButtonElement>('[data-club]')) {
      const on = b.dataset.club === this.club.id;
      b.setAttribute('aria-pressed', String(on));
      b.style.outline = on ? '2px solid #ffd24d' : '';
    }
  }

  private press(): void {
    if (this.phase === 'idle' || this.phase === 'done') {
      if (this.cb.getCash() < FEE) {
        this.sfx.playBusted();
        this.status = `A bay is $${FEE}. Go hustle some tourists first.`;
        return this.refresh();
      }
      this.cb.addCash(-FEE);
      this.sfx.playCash();
      this.card = [];
      this.lying = [];
      this.left = BALLS;
      this.tee();
    } else if (this.phase === 'aim') {
      this.aim = Math.sin(this.swingT * 2.2);
      this.phase = 'power';
      this.swingT = 0;
      this.status = 'Now the power.';
    } else if (this.phase === 'power') {
      this.power = this.level();
      this.shot = hit(this.club, this.aim, this.power, Math.random() * 2 - 1);
      this.flown = 0;
      this.phase = 'flying';
      this.status = `${this.club.name}, ${Math.round(this.power * 100)}% power…`;
    } else if (this.phase === 'landed') {
      if (this.left > 0) this.tee();
      else this.finish();
    }
    this.refresh();
  }

  /** Where the power bar stands: up quickly, and down again, for as long as Lou waits. */
  private level(): number {
    const k = (this.swingT * 0.85) % 2;
    return k < 1 ? k : 2 - k;
  }

  private tee(): void {
    this.phase = 'aim';
    this.swingT = Math.random() * 3;
    this.shot = null;
    this.status = `Ball ${BALLS - this.left + 1} of ${BALLS}. Pick a club and lock the line.`;
  }

  private tick(dt: number): void {
    this.swingT += dt;
    this.flash.t = Math.max(0, this.flash.t - dt);
    if (this.phase !== 'flying' || !this.shot) return;
    this.flown += dt / this.shot.time;
    if (this.flown >= 1) this.land(this.shot);
  }

  private land(s: Shot): void {
    const got = worth(s.out, s.across);
    this.left--;
    this.card.push(got);
    this.lying.push(s);
    this.phase = 'landed';
    const target = TARGETS.find((t) => t.name === got.on);
    if (got.points) {
      this.sfx.playCash();
      this.flash = { t: 1.6, text: got.middle ? `BULLSEYE +${got.points}` : `+${got.points}`, color: target ? css(target.color) : '#c59bff' };
      this.status = `${got.middle ? 'Dead center! ' : ''}${got.on![0].toUpperCase()}${got.on!.slice(1)}, ${got.points} points. ${this.points()} so far.`;
      if (got.middle || got.on === 'trench') this.cb.degen(15, got.middle ? 'Bullseye' : 'In the Trench');
    } else {
      this.flash = { t: 1, text: `${Math.round(s.out)} YD`, color: '#ffffff' };
      this.status = `${Math.round(s.out)} yards of plain grass. ${this.points()} so far.`;
    }
    if (this.left === 0) this.finish();
    this.refresh();
  }

  private finish(): void {
    const total = this.points();
    const prize = prizeFor(total);
    this.phase = 'done';
    if (prize) {
      this.cb.addCash(prize.cash);
      this.cb.degen(prize.degen, prize.name);
      if (prize.from >= 100) this.sfx.playJackpot();
      else this.sfx.playCash();
      this.status = `${total} points: ${prize.name}. +$${prize.cash}`;
      this.cb.toast(`${this.label}: ${total} points, ${prize.name}! +$${prize.cash}`);
    } else {
      this.sfx.playBusted();
      this.cb.degen(5, 'Lost Ball');
      this.status = `${total} points. Lou blames the club.`;
    }
  }

  /** A place on the field, or over it, on the canvas. */
  private at(out: number, across: number, up = 0): [number, number, number] {
    const k = ZOOM / (out + EYE_BACK);
    return [W / 2 + across * k, HORIZON + (EYE_UP - up) * k, k];
  }

  /** Everything that stands still, painted once: the dusk, the towers, the nets, the grass and the targets. */
  private paintField(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d')!;
    const sky = g.createLinearGradient(0, 0, 0, HORIZON + 10);
    sky.addColorStop(0, '#101c4c');
    sky.addColorStop(0.65, '#3b4a8c');
    sky.addColorStop(1, '#e08a5a');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, HORIZON + 10);
    // the city past the nets: Harmon's towers, and the Signature's three to the left
    const tower = (x: number, w: number, h: number, body: string, lamp: string): void => {
      g.fillStyle = body;
      g.fillRect(x, HORIZON + 4 - h, w, h);
      g.fillStyle = lamp;
      for (let j = 6; j < h - 4; j += 6) for (let i = 4; i < w - 4; i += 6) if ((i * 7 + j * 13 + x) % 5 < 2) g.fillRect(x + i, HORIZON + 4 - h + j, 3, 3);
    };
    for (const [x, w, h] of [[22, 46, 96], [84, 40, 84], [138, 34, 72]] as const) tower(x, w, h, '#4b4038', '#ffd79a');
    for (const [x, w, h] of [[226, 40, 44], [284, 26, 62], [322, 58, 36], [402, 30, 70], [446, 64, 40], [532, 38, 58], [584, 50, 34]] as const) tower(x, w, h, '#232a4a', '#ffe2a8');
    const grass = g.createLinearGradient(0, HORIZON, 0, H);
    grass.addColorStop(0, '#2c5a30');
    grass.addColorStop(1, '#3f7f3c');
    g.fillStyle = grass;
    g.fillRect(0, HORIZON + 4, W, H);
    for (let d = 10; d < 200; d += 10) {
      const [, y0] = this.at(d, 0);
      const [, y1] = this.at(d + 5, 0);
      g.fillStyle = 'rgba(255,255,255,0.045)';
      g.fillRect(0, y1, W, y0 - y1);
    }
    // the ditch at the end
    const [tx0, ty0] = this.at(TRENCH.to, -TRENCH.half);
    const [tx1, ty1] = this.at(TRENCH.from, TRENCH.half);
    g.fillStyle = '#9a5cff';
    g.fillRect(tx0, ty0, tx1 - tx0, Math.max(2.5, ty1 - ty0));
    for (const t of [...TARGETS].sort((p, q) => q.out - p.out)) {
      const [x, y, k] = this.at(t.out, t.across);
      const flat = EYE_UP / (t.out + EYE_BACK); // how open a circle on the ground looks from up here
      for (const [r, a] of [[1, 0.9], [0.86, 0.5], [MIDDLE, 1]] as const) {
        g.globalAlpha = a;
        g.fillStyle = r === 0.86 ? '#10180f' : css(t.color);
        g.beginPath();
        g.ellipse(x, y, t.r * r * k, Math.max(1.4, t.r * r * k * flat), 0, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
      g.fillStyle = '#ffffff';
      g.font = `bold ${Math.max(9, Math.min(15, k * 2.4))}px system-ui`;
      g.textAlign = 'center';
      g.fillText(String(t.points), x, y - t.r * k * flat - 4);
    }
    // poles and nets
    g.strokeStyle = 'rgba(210,220,235,0.65)';
    for (let i = -6; i <= 6; i++) {
      const [x, y] = this.at(204, i * 9);
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, y - 150);
      g.stroke();
    }
    for (const side of [-1, 1]) for (let d = 30; d <= 204; d += 29) {
      const [x, y, k] = this.at(d, side * (52 - d * 0.02));
      g.lineWidth = Math.max(1, k * 0.35);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, y - 57 * k);
      g.stroke();
    }
    return c;
  }

  private draw(): void {
    const c = this.ctx;
    if (!c || !this.field) return;
    c.drawImage(this.field, 0, 0);
    c.fillStyle = '#ffffff';
    for (const b of this.lying) {
      const [x, y, k] = this.at(b.out, b.across);
      c.beginPath();
      c.arc(x, y, Math.max(1.3, k * 0.22), 0, Math.PI * 2);
      c.fill();
    }
    // the line he is lining up
    if (this.phase === 'aim' || this.phase === 'power') {
      const a = this.phase === 'aim' ? Math.sin(this.swingT * 2.2) : this.aim;
      const angle = (a * this.club.wild * Math.PI) / 180;
      const far = this.club.max * (this.phase === 'power' ? 0.3 + 0.7 * this.level() : 1);
      const [x0, y0] = this.at(3, 0);
      const [x1, y1] = this.at(Math.cos(angle) * far, Math.sin(angle) * far);
      c.strokeStyle = '#ffd24d';
      c.lineWidth = 2;
      c.setLineDash([8, 7]);
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
      c.setLineDash([]);
      c.beginPath();
      c.arc(x1, y1, 5, 0, Math.PI * 2);
      c.stroke();
    }
    if (this.phase === 'flying' && this.shot) {
      const s = this.shot;
      const spot = (k: number): [number, number, number] => this.at(s.out * k + 2 * (1 - k), s.across * k, 4 * s.top * k * (1 - k) + 0.3);
      c.strokeStyle = 'rgba(255,255,255,0.4)';
      c.lineWidth = 1.5;
      c.beginPath();
      for (let i = 0; i <= 14; i++) {
        const [x, y] = spot(Math.max(0, this.flown - 0.3 + (0.3 * i) / 14));
        if (i) c.lineTo(x, y);
        else c.moveTo(x, y);
      }
      c.stroke();
      const [x, y, k] = spot(Math.min(1, this.flown));
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(x, y, Math.max(2, Math.min(9, k * 0.32)), 0, Math.PI * 2);
      c.fill();
    }
    // the bay's own edge, and Lou's ears over it
    c.fillStyle = '#17191d';
    c.fillRect(0, H - 30, W, 30);
    c.fillStyle = '#2f6a35';
    c.fillRect(W / 2 - 74, H - 30, 148, 30);
    // the power bar
    if (this.phase === 'power') {
      const k = this.level();
      c.fillStyle = 'rgba(0,0,0,0.6)';
      c.fillRect(W - 40, 130, 20, 220);
      c.fillStyle = k > 0.85 ? '#ff5a3c' : k > 0.5 ? '#ffd24d' : '#4dff7a';
      c.fillRect(W - 37, 347 - k * 214, 14, k * 214);
      c.strokeStyle = '#ffffff';
      c.lineWidth = 1;
      c.strokeRect(W - 40, 130, 20, 220);
    }
    c.fillStyle = 'rgba(0,0,0,0.55)';
    c.fillRect(10, 10, 168, 44);
    c.fillStyle = '#ffffff';
    c.textAlign = 'left';
    c.font = 'bold 18px system-ui';
    c.fillText(`${this.points()} points`, 20, 30);
    c.font = '12px system-ui';
    c.fillText(this.left || this.card.length ? `${this.left} balls left` : 'Rent the bay to start', 20, 47);
    if (this.flash.t > 0) {
      c.globalAlpha = Math.min(1, this.flash.t * 2);
      c.textAlign = 'center';
      c.font = '900 40px system-ui';
      c.lineWidth = 6;
      c.strokeStyle = '#0b1230';
      c.strokeText(this.flash.text, W / 2, 250);
      c.fillStyle = this.flash.color;
      c.fillText(this.flash.text, W / 2, 250);
      c.globalAlpha = 1;
    }
  }
}
