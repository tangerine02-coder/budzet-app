import { CreditCard, Receipt, Repeat } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MonthStrip } from '../components/MonthStrip';
import { ListRow } from '../components/rows';
import { Amount, ButtonLink, EmptyState, ProgressBar, RowGroup, Section, StatusMark, cx } from '../components/ui';
import { useBudgetData } from '../data';
import { monthTotals, obligationsForMonth, subscriptionMonthlyCost, upcomingObligations } from '../lib/calc';
import { currentMonth, formatDate, formatMonth, relativeDay, today } from '../lib/dates';
import { formatMoney } from '../lib/money';
import { useSettings } from '../stores/settings';
import type { Obligation } from '../types';

const KIND_ICON = { bill: Receipt, installment: CreditCard, subscription: Repeat } as const;
const KIND_ROUTE = { bill: '/rachunki/', installment: '/raty/', subscription: '/subskrypcje/' } as const;

export function Dashboard() {
  const data = useBudgetData();
  const budget = useSettings((s) => s.monthlyBudget);
  const name = useSettings((s) => s.name);
  const todayDate = today();
  const month = currentMonth();

  const totals = monthTotals(data.transactions, month);
  const obligations = obligationsForMonth(data, month, todayDate);
  const upcoming = upcomingObligations(data, todayDate, 7);

  const billsThisMonth = obligations.filter((o) => o.kind === 'bill');
  const instThisMonth = obligations.filter((o) => o.kind === 'installment');
  const paidCount = (list: Obligation[]) => list.filter((o) => o.status === 'paid').length;
  const leftToPay = (list: Obligation[]) => list.filter((o) => o.status !== 'paid').reduce((s, o) => s + o.amount, 0);
  const subsMonthly = data.subscriptions.reduce((s, x) => s + subscriptionMonthlyCost(x), 0);

  const isEmpty =
    !data.bills.length && !data.installments.length && !data.subscriptions.length && !data.transactions.length;

  const budgetUsed = budget ? totals.expense / budget : 0;

  return (
    <div className="flex flex-col gap-9">
      {/* ---------- Saldo i pasek miesiąca ---------- */}
      <section aria-labelledby="balance-label" className="flex flex-col gap-5 pt-2">
        <div className="flex items-baseline justify-between gap-3">
          <p className="display text-[17px] font-semibold capitalize text-muted">{formatMonth(month)}</p>
          {name && <p className="text-sm text-muted">Cześć, {name}</p>}
        </div>

        <div>
          <p id="balance-label" className="text-sm text-muted">
            Saldo miesiąca
          </p>
          <p
            className={cx(
              'display num text-[44px] leading-[1.05] font-bold tracking-[-0.02em] sm:text-[56px]',
              totals.balance < 0 && 'text-expense',
            )}
            style={{ fontStretch: '88%' }}
          >
            {formatMoney(totals.balance)}
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-4 sm:max-w-sm">
            <div>
              <dt className="text-[13px] text-muted">Przychody</dt>
              <dd>
                <Amount value={totals.income} tone="income" className="font-semibold" />
              </dd>
            </div>
            <div>
              <dt className="text-[13px] text-muted">Wydatki</dt>
              <dd>
                <Amount value={totals.expense} tone="expense" className="font-semibold" />
              </dd>
            </div>
          </dl>
        </div>

        <MonthStrip month={month} todayDate={todayDate} obligations={obligations} />

        {budget ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-muted">
                Wydano <span className="num font-semibold text-ink">{formatMoney(totals.expense, { round: true })}</span> z{' '}
                <span className="num">{formatMoney(budget, { round: true })}</span>
              </span>
              <span className={cx('num font-semibold', budgetUsed > 1 ? 'text-expense' : budgetUsed > 0.85 ? 'text-warn' : 'text-ink')}>
                {Math.round(budgetUsed * 100)}%
              </span>
            </div>
            <ProgressBar
              label="Wykorzystanie budżetu"
              value={budgetUsed}
              tone={budgetUsed > 1 ? 'expense' : budgetUsed > 0.85 ? 'warn' : 'accent'}
            />
          </div>
        ) : (
          !isEmpty && (
            <p className="text-sm text-muted">
              <Link to="/wiecej" className="font-semibold text-accent hover:underline">
                Ustaw miesięczny budżet
              </Link>
              , żeby widzieć, ile z niego już wydano.
            </p>
          )
        )}
      </section>

      {isEmpty ? (
        <EmptyState
          title="Zacznij od stałych opłat"
          text="Dodaj czynsz, raty i subskrypcje — aplikacja przypomni o terminach i policzy, ile zostało do spłaty. Możesz też najpierw obejrzeć dane przykładowe w zakładce Więcej."
          action={<ButtonLink to="/rachunki/nowy">Dodaj pierwszy rachunek</ButtonLink>}
        />
      ) : (
        <>
          {/* ---------- Najbliższe płatności ---------- */}
          <Section title="Najbliższe 7 dni">
            {upcoming.length ? (
              <RowGroup>
                {upcoming.map((o) => (
                  <ListRow
                    key={o.key}
                    to={KIND_ROUTE[o.kind] + o.id}
                    icon={KIND_ICON[o.kind]}
                    iconTone={o.status === 'overdue' ? 'expense' : o.kind === 'subscription' ? 'neutral' : 'accent'}
                    title={o.name}
                    subtitle={
                      <span className={cx(o.status === 'overdue' && 'text-expense')}>
                        {o.status === 'overdue' ? `Po terminie od ${formatDate(o.date)}` : `${relativeDay(o.date, todayDate)}, ${formatDate(o.date)}`}
                      </span>
                    }
                    right={
                      <>
                        <Amount value={o.amount} className="font-semibold" />
                        <StatusMark status={o.status} />
                      </>
                    }
                  />
                ))}
              </RowGroup>
            ) : (
              <p className="px-1 text-muted">Nic do zapłaty w najbliższym tygodniu.</p>
            )}
          </Section>

          {/* ---------- Ten miesiąc w liczbach ---------- */}
          <Section title="Ten miesiąc">
            <div className="grid grid-cols-2 gap-3">
              <Tile
                to="/wydatki/rachunki"
                label="Rachunki"
                main={`${paidCount(billsThisMonth)} z ${billsThisMonth.length}`}
                caption={billsThisMonth.length ? `zostało ${formatMoney(leftToPay(billsThisMonth))}` : 'brak w tym miesiącu'}
                done={billsThisMonth.length > 0 && paidCount(billsThisMonth) === billsThisMonth.length}
              />
              <Tile
                to="/wydatki/raty"
                label="Raty"
                main={`${paidCount(instThisMonth)} z ${instThisMonth.length}`}
                caption={instThisMonth.length ? `zostało ${formatMoney(leftToPay(instThisMonth))}` : 'brak w tym miesiącu'}
                done={instThisMonth.length > 0 && paidCount(instThisMonth) === instThisMonth.length}
              />
              <Tile
                to="/wydatki/subskrypcje"
                label="Subskrypcje"
                main={formatMoney(subsMonthly, { round: true })}
                caption="miesięcznie"
              />
              <Tile
                to="/analizy"
                label="Stałe opłaty"
                main={formatMoney(obligations.reduce((s, o) => s + o.amount, 0), { round: true })}
                caption="zaplanowane w tym miesiącu"
              />
            </div>
          </Section>
        </>
      )}
    </div>
  );
}

function Tile({ to, label, main, caption, done }: { to: string; label: string; main: string; caption: string; done?: boolean }) {
  return (
    <Link to={to} className="flex flex-col gap-1 rounded-[18px] bg-surface px-4 py-3.5 shadow-lift hover:brightness-[0.99]">
      <span className="flex items-center justify-between text-[13px] font-medium text-muted">
        {label}
        {done && <StatusMark status="paid" />}
      </span>
      <span className="display num text-[22px] font-semibold tracking-tight">{main}</span>
      <span className="text-[13px] text-muted">{caption}</span>
    </Link>
  );
}
