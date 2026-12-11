import type { Bill, Installment, Subscription, Transaction } from '../types';
import { transactionCategoryMeta } from '../lib/categories';
import { today } from '../lib/dates';
import { repos } from './index';

const FORMAT = 'budzet-backup';
const VERSION = 1;

interface Backup {
  format: typeof FORMAT;
  version: number;
  exportedAt: string;
  bills: Bill[];
  installments: Installment[];
  subscriptions: Subscription[];
  transactions: Transaction[];
}

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Pełna kopia danych (JSON) — do przeniesienia na inne urządzenie lub odtworzenia. */
export function exportBackup() {
  const data: Backup = {
    format: FORMAT,
    version: VERSION,
    exportedAt: new Date().toISOString(),
    bills: repos.bills.getSnapshot(),
    installments: repos.installments.getSnapshot(),
    subscriptions: repos.subscriptions.getSnapshot(),
    transactions: repos.transactions.getSnapshot(),
  };
  download(`budzet-kopia-${today()}.json`, JSON.stringify(data, null, 2), 'application/json');
}

export async function importBackup(file: File): Promise<{ ok: true; counts: string } | { ok: false; error: string }> {
  try {
    const parsed = JSON.parse(await file.text()) as Partial<Backup>;
    if (parsed.format !== FORMAT || !Array.isArray(parsed.transactions)) {
      return { ok: false, error: 'To nie jest kopia zapasowa tej aplikacji.' };
    }
    await Promise.all([
      repos.bills.replaceAll(parsed.bills ?? []),
      repos.installments.replaceAll(parsed.installments ?? []),
      repos.subscriptions.replaceAll(parsed.subscriptions ?? []),
      repos.transactions.replaceAll(parsed.transactions ?? []),
    ]);
    return {
      ok: true,
      counts: `${parsed.transactions.length} transakcji, ${(parsed.bills ?? []).length} rachunków, ${(parsed.installments ?? []).length} rat`,
    };
  } catch {
    return { ok: false, error: 'Nie udało się odczytać pliku.' };
  }
}

/** Historia transakcji jako CSV (średniki i przecinek dziesiętny — otwiera się poprawnie w polskim Excelu). */
export function exportCsv() {
  const rows = [...repos.transactions.getSnapshot()].sort((a, b) => a.date.localeCompare(b.date));
  const esc = (s: string) => (/[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const lines = [
    'Data;Rodzaj;Kategoria;Opis;Kwota',
    ...rows.map((t) =>
      [
        t.date,
        t.kind === 'income' ? 'przychód' : 'wydatek',
        transactionCategoryMeta(t.kind, t.category).label,
        esc(t.description ?? ''),
        ((t.kind === 'income' ? t.amount : -t.amount) / 100).toFixed(2).replace('.', ','),
      ].join(';'),
    ),
  ];
  // BOM, żeby Excel rozpoznał UTF-8 i polskie znaki
  download(`budzet-historia-${today()}.csv`, '﻿' + lines.join('\r\n'), 'text/csv;charset=utf-8');
}
