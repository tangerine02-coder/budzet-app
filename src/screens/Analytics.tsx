import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Amount, IconButton, RowGroup, Section, cx } from '../components/ui';
import { useBudgetData } from '../data';
import { installmentStats, monthTotals, obligationsForMonth, percentChange } from '../lib/calc';
import { EXPENSE_CATEGORIES, hueStyle } from '../lib/categories';
import { addMonths, currentMonth, dateInMonth, formatDate, formatMonth, formatMonthGenitive, monthsBetween, today } from '../lib/dates';
import { formatMoney } from '../lib/money';

export function Analytics() {
  const data = useBudgetData();
  const [month, setMonth] = useState(currentMonth());
  const todayDate = today();
  const isCurrent = month === currentMonth();
  const totals = monthTotals(data.transactions, month);
  // Bieżący miesiąc porównujemy z tym samym okresem poprzedniego (1.–dziś), a nie z całym miesiącem.
  const day = Number(todayDate.slice(8, 10));
  const prevMonth = addMonths(month, -1);
  const prev = monthTotals(
    isCurrent ? data.transactions.filter((t) => t.date <= dateInMonth(prevMonth, day)) : data.transactions,
    prevMonth,
  );
  const compareLabel = isCurrent ? `vs 1–${day} ${formatMonthGenitive(prevMonth)}` : 'vs poprzedni miesiąc';
  const expChange = percentChange(totals.expense, prev.expense);
  const incChange = percentChange(totals.income, prev.income);
  const maxCat = totals.byCategory[0]?.amount ?? 0;

  const nextMonth = addMonths(currentMonth(), 1);
  const nextObligations = obligationsForMonth(data, nextMonth, todayDate);
  const nextSum = nextObligations.reduce((s, o) => s + o.amount, 0);
  const ending = data.installments
    .map((inst) => ({ inst, stats: installmentStats(inst, todayDate) }))
    .filter(({ stats }) => !stats.completed && monthsBetween(currentMonth(), stats.endDate.slice(0, 7)) <= 6)
    .sort((a, b) => a.stats.endDate.localeCompare(b.stats.endDate));

  return (
    <div className="flex flex-col gap-9">
      <div className="flex items-center justify-between gap-2 pt-2">
        <h1 className="display text-[28px] font-bold tracking-tight">Analizy</h1>
        <div className="flex items-center gap-1">
          <IconButton label="Poprzedni miesiąc" onClick={() => setMonth(addMonths(month, -1))}>
            <ChevronLeft size={22} />
          </IconButton>
          <span className="display min-w-[9.5rem] text-center font-semibold capitalize">{formatMonth(month)}</span>
          <IconButton label="Następny miesiąc" onClick={() => setMonth(addMonths(month, 1))} disabled={isCurrent} className="disabled:opacity-30">
            <ChevronRight size={22} />
          </IconButton>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-3" aria-label="Podsumowanie miesiąca">
        <Stat label="Przychody" value={totals.income} tone="income" change={incChange} compareLabel={compareLabel} goodWhenUp />
        <Stat label="Wydatki" value={totals.expense} tone="expense" change={expChange} compareLabel={compareLabel} />
        <Stat label="Saldo" value={totals.balance} tone={totals.balance < 0 ? 'expense' : undefined} />
      </section>

      <Section title="Na co poszły pieniądze">
        {totals.byCategory.length ? (
          <RowGroup>
            {totals.byCategory.map(({ category, amount }) => {
              const meta = EXPENSE_CATEGORIES[category];
              const Icon = meta.icon;
              const share = totals.expense ? amount / totals.expense : 0;
              return (
                <li key={category} className="flex items-center gap-3.5 px-4 py-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full" style={hueStyle(meta.hue)}>
                    <Icon size={17} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-medium">{meta.label}</span>
                      <span className="num font-semibold">{formatMoney(amount)}</span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-sunken">
                        <div className="h-full rounded-full" style={{ width: `${(amount / maxCat) * 100}%`, backgroundColor: `var(--c-${meta.hue})` }} />
                      </div>
                      <span className="num w-10 text-right text-[13px] text-muted">{Math.round(share * 100)}%</span>
                    </div>
                  </div>
                </li>
              );
            })}
          </RowGroup>
        ) : (
          <p className="px-1 text-muted">Brak wydatków w tym miesiącu.</p>
        )}
      </Section>

      <Section title="Co przed tobą">
        <div className="rounded-[20px] bg-surface px-4 py-4 shadow-lift">
          <p className="text-muted">W przyszłym miesiącu zapłacisz ok.</p>
          <p className="display num text-[28px] font-semibold tracking-tight">{formatMoney(nextSum)}</p>
          <p className="text-[13px] text-muted">rachunki, raty i subskrypcje zaplanowane na {formatMonth(nextMonth)}</p>
        </div>
        {ending.length > 0 && (
          <RowGroup>
            {ending.map(({ inst, stats }) => {
              const left = monthsBetween(currentMonth(), stats.endDate.slice(0, 7));
              return (
                <li key={inst.id}>
                  <Link to={`/raty/${inst.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-sunken/60">
                    <span>
                      <span className="block font-medium">{inst.name}</span>
                      <span className="block text-[13px] text-income">
                        {left <= 0 ? 'ostatnia rata w tym miesiącu' : `koniec spłaty za ${left} mies., ${formatDate(stats.endDate)}`}
                      </span>
                    </span>
                    <span className="text-right">
                      <Amount value={stats.remainingAmount} className="block font-semibold" />
                      <span className="text-[12px] text-muted">zostało</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </RowGroup>
        )}
      </Section>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
  change,
  compareLabel,
  goodWhenUp,
}: {
  label: string;
  value: number;
  tone?: 'income' | 'expense';
  change?: number | null;
  compareLabel?: string;
  goodWhenUp?: boolean;
}) {
  const up = (change ?? 0) > 0;
  const good = goodWhenUp ? up : !up;
  return (
    <div>
      <p className="text-[13px] text-muted">{label}</p>
      <p className={cx('display num text-[26px] font-semibold tracking-tight', tone === 'income' && 'text-income', tone === 'expense' && 'text-expense')}>
        {formatMoney(value)}
      </p>
      {change !== undefined && change !== null && Math.abs(change) >= 0.5 && (
        <p className={cx('num text-[13px]', good ? 'text-income' : 'text-expense')}>
          {up ? '↑' : '↓'} {Math.abs(Math.round(change))}% {compareLabel}
        </p>
      )}
    </div>
  );
}
