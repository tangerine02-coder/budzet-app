import { ExternalLink, Pencil, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../components/AppShell';
import { PayDialog } from '../components/PayDialog';
import { ConfirmSheet } from '../components/Sheet';
import { toast } from '../components/toast';
import {
  Amount,
  Button,
  ExternalButton,
  IconButton,
  InfoRow,
  RowGroup,
  Section,
  StatusMark,
  cx,
} from '../components/ui';
import { deleteBill, markBillPaid, unmarkBillPaid } from '../data/actions';
import { repos, useEntity } from '../data';
import { billDueDate, billHistory, billIsDueInMonth, nextBillMonth, paymentStatus } from '../lib/calc';
import { BILL_CATEGORIES, INTERVAL_LABELS, hueStyle } from '../lib/categories';
import { currentMonth, formatDate, formatMonth, formatShortDate, today } from '../lib/dates';
import { formatAccount, formatMoney } from '../lib/money';
import type { MonthKey } from '../types';

export function BillDetail() {
  const { id } = useParams();
  const bill = useEntity(repos.bills, id);
  const navigate = useNavigate();
  const [payMonth, setPayMonth] = useState<MonthKey | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!bill) return <Navigate to="/wydatki/rachunki" replace />;

  const todayDate = today();
  const month = currentMonth();
  const cycleMonth = billIsDueInMonth(bill, month) ? month : nextBillMonth(bill, month);
  const record = cycleMonth ? bill.payments[cycleMonth] : undefined;
  const dueDate = cycleMonth ? billDueDate(bill, cycleMonth) : null;
  const status = cycleMonth && dueDate ? paymentStatus(record, dueDate, todayDate) : null;
  const history = billHistory(bill, month, 12);
  const meta = BILL_CATEGORIES[bill.category];
  const Icon = meta.icon;
  const p = bill.payment;

  const unpay = async (m: MonthKey) => {
    await unmarkBillPaid(bill, m);
    toast(`Cofnięto zapłatę za ${formatMonth(m, false)}`);
  };

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={bill.name}
        back="/wydatki/rachunki"
        actions={
          <IconButton label="Edytuj" onClick={() => navigate(`/rachunki/${bill.id}/edytuj`)}>
            <Pencil size={20} />
          </IconButton>
        }
      />

      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-3 text-muted">
          <span className="grid size-10 place-items-center rounded-full" style={hueStyle(meta.hue)}>
            <Icon size={19} />
          </span>
          <span>
            {meta.label}, {INTERVAL_LABELS[bill.intervalMonths]}, do {bill.dueDay}. dnia
          </span>
        </div>
        <div>
          <p className="display num text-[40px] leading-tight font-bold tracking-tight">
            {formatMoney(record?.amount ?? bill.amount)}
          </p>
          {!bill.active ? (
            <p className="text-muted">Rachunek wstrzymany — nie pojawia się w terminach.</p>
          ) : cycleMonth && dueDate && status ? (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <StatusMark status={status} withText />
              <span className="text-muted">
                {record ? `zapłacono ${formatDate(record.paidAt)}` : `termin ${formatDate(dueDate)}`}
                {cycleMonth !== month && ` (${formatMonth(cycleMonth, false)})`}
              </span>
            </p>
          ) : null}
        </div>
        {bill.active && cycleMonth && (
          <div className="flex flex-col gap-2 sm:flex-row">
            {record ? (
              <Button variant="ghost" onClick={() => unpay(cycleMonth)}>
                <Undo2 size={18} /> Cofnij zapłatę
              </Button>
            ) : (
              <Button onClick={() => setPayMonth(cycleMonth)} block>
                Oznacz jako zapłacony
              </Button>
            )}
            {p.url && (
              <ExternalButton href={p.url} block>
                <ExternalLink size={18} /> Otwórz stronę płatności
              </ExternalButton>
            )}
          </div>
        )}
      </section>

      {(p.accountNumber || p.recipientName || p.transferTitle || p.recipientAddress) && (
        <Section title="Dane do przelewu">
          <RowGroup>
            <InfoRow label="Numer konta" value={p.accountNumber && formatAccount(p.accountNumber)} copy={p.accountNumber?.replace(/\s/g, '')} mono />
            <InfoRow label="Odbiorca" value={p.recipientName} copy={p.recipientName} />
            <InfoRow label="Adres odbiorcy" value={p.recipientAddress} copy={p.recipientAddress} />
            <InfoRow label="Tytuł przelewu" value={p.transferTitle} copy={p.transferTitle} />
            <InfoRow label="Kwota" value={formatMoney(record?.amount ?? bill.amount)} copy={((record?.amount ?? bill.amount) / 100).toFixed(2).replace('.', ',')} mono />
          </RowGroup>
        </Section>
      )}

      {history.length > 0 && (
        <Section title="Historia płatności">
          <RowGroup>
            {history.map((h) => {
              const st = paymentStatus(h.record, h.dueDate, todayDate);
              return (
                <li key={h.month} className="flex min-h-16 items-center gap-3 py-2 pr-2 pl-4">
                  <StatusMark status={st} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium capitalize">{formatMonth(h.month)}</p>
                    <p className={cx('num text-[13px] text-muted', st === 'overdue' && 'text-expense')}>
                      {h.record ? `zapłacono ${formatShortDate(h.record.paidAt)}` : st === 'overdue' ? `po terminie, ${formatShortDate(h.dueDate)}` : `termin ${formatShortDate(h.dueDate)}`}
                    </p>
                  </div>
                  {h.record ? (
                    <>
                      <Amount value={h.record.amount} className="font-semibold" />
                      <IconButton label={`Cofnij zapłatę za ${formatMonth(h.month)}`} onClick={() => unpay(h.month)} className="text-muted">
                        <Undo2 size={18} />
                      </IconButton>
                    </>
                  ) : (
                    <Button variant="secondary" className="min-h-10 px-3.5 text-sm" onClick={() => setPayMonth(h.month)}>
                      Zapłać
                    </Button>
                  )}
                </li>
              );
            })}
          </RowGroup>
        </Section>
      )}

      {bill.notes && (
        <Section title="Notatki">
          <p className="px-1 whitespace-pre-wrap text-muted">{bill.notes}</p>
        </Section>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          variant="ghost"
          onClick={async () => {
            await repos.bills.update(bill.id, { active: !bill.active });
            toast(bill.active ? 'Wstrzymano rachunek' : 'Wznowiono rachunek');
          }}
        >
          {bill.active ? 'Wstrzymaj rachunek' : 'Wznów rachunek'}
        </Button>
        <Button variant="ghost-danger" onClick={() => setConfirmDelete(true)}>
          Usuń rachunek
        </Button>
      </div>

      <PayDialog
        open={!!payMonth}
        onClose={() => setPayMonth(null)}
        title={payMonth ? `${bill.name}, ${formatMonth(payMonth, false)}` : ''}
        defaultAmount={bill.amount}
        onConfirm={async (amount, date) => {
          await markBillPaid(bill, payMonth!, amount, date);
          toast('Oznaczono jako zapłacony');
        }}
      />
      <ConfirmSheet
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Usunąć rachunek?"
        text="Rachunek zniknie z listy i terminów. Zapłacone kwoty zostaną w historii jako zwykłe wydatki."
        confirmLabel="Usuń rachunek"
        danger
        onConfirm={async () => {
          await deleteBill(bill);
          toast('Usunięto rachunek');
          navigate('/wydatki/rachunki', { replace: true });
        }}
      />
    </div>
  );
}
