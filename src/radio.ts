// The radio in whatever Lou drives. [Q] goes round the dial. A car he took plays what its owner had on; his own come back to what he left on. The music is made as it plays (sound/music.ts); the
// news (radioNews.ts) is read out in a voice nobody can make out, with the words on the radio's display.
import { bus } from './sound/bus';
import { eventBuffer } from './sound/warm';
import type { Music, Style } from './sound/music';
import { Newsroom } from './radioNews';
import type { NewsDesk } from './radioNews';

export interface Station {
  id: string;
  /** What the dial says. */
  at: string;
  name: string;
  plays: Style | 'news';
  /** The songs, by title and band. */
  songs: readonly string[];
}

export const STATIONS: readonly Station[] = [
  { id: 'jazz', at: '88.1', name: 'Nine Lives Jazz', plays: 'inside', songs: ['Blue Smoke at Two | The Ashtray Trio', 'Walking the Bar | Dizzy Paws', 'Last Call for Whiskers | The Ashtray Trio', 'Comped | Ella Fitzpurrald', 'Table Nine | The Low Ceiling Quartet'] },
  { id: 'neon', at: '92.3', name: 'Neon 92', plays: 'night', songs: ['Argon Heart | Tabby Vice', 'Drive Until Dawn | Night Bus', 'Laser Pointer | Tabby Vice', 'Ultraviolet Fur | The Transformers of Sahara', 'Seven, Seven, Bar | Night Bus'] },
  { id: 'lounge', at: '95.5', name: 'The Velvet Rope', plays: 'day', songs: ['Poolside, No Cover | Cabana 12', 'Slow Elevator | The Resort Fee', 'Cucumber Water | Cabana 12', 'Late Checkout | The Resort Fee'] },
  { id: 'country', at: '98.7', name: 'Cactus Country', plays: 'country', songs: ['She Kept the Truck, I Kept the Cat | Hank Whiskers', 'Pahrump Moon | The Dry Lake Boys', 'My Dog Left (Good) | Hank Whiskers', 'Two-Step on Boulder Highway | Dolly Pawton', 'Gas Station Roses | The Dry Lake Boys'] },
  { id: 'lowrider', at: '101.9', name: 'Lowrider FM', plays: 'lowrider', songs: ['Three Wheels Up | Big Tom', 'Fremont Slow Roll | DJ Hairball', 'Nap Time (Extended) | Big Tom', 'Nine Lives, Eight Left | DJ Hairball', 'Candy Paint, Clean Paws | Big Tom'] },
  { id: 'fiesta', at: '104.3', name: 'La Gata', plays: 'fiesta', songs: ['El Gato del Bulevar | Los Bigotes', 'Mi Troca Robada | Banda Siete Vidas', 'Sardina y Limón | Los Bigotes', 'Corrido de Lou | Banda Siete Vidas'] },
  { id: 'rock', at: '107.5', name: 'Boulder Highway Rock', plays: 'rock', songs: ['Knock It Off the Table | Claw Machine', 'Hydrant | The Repo Men', 'Fur on the Amp | Claw Machine', 'One More Quarter | The Repo Men', 'Loud Cat, Small House | Claw Machine'] },
  { id: 'surf', at: '109.9', name: 'Radio Lake Mead', plays: 'surf', songs: ['No Waves Here | The Dry Docks', 'Houseboat Chase | The Dry Docks', 'Hoover Damn | The Sandbars', 'Wet Cat | The Sandbars'] },
  { id: 'news', at: '970', name: 'Desert News', plays: 'news', songs: [] },
];
const KEPT = 'smoking-cat-radio';
/** How long a line of the news stays, by its length, and the pause after it (seconds). */
const lineTime = (s: string): number => 2.4 + s.length * 0.052;
const PAUSE = 1.6;

export interface Tuned {
  station: Station | null;
  text: string;
  /** True for the moment after somebody turned the knob. */
  fresh: boolean;
}

export class Radio {
  /** The station it is on; -1 is off. */
  private dial = -1;
  private car: unknown = null;
  private songAt = 0;
  private seen = -1;
  private line = '';
  private left = 0;
  private speak = 0;
  private turned = 0;
  private quiet = 0;
  readonly news = new Newsroom();
  private kept: { mine: string; off: boolean };

  /** `show`: puts it on the screen, or takes it off (null). */
  constructor(private readonly music: Pick<Music, 'tune' | 'state'>, private readonly show: (t: Tuned | null) => void, private readonly rand: () => number = Math.random) {
    this.kept = { mine: 'neon', off: false };
    try {
      this.kept = { ...this.kept, ...JSON.parse(localStorage.getItem(KEPT) ?? '{}') };
    } catch {
      /* a browser that keeps nothing */
    }
  }

  get station(): Station | null {
    return this.car && this.dial >= 0 ? STATIONS[this.dial] : null;
  }

  /** [Q] in a car: the next station, and after the last one it is off. */
  turn(): string {
    this.dial = this.dial + 1 >= STATIONS.length ? -1 : this.dial + 1;
    const s = this.station;
    this.kept = s ? { mine: s.id, off: false } : { ...this.kept, off: true };
    try {
      localStorage.setItem(KEPT, JSON.stringify(this.kept));
    } catch {
      /* it will have forgotten next time */
    }
    this.tune(true);
    return s ? `${s.at} ${s.name}` : 'Radio off';
  }

  private tune(byHand: boolean): void {
    const s = this.station;
    this.music.tune(!this.car ? null : !s || s.plays === 'news' ? 'off' : s.plays);
    this.songAt = Math.floor(this.rand() * 97);
    this.seen = -1;
    this.line = '';
    this.left = 0.7;
    this.turned = 4;
    this.quiet = 0;
    if (byHand && this.car) bus.play(eventBuffer('tuning', this.dial < 0 ? 0 : this.dial % 3), { channel: 'mus', gain: 0.32 });
  }

  /** Every frame. `car`: what he drives (any object, a new one each time he changes), or null. `own`: it is his. */
  frame(dt: number, car: object | null, own: boolean, desk: () => NewsDesk): void {
    if (car !== this.car) {
      this.car = car;
      if (car) {
        const mine = STATIONS.findIndex((s) => s.id === this.kept.mine);
        this.dial = this.kept.off ? -1 : own ? mine : Math.floor(this.rand() * STATIONS.length);
        this.news.begin(desk().stats);
      }
      this.tune(false);
      if (!car) return this.show(null);
    }
    if (!car || dt <= 0) return;
    this.turned = Math.max(0, this.turned - dt);
    const s = this.station;
    if (!s) return this.show(this.turned > 0 ? { station: null, text: 'Radio off', fresh: true } : null);
    if (s.plays === 'news') {
      this.left -= dt;
      if (this.left <= 0) {
        // (a breath between two stories)
        if (this.line && this.quiet <= 0) this.quiet = PAUSE;
        this.quiet -= dt;
        if (this.quiet <= 0) {
          this.line = this.news.next(desk(), this.rand);
          this.left = lineTime(this.line);
          this.speak = 0.15;
        }
      } else {
        this.speak -= dt;
        if (this.speak <= 0 && this.left > 1.8) this.speak = 0.1 + (bus.play(eventBuffer('newsman', Math.floor(this.rand() * 6)), { channel: 'mus', gain: 0.5, rate: 0.96 + this.rand() * 0.08 })?.buffer?.duration ?? 0.8);
      }
      return this.show({ station: s, text: this.line, fresh: this.turned > 0 });
    }
    const song = this.music.state.song;
    if (song !== this.seen) {
      this.seen = song;
      this.line = s.songs[(this.songAt + song) % s.songs.length].replace(' | ', ' · ');
    }
    this.show({ station: s, text: this.line, fresh: this.turned > 0 });
  }
}

/** The display: under the points, for as long as he drives. A click turns the knob. */
export function radioDisplay(turn: () => void): (t: Tuned | null) => void {
  const box = document.createElement('button');
  box.type = 'button';
  box.className = 'car-radio';
  box.hidden = true;
  box.tabIndex = -1; // (the keyboard has [Q])
  const [name, text] = ['b', 'span'].map((tag) => box.appendChild(document.createElement(tag)));
  const key = box.appendChild(document.createElement('kbd'));
  key.textContent = 'Q';
  box.addEventListener('click', () => {
    turn();
    box.blur(); // or Space would press it again instead of the handbrake
  });
  document.querySelector('.hud-left')?.append(box);
  let last = '';
  return (t) => {
    const now = t ? `${t.station?.id}|${t.text}|${t.fresh}` : '';
    if (now === last) return;
    last = now;
    box.hidden = !t;
    if (!t) return;
    name.textContent = t.station ? `${t.station.at} ${t.station.name}` : 'Radio off';
    text.textContent = t.station ? t.text : '';
    box.classList.toggle('is-fresh', t.fresh);
    box.classList.toggle('is-news', t.station?.plays === 'news');
    box.setAttribute('aria-label', `Car radio: ${name.textContent}${t.station && t.text ? `. ${t.text}` : ''}. Next station (Q)`);
  };
}
