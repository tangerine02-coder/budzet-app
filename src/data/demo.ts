import type { Bill, Installment, PaymentRecord, Subscription, Transaction } from '../types';
import { addMonths, currentMonth, dateInMonth, monthsBetween, today } from '../lib/dates';
import { billIsDueInMonth } from '../lib/calc';
import { repos } from './index';
import { newId } from './repository';

/**
 * Dane przykładowe do przetestowania aplikacji: kilka rachunków, dwie raty, subskrypcje
 * i pół roku transakcji, liczone względem dzisiejszej daty. Zastępują obecne dane.
 */
export async function loadDemoData() {
  const now = new Date().toISOString();
  const meta = () => ({ id: newId(), createdAt: now, updatedAt: now });
  const todayDate = today();
  const month = currentMonth();
  const day = Number(todayDate.slice(8, 10));
  const transactions: Transaction[] = [];

  const tx = (t: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => {
    const item = { ...t, ...meta() };
    transactions.push(item);
    return item;
  };

  // ---------- Rachunki ----------
  const billSeeds: Omit<Bill, 'id' | 'createdAt' | 'updatedAt' | 'payments'>[] = [
    {
      name: 'Czynsz', category: 'rent', amount: 145000, dueDay: 10, intervalMonths: 1, firstMonth: addMonths(month, -8),
      active: true,
      payment: { accountNumber: '10105000997603123456789123', recipientName: 'Spółdzielnia Mieszkaniowa „Przykład”', transferTitle: 'Czynsz, lokal 14', url: 'https://example.com/platnosci' },
    },
    {
      name: 'Prąd', category: 'electricity', amount: 18400, dueDay: 20, intervalMonths: 2, firstMonth: addMonths(month, -8),
      active: true,
      payment: { url: 'https://example.com/ebok', recipientName: 'Dostawca energii', transferTitle: 'Faktura za energię' },
    },
    {
      name: 'Gaz', category: 'gas', amount: 9500, dueDay: 15, intervalMonths: 1, firstMonth: addMonths(month, -8),
      active: true,
      payment: { url: 'https://example.com/gaz' },
    },
    {
      name: 'Internet', category: 'internet', amount: 5999, dueDay: 5, intervalMonths: 1, firstMonth: addMonths(month, -8),
      active: true,
      payment: { url: 'https://example.com/internet', accountNumber: '27114020040000300201355387' },
    },
    {
      name: 'Telefon', category: 'phone', amount: 4500, dueDay: Math.min(28, day + 2), intervalMonths: 1, firstMonth: addMonths(month, -8),
      active: true,
      payment: {},
    },
  ];

  const bills: Bill[] = billSeeds.map((seed) => {
    const bill: Bill = { ...seed, ...meta(), payments: {} };
    for (let back = 5; back >= 0; back--) {
      const m = addMonths(month, -back);
      if (!billIsDueInMonth(bill, m)) continue;
      const due = dateInMonth(m, bill.dueDay);
      // w bieżącym miesiącu: zapłacone tylko część z minionym terminem; jeden zostaje zaległy
      if (back === 0 && (due >= todayDate || bill.category === 'gas')) continue;
      const paidAt = dateInMonth(m, Math.max(1, bill.dueDay - 2));
      const amount = bill.category === 'electricity' ? bill.amount + (back % 3) * 1700 : bill.amount;
      const t = tx({ kind: 'expense', amount, category: 'housing', description: bill.name, date: paidAt, link: { type: 'bill', id: bill.id, month: m } });
      bill.payments[m] = { paidAt, amount, transactionId: t.id };
    }
    return bill;
  });

  // ---------- Raty ----------
  const laptop: Installment = {
    ...meta(),
    name: 'Raty za laptop',
    type: 'equipment',
    totalAmount: 480000,
    monthlyPayment: 20000,
    firstPaymentMonth: addMonths(month, -9),
    totalInstallments: 24,
    paidBefore: 6,
    dueDay: 12,
    paused: false,
    payment: { url: 'https://example.com/raty', accountNumber: '48102028920000530200012345', recipientName: 'Bank Przykładowy', transferTitle: 'Umowa 2025/0042, rata' },
    payments: {},
  };
  const loan: Installment = {
    ...meta(),
    name: 'Kredyt gotówkowy',
    type: 'cash_loan',
    totalAmount: 1392000,
    monthlyPayment: 29000,
    firstPaymentMonth: addMonths(month, -20),
    totalInstallments: 48,
    paidBefore: 17,
    dueDay: 25,
    paused: false,
    payment: { accountNumber: '61109010140000071219812874', recipientName: 'Bank Przykładowy', transferTitle: 'Kredyt nr 77/2024' },
    payments: {},
  };
  const phone: Installment = {
    ...meta(),
    name: 'Telefon 0%',
    type: 'bnpl',
    totalAmount: 120000,
    monthlyPayment: 10000,
    firstPaymentMonth: addMonths(month, -2),
    totalInstallments: 12,
    paidBefore: 0,
    dueDay: 3,
    paused: false,
    payment: { url: 'https://example.com/bnpl' },
    payments: {},
  };
  for (const inst of [laptop, loan, phone]) {
    for (let back = 5; back >= 0; back--) {
      const m = addMonths(month, -back);
      const idx = monthsBetween(inst.firstPaymentMonth, m);
      if (idx < inst.paidBefore || idx >= inst.totalInstallments) continue;
      const due = dateInMonth(m, inst.dueDay);
      // jedna rata zostaje zaległa, żeby było widać ten stan
      if (back === 0 && (due >= todayDate || inst.type === 'bnpl')) continue;
      const paidAt = dateInMonth(m, Math.max(1, inst.dueDay - 1));
      const t = tx({ kind: 'expense', amount: inst.monthlyPayment, category: 'installments', description: inst.name, date: paidAt, link: { type: 'installment', id: inst.id, month: m } });
      inst.payments[m] = { paidAt, amount: inst.monthlyPayment, transactionId: t.id } satisfies PaymentRecord;
    }
  }

  // ---------- Subskrypcje ----------
  const subscriptions: Subscription[] = [
    { ...meta(), name: 'Serwis filmowy', category: 'streaming', amount: 4900, cycle: 'monthly', anchorDate: dateInMonth(addMonths(month, -14), Math.min(28, day + 3)), cancelled: false, paymentUrl: 'https://example.com/konto', cancelUrl: 'https://example.com/anuluj' },
    { ...meta(), name: 'Muzyka', category: 'music', amount: 2399, cycle: 'monthly', anchorDate: dateInMonth(addMonths(month, -30), 21), cancelled: false },
    { ...meta(), name: 'Chmura 100 GB', category: 'cloud', amount: 999, cycle: 'monthly', anchorDate: dateInMonth(addMonths(month, -6), 2), cancelled: false },
    { ...meta(), name: 'Joga, karnet', category: 'classes', amount: 18000, cycle: 'monthly', anchorDate: dateInMonth(addMonths(month, -3), 1), cancelled: false, notes: 'Wtorki i czwartki 18:30' },
    { ...meta(), name: 'Program do grafiki', category: 'software', amount: 59900, cycle: 'yearly', anchorDate: dateInMonth(addMonths(month, -10), 14), cancelled: false },
    { ...meta(), name: 'Gazeta online', category: 'press', amount: 1900, cycle: 'monthly', anchorDate: dateInMonth(addMonths(month, -18), 9), cancelled: true },
  ];

  // ---------- Przychody i wydatki codzienne ----------
  const spendPattern: [Transaction['category'], string, number][] = [
    ['food', 'Zakupy spożywcze', 18600],
    ['food', 'Piekarnia', 2350],
    ['transport', 'Bilet miesięczny', 9900],
    ['food', 'Zakupy spożywcze', 21240],
    ['entertainment', 'Kino', 5600],
    ['health', 'Apteka', 4380],
    ['food', 'Obiad na mieście', 6800],
    ['clothes', 'Buty', 27900],
    ['gifts', 'Prezent urodzinowy', 12000],
    ['education', 'Książki', 8450],
    ['food', 'Zakupy spożywcze', 16420],
    ['savings', 'Przelew na oszczędności', 50000],
  ];
  for (let back = 5; back >= 0; back--) {
    const m = addMonths(month, -back);
    const lastDay = back === 0 ? day : 28;
    tx({ kind: 'income', amount: 620000, category: 'salary', description: 'Wynagrodzenie', date: dateInMonth(m, 1) });
    if (back % 2 === 0) tx({ kind: 'income', amount: 85000 + back * 12000, category: 'freelance', description: 'Zlecenie graficzne', date: dateInMonth(m, Math.min(lastDay, 17)) });
    spendPattern.forEach(([category, description, amount], i) => {
      const d = 2 + i * 2 + (back % 3);
      if (d > lastDay) return;
      if (category === 'clothes' && back % 3 !== 0) return;
      if (category === 'gifts' && back % 4 !== 1) return;
      tx({ kind: 'expense', amount: Math.round(amount * (0.85 + ((back * 7 + i) % 5) * 0.08)), category, description, date: dateInMonth(m, d) });
    });
  }

  await Promise.all([
    repos.bills.replaceAll(bills),
    repos.installments.replaceAll([laptop, loan, phone]),
    repos.subscriptions.replaceAll(subscriptions),
    repos.transactions.replaceAll(transactions),
  ]);
}
