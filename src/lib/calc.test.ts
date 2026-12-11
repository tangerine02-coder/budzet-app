import { describe, expect, it } from 'vitest';
import type { Bill, Installment, Subscription, Transaction } from '../types';
import {
  billHistory,
  billIsDueInMonth,
  installmentStats,
  monthTotals,
  nextSubscriptionDate,
  obligationsForMonth,
  upcomingObligations,
} from './calc';
import { addMonths, dateInMonth, monthsBetween, relativeDay } from './dates';
import { formatAccount, moneyToInput, parseMoney } from './money';

const base = { createdAt: '', updatedAt: '' };

const bill = (over: Partial<Bill> = {}): Bill => ({
  ...base,
  id: 'b1',
  name: 'Gaz',
  category: 'gas',
  amount: 9500,
  dueDay: 15,
  intervalMonths: 1,
  firstMonth: '2026-01',
  payment: {},
  active: true,
  payments: {},
  ...over,
});

const inst = (over: Partial<Installment> = {}): Installment => ({
  ...base,
  id: 'i1',
  name: 'Laptop',
  type: 'equipment',
  totalAmount: 480000,
  monthlyPayment: 20000,
  firstPaymentMonth: '2026-03',
  totalInstallments: 24,
  paidBefore: 0,
  dueDay: 10,
  payment: {},
  paused: false,
  payments: {},
  ...over,
});

const sub = (over: Partial<Subscription> = {}): Subscription => ({
  ...base,
  id: 's1',
  name: 'Muzyka',
  category: 'music',
  amount: 2399,
  cycle: 'monthly',
  anchorDate: '2026-01-31',
  cancelled: false,
  ...over,
});

describe('daty', () => {
  it('przesuwa miesiące przez granicę roku', () => {
    expect(addMonths('2026-11', 3)).toBe('2027-02');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(monthsBetween('2025-12', '2026-02')).toBe(2);
  });
  it('dzień 31 w lutym to ostatni dzień lutego', () => {
    expect(dateInMonth('2026-02', 31)).toBe('2026-02-28');
    expect(dateInMonth('2028-02', 31)).toBe('2028-02-29');
  });
  it('opis względny', () => {
    expect(relativeDay('2026-10-07', '2026-10-07')).toBe('dziś');
    expect(relativeDay('2026-10-10', '2026-10-07')).toBe('za 3 dni');
  });
});

describe('kwoty', () => {
  it('parsuje polski zapis', () => {
    expect(parseMoney('12,5')).toBe(1250);
    expect(parseMoney('1 234,99')).toBe(123499);
    expect(parseMoney('7')).toBe(700);
    expect(parseMoney('12,345')).toBeNull();
    expect(parseMoney('abc')).toBeNull();
  });
  it('wraca do pola formularza', () => {
    expect(moneyToInput(1250)).toBe('12,50');
    expect(moneyToInput(700)).toBe('7');
  });
  it('formatuje numer konta', () => {
    expect(formatAccount('12345678901234567890123456')).toBe('12 3456 7890 1234 5678 9012 3456');
  });
});

describe('rachunki', () => {
  it('co 2 miesiące od lutego', () => {
    const b = bill({ intervalMonths: 2, firstMonth: '2026-02' });
    expect(billIsDueInMonth(b, '2026-01')).toBe(false);
    expect(billIsDueInMonth(b, '2026-02')).toBe(true);
    expect(billIsDueInMonth(b, '2026-03')).toBe(false);
    expect(billIsDueInMonth(b, '2026-04')).toBe(true);
  });
  it('historia zwraca tylko miesiące należne', () => {
    const b = bill({ intervalMonths: 2, firstMonth: '2026-02' });
    expect(billHistory(b, '2026-10', 12).map((r) => r.month)).toEqual([
      '2026-10', '2026-08', '2026-06', '2026-04', '2026-02',
    ]);
  });
});

describe('raty', () => {
  it('liczy postęp z rat zapłaconych wcześniej i w aplikacji', () => {
    const i = inst({
      paidBefore: 5,
      payments: { '2026-08': { paidAt: '2026-08-09', amount: 20000 } },
    });
    // marzec–lipiec (5) zapłacone wcześniej, sierpień w aplikacji, wrzesień zaległy
    const s = installmentStats(i, '2026-10-05');
    expect(s.paidCount).toBe(6);
    expect(s.remainingAmount).toBe(480000 - 6 * 20000);
    expect(s.overdueCount).toBe(1);
    expect(s.next?.month).toBe('2026-09');
    expect(s.endDate).toBe('2028-02-10');
  });
  it('zakończona, gdy wszystkie raty zapłacone', () => {
    const s = installmentStats(inst({ totalInstallments: 3, paidBefore: 3 }), '2026-10-05');
    expect(s.completed).toBe(true);
    expect(s.remainingAmount).toBe(0);
  });
});

describe('subskrypcje', () => {
  it('następna płatność dla kotwicy 31.', () => {
    expect(nextSubscriptionDate(sub(), '2026-02-01')).toBe('2026-02-28');
    expect(nextSubscriptionDate(sub(), '2026-03-01')).toBe('2026-03-31');
  });
  it('roczna', () => {
    const s = sub({ cycle: 'yearly', anchorDate: '2025-05-20' });
    expect(nextSubscriptionDate(s, '2026-10-07')).toBe('2027-05-20');
  });
  it('anulowana nie ma płatności', () => {
    expect(nextSubscriptionDate(sub({ cancelled: true }), '2026-10-07')).toBeNull();
  });
});

describe('zobowiązania', () => {
  const data = {
    bills: [bill({ dueDay: 3 }), bill({ id: 'b2', name: 'Czynsz', dueDay: 10, payments: { '2026-10': { paidAt: '2026-10-01', amount: 145000 } } })],
    installments: [inst()],
    subscriptions: [sub({ anchorDate: '2026-01-12' })],
  };
  it('statusy w miesiącu', () => {
    const list = obligationsForMonth(data, '2026-10', '2026-10-07');
    const byName = Object.fromEntries(list.map((o) => [o.name, o.status]));
    expect(byName).toEqual({ Gaz: 'overdue', Czynsz: 'paid', Laptop: 'due', Muzyka: 'scheduled' });
  });
  it('najbliższe 7 dni + zaległe', () => {
    const list = upcomingObligations(data, '2026-10-07', 7);
    const names = list.map((o) => `${o.name}@${o.month}`);
    expect(names).toContain('Gaz@2026-10');
    expect(names).toContain('Gaz@2026-09'); // zaległość z poprzedniego miesiąca
    expect(names).toContain('Laptop@2026-10');
    expect(names).toContain('Muzyka@2026-10');
    expect(names).not.toContain('Czynsz@2026-10');
  });
});

describe('sumy miesiąca', () => {
  it('saldo i kategorie', () => {
    const tx: Transaction[] = [
      { ...base, id: '1', kind: 'income', amount: 600000, category: 'salary', date: '2026-10-01' },
      { ...base, id: '2', kind: 'expense', amount: 12000, category: 'food', date: '2026-10-02' },
      { ...base, id: '3', kind: 'expense', amount: 8000, category: 'food', date: '2026-10-03' },
      { ...base, id: '4', kind: 'expense', amount: 5000, category: 'transport', date: '2026-09-30' },
    ];
    const t = monthTotals(tx, '2026-10');
    expect(t.income).toBe(600000);
    expect(t.expense).toBe(20000);
    expect(t.balance).toBe(580000);
    expect(t.byCategory).toEqual([{ category: 'food', amount: 20000 }]);
  });
});
