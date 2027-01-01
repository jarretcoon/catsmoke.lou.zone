/**
 * Lou's bank, the rules of it: a checking account with a debit card, a credit card with a limit and a statement, loans for cars and homes, and the credit score that decides about both.
 * Whole dollars. A bank month is twenty minutes of play (nothing happens while he is away): once a month the card's statement and every loan's payment come out of checking by themselves.
 * Nothing here knows about the page: the screens are bankUi.ts, the tests run this file in Node.
 */
export const MONTH = 1200;
/** What a machine that is not in a branch keeps for itself. */
export const ATM_FEE = 3;
/** A year's interest on what is left on the card after a statement. */
export const CARD_APR = 0.24;
const SCORE: readonly [number, number] = [300, 850];

export type PayWith = 'cash' | 'debit' | 'credit';
export interface Loan {
  /** The car or home it bought. */
  id: string;
  kind: 'auto' | 'home';
  name: string;
  /** Still owed, the rate a year, the payment a month, and the months to go. */
  owed: number;
  rate: number;
  pay: number;
  left: number;
  /** Payments missed one after the other. */
  missed: number;
}
export interface Bank {
  open: boolean;
  checking: number;
  payWith: PayWith;
  /** 0: he has no credit card. */
  limit: number;
  owed: number;
  score: number;
  loans: Loan[];
  /** Seconds of play into this month. */
  t: number;
  months: number;
  /** The latest first: what, and how much came in (or went out, below 0). */
  history: Array<[string, number]>;
}
export const newBank = (): Bank => ({ open: false, checking: 0, payWith: 'cash', limit: 0, owed: 0, score: 640, loans: [], t: 0, months: 0, history: [] });

const whole = (n: number): number => Math.max(0, Math.floor(Number.isFinite(n) ? n : 0));
const note = (b: Bank, what: string, n: number): void => {
  b.history.unshift([what, n]);
  b.history.length = Math.min(b.history.length, 24);
};
const mark = (b: Bank, by: number): void => {
  b.score = Math.round(Math.min(SCORE[1], Math.max(SCORE[0], b.score + by)));
};

/** Somebody he owes tells the bank. */
export const reported = (b: Bank, by: number): void => void (b.open && mark(b, by));

export function openAccount(b: Bank): void {
  if (b.open) return;
  b.open = true;
  b.payWith = 'debit';
  note(b, 'Account opened', 0);
}

/** Puts up to `n` of his cash in. Returns the cash he has left. */
export function deposit(b: Bank, cash: number, n: number): number {
  const m = Math.min(whole(n), whole(cash));
  if (!b.open || !m) return cash;
  b.checking += m;
  note(b, 'Deposit', m);
  return cash - m;
}
/** Takes up to `n` out, `fee` on top. Returns the cash he has then. */
export function withdraw(b: Bank, cash: number, n: number, fee = 0): number {
  const m = Math.min(whole(n), b.checking - fee);
  if (!b.open || m <= 0) return cash;
  b.checking -= m + fee;
  note(b, fee ? `Cash machine, $${fee} fee` : 'Withdrawal', -(m + fee));
  return cash + m;
}

/** What is left on the credit card. */
export const room = (b: Bank): number => Math.max(0, b.limit - b.owed);
/** What he can spend in a shop: his cash and the card he pays with. */
export const purse = (b: Bank, cash: number): number => cash + (!b.open || b.payWith === 'cash' ? 0 : b.payWith === 'credit' ? room(b) : b.checking);
/** Pays `n` in a shop: with the card he pays with as far as it goes, then in cash (with `cash`: only that, and nothing on a card). Returns the cash he has left, or null when it is not enough. */
export function pay(b: Bank, cash: number, n: number, what = 'Purchase'): number | null {
  const m = Math.max(0, Math.ceil(n));
  if (m > purse(b, cash)) return null;
  const card = !b.open || b.payWith === 'cash' ? 0 : Math.min(m, b.payWith === 'credit' ? room(b) : b.checking);
  if (card) {
    if (b.payWith === 'credit') b.owed += card;
    else b.checking -= card;
    note(b, what, -card);
  }
  return cash - (m - card);
}

/** The limit he would get, or 0. */
export const cardOffer = (b: Bank): number => (!b.open || b.score < 600 ? 0 : Math.min(25000, Math.round((500 + (b.score - 600) * 45) / 100) * 100));
export function takeCard(b: Bank): boolean {
  const limit = cardOffer(b);
  if (limit <= b.limit) return false;
  if (!b.limit) mark(b, -5); // (they looked him up)
  b.limit = limit;
  return true;
}
/** Pays the card from checking. */
export function payCard(b: Bank, n = b.owed): number {
  const m = Math.min(whole(n), b.owed, b.checking);
  if (!m) return 0;
  b.checking -= m;
  b.owed -= m;
  note(b, 'Credit card payment', -m);
  return m;
}

export interface Offer {
  ok: boolean;
  /** Why not, in the bank's words. */
  why: string;
  price: number;
  down: number;
  rate: number;
  months: number;
  pay: number;
}
export const LEAST_DOWN = { auto: 0.1, home: 0.2 } as const;
const MOST_MONTHS = { auto: 60, home: 240 } as const;
/** What the bank says to a loan for something that costs `price`, `down` of it paid at once. */
export function offer(b: Bank, kind: Loan['kind'], price: number, down: number, months: number): Offer {
  const p = whole(price), d = Math.min(p, whole(down)), n = Math.max(1, Math.min(MOST_MONTHS[kind], Math.round(months))), good = (Math.min(820, Math.max(500, b.score)) - 500) / 320;
  const rate = Math.round((kind === 'auto' ? 0.185 - 0.135 * good : 0.098 - 0.038 * good) * 1000) / 1000, r = rate / 12, owed = p - d;
  const pay = owed <= 0 ? 0 : Math.ceil((owed * r) / (1 - (1 + r) ** -n));
  const say = (why: string): Offer => ({ ok: !why, why, price: p, down: d, rate, months: n, pay });
  if (!b.open) return say('Open an account first.');
  if (b.score < 540) return say(`Your score is ${b.score}. Come back at 540: pay on time for a while.`);
  if (b.loans.some((l) => l.missed)) return say('Catch up on the payments you missed first.');
  if (d < Math.ceil(p * LEAST_DOWN[kind])) return say(`Put down at least $${Math.ceil(p * LEAST_DOWN[kind]).toLocaleString('en-US')}.`);
  if (b.loans.filter((l) => l.kind === kind).length >= (kind === 'auto' ? 3 : 2)) return say(kind === 'auto' ? 'Three car loans are the most we do.' : 'Two mortgages are the most we do.');
  return say('');
}
/** Signs it. The down payment is the caller's to collect. */
export function borrow(b: Bank, o: Offer, kind: Loan['kind'], id: string, name: string): boolean {
  if (!o.ok || o.down >= o.price) return false;
  b.loans.push({ id, kind, name, owed: o.price - o.down, rate: o.rate, pay: o.pay, left: o.months, missed: 0 });
  mark(b, -8);
  note(b, `Loan: ${name}`, 0);
  return true;
}
/** Pays all of a loan off from checking. */
export function payOff(b: Bank, id: string): boolean {
  const l = b.loans.find((q) => q.id === id);
  if (!l || b.checking < Math.ceil(l.owed)) return false;
  b.checking -= Math.ceil(l.owed);
  note(b, `Paid off: ${l.name}`, -Math.ceil(l.owed));
  b.loans = b.loans.filter((q) => q !== l);
  mark(b, 15);
  return true;
}
/** What he owes on something (it is sold: the bank is paid first). */
export const owedOn = (b: Bank, id: string): number => Math.ceil(b.loans.find((l) => l.id === id)?.owed ?? 0);
/** It is sold or gone, and so is its loan. */
export function settle(b: Bank, id: string): void {
  b.loans = b.loans.filter((l) => l.id !== id);
}

/** What he is behind with on one of them: what he missed, or all of it if that is less. */
export function behind(b: Bank, id: string): number {
  const l = b.loans.find((q) => q.id === id);
  return l?.missed ? Math.min(Math.ceil(l.owed), l.pay * l.missed) : 0;
}
/** He makes up for it, out of checking or (`from` cash) to whoever came for it: how much, or 0 when it cannot be done. */
export function catchUp(b: Bank, id: string, from: 'checking' | 'cash' = 'checking'): number {
  const l = b.loans.find((q) => q.id === id), n = behind(b, id);
  if (!l || !n || (from === 'checking' && b.checking < n)) return 0;
  if (from === 'checking') b.checking -= n;
  l.owed = Math.max(0, l.owed - n);
  l.left = Math.max(1, l.left - l.missed);
  l.missed = 0;
  note(b, `Caught up: ${l.name}`, from === 'checking' ? -n : 0);
  mark(b, 8);
  if (l.owed < 1) b.loans = b.loans.filter((q) => q !== l);
  return n;
}
/** The bank has it back. */
export function surrender(b: Bank, id: string): void {
  const l = b.loans.find((q) => q.id === id);
  if (!l) return;
  b.loans = b.loans.filter((q) => q !== l);
  mark(b, -60);
  note(b, `Taken back: ${l.name}`, 0);
}

export type BankEvent = { kind: 'paid' | 'missed' | 'taken' | 'cleared' | 'card' | 'cardMissed'; id: string; name: string; n: number };
/** `dt` seconds of play. What happened at the end of a month, if one ended. */
export function tick(b: Bank, dt: number): BankEvent[] {
  if (!b.open) return [];
  b.t += dt;
  if (b.t < MONTH) return [];
  b.t -= MONTH;
  b.months++;
  const out: BankEvent[] = [];
  let clean = true;
  for (const l of [...b.loans]) {
    l.owed += (l.owed * l.rate) / 12;
    const due = Math.min(Math.ceil(l.owed), l.pay * (1 + l.missed));
    if (b.checking >= due) {
      b.checking -= due;
      l.owed = Math.max(0, l.owed - due);
      l.missed = 0;
      l.left--;
      note(b, `Payment: ${l.name}`, -due);
      if (l.owed < 1) {
        b.loans = b.loans.filter((q) => q !== l);
        mark(b, 20);
        out.push({ kind: 'cleared', id: l.id, name: l.name, n: due });
      } else {
        mark(b, 5);
        out.push({ kind: 'paid', id: l.id, name: l.name, n: due });
      }
      continue;
    }
    clean = false;
    l.missed++;
    mark(b, -35);
    if (l.missed >= 3) {
      // three in a row: the bank comes for it. (A home is gone at once; for a car somebody has to come, and it is Lou's until he has: `surrender`.)
      if (l.kind === 'home') surrender(b, l.id);
      out.push({ kind: 'taken', id: l.id, name: l.name, n: 0 });
    } else out.push({ kind: 'missed', id: l.id, name: l.name, n: due });
  }
  if (b.owed > 0) {
    const least = Math.min(b.owed, Math.max(25, Math.ceil(b.owed * 0.05)));
    if (b.checking >= least) {
      payCard(b, least);
      mark(b, b.owed > b.limit / 2 ? 1 : 4);
      out.push({ kind: 'card', id: 'card', name: 'Credit card', n: least });
    } else {
      clean = false;
      mark(b, -25);
      out.push({ kind: 'cardMissed', id: 'card', name: 'Credit card', n: least });
    }
    b.owed += Math.ceil((b.owed * CARD_APR) / 12);
  }
  if (clean && !b.loans.length && !b.owed) mark(b, 1);
  return out;
}

const str = (v: unknown, n: number): string => (typeof v === 'string' ? v.slice(0, n) : '');
const count = (v: unknown, max = 1e12): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : 0);
/** A bank out of a save, every field checked. */
export function readBank(v: unknown): Bank {
  const b = newBank();
  if (!v || typeof v !== 'object') return b;
  const r = v as Record<string, unknown>;
  b.open = r.open === true;
  b.checking = Math.floor(count(r.checking));
  b.payWith = r.payWith === 'debit' || r.payWith === 'credit' ? r.payWith : 'cash';
  b.limit = Math.floor(count(r.limit, 25000));
  b.owed = Math.floor(count(r.owed, 1e6));
  b.score = Math.round(Math.min(SCORE[1], Math.max(SCORE[0], count(r.score) || b.score)));
  b.t = Math.min(MONTH, count(r.t));
  b.months = Math.floor(count(r.months, 1e6));
  if (Array.isArray(r.loans))
    for (const q of r.loans.slice(0, 8) as Array<Record<string, unknown>>) {
      const id = str(q?.id, 60), owed = count(q?.owed), pay = Math.ceil(count(q?.pay));
      if (id && owed >= 1 && pay >= 1) b.loans.push({ id, kind: q.kind === 'home' ? 'home' : 'auto', name: str(q.name, 60) || 'Loan', owed, rate: count(q.rate, 0.4), pay, left: Math.round(count(q.left, 240)), missed: Math.round(count(q.missed, 2)) });
    }
  if (Array.isArray(r.history)) for (const h of r.history.slice(0, 24)) if (Array.isArray(h) && typeof h[0] === 'string' && Number.isFinite(h[1])) b.history.push([h[0].slice(0, 80), h[1]]);
  return b;
}
