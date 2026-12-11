import { Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { NavLink, Navigate, useParams } from 'react-router-dom';
import { ListRow } from '../components/rows';
import { Amount, ButtonLink, EmptyState, ProgressBar, RowGroup, Section, Segmented, StatusMark, cx } from '../components/ui';
import { useBudgetData } from '../data';
import {
  billDueDate,
  billIsDueInMonth,
  installmentStats,
  monthTotals,
  nextBillMonth,
  nextSubscriptionDate,
  paymentStatus,
  subscriptionMonthlyCost,
} from '../lib/calc';
import {
  BILL_CATEGORIES,
  INSTALLMENT_TYPES,
  INTERVAL_LABELS,
  SUBSCRIPTION_CATEGORIES,
  transactionCategoryMeta,
} from '../lib/categories';
import { currentMonth, formatDate, formatMonth, monthOf, today, weekdayShort } from '../lib/dates';
import { formatMoney } from '../lib/money';
import type { Bill, SubscriptionCategory } from '../types';

const TABS = [
  { slug: 'rachunki', label: 'Rachunki' },
  { slug: 'raty', label: 'Raty' },
  { slug: 'subskrypcje', label: 'Subskrypcje' },
  { slug: 'historia', label: 'Historia' },
] as const;

export function Expenses() {
  const { tab } = useParams();
  if (!TABS.some((t) => t.slug === tab)) return <Navigate to="/wydatki/rachunki" replace />;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="display pt-2 text-[28px] font-bold tracking-tight">Wydatki i zobowiązania</h1>
      <nav aria-label="Rodzaj" className="-mx-4 overflow-x-auto px-4">
        <div className="flex w-max gap-1 rounded-full bg-sunken p-1">
          {TABS.map((t) => (
            <NavLink
              key={t.slug}
              to={`/wydatki/${t.slug}`}
              replace
              className={({ isActive }) =>
                cx(
                  'min-h-10 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors',
                  isActive ? 'bg-surface text-ink shadow-lift' : 'text-muted hover:text-ink',
                )
              }
            >
              {t.label}
            </NavLink>
          ))}
        </div>
      </nav>
      {tab === 'rachunki' && <BillsTab />}
      {tab === 'raty' && <InstallmentsTab />}
      {tab === 'subskrypcje' && <SubscriptionsTab />}
      {tab === 'historia' && <HistoryTab />}
    </div>
  );
}

// ---------------- Rachunki ----------------

function BillsTab() {
  const { bills } = useBudgetData();
  const todayDate = today();
  const month = currentMonth();
  const active = bills.filter((b) => b.active).sort((a, b) => a.dueDay - b.dueDay);
  const inactive = bills.filter((b) => !b.active);
  const dueNow = active.filter((b) => billIsDueInMonth(b, month));
  const monthSum = dueNow.reduce((s, b) => s + (b.payments[month]?.amount ?? b.amount), 0);
  const paidSum = dueNow.reduce((s, b) => s + (b.payments[month]?.amount ?? 0), 0);

  if (!bills.length)
    return (
      <EmptyState
        title="Brak rachunków"
        text="Dodaj czynsz, prąd, internet i inne stałe opłaty. Zapiszesz przy nich numer konta i link do płatności."
        action={<ButtonLink to="/rachunki/nowy">Dodaj rachunek</ButtonLink>}
      />
    );

  return (
    <div className="flex flex-col gap-6">
      <Summary
        items={[
          { label: `Rachunki, ${formatMonth(month, false)}`, value: monthSum },
          { label: 'Zapłacono', value: paidSum, tone: 'income' },
        ]}
      />
      <RowGroup>
        {active.map((b) => (
          <BillRow key={b.id} bill={b} month={month} todayDate={todayDate} />
        ))}
      </RowGroup>
      {inactive.length > 0 && (
        <Section title="Nieaktywne">
          <RowGroup>
            {inactive.map((b) => (
              <ListRow
                key={b.id}
                to={`/rachunki/${b.id}`}
                icon={BILL_CATEGORIES[b.category].icon}
                hue={BILL_CATEGORIES[b.category].hue}
                iconTone="muted"
                title={b.name}
                subtitle="wstrzymany"
                right={<Amount value={b.amount} className="text-muted" />}
              />
            ))}
          </RowGroup>
        </Section>
      )}
      <AddLink to="/rachunki/nowy" label="Dodaj rachunek" />
    </div>
  );
}

function BillRow({ bill, month, todayDate }: { bill: Bill; month: string; todayDate: string }) {
  const due = billIsDueInMonth(bill, month);
  const next = due ? month : nextBillMonth(bill, month);
  const record = due ? bill.payments[month] : undefined;
  const status = due ? paymentStatus(record, billDueDate(bill, month), todayDate) : null;
  const subtitle = due
    ? record
      ? `zapłacono ${formatDate(record.paidAt)}`
      : `termin ${formatDate(billDueDate(bill, month))}`
    : next
      ? `${INTERVAL_LABELS[bill.intervalMonths]}, następny ${formatMonth(next, false)}`
      : INTERVAL_LABELS[bill.intervalMonths];
  return (
    <ListRow
      to={`/rachunki/${bill.id}`}
      icon={BILL_CATEGORIES[bill.category].icon}
      hue={BILL_CATEGORIES[bill.category].hue}
      iconTone={status === 'overdue' ? 'expense' : 'accent'}
      title={bill.name}
      subtitle={<span className={cx(status === 'overdue' && 'text-expense')}>{subtitle}</span>}
      right={
        <>
          <Amount value={record?.amount ?? bill.amount} className="font-semibold" />
          {status ? <StatusMark status={status} /> : <span className="text-[12px] text-faint">nie w tym mies.</span>}
        </>
      }
    />
  );
}

// ---------------- Raty ----------------

function InstallmentsTab() {
  const { installments } = useBudgetData();
  const todayDate = today();
  const withStats = installments.map((i) => ({ inst: i, stats: installmentStats(i, todayDate) }));
  const active = withStats.filter((x) => !x.stats.completed).sort((a, b) => a.stats.endDate.localeCompare(b.stats.endDate));
  const done = withStats.filter((x) => x.stats.completed);
  const remaining = active.reduce((s, x) => s + x.stats.remainingAmount, 0);
  const monthly = active.filter((x) => !x.inst.paused).reduce((s, x) => s + x.inst.monthlyPayment, 0);

  if (!installments.length)
    return (
      <EmptyState
        title="Brak rat"
        text="Dodaj kredyt, raty za sprzęt albo leasing. Zobaczysz, ile zostało do spłaty i kiedy skończysz."
        action={<ButtonLink to="/raty/nowa">Dodaj ratę</ButtonLink>}
      />
    );

  return (
    <div className="flex flex-col gap-6">
      <Summary
        items={[
          { label: 'Zostało do spłaty', value: remaining },
          { label: 'Miesięcznie', value: monthly },
        ]}
      />
      {active.length > 0 && (
        <RowGroup>
          {active.map(({ inst, stats }) => {
            const meta = INSTALLMENT_TYPES[inst.type];
            const status = stats.overdueCount ? 'overdue' : stats.next && stats.next.month === currentMonth() ? 'due' : null;
            return (
              <ListRow
                key={inst.id}
                to={`/raty/${inst.id}`}
                icon={meta.icon}
                hue={meta.hue}
                iconTone={stats.overdueCount ? 'expense' : inst.paused ? 'muted' : 'accent'}
                title={inst.name}
                subtitle={
                  inst.paused
                    ? 'wstrzymana'
                    : `${stats.paidCount} z ${inst.totalInstallments} rat, koniec ${formatDate(stats.endDate, { year: true })}`
                }
                right={
                  <>
                    <Amount value={inst.monthlyPayment} className="font-semibold" />
                    {status && <StatusMark status={status} />}
                  </>
                }
                below={
                  <span className="flex flex-col gap-1.5">
                    <ProgressBar value={stats.progress} label={`Spłacono ${Math.round(stats.progress * 100)}%`} tone="income" />
                    <span className="text-[13px] text-muted">
                      zostało <span className="num font-medium text-ink">{formatMoney(stats.remainingAmount)}</span>
                    </span>
                  </span>
                }
              />
            );
          })}
        </RowGroup>
      )}
      {done.length > 0 && (
        <Section title="Spłacone">
          <RowGroup>
            {done.map(({ inst }) => (
              <ListRow
                key={inst.id}
                to={`/raty/${inst.id}`}
                icon={INSTALLMENT_TYPES[inst.type].icon}
                iconTone="income"
                title={inst.name}
                subtitle="spłacona w całości"
                right={<Amount value={inst.totalAmount} className="text-muted" />}
              />
            ))}
          </RowGroup>
        </Section>
      )}
      <AddLink to="/raty/nowa" label="Dodaj ratę" />
    </div>
  );
}

// ---------------- Subskrypcje ----------------

function SubscriptionsTab() {
  const { subscriptions } = useBudgetData();
  const todayDate = today();
  const active = subscriptions.filter((s) => !s.cancelled);
  const cancelled = subscriptions.filter((s) => s.cancelled);
  const monthly = active.reduce((s, x) => s + subscriptionMonthlyCost(x), 0);

  const groups = useMemo(() => {
    const map = new Map<SubscriptionCategory, typeof active>();
    for (const s of active) map.set(s.category, [...(map.get(s.category) ?? []), s]);
    return [...map.entries()].sort((a, b) =>
      SUBSCRIPTION_CATEGORIES[a[0]].label.localeCompare(SUBSCRIPTION_CATEGORIES[b[0]].label, 'pl'),
    );
  }, [active]);

  if (!subscriptions.length)
    return (
      <EmptyState
        title="Brak subskrypcji"
        text="Dodaj serwisy, zajęcia i programy opłacane co miesiąc lub co rok. Zobaczysz, ile łącznie kosztują."
        action={<ButtonLink to="/subskrypcje/nowa">Dodaj subskrypcję</ButtonLink>}
      />
    );

  return (
    <div className="flex flex-col gap-6">
      {groups.map(([cat, list]) => (
        <Section key={cat} title={SUBSCRIPTION_CATEGORIES[cat].label}>
          <RowGroup>
            {list.map((s) => {
              const next = nextSubscriptionDate(s, todayDate);
              return (
                <ListRow
                  key={s.id}
                  to={`/subskrypcje/${s.id}`}
                  icon={SUBSCRIPTION_CATEGORIES[s.category].icon}
                  hue={SUBSCRIPTION_CATEGORIES[s.category].hue}
                  title={s.name}
                  subtitle={next ? `następna płatność ${formatDate(next)}` : undefined}
                  right={
                    <>
                      <Amount value={s.amount} className="font-semibold" />
                      <span className="text-[12px] text-muted">{s.cycle === 'monthly' ? 'miesięcznie' : 'rocznie'}</span>
                    </>
                  }
                />
              );
            })}
          </RowGroup>
        </Section>
      ))}
      {cancelled.length > 0 && (
        <Section title="Anulowane">
          <RowGroup>
            {cancelled.map((s) => (
              <ListRow
                key={s.id}
                to={`/subskrypcje/${s.id}`}
                icon={SUBSCRIPTION_CATEGORIES[s.category].icon}
                iconTone="muted"
                title={<span className="text-muted line-through decoration-faint">{s.name}</span>}
                right={<Amount value={s.amount} className="text-muted" />}
              />
            ))}
          </RowGroup>
        </Section>
      )}
      <div className="flex items-baseline justify-between rounded-[18px] bg-accent-soft px-4 py-3.5 text-accent">
        <span className="font-medium">Łącznie na subskrypcje</span>
        <span className="display num text-xl font-semibold">{formatMoney(monthly)} / mies.</span>
      </div>
      <AddLink to="/subskrypcje/nowa" label="Dodaj subskrypcję" />
    </div>
  );
}

// ---------------- Historia ----------------

function HistoryTab() {
  const { transactions } = useBudgetData();
  const [kind, setKind] = useState<'all' | 'expense' | 'income'>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('pl');
    return transactions
      .filter((t) => kind === 'all' || t.kind === kind)
      .filter((t) => {
        if (!q) return true;
        const label = transactionCategoryMeta(t.kind, t.category).label;
        return `${t.description ?? ''} ${label}`.toLocaleLowerCase('pl').includes(q);
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [transactions, kind, query]);

  const byMonth = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const t of filtered) map.set(monthOf(t.date), [...(map.get(monthOf(t.date)) ?? []), t]);
    return [...map.entries()];
  }, [filtered]);

  if (!transactions.length)
    return (
      <EmptyState
        title="Historia jest pusta"
        text="Tu pojawią się wydatki, przychody oraz rachunki i raty oznaczone jako zapłacone."
        action={<ButtonLink to="/transakcje/nowa?rodzaj=wydatek">Dodaj wydatek</ButtonLink>}
      />
    );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <label className="relative block">
          <span className="sr-only">Szukaj w historii</span>
          <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Szukaj: opis lub kategoria"
            className="min-h-12 w-full rounded-full border border-line bg-surface pr-4 pl-10 text-base placeholder:text-faint focus:border-accent focus:outline-none"
          />
        </label>
        <Segmented
          label="Pokaż"
          value={kind}
          onChange={setKind}
          options={[
            { value: 'all', label: 'Wszystko' },
            { value: 'expense', label: 'Wydatki' },
            { value: 'income', label: 'Przychody' },
          ]}
        />
      </div>
      {byMonth.length === 0 && <p className="px-1 text-muted">Nic nie pasuje do wyszukiwania.</p>}
      {byMonth.map(([m, list]) => {
        const t = monthTotals(list, m);
        return (
          <Section
            key={m}
            title={formatMonth(m)}
            action={
              <span className="num text-sm text-muted">
                {kind !== 'income' && <span className="text-expense">−{formatMoney(t.expense, { round: true })}</span>}
                {kind === 'all' && ' '}
                {kind !== 'expense' && <span className="text-income">+{formatMoney(t.income, { round: true })}</span>}
              </span>
            }
          >
            <RowGroup>
              {list.map((tx) => {
                const meta = transactionCategoryMeta(tx.kind, tx.category);
                return (
                  <ListRow
                    key={tx.id}
                    to={`/transakcje/${tx.id}`}
                    icon={meta.icon}
                    hue={meta.hue}
                    title={tx.description || meta.label}
                    subtitle={`${weekdayShort(tx.date)}, ${formatDate(tx.date)}${tx.description ? `, ${meta.label}` : ''}`}
                    right={
                      <Amount
                        value={tx.kind === 'income' ? tx.amount : -tx.amount}
                        sign
                        className={cx('font-semibold', tx.kind === 'income' && 'text-income')}
                      />
                    }
                  />
                );
              })}
            </RowGroup>
          </Section>
        );
      })}
    </div>
  );
}

// ---------------- Wspólne ----------------

function Summary({ items }: { items: { label: string; value: number; tone?: 'income' }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-4 px-1">
      {items.map((i) => (
        <div key={i.label}>
          <dt className="text-[13px] text-muted first-letter:uppercase">{i.label}</dt>
          <dd className={cx('display num text-[24px] font-semibold tracking-tight', i.tone === 'income' && 'text-income')}>
            {formatMoney(i.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function AddLink({ to, label }: { to: string; label: string }) {
  return (
    <ButtonLink to={to} variant="secondary" className="self-start">
      <Plus size={18} /> {label}
    </ButtonLink>
  );
}
