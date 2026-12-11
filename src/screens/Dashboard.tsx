import { CreditCard, Receipt, Repeat } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MonthStrip } from '../components/MonthStrip';
import { ListRow } from '../components/rows';
import { Amount, ButtonLink, EmptyState, RowGroup, Section, StatusMark, cx } from '../components/ui';
import { useBudgetData } from '../data';
import { monthTotals, obligationsForMonth, subscriptionMonthlyCost, upcomingObligations } from '../lib/calc';
import {
  BILL_CATEGORIES,
  type CategoryMeta,
  type Hue,
  INSTALLMENT_TYPES,
  SUBSCRIPTION_CATEGORIES,
  hueStyle,
} from '../lib/categories';
import { currentMonth, formatDate, formatMonth, relativeDay, today } from '../lib/dates';
import { formatMoney } from '../lib/money';
import { useSettings } from '../stores/settings';
import type { Obligation } from '../types';

const KIND_ROUTE = { bill: '/rachunki/', installment: '/raty/', subscription: '/subskrypcje/' } as const;
const KIND_FALLBACK: Record<Obligation['kind'], CategoryMeta> = {
  bill: { label: 'Rachunek', icon: Receipt, hue: 'emerald' },
  installment: { label: 'Rata', icon: CreditCard, hue: 'indigo' },
  subscription: { label: 'Subskrypcja', icon: Repeat, hue: 'violet' },
};

export function Dashboard() {
  const data = useBudgetData();
  const budget = useSettings((s) => s.monthlyBudget);
  const name = useSettings((s) => s.name);
  const todayDate = today();
  const month = currentMonth();

  const totals = monthTotals(data.transactions, month);
  const obligations = obligationsForMonth(data, month, todayDate);
  const upcoming = upcomingObligations(data, todayDate, 7);

  // ikona i kolor pozycji według kategorii rachunku/raty/subskrypcji
  const metaOf = (o: Obligation): CategoryMeta => {
    if (o.kind === 'bill') {
      const b = data.bills.find((x) => x.id === o.id);
      return b ? BILL_CATEGORIES[b.category] : KIND_FALLBACK.bill;
    }
    if (o.kind === 'installment') {
      const i = data.installments.find((x) => x.id === o.id);
      return i ? INSTALLMENT_TYPES[i.type] : KIND_FALLBACK.installment;
    }
    const s = data.subscriptions.find((x) => x.id === o.id);
    return s ? SUBSCRIPTION_CATEGORIES[s.category] : KIND_FALLBACK.subscription;
  };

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
      {__PREVIEW__ && (
        <p className="-mb-5 self-start rounded-full bg-accent-soft px-3 py-1 text-[13px] font-medium text-accent">
          Podgląd z danymi przykładowymi
        </p>
      )}
      {/* ---------- Saldo i pasek miesiąca: zielona karta ---------- */}
      <section
        aria-labelledby="balance-label"
        className="-mx-1 flex flex-col gap-5 rounded-[28px] bg-hero px-5 pt-5 pb-4 text-hero-ink shadow-lift sm:mx-0 sm:px-7 sm:pt-6"
      >
        <div className="flex items-baseline justify-between gap-3">
          <p className="display text-[17px] font-semibold capitalize">{formatMonth(month)}</p>
          {name && <p className="text-sm text-hero-muted">Cześć, {name}</p>}
        </div>

        <div>
          <p id="balance-label" className="text-sm text-hero-muted">
            Saldo miesiąca
          </p>
          <p
            className={cx(
              'display num text-[44px] leading-[1.05] font-bold tracking-[-0.02em] sm:text-[56px]',
              totals.balance < 0 && 'text-hero-expense',
            )}
            style={{ fontStretch: '88%' }}
          >
            {formatMoney(totals.balance)}
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-3 sm:max-w-md">
            <div className="rounded-2xl bg-white/8 px-3.5 py-2.5">
              <dt className="text-[13px] text-hero-muted">Przychody</dt>
              <dd className="num font-semibold text-hero-income">{formatMoney(totals.income)}</dd>
            </div>
            <div className="rounded-2xl bg-white/8 px-3.5 py-2.5">
              <dt className="text-[13px] text-hero-muted">Wydatki</dt>
              <dd className="num font-semibold text-hero-expense">{formatMoney(totals.expense)}</dd>
            </div>
          </dl>
        </div>

        <MonthStrip month={month} todayDate={todayDate} obligations={obligations} />

        {budget ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-hero-muted">
                Wydano <span className="num font-semibold text-hero-ink">{formatMoney(totals.expense, { round: true })}</span> z{' '}
                <span className="num">{formatMoney(budget, { round: true })}</span>
              </span>
              <span className="num font-semibold">{Math.round(budgetUsed * 100)}%</span>
            </div>
            <div
              role="progressbar"
              aria-label="Wykorzystanie budżetu"
              aria-valuenow={Math.round(budgetUsed * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 overflow-hidden rounded-full bg-white/15"
            >
              <div
                className="h-full rounded-full transition-[width] duration-500"
                style={{
                  width: `${Math.min(1, budgetUsed) * 100}%`,
                  background: budgetUsed > 1 ? 'var(--hero-expense)' : budgetUsed > 0.85 ? 'var(--c-amber)' : 'var(--hero-income)',
                }}
              />
            </div>
          </div>
        ) : (
          !isEmpty && (
            <p className="text-sm text-hero-muted">
              <Link to="/wiecej" className="font-semibold text-hero-ink underline decoration-hero-income underline-offset-4">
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
          text="Dodaj czynsz, raty i subskrypcje. Aplikacja przypomni o terminach i policzy, ile zostało do spłaty. Możesz też najpierw obejrzeć dane przykładowe w zakładce Więcej."
          action={<ButtonLink to="/rachunki/nowy">Dodaj pierwszy rachunek</ButtonLink>}
        />
      ) : (
        <>
          {/* ---------- Najbliższe płatności ---------- */}
          <Section title="Najbliższe 7 dni">
            {upcoming.length ? (
              <RowGroup>
                {upcoming.map((o) => {
                  const meta = metaOf(o);
                  return (
                    <ListRow
                      key={o.key}
                      to={KIND_ROUTE[o.kind] + o.id}
                      icon={meta.icon}
                      hue={meta.hue}
                      iconTone={o.status === 'overdue' ? 'expense' : 'neutral'}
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
                  );
                })}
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
                hue="emerald"
                icon={Receipt}
                label="Rachunki"
                main={`${paidCount(billsThisMonth)} z ${billsThisMonth.length}`}
                caption={billsThisMonth.length ? `zostało ${formatMoney(leftToPay(billsThisMonth))}` : 'brak w tym miesiącu'}
                done={billsThisMonth.length > 0 && paidCount(billsThisMonth) === billsThisMonth.length}
              />
              <Tile
                to="/wydatki/raty"
                hue="indigo"
                icon={CreditCard}
                label="Raty"
                main={`${paidCount(instThisMonth)} z ${instThisMonth.length}`}
                caption={instThisMonth.length ? `zostało ${formatMoney(leftToPay(instThisMonth))}` : 'brak w tym miesiącu'}
                done={instThisMonth.length > 0 && paidCount(instThisMonth) === instThisMonth.length}
              />
              <Tile
                to="/wydatki/subskrypcje"
                hue="violet"
                icon={Repeat}
                label="Subskrypcje"
                main={formatMoney(subsMonthly, { round: true })}
                caption="miesięcznie"
              />
              <Tile
                to="/analizy"
                hue="amber"
                icon={Receipt}
                label="Stałe opłaty"
                main={formatMoney(obligations.reduce((s, o) => s + o.amount, 0), { round: true })}
                caption="w tym miesiącu"
              />
            </div>
          </Section>
        </>
      )}
    </div>
  );
}

function Tile({
  to,
  hue,
  icon: Icon,
  label,
  main,
  caption,
  done,
}: {
  to: string;
  hue: Hue;
  icon: CategoryMeta['icon'];
  label: string;
  main: string;
  caption: string;
  done?: boolean;
}) {
  const style = hueStyle(hue);
  return (
    <Link
      to={to}
      style={{ backgroundColor: style.backgroundColor }}
      className="flex flex-col gap-1 rounded-[20px] px-4 py-3.5 hover:brightness-[0.98]"
    >
      <span className="flex items-center justify-between text-[13px] font-semibold" style={{ color: style.color }}>
        <span className="flex items-center gap-1.5">
          <Icon size={16} /> {label}
        </span>
        {done && <StatusMark status="paid" />}
      </span>
      <span className="display num text-[24px] font-semibold tracking-tight text-ink">{main}</span>
      <span className="text-[13px] text-muted">{caption}</span>
    </Link>
  );
}
