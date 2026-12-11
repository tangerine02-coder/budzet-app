import type { ISODate, MonthKey } from '../types';

const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function today(): ISODate {
  return toISODate(new Date());
}

export function monthOf(date: ISODate): MonthKey {
  return date.slice(0, 7);
}

export function currentMonth(): MonthKey {
  return monthOf(today());
}

export function parseMonth(m: MonthKey): { year: number; month: number } {
  const [y, mo] = m.split('-').map(Number);
  return { year: y, month: mo }; // month 1–12
}

export function addMonths(m: MonthKey, delta: number): MonthKey {
  const { year, month } = parseMonth(m);
  const idx = year * 12 + (month - 1) + delta;
  return `${Math.floor(idx / 12)}-${pad((idx % 12) + 1)}`;
}

/** Liczba miesięcy od `a` do `b` (b - a). */
export function monthsBetween(a: MonthKey, b: MonthKey): number {
  const pa = parseMonth(a);
  const pb = parseMonth(b);
  return (pb.year - pa.year) * 12 + (pb.month - pa.month);
}

export function daysInMonth(m: MonthKey): number {
  const { year, month } = parseMonth(m);
  return new Date(year, month, 0).getDate();
}

/** Data w danym miesiącu dla „dnia płatności” — 31 w lutym staje się ostatnim dniem lutego. */
export function dateInMonth(m: MonthKey, day: number): ISODate {
  const d = Math.min(Math.max(1, day), daysInMonth(m));
  return `${m}-${pad(d)}`;
}

export function addDays(date: ISODate, delta: number): ISODate {
  const [y, mo, d] = date.split('-').map(Number);
  return toISODate(new Date(y, mo - 1, d + delta));
}

export function diffDays(a: ISODate, b: ISODate): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}

const MONTHS_NOM = [
  'styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec',
  'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień',
];
const MONTHS_GEN = [
  'stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca',
  'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia',
];
const WEEKDAYS_SHORT = ['nd', 'pn', 'wt', 'śr', 'cz', 'pt', 'sb'];

/** „październik 2026” */
export function formatMonth(m: MonthKey, withYear = true): string {
  const { year, month } = parseMonth(m);
  const name = MONTHS_NOM[month - 1];
  return withYear ? `${name} ${year}` : name;
}

/** „października” */
export function formatMonthGenitive(m: MonthKey): string {
  return MONTHS_GEN[parseMonth(m).month - 1];
}

/** „7 października” albo „7 października 2027”, gdy inny rok niż bieżący. */
export function formatDate(date: ISODate, opts: { year?: boolean } = {}): string {
  const [y, m, d] = date.split('-').map(Number);
  const showYear = opts.year ?? y !== new Date().getFullYear();
  return `${d} ${MONTHS_GEN[m - 1]}${showYear ? ` ${y}` : ''}`;
}

/** „12.10” — krótka data do gęstych list (rok widać w nagłówku wiersza). */
export function formatShortDate(date: ISODate): string {
  const [, m, d] = date.split('-');
  return `${Number(d)}.${m}`;
}

export function weekdayShort(date: ISODate): string {
  const [y, m, d] = date.split('-').map(Number);
  return WEEKDAYS_SHORT[new Date(y, m - 1, d).getDay()];
}

/** „dziś”, „jutro”, „za 3 dni”, „2 dni temu” */
export function relativeDay(date: ISODate, from: ISODate = today()): string {
  const n = diffDays(from, date);
  if (n === 0) return 'dziś';
  if (n === 1) return 'jutro';
  if (n === -1) return 'wczoraj';
  if (n > 1) return `za ${n} dni`;
  return `${-n} dni temu`;
}
