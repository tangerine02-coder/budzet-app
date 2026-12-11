import { Delete } from 'lucide-react';
import { useEffect } from 'react';
import { cx } from './ui';

/** Klawiatura PIN z kropkami. Obsługuje też fizyczną klawiaturę (cyfry, Backspace, Enter). */
export function PinPad({
  value,
  onChange,
  slots,
  max = 6,
  onEnter,
  error,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  slots: number; // ile kropek pokazać
  max?: number;
  onEnter?: () => void;
  error?: boolean;
  disabled?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (disabled) return;
      if (/^\d$/.test(e.key) && value.length < max) onChange(value + e.key);
      else if (e.key === 'Backspace') onChange(value.slice(0, -1));
      else if (e.key === 'Enter') onEnter?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [value, onChange, max, onEnter, disabled]);

  const press = (d: string) => !disabled && value.length < max && onChange(value + d);

  return (
    <div className="flex flex-col items-center gap-8">
      <div className={cx('flex h-5 items-center gap-4', error && 'animate-[shake_320ms]')} aria-live="polite" aria-label={`Wpisano ${value.length} cyfr`}>
        {Array.from({ length: slots }, (_, i) => (
          <span
            key={i}
            className={cx(
              'size-3.5 rounded-full border-2 transition-colors',
              error ? 'border-expense bg-expense' : i < value.length ? 'border-accent bg-accent' : 'border-faint',
            )}
          />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-x-6 gap-y-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <Key key={d} onClick={() => press(d)} disabled={disabled}>
            {d}
          </Key>
        ))}
        <span />
        <Key onClick={() => press('0')} disabled={disabled}>
          0
        </Key>
        <button
          type="button"
          aria-label="Usuń cyfrę"
          onClick={() => onChange(value.slice(0, -1))}
          disabled={disabled || !value}
          className="grid size-[72px] place-items-center rounded-full text-muted hover:bg-sunken disabled:opacity-30"
        >
          <Delete size={24} />
        </button>
      </div>
    </div>
  );
}

function Key({ children, onClick, disabled }: { children: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="display num grid size-[72px] place-items-center rounded-full bg-surface text-[28px] font-medium shadow-lift active:bg-accent-soft disabled:opacity-40"
    >
      {children}
    </button>
  );
}
