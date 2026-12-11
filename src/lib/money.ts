import type { Grosze } from '../types';

const formatter = new Intl.NumberFormat('pl-PL', {
  style: 'currency',
  currency: 'PLN',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatterRound = new Intl.NumberFormat('pl-PL', {
  style: 'currency',
  currency: 'PLN',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** 123456 → „1234,56 zł” (Intl dla pl-PL nie grupuje liczb 4-cyfrowych — tak jest poprawnie po polsku). */
export function formatMoney(gr: Grosze, opts: { round?: boolean; sign?: boolean } = {}): string {
  const value = gr / 100;
  const text = (opts.round ? formatterRound : formatter).format(Math.abs(value));
  if (opts.sign && gr !== 0) return `${gr > 0 ? '+' : '−'}${text}`;
  return gr < 0 ? `−${text}` : text;
}

/** Wpis użytkownika → grosze. Akceptuje „12,5”, „12.50”, „1 234,99”. Zwraca null przy błędzie. */
export function parseMoney(input: string): Grosze | null {
  const cleaned = input.replace(/\s| |zł/gi, '').replace(',', '.');
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const [whole, frac = ''] = cleaned.split('.');
  return Number(whole) * 100 + Number((frac + '00').slice(0, 2));
}

/** Grosze → tekst do pola formularza: 1250 → „12,50”. */
export function moneyToInput(gr: Grosze | undefined): string {
  if (gr === undefined || Number.isNaN(gr)) return '';
  const whole = Math.floor(gr / 100);
  const frac = gr % 100;
  return frac === 0 ? String(whole) : `${whole},${String(frac).padStart(2, '0')}`;
}

/** Numer konta w czytelnych grupach: „12 3456 7890 …”. */
export function formatAccount(nr: string): string {
  const digits = nr.replace(/\s/g, '');
  if (/^PL/i.test(digits)) return digits.slice(0, 2).toUpperCase() + ' ' + formatAccount(digits.slice(2));
  if (!/^\d{26}$/.test(digits)) return nr;
  return digits.slice(0, 2) + ' ' + digits.slice(2).replace(/(\d{4})(?=\d)/g, '$1 ');
}
