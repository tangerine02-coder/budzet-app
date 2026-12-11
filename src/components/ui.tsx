import { Check, ChevronDown, Copy } from 'lucide-react';
import {
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  useId,
  useState,
} from 'react';
import { Link } from 'react-router-dom';
import { formatMoney } from '../lib/money';
import type { Hue } from '../lib/categories';
import type { Grosze, Obligation } from '../types';
import { toast } from './toast';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
export { cx };

// ---------- Przyciski ----------

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'ghost-danger';

const buttonClass = (variant: Variant, block?: boolean, className?: string) =>
  cx(
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
    variant === 'primary' && 'bg-accent text-accent-ink hover:brightness-110 active:brightness-95',
    variant === 'secondary' && 'bg-accent-soft text-accent hover:brightness-[1.03]',
    variant === 'ghost' && 'text-ink hover:bg-sunken',
    variant === 'danger' && 'bg-expense-soft text-expense hover:brightness-[1.03]',
    variant === 'ghost-danger' && 'text-expense hover:bg-expense-soft',
    block && 'w-full',
    className,
  );

export function Button({
  variant = 'primary',
  className,
  block,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; block?: boolean }) {
  return <button type="button" {...props} className={buttonClass(variant, block, className)} />;
}

export function ButtonLink({
  to,
  variant = 'primary',
  block,
  className,
  children,
}: {
  to: string;
  variant?: Variant;
  block?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link to={to} className={buttonClass(variant, block, className)}>
      {children}
    </Link>
  );
}

/** Link zewnętrzny wyglądający jak przycisk (strona płatności, anulowanie). */
export function ExternalButton({
  href,
  variant = 'secondary',
  block,
  children,
}: {
  href: string;
  variant?: Variant;
  block?: boolean;
  children: ReactNode;
}) {
  const safe = /^https?:\/\//i.test(href) ? href : `https://${href}`;
  return (
    <a href={safe} target="_blank" rel="noopener noreferrer" className={buttonClass(variant, block)}>
      {children}
    </a>
  );
}

export function IconButton({
  label,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={cx('grid size-11 place-items-center rounded-full text-ink hover:bg-sunken', className)}
    >
      {children}
    </button>
  );
}

// ---------- Pola formularza ----------

export function Field({
  label,
  hint,
  error,
  children,
  htmlFor,
}: {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-muted">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-sm text-expense" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-sm text-faint">{hint}</p>
      ) : null}
    </div>
  );
}

const inputClass =
  'min-h-12 w-full rounded-xl border border-line bg-surface px-3.5 text-base text-ink placeholder:text-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25';

export function TextInput({
  label,
  hint,
  error,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode; error?: string | null }) {
  const id = useId();
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id}>
      <input id={id} {...props} className={cx(inputClass, className)} aria-invalid={!!error || undefined} />
    </Field>
  );
}

export function MoneyInput({
  label,
  hint,
  error,
  value,
  onChange,
  large,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  value: string;
  onChange: (v: string) => void;
  large?: boolean;
}) {
  const id = useId();
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id}>
      <div className="relative">
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          {...props}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/[^\d,.\s]/g, ''))}
          aria-invalid={!!error || undefined}
          className={cx(
            inputClass,
            'num pr-12',
            large && 'display min-h-16 text-[32px] font-semibold tracking-tight',
          )}
        />
        <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-muted">zł</span>
      </div>
    </Field>
  );
}

export function Select({
  label,
  hint,
  children,
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint?: ReactNode }) {
  const id = useId();
  return (
    <Field label={label} hint={hint} htmlFor={id}>
      <div className="relative">
        <select id={id} {...props} className={cx(inputClass, 'appearance-none pr-10', className)}>
          {children}
        </select>
        <ChevronDown size={18} className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted" />
      </div>
    </Field>
  );
}

export function TextArea({
  label,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id}>
      <textarea id={id} rows={3} {...props} className={cx(inputClass, 'py-3')} />
    </Field>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-muted">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex rounded-full bg-sunken p-1">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={o.value === value}
            onClick={() => onChange(o.value)}
            className={cx(
              'min-h-10 flex-1 rounded-full px-3 text-sm font-semibold transition-colors',
              o.value === value ? 'bg-surface text-ink shadow-lift' : 'text-muted hover:text-ink',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Siatka ikon do wyboru kategorii. */
export function CategoryPicker<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; icon: React.ComponentType<{ size?: number }>; hue?: Hue }[];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium text-muted">{label}</legend>
      <div className="grid grid-cols-4 gap-2">
        {options.map(({ value: v, label: l, icon: Icon, hue }) => {
          const selected = v === value;
          const c = hue ? `var(--c-${hue})` : 'var(--accent)';
          return (
            <button
              key={v}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(v)}
              style={selected ? { borderColor: c, backgroundColor: hue ? `var(--c-${hue}-soft)` : 'var(--accent-soft)', color: c } : undefined}
              className={cx(
                'flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-1 text-center text-[12px] leading-tight transition-colors',
                selected ? 'font-semibold' : 'border-transparent bg-surface text-muted shadow-lift hover:text-ink',
              )}
            >
              <span style={selected ? undefined : { color: c }}>
                <Icon size={21} />
              </span>
              <span>{l}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

// ---------- Prezentacja ----------

export function Amount({
  value,
  className,
  sign,
  tone,
}: {
  value: Grosze;
  className?: string;
  sign?: boolean;
  tone?: 'income' | 'expense' | 'auto';
}) {
  const color =
    tone === 'income' ? 'text-income' : tone === 'expense' ? 'text-expense' : tone === 'auto' ? (value < 0 ? 'text-expense' : 'text-income') : '';
  return <span className={cx('num whitespace-nowrap', color, className)}>{formatMoney(value, { sign })}</span>;
}

const STATUS_TEXT: Record<Obligation['status'], string> = {
  paid: 'Zapłacone',
  due: 'Do zapłaty',
  overdue: 'Po terminie',
  scheduled: 'Zaplanowane',
};

/** Znacznik statusu: pełne kółko = zapłacone, pierścień = do zapłaty, czerwony = po terminie, romb = subskrypcja. */
export function StatusMark({ status, withText }: { status: Obligation['status']; withText?: boolean }) {
  const dot = (
    <span
      aria-hidden
      className={cx(
        'inline-block size-2.5 shrink-0 rounded-full',
        status === 'paid' && 'bg-income',
        status === 'due' && 'border-2 border-warn',
        status === 'overdue' && 'bg-expense ring-3 ring-expense-soft',
        status === 'scheduled' && 'size-2! rotate-45 rounded-[1.5px]! border-2 border-scheduled',
      )}
    />
  );
  if (!withText) return <span title={STATUS_TEXT[status]}>{dot}<span className="sr-only">{STATUS_TEXT[status]}</span></span>;
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 text-[13px] font-medium',
        status === 'paid' && 'text-income',
        status === 'due' && 'text-warn',
        status === 'overdue' && 'text-expense',
        status === 'scheduled' && 'text-scheduled',
      )}
    >
      {dot}
      {STATUS_TEXT[status]}
    </span>
  );
}

export function ProgressBar({ value, tone = 'accent', label }: { value: number; tone?: 'accent' | 'income' | 'expense' | 'warn'; label: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2 w-full overflow-hidden rounded-full bg-sunken"
    >
      <div
        className={cx(
          'h-full rounded-full transition-[width] duration-500',
          tone === 'accent' && 'bg-accent',
          tone === 'income' && 'bg-income',
          tone === 'expense' && 'bg-expense',
          tone === 'warn' && 'bg-warn',
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function Section({
  title,
  action,
  children,
  className,
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cx('flex flex-col gap-3', className)}>
      {(title || action) && (
        <div className="flex items-baseline justify-between gap-3 px-1">
          {title && <h2 className="display text-[19px] font-semibold tracking-tight">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Lista wierszy w jednym bloku — wiersze dzielone linią, bez osobnych kart. */
export function RowGroup({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx('overflow-hidden rounded-[20px] bg-surface shadow-lift', className)}>
      <ul className="divide-y divide-line">{children}</ul>
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-[20px] border border-dashed border-line px-5 py-6">
      <p className="display text-lg font-semibold">{title}</p>
      <p className="max-w-[46ch] text-muted">{text}</p>
      {action}
    </div>
  );
}

/** Wiersz „etykieta / wartość” z opcjonalnym kopiowaniem — do danych przelewu. */
export function InfoRow({ label, value, copy, mono }: { label: string; value?: ReactNode; copy?: string; mono?: boolean }) {
  const [copied, setCopied] = useState(false);
  if (!value) return null;
  const doCopy = async () => {
    if (!copy) return;
    try {
      await navigator.clipboard.writeText(copy);
      setCopied(true);
      toast(`Skopiowano: ${label.toLowerCase()}`);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast('Nie udało się skopiować — zaznacz tekst ręcznie');
    }
  };
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-[13px] text-muted">{label}</p>
        <p className={cx('break-words', mono && 'num tracking-wide')}>{value}</p>
      </div>
      {copy && (
        <IconButton label={`Kopiuj: ${label.toLowerCase()}`} onClick={doCopy} className="shrink-0 text-muted">
          {copied ? <Check size={18} /> : <Copy size={18} />}
        </IconButton>
      )}
    </li>
  );
}
