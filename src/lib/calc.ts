import type {
  Bill,
  ExpenseCategory,
  Grosze,
  Installment,
  ISODate,
  MonthKey,
  Obligation,
  PaymentRecord,
  Subscription,
  Transaction,
} from '../types';
import { addDays, addMonths, dateInMonth, monthOf, monthsBetween, parseMonth } from './dates';

// ======================= Rachunki =======================

export function billIsDueInMonth(bill: Bill, month: MonthKey): boolean {
  if (!bill.active) return false;
  const diff = monthsBetween(bill.firstMonth, month);
  return diff >= 0 && diff % bill.intervalMonths === 0;
}

export function billDueDate(bill: Bill, month: MonthKey): ISODate {
  return dateInMonth(month, bill.dueDay);
}

/** Najbliższy miesiąc (od `from` włącznie), w którym rachunek jest należny. */
export function nextBillMonth(bill: Bill, from: MonthKey): MonthKey | null {
  if (!bill.active) return null;
  let m = monthsBetween(bill.firstMonth, from) < 0 ? bill.firstMonth : from;
  for (let i = 0; i < 12; i++) {
    if (billIsDueInMonth(bill, m)) return m;
    m = addMonths(m, 1);
  }
  return null;
}

export function paymentStatus(
  record: PaymentRecord | undefined,
  dueDate: ISODate,
  todayDate: ISODate,
): 'paid' | 'due' | 'overdue' {
  if (record) return 'paid';
  return dueDate < todayDate ? 'overdue' : 'due';
}

/** Historia należności rachunku: ostatnie `count` cykli do bieżącego miesiąca włącznie (najnowsze pierwsze). */
export function billHistory(bill: Bill, upTo: MonthKey, count = 12) {
  const rows: { month: MonthKey; dueDate: ISODate; record?: PaymentRecord }[] = [];
  let m = upTo;
  for (let i = 0; i < 36 && rows.length < count; i++) {
    if (monthsBetween(bill.firstMonth, m) < 0) break;
    const diff = monthsBetween(bill.firstMonth, m);
    if (diff % bill.intervalMonths === 0) {
      rows.push({ month: m, dueDate: billDueDate(bill, m), record: bill.payments[m] });
    }
    m = addMonths(m, -1);
  }
  return rows;
}

// ======================= Raty =======================

export interface ScheduleEntry {
  index: number; // 1-based numer raty
  month: MonthKey;
  dueDate: ISODate;
  amount: Grosze;
  status: 'paid' | 'paid_before' | 'due' | 'overdue';
  record?: PaymentRecord;
}

export function installmentSchedule(inst: Installment, todayDate: ISODate): ScheduleEntry[] {
  const rows: ScheduleEntry[] = [];
  for (let i = 0; i < inst.totalInstallments; i++) {
    const month = addMonths(inst.firstPaymentMonth, i);
    const dueDate = dateInMonth(month, inst.dueDay);
    const index = i + 1;
    if (index <= inst.paidBefore) {
      rows.push({ index, month, dueDate, amount: inst.monthlyPayment, status: 'paid_before' });
      continue;
    }
    const record = inst.payments[month];
    rows.push({
      index,
      month,
      dueDate,
      amount: record?.amount ?? inst.monthlyPayment,
      status: paymentStatus(record, dueDate, todayDate),
      record,
    });
  }
  return rows;
}

export interface InstallmentStats {
  paidCount: number;
  remainingCount: number;
  paidAmount: Grosze;
  remainingAmount: Grosze;
  progress: number; // 0–1
  endDate: ISODate;
  completed: boolean;
  next?: ScheduleEntry; // najbliższa niezapłacona rata
  overdueCount: number;
}

export function installmentStats(inst: Installment, todayDate: ISODate): InstallmentStats {
  const schedule = installmentSchedule(inst, todayDate);
  let paidCount = 0;
  let paidAmount = 0;
  let overdueCount = 0;
  let next: ScheduleEntry | undefined;
  for (const row of schedule) {
    if (row.status === 'paid' || row.status === 'paid_before') {
      paidCount++;
      paidAmount += row.amount;
    } else {
      if (!next) next = row;
      if (row.status === 'overdue') overdueCount++;
    }
  }
  const completed = paidCount >= inst.totalInstallments;
  const last = schedule[schedule.length - 1];
  return {
    paidCount,
    remainingCount: Math.max(0, inst.totalInstallments - paidCount),
    paidAmount,
    remainingAmount: completed ? 0 : Math.max(0, inst.totalAmount - paidAmount),
    progress: inst.totalInstallments ? Math.min(1, paidCount / inst.totalInstallments) : 0,
    endDate: last ? last.dueDate : dateInMonth(inst.firstPaymentMonth, inst.dueDay),
    completed,
    next,
    overdueCount,
  };
}

/** Rata należna w danym miesiącu (albo undefined, gdy nie ma raty w tym miesiącu). */
export function installmentEntryForMonth(inst: Installment, month: MonthKey, todayDate: ISODate) {
  const i = monthsBetween(inst.firstPaymentMonth, month);
  if (i < 0 || i >= inst.totalInstallments) return undefined;
  return installmentSchedule(inst, todayDate)[i];
}

// ======================= Subskrypcje =======================

function anchorParts(sub: Subscription) {
  const [y, m, d] = sub.anchorDate.split('-').map(Number);
  return { y, m, d };
}

/** Data płatności subskrypcji w danym miesiącu albo null. */
export function subscriptionDateInMonth(sub: Subscription, month: MonthKey): ISODate | null {
  if (sub.cancelled) return null;
  if (monthsBetween(monthOf(sub.anchorDate), month) < 0) return null;
  const { m, d } = anchorParts(sub);
  if (sub.cycle === 'yearly' && parseMonth(month).month !== m) return null;
  return dateInMonth(month, d);
}

/** Następna płatność w dniu `from` lub później. */
export function nextSubscriptionDate(sub: Subscription, from: ISODate): ISODate | null {
  if (sub.cancelled) return null;
  let month = monthOf(from);
  for (let i = 0; i < 25; i++) {
    const date = subscriptionDateInMonth(sub, month);
    if (date && date >= from && date >= sub.anchorDate) return date;
    month = addMonths(month, 1);
  }
  return null;
}

export function subscriptionMonthlyCost(sub: Subscription): Grosze {
  if (sub.cancelled) return 0;
  return sub.cycle === 'monthly' ? sub.amount : Math.round(sub.amount / 12);
}

// ======================= Zobowiązania (dashboard, pasek miesiąca) =======================

export interface BudgetData {
  bills: Bill[];
  installments: Installment[];
  subscriptions: Subscription[];
}

export function obligationsForMonth(data: BudgetData, month: MonthKey, todayDate: ISODate): Obligation[] {
  const out: Obligation[] = [];
  for (const bill of data.bills) {
    if (!billIsDueInMonth(bill, month)) continue;
    const date = billDueDate(bill, month);
    const record = bill.payments[month];
    out.push({
      key: `bill:${bill.id}:${month}`,
      kind: 'bill',
      id: bill.id,
      name: bill.name,
      amount: record?.amount ?? bill.amount,
      date,
      month,
      status: paymentStatus(record, date, todayDate),
    });
  }
  for (const inst of data.installments) {
    if (inst.paused) continue;
    const entry = installmentEntryForMonth(inst, month, todayDate);
    if (!entry) continue;
    out.push({
      key: `installment:${inst.id}:${month}`,
      kind: 'installment',
      id: inst.id,
      name: inst.name,
      amount: entry.amount,
      date: entry.dueDate,
      month,
      status: entry.status === 'paid_before' ? 'paid' : entry.status,
    });
  }
  for (const sub of data.subscriptions) {
    const date = subscriptionDateInMonth(sub, month);
    if (!date || date < sub.anchorDate) continue;
    out.push({
      key: `subscription:${sub.id}:${month}`,
      kind: 'subscription',
      id: sub.id,
      name: sub.name,
      amount: sub.amount,
      date,
      month,
      status: 'scheduled',
    });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name, 'pl'));
}

/**
 * Najbliższe płatności: zaległe (bieżący i poprzedni miesiąc) oraz wszystko, co przypada
 * w ciągu `days` dni od dziś. Zapłacone pomijamy.
 */
export function upcomingObligations(data: BudgetData, todayDate: ISODate, days = 7): Obligation[] {
  const month = monthOf(todayDate);
  const horizon = addDays(todayDate, days);
  const months = [addMonths(month, -1), month];
  if (monthOf(horizon) !== month) months.push(monthOf(horizon));
  const all = months.flatMap((m) => obligationsForMonth(data, m, todayDate));
  return all.filter((o) => {
    if (o.status === 'paid') return false;
    if (o.status === 'overdue') return true;
    return o.date >= todayDate && o.date <= horizon;
  });
}

// ======================= Transakcje =======================

export interface MonthTotals {
  income: Grosze;
  expense: Grosze;
  balance: Grosze;
  byCategory: { category: ExpenseCategory; amount: Grosze }[];
}

export function monthTotals(transactions: Transaction[], month: MonthKey): MonthTotals {
  let income = 0;
  let expense = 0;
  const cats = new Map<ExpenseCategory, Grosze>();
  for (const t of transactions) {
    if (monthOf(t.date) !== month) continue;
    if (t.kind === 'income') income += t.amount;
    else {
      expense += t.amount;
      const c = t.category as ExpenseCategory;
      cats.set(c, (cats.get(c) ?? 0) + t.amount);
    }
  }
  const byCategory = [...cats.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
  return { income, expense, balance: income - expense, byCategory };
}

/** Zmiana procentowa; null, gdy poprzednia wartość to 0. */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return ((current - previous) / previous) * 100;
}
