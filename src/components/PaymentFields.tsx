import { ChevronDown } from 'lucide-react';
import type { PaymentDetails } from '../types';
import { TextInput } from './ui';

/** Suma kontrolna NRB/IBAN (mod 97). Zwraca null dla pustego pola. */
export function accountNumberValid(nr: string | undefined): boolean | null {
  const raw = (nr ?? '').replace(/\s/g, '').toUpperCase();
  if (!raw) return null;
  const iban = /^\d{26}$/.test(raw) ? 'PL' + raw : raw;
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)) return false;
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  const numeric = rearranged.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let rem = 0;
  for (const ch of numeric) rem = (rem * 10 + Number(ch)) % 97;
  return rem === 1;
}

export function PaymentFields({
  value,
  onChange,
  defaultOpen,
}: {
  value: PaymentDetails;
  onChange: (v: PaymentDetails) => void;
  defaultOpen?: boolean;
}) {
  const set = (k: keyof PaymentDetails) => (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ ...value, [k]: e.target.value });
  const valid = accountNumberValid(value.accountNumber);
  return (
    <details className="group rounded-[18px] border border-line bg-surface" open={defaultOpen}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between px-4 font-semibold [&::-webkit-details-marker]:hidden">
        Dane do płatności
        <ChevronDown size={20} className="text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="flex flex-col gap-4 px-4 pb-4">
        <TextInput
          label="Link do strony płatności"
          type="url"
          inputMode="url"
          placeholder="https://"
          value={value.url ?? ''}
          onChange={set('url')}
        />
        <TextInput
          label="Numer konta"
          inputMode="numeric"
          autoComplete="off"
          placeholder="26 cyfr"
          value={value.accountNumber ?? ''}
          onChange={set('accountNumber')}
          className="num"
          hint={valid === true ? 'Suma kontrolna się zgadza.' : undefined}
          error={valid === false ? 'Ten numer ma błędną sumę kontrolną — sprawdź cyfry.' : null}
        />
        <TextInput label="Odbiorca" value={value.recipientName ?? ''} onChange={set('recipientName')} />
        <TextInput label="Adres odbiorcy" value={value.recipientAddress ?? ''} onChange={set('recipientAddress')} />
        <TextInput label="Tytuł przelewu" value={value.transferTitle ?? ''} onChange={set('transferTitle')} />
      </div>
    </details>
  );
}

/** Usuwa puste pola, żeby nie zapisywać "" w bazie. */
export function cleanPayment(p: PaymentDetails): PaymentDetails {
  const out: PaymentDetails = {};
  for (const [k, v] of Object.entries(p)) if (typeof v === 'string' && v.trim()) out[k as keyof PaymentDetails] = v.trim();
  return out;
}
