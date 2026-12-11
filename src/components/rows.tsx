import { ChevronRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cx } from './ui';

/** Wiersz listy: ikona, tytuł + podpis, prawa kolumna (kwota/status), cały klikalny. */
export function ListRow({
  to,
  icon: Icon,
  iconTone = 'neutral',
  title,
  subtitle,
  right,
  below,
}: {
  to: string;
  icon: LucideIcon;
  iconTone?: 'neutral' | 'income' | 'expense' | 'accent' | 'warn' | 'muted';
  title: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
  below?: ReactNode;
}) {
  return (
    <li>
      <Link to={to} className="flex items-center gap-3.5 px-4 py-3.5 hover:bg-sunken/60 focus-visible:bg-sunken/60">
        <span
          className={cx(
            'grid size-10 shrink-0 place-items-center rounded-full',
            iconTone === 'neutral' && 'bg-sunken text-ink',
            iconTone === 'income' && 'bg-income-soft text-income',
            iconTone === 'expense' && 'bg-expense-soft text-expense',
            iconTone === 'accent' && 'bg-accent-soft text-accent',
            iconTone === 'warn' && 'bg-warn-soft text-warn',
            iconTone === 'muted' && 'bg-sunken text-faint',
          )}
        >
          <Icon size={19} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{title}</span>
          {subtitle && <span className="block text-[13.5px] leading-snug text-muted">{subtitle}</span>}
          {below && <span className="mt-2 block">{below}</span>}
        </span>
        {right && <span className="flex shrink-0 flex-col items-end gap-1 text-right">{right}</span>}
        <ChevronRight size={18} className="-mr-1 shrink-0 text-faint" aria-hidden />
      </Link>
    </li>
  );
}
