import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { PageHeader, StickyActions } from '../components/AppShell';
import { PaymentFields, cleanPayment } from '../components/PaymentFields';
import { toast } from '../components/toast';
import { Button, CategoryPicker, MoneyInput, TextArea, TextInput } from '../components/ui';
import { repos, useEntity } from '../data';
import { INSTALLMENT_TYPES } from '../lib/categories';
import { addMonths, currentMonth, dateInMonth, formatDate, monthsBetween, today } from '../lib/dates';
import { formatMoney, moneyToInput, parseMoney } from '../lib/money';
import type { Installment, InstallmentType, PaymentDetails } from '../types';

export function InstallmentForm() {
  const { id } = useParams();
  const existing = useEntity(repos.installments, id);
  if (id && !existing) return <Navigate to="/wydatki/raty" replace />;
  return <InstallmentFormInner key={id ?? 'new'} existing={existing} />;
}

function InstallmentFormInner({ existing }: { existing?: Installment }) {
  const navigate = useNavigate();
  const [type, setType] = useState<InstallmentType>(existing?.type ?? 'equipment');
  const [name, setName] = useState(existing?.name ?? '');
  const [monthly, setMonthly] = useState(moneyToInput(existing?.monthlyPayment));
  const [total, setTotal] = useState(moneyToInput(existing?.totalAmount));
  const [count, setCount] = useState(existing ? String(existing.totalInstallments) : '');
  const [firstMonth, setFirstMonth] = useState(existing?.firstPaymentMonth ?? currentMonth());
  const [dueDay, setDueDay] = useState(String(existing?.dueDay ?? 10));
  const [paidBefore, setPaidBefore] = useState(existing ? String(existing.paidBefore) : '');
  const [payment, setPayment] = useState<PaymentDetails>(existing?.payment ?? {});
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [submitted, setSubmitted] = useState(false);

  const monthlyGr = parseMoney(monthly);
  const totalGr = total.trim() ? parseMoney(total) : null;
  const n = Number(count);
  const day = Number(dueDay);
  const before = paidBefore.trim() ? Number(paidBefore) : 0;

  // Ile rat miało już termin przed dziś — podpowiedź dla „zapłacono wcześniej”.
  const elapsed = (() => {
    if (!Number.isInteger(n) || n < 1 || !Number.isInteger(day)) return 0;
    let k = 0;
    for (let i = 0; i < n; i++) {
      if (dateInMonth(addMonths(firstMonth, i), day) < today()) k++;
      else break;
    }
    return k;
  })();

  const errors = {
    name: !name.trim() ? 'Podaj nazwę, np. „Raty za laptop”.' : null,
    monthly: monthlyGr === null || monthlyGr <= 0 ? 'Podaj kwotę raty.' : null,
    total: total.trim() && (totalGr === null || totalGr <= 0) ? 'Nieprawidłowa kwota.' : null,
    count: !Number.isInteger(n) || n < 1 || n > 600 ? 'Liczba rat od 1 do 600.' : null,
    dueDay: !Number.isInteger(day) || day < 1 || day > 31 ? 'Dzień od 1 do 31.' : null,
    paidBefore: !Number.isInteger(before) || before < 0 || (Number.isInteger(n) && before > n) ? 'Nie więcej niż liczba rat.' : null,
  };
  const hasErrors = Object.values(errors).some(Boolean);
  const computedTotal = monthlyGr && Number.isInteger(n) && n > 0 ? monthlyGr * n : null;
  const lastDue = Number.isInteger(n) && n > 0 && !errors.dueDay ? dateInMonth(addMonths(firstMonth, n - 1), day) : null;

  const save = async () => {
    setSubmitted(true);
    if (hasErrors) return;
    const data = {
      name: name.trim(),
      type,
      monthlyPayment: monthlyGr!,
      totalAmount: totalGr ?? computedTotal!,
      totalInstallments: n,
      firstPaymentMonth: firstMonth,
      dueDay: day,
      paidBefore: before,
      payment: cleanPayment(payment),
      notes: notes.trim() || undefined,
    };
    if (existing) {
      // zapisy zapłat poza nowym harmonogramem przestają mieć znaczenie, ale ich nie kasujemy
      await repos.installments.update(existing.id, data);
      toast('Zapisano zmiany');
      navigate(`/raty/${existing.id}`, { replace: true });
    } else {
      const created = await repos.installments.create({ ...data, paused: false, payments: {} });
      toast('Dodano ratę');
      navigate(`/raty/${created.id}`, { replace: true });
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
      <PageHeader title={existing ? 'Edytuj ratę' : 'Nowa rata'} back="/wydatki/raty" />
      <div className="flex flex-col gap-5">
        <CategoryPicker
          label="Rodzaj"
          value={type}
          onChange={setType}
          options={Object.entries(INSTALLMENT_TYPES).map(([value, m]) => ({ value: value as InstallmentType, label: m.label, icon: m.icon, hue: m.hue }))}
        />
        <TextInput label="Nazwa" placeholder="np. Raty za laptop" value={name} onChange={(e) => setName(e.target.value)} error={submitted ? errors.name : null} />
        <MoneyInput label="Rata miesięczna" value={monthly} onChange={setMonthly} large error={submitted ? errors.monthly : null} />
        <div className="grid grid-cols-2 gap-3">
          <TextInput
            label="Liczba rat"
            inputMode="numeric"
            value={count}
            onChange={(e) => setCount(e.target.value.replace(/\D/g, '').slice(0, 3))}
            error={submitted ? errors.count : null}
          />
          <TextInput
            label="Dzień płatności"
            inputMode="numeric"
            value={dueDay}
            onChange={(e) => setDueDay(e.target.value.replace(/\D/g, '').slice(0, 2))}
            error={submitted ? errors.dueDay : null}
          />
        </div>
        <MoneyInput
          label="Całkowita kwota do spłaty"
          value={total}
          onChange={setTotal}
          error={submitted ? errors.total : null}
          hint={
            computedTotal
              ? total.trim()
                ? totalGr && totalGr !== computedTotal
                  ? `Rata × liczba rat to ${formatMoney(computedTotal)} — różnica może wynikać z ostatniej raty lub odsetek.`
                  : undefined
                : `Puste pole = rata × liczba rat, czyli ${formatMoney(computedTotal)}.`
              : 'Z umowy; puste pole = rata × liczba rat.'
          }
        />
        <TextInput
          label="Miesiąc pierwszej raty"
          type="month"
          value={firstMonth}
          onChange={(e) => e.target.value && setFirstMonth(e.target.value)}
          hint={lastDue ? `Ostatnia rata: ${formatDate(lastDue, { year: true })}.` : undefined}
        />
        <TextInput
          label="Ile rat już zapłacono przed dodaniem"
          inputMode="numeric"
          placeholder="0"
          value={paidBefore}
          onChange={(e) => setPaidBefore(e.target.value.replace(/\D/g, '').slice(0, 3))}
          error={submitted ? errors.paidBefore : null}
          hint={
            !existing && elapsed > 0 && monthsBetween(firstMonth, currentMonth()) >= 0 ? (
              <span>
                Do dziś minął termin {elapsed} {elapsed === 1 ? 'raty' : 'rat'}.{' '}
                <button type="button" className="font-semibold text-accent hover:underline" onClick={() => setPaidBefore(String(elapsed))}>
                  Wpisz {elapsed}
                </button>
              </span>
            ) : (
              'Te raty liczą się jako spłacone, bez wpisów w historii.'
            )
          }
        />
        <PaymentFields value={payment} onChange={setPayment} defaultOpen={!!existing && Object.keys(existing.payment).length > 0} />
        <TextArea label="Notatki" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <StickyActions>
        <Button type="submit" block>
          {existing ? 'Zapisz zmiany' : 'Dodaj ratę'}
        </Button>
      </StickyActions>
    </form>
  );
}
