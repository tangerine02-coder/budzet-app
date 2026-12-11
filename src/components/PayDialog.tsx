import { useEffect, useState } from 'react';
import { today } from '../lib/dates';
import { moneyToInput, parseMoney } from '../lib/money';
import type { Grosze, ISODate } from '../types';
import { Sheet } from './Sheet';
import { Button, MoneyInput, TextInput } from './ui';

/** Okno „Oznacz jako zapłacony”: faktyczna kwota i data zapłaty. */
export function PayDialog({
  open,
  onClose,
  title,
  defaultAmount,
  onConfirm,
  confirmLabel = 'Oznacz jako zapłacony',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  defaultAmount: Grosze;
  onConfirm: (amount: Grosze, date: ISODate) => Promise<void>;
  confirmLabel?: string;
}) {
  const [amount, setAmount] = useState(moneyToInput(defaultAmount));
  const [date, setDate] = useState(today());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setAmount(moneyToInput(defaultAmount));
      setDate(today());
    }
  }, [open, defaultAmount]);

  const gr = parseMoney(amount);
  const valid = gr !== null && gr > 0 && !!date;

  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!valid) return;
          setBusy(true);
          await onConfirm(gr!, date);
          setBusy(false);
          onClose();
        }}
      >
        <MoneyInput label="Zapłacona kwota" value={amount} onChange={setAmount} large error={amount && gr === null ? 'Nieprawidłowa kwota.' : null} />
        <TextInput label="Data zapłaty" type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
        <p className="text-sm text-muted">Zapłata trafi też do historii jako wydatek.</p>
        <Button type="submit" block disabled={!valid || busy}>
          {confirmLabel}
        </Button>
      </form>
    </Sheet>
  );
}
