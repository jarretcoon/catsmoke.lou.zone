/**
 * Markers: what a casino lends Lou at its cage, as it is done in Las Vegas. A marker is a check on his own bank account that the house holds for a while, without interest. Paid back in
 * time it never sees the bank. After that the house cashes it: out of checking, or it bounces, and a bad check to a casino is a crime in Nevada.
 * Pure (checks/unit/casinocredit.test.mjs); money.ts tells him, moneyUi.ts is the window. Whole dollars, seconds of play.
 */
import type { Bank } from './bank.ts';

export interface Marker {
  /** The casino, as its tables are called. */
  house: string;
  owed: number;
  /** Until something happens: the house cashes it, the county writes a warrant, an officer knows his face. */
  left: number;
  state: 'held' | 'bounced' | 'warrant';
}
/** How long a house waits, and its call before that; from the bounce to the warrant; and from one officer who knows him to the next. */
export const HELD_S = 1800, CALL_S = 300, NOTICE_S = 600, KNOWN_S = 420;
/** What the bank and the county add when it bounces. */
export const BOUNCE_FEE = 35;
export const COUNTY_SHARE = 0.1;
export const AMOUNTS = [500, 1000, 2500, 5000, 10000] as const;

/** How much a house lends him: some for anybody with a fair name at the bank, more for what he has played there. Nothing anywhere while one is unpaid past its day. */
export function creditLine(b: Bank, played: number, all: readonly Marker[]): { most: number; why: string } {
  if (!b.open) return { most: 0, why: 'A marker is a check, and Lou has no bank account to write one on. Any cash machine opens one.' };
  const late = all.find((m) => m.state !== 'held');
  if (late) return { most: 0, why: `The computer knows about the one at ${late.house}. Pay that first.` };
  if (b.score < 560) return { most: 0, why: `His credit score is ${b.score}. The house likes 560 and up.` };
  const good = b.score >= 740 ? 2 : b.score >= 660 ? 1.4 : 1;
  const most = Math.min(10000, Math.floor(((500 + (played > 0 ? played : 0) * 0.5) * good) / 500) * 500);
  return { most, why: '' };
}
export const markerAt = (all: readonly Marker[], house: string): Marker | undefined => all.find((m) => m.house === house);
/** The tables of a house that holds a bad check of his are closed to him. */
export const barred = (all: readonly Marker[], house: string): boolean => all.some((m) => m.house === house && m.state !== 'held');

/** He signs. The chips, or 0 when it does not. */
export function sign(b: Bank, all: Marker[], house: string, played: number, n: number): number {
  if (!house || markerAt(all, house) || !(n > 0) || n > creditLine(b, played, all).most) return 0;
  all.push({ house, owed: Math.floor(n), left: HELD_S, state: 'held' });
  return Math.floor(n);
}
/** It is paid, by whatever means: gone. In time, the bank hears good of him. */
export function redeem(b: Bank, all: Marker[], house: string): void {
  const m = markerAt(all, house);
  if (!m) return;
  all.splice(all.indexOf(m), 1);
  if (b.open) {
    b.score = Math.min(850, b.score + (m.state === 'held' ? 6 : 0));
    b.history.unshift([`Marker paid: ${house}`, 0]);
    b.history.length = Math.min(b.history.length, 24);
  }
}

export type MarkerEvent = { kind: 'call' | 'cashed' | 'bounced' | 'warrant' | 'known'; house: string; n: number };
/** `dt` seconds of play; `free`: an officer could see him now (outdoors, not in a cell, not chased already). */
export function tickMarkers(b: Bank, all: Marker[], dt: number, free: boolean): MarkerEvent[] {
  const out: MarkerEvent[] = [];
  for (const m of [...all]) {
    const before = m.left;
    m.left -= dt;
    if (m.state === 'held' && before > CALL_S && m.left <= CALL_S) out.push({ kind: 'call', house: m.house, n: m.owed });
    if (m.left > 0) continue;
    if (m.state === 'held') {
      if (b.open && b.checking >= m.owed) {
        b.checking -= m.owed;
        b.history.unshift([`Marker cashed: ${m.house}`, -m.owed]);
        b.history.length = Math.min(b.history.length, 24);
        all.splice(all.indexOf(m), 1);
        out.push({ kind: 'cashed', house: m.house, n: m.owed });
        continue;
      }
      b.score = Math.max(300, b.score - 50);
      m.owed += BOUNCE_FEE;
      m.state = 'bounced';
      m.left = NOTICE_S;
      out.push({ kind: 'bounced', house: m.house, n: m.owed });
    } else if (m.state === 'bounced') {
      m.owed += Math.ceil(m.owed * COUNTY_SHARE);
      m.state = 'warrant';
      m.left = KNOWN_S / 3;
      out.push({ kind: 'warrant', house: m.house, n: m.owed });
    } else if (free) {
      m.left = KNOWN_S;
      out.push({ kind: 'known', house: m.house, n: m.owed });
    } else m.left = 0; // (the next time he shows his face)
  }
  return out;
}

/** Markers out of a save, every field checked. */
export function readMarkers(v: unknown): Marker[] {
  if (!Array.isArray(v)) return [];
  const out: Marker[] = [];
  for (const q of v.slice(0, 40) as Array<Record<string, unknown> | null>) {
    const house = typeof q?.house === 'string' ? q.house.slice(0, 60) : '', owed = Math.floor(Number(q?.owed)), left = Number(q?.left);
    if (!house || !(owed > 0) || owed > 1e6 || markerAt(out, house)) continue;
    out.push({ house, owed, left: Number.isFinite(left) ? Math.min(HELD_S, Math.max(0, left)) : HELD_S, state: q?.state === 'bounced' || q?.state === 'warrant' ? q.state : 'held' });
  }
  return out;
}

/** He pays one off, his cash first and checking for the rest: the cash he is left with, or null when both together do not do it. */
export function payMarker(b: Bank, all: Marker[], house: string, cash: number): number | null {
  const m = markerAt(all, house);
  if (!m) return cash;
  const inBank = b.open ? b.checking : 0;
  if (cash + inBank < m.owed) return null;
  const off = Math.max(0, m.owed - cash);
  b.checking -= off;
  const left = cash - (m.owed - off);
  redeem(b, all, house);
  return left;
}
