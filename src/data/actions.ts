import type { Bill, Grosze, Installment, ISODate, MonthKey, Transaction } from '../types';
import { repos } from './index';

/**
 * Operacje, które dotykają kilku kolekcji naraz. Zapłata rachunku/raty tworzy transakcję
 * w historii, więc analizy i saldo widzą ją automatycznie, a cofnięcie zapłaty ją usuwa.
 */

export async function markBillPaid(bill: Bill, month: MonthKey, amount: Grosze, paidAt: ISODate) {
  const existing = bill.payments[month];
  if (existing?.transactionId) await repos.transactions.remove(existing.transactionId);
  const tx = await repos.transactions.create({
    kind: 'expense',
    amount,
    category: 'housing',
    description: bill.name,
    date: paidAt,
    link: { type: 'bill', id: bill.id, month },
  });
  await repos.bills.update(bill.id, {
    payments: { ...bill.payments, [month]: { paidAt, amount, transactionId: tx.id } },
  });
}

export async function unmarkBillPaid(bill: Bill, month: MonthKey) {
  const record = bill.payments[month];
  if (record?.transactionId) await repos.transactions.remove(record.transactionId);
  const { [month]: _removed, ...rest } = bill.payments;
  await repos.bills.update(bill.id, { payments: rest });
}

export async function markInstallmentPaid(inst: Installment, month: MonthKey, amount: Grosze, paidAt: ISODate) {
  const existing = inst.payments[month];
  if (existing?.transactionId) await repos.transactions.remove(existing.transactionId);
  const tx = await repos.transactions.create({
    kind: 'expense',
    amount,
    category: 'installments',
    description: inst.name,
    date: paidAt,
    link: { type: 'installment', id: inst.id, month },
  });
  await repos.installments.update(inst.id, {
    payments: { ...inst.payments, [month]: { paidAt, amount, transactionId: tx.id } },
  });
}

export async function unmarkInstallmentPaid(inst: Installment, month: MonthKey) {
  const record = inst.payments[month];
  if (record?.transactionId) await repos.transactions.remove(record.transactionId);
  const { [month]: _removed, ...rest } = inst.payments;
  await repos.installments.update(inst.id, { payments: rest });
}

/** Usunięcie transakcji z historii cofa też zapłatę rachunku/raty, z której powstała. */
export async function deleteTransaction(tx: Transaction) {
  await repos.transactions.remove(tx.id);
  await detachLink(tx);
}

async function detachLink(tx: Transaction) {
  if (!tx.link) return;
  const { type, id, month } = tx.link;
  if (type === 'bill') {
    const bill = repos.bills.get(id);
    if (bill?.payments[month]?.transactionId === tx.id) {
      const { [month]: _r, ...rest } = bill.payments;
      await repos.bills.update(id, { payments: rest });
    }
  } else {
    const inst = repos.installments.get(id);
    if (inst?.payments[month]?.transactionId === tx.id) {
      const { [month]: _r, ...rest } = inst.payments;
      await repos.installments.update(id, { payments: rest });
    }
  }
}

/** Edycja kwoty/daty powiązanej transakcji aktualizuje też zapis zapłaty. */
export async function syncLinkedPayment(tx: Transaction, amount: Grosze, paidAt: ISODate) {
  if (!tx.link) return;
  const { type, id, month } = tx.link;
  if (type === 'bill') {
    const bill = repos.bills.get(id);
    if (bill?.payments[month]) {
      await repos.bills.update(id, { payments: { ...bill.payments, [month]: { ...bill.payments[month], amount, paidAt } } });
    }
  } else {
    const inst = repos.installments.get(id);
    if (inst?.payments[month]) {
      await repos.installments.update(id, { payments: { ...inst.payments, [month]: { ...inst.payments[month], amount, paidAt } } });
    }
  }
}

/** Usunięcie rachunku/raty zostawia transakcje w historii (to były realne wydatki), ale zdejmuje z nich powiązanie. */
export async function deleteBill(bill: Bill) {
  await unlinkTransactions('bill', bill.id);
  await repos.bills.remove(bill.id);
}

export async function deleteInstallment(inst: Installment) {
  await unlinkTransactions('installment', inst.id);
  await repos.installments.remove(inst.id);
}

async function unlinkTransactions(type: 'bill' | 'installment', id: string) {
  const linked = repos.transactions.getSnapshot().filter((t) => t.link?.type === type && t.link.id === id);
  for (const t of linked) await repos.transactions.update(t.id, { link: undefined });
}

export async function wipeAllData() {
  await Promise.all([
    repos.bills.replaceAll([]),
    repos.installments.replaceAll([]),
    repos.subscriptions.replaceAll([]),
    repos.transactions.replaceAll([]),
  ]);
}
