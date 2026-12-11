import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { PageHeader, StickyActions } from '../components/AppShell';
import { PaymentFields, cleanPayment } from '../components/PaymentFields';
import { toast } from '../components/toast';
import { Button, CategoryPicker, MoneyInput, Select, TextArea, TextInput } from '../components/ui';
import { repos, useEntity } from '../data';
import { BILL_CATEGORIES, INTERVAL_LABELS } from '../lib/categories';
import { currentMonth } from '../lib/dates';
import { moneyToInput, parseMoney } from '../lib/money';
import type { Bill, BillCategory, PaymentDetails } from '../types';

export function BillForm() {
  const { id } = useParams();
  const existing = useEntity(repos.bills, id);
  if (id && !existing) return <Navigate to="/wydatki/rachunki" replace />;
  return <BillFormInner key={id ?? 'new'} existing={existing} />;
}

function BillFormInner({ existing }: { existing?: Bill }) {
  const navigate = useNavigate();
  const [category, setCategory] = useState<BillCategory>(existing?.category ?? 'rent');
  const [name, setName] = useState(existing?.name ?? '');
  const [amount, setAmount] = useState(moneyToInput(existing?.amount));
  const [dueDay, setDueDay] = useState(String(existing?.dueDay ?? 10));
  const [interval, setIntervalMonths] = useState<Bill['intervalMonths']>(existing?.intervalMonths ?? 1);
  const [firstMonth, setFirstMonth] = useState(existing?.firstMonth ?? currentMonth());
  const [payment, setPayment] = useState<PaymentDetails>(existing?.payment ?? {});
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [submitted, setSubmitted] = useState(false);

  const amountGr = parseMoney(amount);
  const day = Number(dueDay);
  const errors = {
    name: !name.trim() ? 'Podaj nazwę rachunku.' : null,
    amount: amountGr === null || amountGr <= 0 ? 'Podaj kwotę, np. 120 albo 89,99.' : null,
    dueDay: !Number.isInteger(day) || day < 1 || day > 31 ? 'Dzień od 1 do 31.' : null,
  };
  const hasErrors = Object.values(errors).some(Boolean);

  const pickCategory = (c: BillCategory) => {
    // podpowiedź nazwy, dopóki nie wpisano własnej
    if (!name.trim() || Object.values(BILL_CATEGORIES).some((m) => m.label === name)) {
      setName(c === 'other' ? '' : BILL_CATEGORIES[c].label);
    }
    setCategory(c);
  };

  const save = async () => {
    setSubmitted(true);
    if (hasErrors) return;
    const data = {
      name: name.trim(),
      category,
      amount: amountGr!,
      dueDay: day,
      intervalMonths: interval,
      firstMonth,
      payment: cleanPayment(payment),
      notes: notes.trim() || undefined,
    };
    if (existing) {
      await repos.bills.update(existing.id, data);
      toast('Zapisano zmiany');
      navigate(`/rachunki/${existing.id}`, { replace: true });
    } else {
      const created = await repos.bills.create({ ...data, active: true, payments: {} });
      toast('Dodano rachunek');
      navigate(`/rachunki/${created.id}`, { replace: true });
    }
  };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <PageHeader title={existing ? 'Edytuj rachunek' : 'Nowy rachunek'} back="/wydatki/rachunki" />
      <div className="flex flex-col gap-5">
        <CategoryPicker
          label="Rodzaj"
          value={category}
          onChange={pickCategory}
          options={Object.entries(BILL_CATEGORIES).map(([value, m]) => ({ value: value as BillCategory, label: m.label, icon: m.icon, hue: m.hue }))}
        />
        <TextInput label="Nazwa" value={name} onChange={(e) => setName(e.target.value)} error={submitted ? errors.name : null} />
        <MoneyInput label="Kwota" value={amount} onChange={setAmount} large error={submitted ? errors.amount : null} hint="Typowa kwota — przy zapłacie wpiszesz faktyczną." />
        <div className="grid grid-cols-2 gap-3">
          <TextInput
            label="Dzień płatności"
            inputMode="numeric"
            value={dueDay}
            onChange={(e) => setDueDay(e.target.value.replace(/\D/g, '').slice(0, 2))}
            error={submitted ? errors.dueDay : null}
          />
          <Select label="Jak często" value={interval} onChange={(e) => setIntervalMonths(Number(e.target.value) as Bill['intervalMonths'])}>
            {Object.entries(INTERVAL_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </div>
        {interval !== 1 && (
          <TextInput
            label="Pierwszy miesiąc płatności"
            type="month"
            value={firstMonth}
            onChange={(e) => e.target.value && setFirstMonth(e.target.value)}
            hint="Od niego liczymy kolejne terminy."
          />
        )}
        <PaymentFields value={payment} onChange={setPayment} defaultOpen={!!existing && Object.keys(existing.payment).length > 0} />
        <TextArea label="Notatki" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <StickyActions>
        <Button type="submit" block>
          {existing ? 'Zapisz zmiany' : 'Dodaj rachunek'}
        </Button>
      </StickyActions>
    </form>
  );
}
