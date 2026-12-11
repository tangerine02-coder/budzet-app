import { useNavigate } from 'react-router-dom';
import { dateInMonth, daysInMonth, formatDate } from '../lib/dates';
import { formatMoney } from '../lib/money';
import type { ISODate, MonthKey, Obligation } from '../types';
import { cx } from './ui';

const ROUTE: Record<Obligation['kind'], string> = {
  bill: '/rachunki/',
  installment: '/raty/',
  subscription: '/subskrypcje/',
};

/**
 * Pasek miesiąca: każdy dzień to kreska, a nad nią znaczniki płatności przypadających tego dnia.
 * Rysowany na zielonej karcie salda. Zielone kółko = zapłacone, bursztynowy pierścień = do zapłaty,
 * czerwone = po terminie, fioletowy romb = subskrypcja.
 */
export function MonthStrip({
  month,
  todayDate,
  obligations,
}: {
  month: MonthKey;
  todayDate: ISODate;
  obligations: Obligation[];
}) {
  const navigate = useNavigate();
  const n = daysInMonth(month);
  const byDay = new Map<number, Obligation[]>();
  for (const o of obligations) {
    const d = Number(o.date.slice(8, 10));
    byDay.set(d, [...(byDay.get(d) ?? []), o]);
  }
  const isCurrent = todayDate.slice(0, 7) === month;
  const todayNum = Number(todayDate.slice(8, 10));

  return (
    <div className="select-none">
      <div className="flex h-[76px] items-end" role="list" aria-label="Płatności w tym miesiącu">
        {Array.from({ length: n }, (_, i) => {
          const day = i + 1;
          const items = byDay.get(day) ?? [];
          const past = isCurrent ? day < todayNum : todayDate > dateInMonth(month, day);
          const isToday = isCurrent && day === todayNum;
          const label = items.length
            ? `${formatDate(dateInMonth(month, day))}: ${items.map((o) => `${o.name} ${formatMoney(o.amount)}`).join(', ')}`
            : undefined;
          return (
            <div
              key={day}
              role={items.length ? 'listitem' : undefined}
              className="relative flex h-full flex-1 flex-col items-center justify-end"
            >
              {items.length > 0 && (
                <button
                  type="button"
                  title={label}
                  aria-label={label}
                  onClick={() => navigate(ROUTE[items[0].kind] + items[0].id)}
                  className="absolute bottom-[26px] flex flex-col-reverse items-center gap-[3px] p-0.5"
                >
                  {items.slice(0, 3).map((o) => (
                    <span
                      key={o.key}
                      className={cx(
                        'block size-[9px] rounded-full sm:size-[11px]',
                        o.status === 'paid' && 'bg-hero-income',
                        o.status === 'due' && 'border-2 border-hero-due bg-hero',
                        o.status === 'overdue' && 'bg-hero-expense ring-2 ring-hero-expense/30',
                        o.status === 'scheduled' && 'size-[8px]! rotate-45 rounded-[1.5px]! border-2 border-hero-scheduled bg-hero sm:size-[9px]!',
                      )}
                    />
                  ))}
                </button>
              )}
              <span
                aria-hidden
                className={cx(
                  'block w-[2px] rounded-full',
                  isToday ? 'h-[22px] w-[3px] bg-hero-income' : items.length ? 'h-[14px]' : 'h-[9px]',
                  !isToday && (past ? 'bg-hero-ink/55' : 'bg-hero-ink/20'),
                )}
              />
            </div>
          );
        })}
      </div>
      <div className="relative mt-1.5 h-4 text-[11px] text-hero-muted">
        {[1, 10, 20, n]
          .filter((d) => !isCurrent || Math.abs(d - todayNum) > 2)
          .map((d) => (
            <span
              key={d}
              className="num absolute -translate-x-1/2"
              style={{ left: `${((d - 0.5) / n) * 100}%` }}
            >
              {d}
            </span>
          ))}
        {isCurrent && (
          <span
            className="absolute -translate-x-1/2 font-semibold text-hero-income"
            style={{ left: `${((todayNum - 0.5) / n) * 100}%` }}
          >
            dziś
          </span>
        )}
      </div>
    </div>
  );
}
