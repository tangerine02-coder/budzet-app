import { Link2 } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PageHeader, StickyActions, useGoBack } from '../components/AppShell';
import { ConfirmSheet } from '../components/Sheet';
import { toast } from '../components/toast';
import { Button, CategoryPicker, MoneyInput, Segmented, TextInput } from '../components/ui';
import { repos, useEntity } from '../data';
import { deleteTransaction, syncLinkedPayment } from '../data/actions';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PICKABLE_EXPENSE } from '../lib/categories';
import { formatMonth, today } from '../lib/dates';
import { moneyToInput, parseMoney } from '../lib/money';
import type { ExpenseCategory, IncomeCategory, Transaction } from '../types';

export function TransactionForm() {
  const { id } = useParams();
  const existing = useEntity(repos.transactions, id);
  const [params] = useSearchParams();
  if (id && !existing) return <Navigate to="/wydatki/historia" replace />;
  const kind: Transaction['kind'] = existing?.kind ?? (params.get('rodzaj') === 'przychod' ? 'income' : 'expense');
  return <TransactionFormInner key={id ?? `new-${kind}`} existing={existing} initialKind={kind} />;
}

function TransactionFormInner({ existing, initialKind }: { existing?: Transaction; initialKind: Transaction['kind'] }) {
  const navigate = useNavigate();
  const goBack = useGoBack('/');
  const [kind, setKind] = useState<Transaction['kind']>(initialKind);
  const [amount, setAmount] = useState(moneyToInput(existing?.amount));
  const [expenseCat, setExpenseCat] = useState<ExpenseCategory>(
    existing?.kind === 'expense' ? (existing.category as ExpenseCategory) : 'food',
  );
  const [incomeCat, setIncomeCat] = useState<IncomeCategory>(
    existing?.kind === 'income' ? (existing.category as IncomeCategory) : 'salary',
  );
  const [description, setDescription] = useState(existing?.description ?? '');
  const [date, setDate] = useState(existing?.date ?? today());
  const [submitted, setSubmitted] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const amountGr = parseMoney(amount);
  const errors = {
    amount: amountGr === null || amountGr <= 0 ? 'Podaj kwotę, np. 45 albo 12,99.' : null,
    date: !date ? 'Wybierz datę.' : null,
  };
  const hasErrors = Object.values(errors).some(Boolean);
  const linked = existing?.link;
  const linkedSource = linked
    ? linked.type === 'bill'
      ? repos.bills.get(linked.id)
      : repos.installments.get(linked.id)
    : undefined;

  const save = async () => {
    setSubmitted(true);
    if (hasErrors) return;
    const data = {
      kind,
      amount: amountGr!,
      category: kind === 'expense' ? expenseCat : incomeCat,
      description: description.trim() || undefined,
      date,
    };
    if (existing) {
      await repos.transactions.update(existing.id, data);
      await syncLinkedPayment(existing, data.amount, data.date);
      toast('Zapisano zmiany');
    } else {
      await repos.transactions.create(data);
      toast(kind === 'expense' ? 'Dodano wydatek' : 'Dodano przychód');
    }
    goBack();
  };

  const title = existing ? (existing.kind === 'expense' ? 'Wydatek' : 'Przychód') : kind === 'expense' ? 'Nowy wydatek' : 'Nowy przychód';

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <PageHeader title={title} back="/wydatki/historia" />
      <div className="flex flex-col gap-5">
        {!existing && (
          <Segmented
            label="Rodzaj"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'expense', label: 'Wydatek' },
              { value: 'income', label: 'Przychód' },
            ]}
          />
        )}
        {linked && (
          <p className="flex items-start gap-2 rounded-xl bg-accent-soft px-4 py-3 text-[15px] text-accent">
            <Link2 size={18} className="mt-0.5 shrink-0" />
            <span>
              Zapłata {linked.type === 'bill' ? 'rachunku' : 'raty'}{' '}
              {linkedSource ? (
                <Link className="font-semibold underline" to={`/${linked.type === 'bill' ? 'rachunki' : 'raty'}/${linked.id}`}>
                  {linkedSource.name}
                </Link>
              ) : null}{' '}
              za {formatMonth(linked.month, false)}. Usunięcie wpisu cofnie tę zapłatę.
            </span>
          </p>
        )}
        <MoneyInput label="Kwota" value={amount} onChange={setAmount} large autoFocus={!existing} error={submitted ? errors.amount : null} />
        {!linked &&
          (kind === 'expense' ? (
            <CategoryPicker
              label="Kategoria"
              value={expenseCat}
              onChange={setExpenseCat}
              options={PICKABLE_EXPENSE.map((c) => ({ value: c, label: EXPENSE_CATEGORIES[c].label, icon: EXPENSE_CATEGORIES[c].icon, hue: EXPENSE_CATEGORIES[c].hue }))}
            />
          ) : (
            <CategoryPicker
              label="Typ przychodu"
              value={incomeCat}
              onChange={setIncomeCat}
              options={Object.entries(INCOME_CATEGORIES).map(([c, m]) => ({ value: c as IncomeCategory, label: m.label, icon: m.icon, hue: m.hue }))}
            />
          ))}
        <TextInput
          label={kind === 'expense' ? 'Opis (opcjonalnie)' : 'Źródło (opcjonalnie)'}
          placeholder={kind === 'expense' ? 'np. zakupy w osiedlowym' : 'np. wynagrodzenie, zlecenie'}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <TextInput label="Data" type="date" value={date} onChange={(e) => setDate(e.target.value)} error={submitted ? errors.date : null} />
        {existing && (
          <Button variant="ghost-danger" className="self-start" onClick={() => setConfirmDelete(true)}>
            Usuń wpis
          </Button>
        )}
      </div>
      <StickyActions>
        <Button type="submit" block>
          {existing ? 'Zapisz zmiany' : kind === 'expense' ? 'Dodaj wydatek' : 'Dodaj przychód'}
        </Button>
      </StickyActions>
      {existing && (
        <ConfirmSheet
          open={confirmDelete}
          onClose={() => setConfirmDelete(false)}
          title="Usunąć wpis?"
          text={linked ? 'Wpis zniknie z historii, a rachunek lub rata wróci do stanu „do zapłaty”.' : 'Wpis zniknie z historii i z podsumowań.'}
          confirmLabel="Usuń wpis"
          danger
          onConfirm={async () => {
            await deleteTransaction(existing);
            toast('Usunięto wpis');
            navigate('/wydatki/historia', { replace: true });
          }}
        />
      )}
    </form>
  );
}
