import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { PageHeader, StickyActions } from '../components/AppShell';
import { toast } from '../components/toast';
import { Button, CategoryPicker, MoneyInput, Segmented, TextArea, TextInput } from '../components/ui';
import { repos, useEntity } from '../data';
import { SUBSCRIPTION_CATEGORIES } from '../lib/categories';
import { today } from '../lib/dates';
import { moneyToInput, parseMoney } from '../lib/money';
import type { Subscription, SubscriptionCategory } from '../types';

export function SubscriptionForm() {
  const { id } = useParams();
  const existing = useEntity(repos.subscriptions, id);
  if (id && !existing) return <Navigate to="/wydatki/subskrypcje" replace />;
  return <SubscriptionFormInner key={id ?? 'new'} existing={existing} />;
}

function SubscriptionFormInner({ existing }: { existing?: Subscription }) {
  const navigate = useNavigate();
  const [category, setCategory] = useState<SubscriptionCategory>(existing?.category ?? 'streaming');
  const [name, setName] = useState(existing?.name ?? '');
  const [amount, setAmount] = useState(moneyToInput(existing?.amount));
  const [cycle, setCycle] = useState<Subscription['cycle']>(existing?.cycle ?? 'monthly');
  const [anchorDate, setAnchorDate] = useState(existing?.anchorDate ?? today());
  const [paymentUrl, setPaymentUrl] = useState(existing?.paymentUrl ?? '');
  const [cancelUrl, setCancelUrl] = useState(existing?.cancelUrl ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [submitted, setSubmitted] = useState(false);

  const amountGr = parseMoney(amount);
  const errors = {
    name: !name.trim() ? 'Podaj nazwę subskrypcji.' : null,
    amount: amountGr === null || amountGr <= 0 ? 'Podaj kwotę.' : null,
    anchorDate: !anchorDate ? 'Wybierz datę.' : null,
  };
  const hasErrors = Object.values(errors).some(Boolean);

  const save = async () => {
    setSubmitted(true);
    if (hasErrors) return;
    const data = {
      name: name.trim(),
      category,
      amount: amountGr!,
      cycle,
      anchorDate,
      paymentUrl: paymentUrl.trim() || undefined,
      cancelUrl: cancelUrl.trim() || undefined,
      notes: notes.trim() || undefined,
    };
    if (existing) {
      await repos.subscriptions.update(existing.id, data);
      toast('Zapisano zmiany');
      navigate(`/subskrypcje/${existing.id}`, { replace: true });
    } else {
      const created = await repos.subscriptions.create({ ...data, cancelled: false });
      toast('Dodano subskrypcję');
      navigate(`/subskrypcje/${created.id}`, { replace: true });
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
      <PageHeader title={existing ? 'Edytuj subskrypcję' : 'Nowa subskrypcja'} back="/wydatki/subskrypcje" />
      <div className="flex flex-col gap-5">
        <CategoryPicker
          label="Kategoria"
          value={category}
          onChange={setCategory}
          options={Object.entries(SUBSCRIPTION_CATEGORIES).map(([value, m]) => ({ value: value as SubscriptionCategory, label: m.label, icon: m.icon, hue: m.hue }))}
        />
        <TextInput label="Nazwa" placeholder="np. serwis z filmami, karnet na jogę" value={name} onChange={(e) => setName(e.target.value)} error={submitted ? errors.name : null} />
        <MoneyInput label="Kwota" value={amount} onChange={setAmount} large error={submitted ? errors.amount : null} />
        <Segmented
          label="Cykl rozliczeniowy"
          value={cycle}
          onChange={setCycle}
          options={[
            { value: 'monthly', label: 'Co miesiąc' },
            { value: 'yearly', label: 'Co rok' },
          ]}
        />
        <TextInput
          label={existing ? 'Data jednej z płatności' : 'Data najbliższej lub ostatniej płatności'}
          type="date"
          value={anchorDate}
          onChange={(e) => setAnchorDate(e.target.value)}
          error={submitted ? errors.anchorDate : null}
          hint="Od tej daty liczymy kolejne płatności."
        />
        <TextInput label="Link do płatności lub konta" type="url" inputMode="url" placeholder="https://" value={paymentUrl} onChange={(e) => setPaymentUrl(e.target.value)} />
        <TextInput label="Link do anulowania" type="url" inputMode="url" placeholder="https://" value={cancelUrl} onChange={(e) => setCancelUrl(e.target.value)} />
        <TextArea label="Notatki" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <StickyActions>
        <Button type="submit" block>
          {existing ? 'Zapisz zmiany' : 'Dodaj subskrypcję'}
        </Button>
      </StickyActions>
    </form>
  );
}
