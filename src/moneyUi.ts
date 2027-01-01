import './money.css';
import { ATM_FEE, behind, cardOffer, CARD_APR, catchUp, deposit, MONTH, offer, openAccount, owedOn, pay, payCard, payOff, purse, room, takeCard, withdraw, type Bank, type PayWith } from './bank.ts';
import { owedFor, type Ticket } from './parking.ts';
import { AMOUNTS, creditLine, markerAt, payMarker, sign, type Marker } from './casinoCredit.ts';
import { buyHome, homeOf, homeWorth, mortgage, sellHome, type Home } from './homes.ts';
import { buy, finance, modelOf, MODELS, repairPrice, sell, worth, type Model, type OwnedCar } from './garage.ts';

/** The windows money goes through: a cash machine, a branch, a dealer, and the wallet on his phone. The rules are bank.ts and garage.ts; this only shows them and passes on what he presses. */
export type MoneyView = 'atm' | 'bank' | 'dealer' | 'wallet' | 'hotel' | 'home' | 'cage';
/** A hotel's rooms, as its desk shows them. */
export interface Desk {
  rooms(): readonly { id: string; hotel: string; name: string; say: string; price: number; look: { accent: number; runner: number } }[];
  /** Until when he has the key, in words; empty without one. */
  until(id: string): string;
  /** Null, or why not. */
  rent(id: string, nights: number): string | null;
  up(id: string): void;
  /** What else the desk sells; not every one does. */
  shop?: () => void;
  /** The homes for sale upstairs. */
  homes?: readonly Home[];
  /** The casino whose cage this is. */
  house?: string;
}
export interface MoneyHooks {
  bank(): Bank;
  cars(): OwnedCar[];
  cash(): number;
  setCash(n: number): void;
  toast(msg: string): void;
  sound(kind: 'cash' | 'no' | 'tap'): void;
  /** The valet brings one; what to say about it. */
  bring(id: string): string;
  /** Where the nearest branch or dealer is, in words; empty where there is none. */
  way(bank: boolean): string;
  /** The way to a home of his, or (no id) to the nearest one for sale. */
  homeWay(id?: string): string;
  /** A car he just bought is handed over: what to say, and whether there is something to see outside. */
  deliver(id: string): { say: string; show: boolean };
  /** As new again. */
  mend(id: string): void;
  /** The homes he owns, by id. */
  homes(): string[];
  /** What he owes at casino cages, and the dollars he has bet in a house. */
  markers(): Marker[];
  played(house: string): number;
  /** His parking tickets; paying those of one car. */
  tickets(): Ticket[];
  fine(car: string): { ok: boolean; say: string };
  /** The keys he has: hotel, and until when. */
  roomKeys(): readonly { hotel: string; until: string }[];
  /** Something changed that a save should have. */
  changed(): void;
}
const usd = (n: number): string => `$${Math.round(n).toLocaleString('en-US')}`;
const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const hex = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
const grade = (s: number): string => (s >= 780 ? 'Excellent' : s >= 700 ? 'Good' : s >= 600 ? 'Fair' : s >= 540 ? 'Poor' : 'Bad');
const btn = (act: string, label: string, more = ''): string => `<button type="button" class="mn-btn" data-act="${act}"${more}>${label}</button>`;

interface Look {
  view: MoneyView;
  desk?: Desk;
  title: string;
  /** What he was told last. */
  say: string;
  model: string | null;
  color: number;
  down: number;
  months: number;
}

/** Fills `el` with a view and keeps it up to date with what he presses in it. */
export function mountMoney(el: HTMLElement, view: MoneyView, title: string, h: MoneyHooks, desk?: Desk): void {
  const s: Look = { view, title, desk, say: '', model: null, color: 0, down: 0.1, months: 48 };
  const draw = (): void => {
    const at = el.scrollTop, had = (document.activeElement as HTMLElement | null)?.dataset.act;
    el.innerHTML = page(s, h);
    el.scrollTop = at;
    if (had) el.querySelector<HTMLElement>(`[data-act="${CSS.escape(had)}"]:not([disabled])`)?.focus({ preventScroll: true });
  };
  el.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');
    if (!b || b.disabled) return;
    act(b.dataset.act!, s, h);
    draw();
  };
  draw();
}

function page(s: Look, h: MoneyHooks): string {
  const b = h.bank(), say = `<p class="mn-say" aria-live="polite">${esc(s.say)}</p>`;
  if (s.view === 'dealer') return dealer(s, h) + say;
  if (s.view === 'hotel') return hotel(s, h) + say;
  if (s.view === 'home') return house(s, h) + say;
  if (s.view === 'cage') return cage(s, h) + say;
  const cash = h.cash();
  if (!b.open)
    return `<section class="mn-card"><h3>No account yet</h3><p>Checking is free. Money in the bank is safe when Metro takes his cash, he gets a debit card, and the bank can lend him the rest of a car.</p>${s.view === 'wallet' ? '<p><b>Open one at any bank or casino cash machine.</b></p>' : btn('open', 'Open a checking account', ' data-pad-first')}</section>${s.view === 'wallet' ? fines(h) + doors(h) + stays(h) + garage(h) + near(h) : ''}${say}`;
  const top = `<section class="mn-card mn-balance"><div><small>Checking</small><strong>${usd(b.checking)}</strong></div><div><small>Cash on him</small><strong>${usd(cash)}</strong></div></section>`;
  if (s.view === 'atm') return top + till(b, cash, ATM_FEE) + say;
  const loans = b.loans
    .map((l) => `<li><span><b>${esc(l.name)}</b><small>${usd(l.owed)} to go, ${usd(l.pay)} a month at ${(l.rate * 100).toFixed(1)} %${l.missed ? `, <em>${l.missed} missed${l.missed > 2 && l.kind === 'auto' ? ', Ray is after it' : ''}</em>` : ''}</small></span>${l.missed ? btn(`catch:${l.id}`, `Catch up ${usd(behind(b, l.id))}`, b.checking < behind(b, l.id) ? ' disabled' : '') : ''}${btn(`off:${l.id}`, 'Pay it off', b.checking < Math.ceil(l.owed) ? ' disabled' : '')}</li>`)
    .join('');
  const more = cardOffer(b);
  const card = b.limit
    ? `<p>${usd(b.owed)} used of ${usd(b.limit)}, ${Math.round(CARD_APR * 100)} % a year on what stays.</p><div class="mn-row">${btn('card', `Pay ${usd(Math.min(b.owed, b.checking))}`, b.owed && b.checking ? '' : ' disabled')}${s.view === 'bank' && more > b.limit ? btn('limit', `Raise it to ${usd(more)}`) : ''}</div>`
    : s.view === 'bank'
      ? more
        ? `<p>He is good for ${usd(more)}.</p>${btn('limit', 'Take the credit card')}`
        : '<p>Not with that score. Pay on time for a while.</p>'
      : '<p>None yet. A bank branch has them.</p>';
  return `${top}
    <section class="mn-card"><h3>In shops he pays with</h3><div class="mn-row mn-seg">${(['cash', 'debit', 'credit'] as PayWith[]).map((p) => btn(`with:${p}`, p[0].toUpperCase() + p.slice(1), `${b.payWith === p ? ' aria-pressed="true"' : ''}${p === 'credit' && !b.limit ? ' disabled' : ''}`)).join('')}</div></section>
    ${s.view === 'bank' ? till(b, cash, 0) : ''}
    <section class="mn-card"><h3>Credit card</h3>${card}</section>
    <section class="mn-card"><h3>Loans</h3>${loans ? `<ul>${loans}</ul><p><small>Next payments in ${Math.max(1, Math.ceil((MONTH - b.t) / 60))} min of play, out of checking.</small></p>` : '<p>None. Car dealers and the bank work it out together.</p>'}</section>
    ${s.view === 'wallet' ? fines(h) : ''}
    ${h.markers().length ? `<section class="mn-card"><h3>Markers</h3><ul>${h.markers().map((m) => `<li><span><b>${esc(m.house)}</b><small>${usd(m.owed)}, ${dueText(m)}</small></span>${btn(`redeem:${m.house}`, 'Pay', b.checking + cash >= m.owed ? '' : ' disabled')}</li>`).join('')}</ul></section>` : ''}
    <section class="mn-card"><h3>Credit score</h3><div class="mn-score" style="--at:${((b.score - 300) / 550) * 100}%"><strong>${b.score}</strong><span>${grade(b.score)}</span></div></section>
    ${s.view === 'wallet' ? doors(h) + stays(h) + garage(h) + near(h) : ''}
    ${b.history.length ? `<section class="mn-card"><h3>Lately</h3><ul class="mn-log">${b.history.slice(0, 8).map(([w, n]) => `<li><span>${esc(w)}</span><span${n > 0 ? ' class="mn-in"' : ''}>${n ? (n > 0 ? '+' : '-') + usd(Math.abs(n)) : ''}</span></li>`).join('')}</ul></section>` : ''}${say}`;
}

function till(b: Bank, cash: number, fee: number): string {
  const out = [20, 60, 100, 500].map((n) => btn(`out:${n}`, usd(n), b.checking >= n + fee ? '' : ' disabled')).join('') + btn('out:all', 'All', b.checking > fee ? '' : ' disabled');
  const into = [20, 100, 500].map((n) => btn(`in:${n}`, usd(n), cash >= n ? '' : ' disabled')).join('') + btn('in:all', 'All', cash > 0 ? ' data-pad-first' : ' disabled');
  return `<section class="mn-card"><h3>Put in</h3><div class="mn-row">${into}</div><h3>Take out${fee ? ` <small>${usd(fee)} fee</small>` : ''}</h3><div class="mn-row">${out}</div></section>`;
}

const dueText = (m: Marker): string =>
  m.state === 'held' ? `no interest, ${Math.max(1, Math.ceil(m.left / 60))} min of play to pay it back` : m.state === 'bounced' ? 'the check bounced, and the county hears of it soon' : 'there is a warrant out for him';

/** A casino's cage: what the house lends him, or what he owes it. */
function cage(s: Look, h: MoneyHooks): string {
  const name = s.desk!.house!, b = h.bank(), cash = h.cash(), m = markerAt(h.markers(), name), played = h.played(name);
  const top = `<section class="mn-card mn-balance"><div><small>Cash on him</small><strong>${usd(cash)}</strong></div><div><small>Played here</small><strong>${usd(played)}</strong></div></section>`;
  const wares = s.desk!.shop ? btn('desk', 'What else is at the window?') : '';
  if (m) {
    const can = cash + b.checking >= m.owed;
    return `${top}<section class="mn-card"><h3>He owes the house ${usd(m.owed)}</h3><p>${dueText(m)[0].toUpperCase() + dueText(m).slice(1)}.</p>${btn(`redeem:${m.house}`, `Pay ${usd(m.owed)}`, can ? ' data-pad-first' : ' disabled')}${can ? '' : '<p>Not enough on him or in checking.</p>'}</section>${wares}`;
  }
  const line = creditLine(b, played, h.markers());
  const first = AMOUNTS.find((n) => n <= line.most);
  return `${top}<section class="mn-card"><h3>A marker</h3><p>The house lends him chips against a check on his bank account. No interest for 30 minutes of play. After that it cashes the check, and if it bounces, that is a crime in Nevada.</p>${
    line.why ? `<p><b>${esc(line.why)}</b></p>` : `<p>He is good for <b>${usd(line.most)}</b> here. The more he plays, the more it is.</p>`
  }<div class="mn-row">${AMOUNTS.map((n) => btn(`sign:${n}`, usd(n), n > line.most ? ' disabled' : n === first ? ' data-pad-first' : '')).join('')}</div></section>${wares}`;
}

/** What the front desk has. */
function hotel(s: Look, h: MoneyHooks): string {
  const d = s.desk!, have = purse(h.bank(), h.cash());
  return `<p class="mn-have">He can spend ${usd(have)}</p>${d.rooms().map((r, i) => {
    const until = d.until(r.id);
    return `<section class="mn-card mn-room" style="--a:${hex(r.look.accent)};--b:${hex(r.look.runner)}"><div class="mn-view" aria-hidden="true"></div><h3>${esc(r.name)}</h3><p>${esc(r.say)}</p>${
      until ? `<p><b>He has the key until ${esc(until)}.</b></p>${btn(`up:${r.id}`, 'Up to the room', i === 0 ? ' data-pad-first' : '')}<h3>Stay longer</h3>` : ''
    }<div class="mn-row">${[1, 3, 7].map((n) => btn(`rent:${r.id}:${n}`, `${n} night${n > 1 ? 's' : ''} ${usd(r.price * n)}`, have < r.price * n ? ' disabled' : !until && i === 0 && n === 1 ? ' data-pad-first' : '')).join('')}</div></section>`;
  }).join('')}${d.shop ? btn('desk', 'A map, mints and a sign for the door') : ''}`;
}

/** A home for sale upstairs: what it costs, at once or by the month, or his own door. */
function house(s: Look, h: MoneyHooks): string {
  const b = h.bank(), have = purse(b, h.cash());
  return `<p class="mn-have">He can spend ${usd(have)}${b.open ? '' : '. With a bank account he could pay the most of it by the month.'}</p>${(s.desk?.homes ?? []).map((q) => {
    const look = `<div class="mn-view" aria-hidden="true"></div><h3>${esc(q.name)}</h3><p>${esc(q.say)}</p><p class="mn-terms"><b>${usd(q.buy)}</b> ${q.feet.toLocaleString('en-US')} square feet, ${q.walkIn ? 'a pool, a roof for two cars' : 'a tree by the window'}, one cat</p>`;
    const card = (more: string): string => `<section class="mn-card mn-room" style="--a:${hex(q.look.accent)};--b:${hex(q.look.runner)}">${look}${more}</section>`;
    if (h.homes().includes(q.id)) {
      const owed = owedOn(b, q.id);
      return card(`<p><b>It is his.</b>${owed ? ` ${usd(owed)} of it still the bank’s.` : ' All of it.'}</p>${q.walkIn ? '<p>The door is open. It knows him.</p>' : btn(`up:${q.id}`, 'Up home', ' data-pad-first')}${btn(`unhome:${q.id}`, `Sell it for ${usd(homeWorth(q))}`)}`);
    }
    const o = offer(b, 'home', q.buy, Math.ceil(q.buy * Math.max(0.2, s.down)), Math.max(120, s.months));
    const terms = !b.open
      ? '<p>By the month needs a bank account. Any bank or casino cash machine opens one.</p>'
      : `<h3>Down</h3><div class="mn-row mn-seg">${[0.2, 0.35, 0.5].map((d) => btn(`down:${d}`, usd(Math.ceil(q.buy * d)), Math.max(0.2, s.down) === d ? ' aria-pressed="true"' : '')).join('')}</div>
      <h3>Years</h3><div class="mn-row mn-seg">${[120, 180, 240].map((n) => btn(`months:${n}`, `${n / 12}`, Math.max(120, s.months) === n ? ' aria-pressed="true"' : '')).join('')}</div>
      <p class="mn-terms">${o.ok ? `<b>${usd(o.pay)}</b> a month at ${(o.rate * 100).toFixed(1)} %` : esc(o.why)}</p>${btn(`mortgage:${q.id}`, `The keys for ${usd(o.down)}`, o.ok && have >= o.down ? '' : ' disabled')}`;
    return card(`${btn(`home:${q.id}`, `Pay ${usd(q.buy)} now`, have >= q.buy ? ' data-pad-first' : ' disabled')}${terms}`);
  }).join('')}${s.desk?.shop ? btn('desk', 'What else is at the desk?', ' data-pad-first') : ''}`;
}

/** His homes, in his wallet. */
function doors(h: MoneyHooks): string {
  const own = h.homes().map((id) => homeOf(id)!), b = h.bank();
  return own.length ? `<section class="mn-card"><h3>Lou’s homes</h3><ul>${own.map((q) => `<li><span><b>${esc(q.hotel)}</b><small>${esc(q.name)}${owedOn(b, q.id) ? `, ${usd(owedOn(b, q.id))} still owed` : ', paid for'}${h.homeWay(q.id) ? `<br>${esc(h.homeWay(q.id))}` : ''}</small></span></li>`).join('')}</ul></section>` : '';
}

/** The keys in his wallet. */
function stays(h: MoneyHooks): string {
  const k = h.roomKeys();
  return k.length ? `<section class="mn-card"><h3>Hotel keys</h3><ul>${k.map((q) => `<li><span><b>${esc(q.hotel)}</b><small>until ${esc(q.until)}, up from the front desk</small></span></li>`).join('')}</ul></section>` : '';
}

/** Where to go for more. */
function near(h: MoneyHooks): string {
  const [bank, cars, sale] = [h.way(true), h.way(false), h.homeWay()];
  return bank ? `<section class="mn-card"><h3>Nearest</h3><p><b>Bank:</b> ${esc(bank)}<br><b>Cars:</b> ${esc(cars)}${sale ? `<br><b>A home for sale:</b> ${esc(sale)}` : ''}</p></section>` : '';
}

/** His cars, on the phone. */
/** The parking tickets on his cars. */
function fines(h: MoneyHooks): string {
  const all = h.tickets(), cars = h.cars().filter((c) => all.some((t) => t.car === c.id));
  if (!cars.length) return '';
  const have = purse(h.bank(), h.cash());
  return `<section class="mn-card"><h3>Parking tickets</h3><ul>${cars.map((c) => {
    const mine = all.filter((t) => t.car === c.id), n = owedFor(all, c.id), left = Math.min(...mine.map((t) => t.left));
    const what = mine.some((t) => t.boot) ? 'the boot is on it' : `${[...new Set(mine.map((t) => (t.why === 'hydrant' ? 'by a hydrant' : 'in a lane')))].join(' and ')}, doubles in ${Math.max(1, Math.ceil(left / 60))} min`;
    return `<li><span><b>${esc(modelOf(c.model)!.name)}</b><small>${usd(n)}, ${what}</small></span>${btn(`fine:${c.id}`, 'Pay', have >= n ? '' : ' disabled')}</li>`;
  }).join('')}</ul></section>`;
}

function garage(h: MoneyHooks): string {
  const cars = h.cars();
  if (!cars.length) return '<section class="mn-card"><h3>Lou’s cars</h3><p>None of his own yet. Any car dealer sells him one.</p></section>';
  return `<section class="mn-card"><h3>Lou’s cars</h3><ul>${cars.map((c) => `<li><i class="mn-dot" style="background:${hex(c.color)}"></i><span><b>${esc(modelOf(c.model)!.name)}</b><small>${c.miles.toFixed(1)} miles${c.damage ? `, ${c.damage} % banged up` : ''}</small></span>${btn(`bring:${c.id}`, 'Bring it here')}</li>`).join('')}</ul></section>`;
}

function dealer(s: Look, h: MoneyHooks): string {
  const b = h.bank(), cash = h.cash(), have = purse(b, cash), cars = h.cars();
  const m = s.model ? modelOf(s.model) : undefined;
  // Tesla sells its own and nothing else
  const sold = s.title.startsWith('Tesla') ? MODELS.filter((q) => q.name.startsWith('Tesla')) : MODELS;
  if (!m) {
    const mine = cars.map((c) => {
      const fix = repairPrice(c), owed = owedOn(b, c.id), w = worth(c);
      return `<li><i class="mn-dot" style="background:${hex(c.color)}"></i><span><b>${esc(modelOf(c.model)!.name)}</b><small>worth ${usd(w)}${owed ? `, ${usd(owed)} of it the bank’s` : ''}</small></span>${fix ? btn(`fix:${c.id}`, `Repair ${usd(fix)}`, have >= fix ? '' : ' disabled') : ''}${btn(`sell:${c.id}`, `Sell`, cash + w - owed >= 0 ? '' : ' disabled')}</li>`;
    });
    return `<p class="mn-have">He can spend ${usd(have)}${b.open ? '' : '. With a bank account he could pay the rest by the month.'}</p>
      <div class="mn-lot">${sold.map((q, i) => `<button type="button" class="mn-model" data-act="see:${q.id}"${i === 0 ? ' data-pad-first' : ''}>${side(q, q.colors[0])}<b>${esc(q.name)}</b><em>${usd(q.price)}</em></button>`).join('')}</div>
      ${mine.length ? `<section class="mn-card"><h3>Lou’s cars</h3><ul>${mine.join('')}</ul></section>` : ''}`;
  }
  const o = offer(b, 'auto', m.price, Math.ceil(m.price * s.down), s.months);
  const terms = !b.open
    ? '<p>By the month needs a bank account. Any bank or casino cash machine opens one.</p>'
    : `<h3>Down</h3><div class="mn-row mn-seg">${[0.1, 0.2, 0.5].map((d) => btn(`down:${d}`, usd(Math.ceil(m.price * d)), s.down === d ? ' aria-pressed="true"' : '')).join('')}</div>
      <h3>Months</h3><div class="mn-row mn-seg">${[24, 36, 48, 60].map((n) => btn(`months:${n}`, `${n}`, s.months === n ? ' aria-pressed="true"' : '')).join('')}</div>
      <p class="mn-terms">${o.ok ? `<b>${usd(o.pay)}</b> a month at ${(o.rate * 100).toFixed(1)} %` : esc(o.why)}</p>${btn('finance', `Drive off for ${usd(o.down)}`, o.ok && have >= o.down ? '' : ' disabled')}`;
  return `<div class="mn-one">${side(m, s.color)}<div><h3>${esc(m.name)}</h3><p>${esc(m.say)}</p><div class="mn-row">${m.colors.map((c) => `<button type="button" class="mn-dot mn-dot--pick" data-act="color:${c}" style="background:${hex(c)}" aria-label="Color ${hex(c)}"${c === s.color ? ' aria-pressed="true"' : ''}></button>`).join('')}</div></div></div>
    <section class="mn-card">${btn('buy', `Pay ${usd(m.price)} now`, have >= m.price ? ' data-pad-first' : ' disabled')}${terms}</section>${btn('back', 'All cars', have >= m.price ? '' : ' data-pad-first')}`;
}

/** The side of a car, drawn from its shape: roof, hood and tail heights by kind. */
function side(m: Model, color: number): string {
  const P: Record<string, [string, string]> = {
    sedan: ['M6 34 Q7 27 18 25 L32 24 Q42 13 54 13 L72 13 Q84 14 92 24 L108 26 Q115 28 114 36 L6 36Z', 'M37 24 Q45 16 54 16 L61 16 61 24ZM64 16 L72 16 Q80 17 86 24 L64 24Z'],
    suv: ['M6 34 Q6 24 18 22 L30 21 Q38 9 48 9 L92 9 Q104 10 110 22 L113 26 114 36 6 36Z', 'M36 21 Q42 12 49 12 L60 12 60 21ZM63 12 L82 12 82 21 63 21ZM85 12 L92 12 Q99 13 103 21 L85 21Z'],
    van: ['M6 34 Q6 24 14 21 L22 19 Q28 7 38 6 L104 6 Q111 7 112 14 L114 36 6 36Z', 'M27 19 Q32 9 39 9 L48 9 48 19Z'],
    pickup: ['M6 34 Q6 25 16 23 L30 22 Q38 10 46 10 L64 10 Q69 11 69 22 L113 22 114 36 6 36Z', 'M35 22 Q41 13 47 13 L52 13 52 22ZM55 13 L63 13 Q66 14 66 22 L55 22Z'],
    limo: ['M4 34 Q5 27 14 25 L24 24 Q32 14 42 14 L92 14 Q100 15 105 24 L113 26 Q118 28 117 36 L4 36Z', 'M29 24 Q35 17 42 17 L48 17 48 24ZM51 17 L68 17 68 24 51 24ZM71 17 L91 17 Q97 18 100 24 L71 24Z'],
    moto: ['M34 30 L46 20 60 18 78 19 88 14 94 15 86 26 74 34 48 35Z', 'M84 10 L90 9 91 13 86 14Z'],
    cobra: ['M8 34 Q8 26 22 24 L56 23 60 17 63 17 62 23 80 23 Q104 24 112 30 L112 36 8 36Z', 'M56 23 L60 16 62 16 60 23Z'],
    gt40: ['M6 35 Q8 28 24 27 L40 25 Q50 17 62 17 L70 17 Q96 22 112 25 L113 36 6 36Z', 'M43 25 Q51 19 60 19 L66 19 67 25Z'],
    roadster: ['M6 34 Q12 28 30 25 Q46 15 62 15 Q84 16 100 23 L114 22 112 36 6 36Z', 'M36 25 Q48 17 61 17 Q78 18 88 24Z'],
  };
  const [body, glass] = P[m.kind === 'sport' || m.kind === 'gt500' ? 'sport' : m.kind] ?? ['M6 34 Q8 27 24 26 L42 24 Q52 15 64 15 L72 15 Q88 17 100 24 L112 24 114 36 6 36Z', 'M46 24 Q54 18 63 18 L68 18 69 24ZM72 18 Q83 19 91 24 L72 24Z'];
  const stripes = m.kind === 'gt500' || m.kind === 'cobra' ? '<path d="M12 31 H108" stroke="#fff" stroke-width="1.6" opacity=".85"/>' : '';
  const w = m.kind === 'moto' ? [32, 90] : m.kind === 'limo' ? [23, 97] : [28, 91];
  return `<svg viewBox="0 0 120 46" class="mn-side" aria-hidden="true"><path d="${body}" fill="${hex(color)}" stroke="rgba(255,255,255,.35)" stroke-width=".7"/><path d="${glass}" fill="#1a2330"/>${stripes}${w.map((x) => `<circle cx="${x}" cy="36" r="7.6" fill="#0b0c10"/><circle cx="${x}" cy="36" r="4.4" fill="#9aa1ad"/>`).join('')}</svg>`;
}

function act(a: string, s: Look, h: MoneyHooks): void {
  const b = h.bank(), [verb, arg = ''] = a.split(':'), cash = h.cash();
  const done = (say: string, kind: 'cash' | 'no' | 'tap' = 'cash'): void => {
    s.say = say;
    h.sound(kind);
    if (kind !== 'no') h.changed();
  };
  switch (verb) {
    case 'open':
      openAccount(b);
      return done('Account opened. The debit card is in his collar.');
    case 'in': {
      const left = deposit(b, cash, arg === 'all' ? cash : Number(arg));
      h.setCash(left);
      return done(`${usd(cash - left)} in the bank.`);
    }
    case 'out': {
      const fee = s.view === 'atm' ? ATM_FEE : 0, got = withdraw(b, cash, arg === 'all' ? b.checking - fee : Number(arg), fee);
      h.setCash(got);
      return done(`${usd(got - cash)} in his paw.`);
    }
    case 'with':
      b.payWith = arg as PayWith;
      return done(arg === 'cash' ? 'Cash it is.' : `The ${arg} card pays first, then his cash.`, 'tap');
    case 'card':
      return done(`Paid ${usd(payCard(b))} on the card.`);
    case 'limit':
      takeCard(b);
      return done(`A limit of ${usd(b.limit)}. ${usd(room(b))} of it is free.`);
    case 'catch': {
      const n = catchUp(b, arg);
      return n ? done(`${usd(n)} paid. All caught up.`) : done('Not enough in checking.', 'no');
    }
    case 'off':
      return payOff(b, arg) ? done('Paid off. That one is all his.') : done('Not enough in checking.', 'no');
    case 'sign': {
      const house = s.desk!.house!, got = sign(b, h.markers(), house, h.played(house), Number(arg));
      if (!got) return done('Not this time.', 'no');
      h.setCash(cash + got);
      return done(`One paw print on the line, and ${usd(got)} in chips that spend like cash.`);
    }
    case 'redeem': {
      const house = a.slice(7), left = payMarker(b, h.markers(), house, cash);
      if (left === null) return done('Not enough on him or in checking.', 'no');
      h.setCash(left);
      return done(`Paid. ${house} tears up the check and likes him again.`);
    }
    case 'fine': {
      const r = h.fine(arg);
      return done(r.say, r.ok ? undefined : 'no');
    }
    case 'see': {
      s.model = arg;
      s.color = modelOf(arg)!.colors[0];
      return done('', 'tap');
    }
    case 'rent': {
      const [, id, n] = a.split(':'), no = s.desk!.rent(id, Number(n));
      return no ? done(no, 'no') : done('Two key cards, in case he loses one. He will.');
    }
    case 'home':
    case 'mortgage': {
      const q = homeOf(arg)!, d = verb === 'home' ? buyHome(b, h.homes(), cash, q) : mortgage(b, h.homes(), cash, q, Math.ceil(q.buy * Math.max(0.2, s.down)), Math.max(120, s.months));
      if (!d.ok) return done(d.why, 'no');
      h.setCash(d.cash);
      h.toast(`Lou has a home: ${q.hotel}, ${q.name}!`);
      return done('The keys are his. Nobody asks for a deposit for the cat.');
    }
    case 'unhome': {
      const q = homeOf(arg)!, left = sellHome(b, h.homes(), cash, arg);
      if (left === null) return done('He owes more on it than it brings.', 'no');
      h.setCash(left);
      return done(`Sold: ${q.hotel}. ${left >= cash ? `${usd(left - cash)} for him.` : `He paid the last ${usd(cash - left)} of the loan.`}`);
    }
    case 'up':
    case 'desk':
      done('', 'tap');
      (document.getElementById('money-dialog') as HTMLDialogElement | null)?.close();
      if (verb === 'up') s.desk!.up(arg);
      else s.desk!.shop?.();
      return;
    case 'back':
      s.model = null;
      return done('', 'tap');
    case 'color':
      s.color = Number(arg);
      return done('', 'tap');
    case 'down':
      s.down = Number(arg);
      return done('', 'tap');
    case 'months':
      s.months = Number(arg);
      return done('', 'tap');
    case 'buy':
    case 'finance': {
      const m = modelOf(s.model!)!, d = verb === 'buy' ? buy(b, h.cars(), cash, m, s.color) : finance(b, h.cars(), cash, m, s.color, Math.ceil(m.price * s.down), s.months);
      if (!d.ok) return done(d.why, 'no');
      h.setCash(d.cash);
      s.model = null;
      const given = h.deliver(d.car.id);
      h.toast(given.show ? given.say : `Lou bought a ${m.name}!`);
      done(`Keys in paw. ${given.say}`);
      if (given.show) (document.getElementById('money-dialog') as HTMLDialogElement | null)?.close();
      return;
    }
    case 'sell': {
      const c = h.cars().find((q) => q.id === arg)!, name = modelOf(c.model)!.name, left = sell(b, h.cars(), cash, arg);
      if (left === null) return done('He owes more on it than it brings.', 'no');
      h.setCash(left);
      return done(`Sold: ${name}. ${left >= cash ? `${usd(left - cash)} for him.` : `He paid the last ${usd(cash - left)} of the loan.`}`);
    }
    case 'fix': {
      const c = h.cars().find((q) => q.id === arg)!, left = pay(b, cash, repairPrice(c), 'Body shop');
      if (left === null) return done('Not enough for that.', 'no');
      h.setCash(left);
      h.mend(arg);
      return done('Not a scratch on it.');
    }
    case 'bring':
      return done(h.bring(arg), 'tap');
  }
}

/** The window for a machine, a branch or a dealer. */
export function openMoney(view: MoneyView, title: string, h: MoneyHooks, desk?: Desk): void {
  let d = document.getElementById('money-dialog') as HTMLDialogElement | null;
  if (!d) {
    d = document.createElement('dialog');
    d.id = 'money-dialog';
    d.className = 'casino-dialog money-dialog';
    d.setAttribute('closedby', 'any');
    d.setAttribute('aria-labelledby', 'money-title');
    document.body.append(d);
    d.addEventListener('click', (e) => {
      if (e.target === d) d!.close();
    });
  }
  const sub = view === 'atm' ? 'Cash machine' : view === 'cage' ? 'Chips in, chips out, and a line of credit' : view === 'bank' ? 'Checking, cards and loans' : view === 'hotel' ? 'Checking in? Is the cat on the reservation?' : view === 'home' ? (desk?.homes?.some((q) => q.walkIn) ? 'A house of his own' : 'A home up there, for sale') : 'Cars to own, not to steal';
  d.innerHTML = `<div class="casino-header"><div><h1 id="money-title">${esc(title)}</h1><p class="casino-sub">${sub}</p></div></div><div class="mn-body"></div><form method="dialog" class="casino-footer"><button type="submit" class="action-btn">${view === 'dealer' ? 'Just looking' : 'Done'}</button></form>`;
  mountMoney(d.querySelector<HTMLElement>('.mn-body')!, view, title, h, desk);
  if (!d.open) d.showModal();
}
