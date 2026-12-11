import { CalendarDays, ExternalLink, Pencil, Undo2 } from 'lucide-react';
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
  ProgressBar,
  RowGroup,
  Section,
  StatusMark,
  cx,
} from '../components/ui';
import { repos, useEntity } from '../data';
import { deleteInstallment, markInstallmentPaid, unmarkInstallmentPaid } from '../data/actions';
import { installmentSchedule, installmentStats } from '../lib/calc';
import { INSTALLMENT_TYPES, hueStyle } from '../lib/categories';
import { diffDays, formatDate, formatMonth, formatShortDate, monthsBetween, today } from '../lib/dates';
import { formatAccount, formatMoney } from '../lib/money';
import type { MonthKey } from '../types';

export function InstallmentDetail() {
  const { id } = useParams();
  const inst = useEntity(repos.installments, id);
  const navigate = useNavigate();
  const [payMonth, setPayMonth] = useState<MonthKey | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!inst) return <Navigate to="/wydatki/raty" replace />;

  const todayDate = today();
  const stats = installmentStats(inst, todayDate);
  const schedule = installmentSchedule(inst, todayDate);
  const meta = INSTALLMENT_TYPES[inst.type];
  const Icon = meta.icon;
  const p = inst.payment;
  const next = stats.next;

  // Domyślnie: 2 ostatnie zapłacone + 6 kolejnych; resztę rozwija przycisk.
  const nextIdx = next ? next.index - 1 : schedule.length;
  const visible = showAll ? schedule : schedule.slice(Math.max(0, nextIdx - 2), nextIdx + 6);
  const monthsLeft = monthsBetween(todayDate.slice(0, 7), stats.endDate.slice(0, 7));
  const daysToNext = next ? diffDays(todayDate, next.dueDate) : null;

  const unpay = async (m: MonthKey) => {
    await unmarkInstallmentPaid(inst, m);
    toast(`Cofnięto zapłatę za ${formatMonth(m, false)}`);
  };

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={inst.name}
        back="/wydatki/raty"
        actions={
          <IconButton label="Edytuj" onClick={() => navigate(`/raty/${inst.id}/edytuj`)}>
            <Pencil size={20} />
          </IconButton>
        }
      />

      <section className="flex flex-col gap-5">
        <div className="flex items-center gap-3 text-muted">
          <span className="grid size-10 place-items-center rounded-full" style={hueStyle(meta.hue)}>
            <Icon size={19} />
          </span>
          <span>
            {meta.label}, <span className="num">{formatMoney(inst.monthlyPayment)}</span> miesięcznie
          </span>
        </div>

        <div>
          <p className="text-sm text-muted">{stats.completed ? 'Spłacono w całości' : 'Zostało do spłaty'}</p>
          <p className={cx('display num text-[40px] leading-tight font-bold tracking-tight', stats.completed && 'text-income')}>
            {formatMoney(stats.completed ? inst.totalAmount : stats.remainingAmount)}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <ProgressBar value={stats.progress} tone="income" label={`Spłacono ${stats.paidCount} z ${inst.totalInstallments} rat`} />
          <div className="flex justify-between text-sm">
            <span>
              <span className="num font-semibold">{stats.paidCount}</span>
              <span className="text-muted"> z {inst.totalInstallments} rat</span>
            </span>
            <span className="text-muted">
              spłacono <span className="num font-medium text-ink">{formatMoney(stats.paidAmount)}</span>
            </span>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-3">
          <div className="rounded-[18px] bg-surface px-4 py-3 shadow-lift">
            <dt className="flex items-center gap-1.5 text-[13px] text-muted">
              <CalendarDays size={15} /> Koniec spłaty
            </dt>
            <dd className="display font-semibold">{formatDate(stats.endDate, { year: true })}</dd>
            {!stats.completed && monthsLeft > 0 && <dd className="text-[13px] text-muted">za {monthsLeft} mies.</dd>}
          </div>
          <div className="rounded-[18px] bg-surface px-4 py-3 shadow-lift">
            <dt className="text-[13px] text-muted">Najbliższa rata</dt>
            {next ? (
              <>
                <dd className="display font-semibold">{formatDate(next.dueDate)}</dd>
                <dd className="text-[13px]">
                  <StatusMark status={next.status === 'overdue' ? 'overdue' : 'due'} withText />
                </dd>
              </>
            ) : (
              <dd className="display font-semibold text-income">wszystko spłacone</dd>
            )}
          </div>
        </dl>

        {inst.paused && <p className="rounded-xl bg-warn-soft px-4 py-3 text-warn">Rata wstrzymana — nie pojawia się w terminach.</p>}

        {next && !inst.paused && (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={() => setPayMonth(next.month)} block>
              Oznacz ratę {next.index} jako zapłaconą
            </Button>
            {p.url && (
              <ExternalButton href={p.url} block>
                <ExternalLink size={18} /> Otwórz stronę płatności
              </ExternalButton>
            )}
          </div>
        )}
        {next && daysToNext !== null && daysToNext > 0 && stats.remainingCount <= 3 && (
          <p className="text-income">
            {stats.remainingCount === 1 ? 'Została ostatnia rata.' : `Zostały ${stats.remainingCount} raty do końca spłaty.`}
          </p>
        )}
      </section>

      {(p.accountNumber || p.recipientName || p.transferTitle || p.recipientAddress) && (
        <Section title="Dane do przelewu">
          <RowGroup>
            <InfoRow label="Numer konta" value={p.accountNumber && formatAccount(p.accountNumber)} copy={p.accountNumber?.replace(/\s/g, '')} mono />
            <InfoRow label="Odbiorca" value={p.recipientName} copy={p.recipientName} />
            <InfoRow label="Adres odbiorcy" value={p.recipientAddress} copy={p.recipientAddress} />
            <InfoRow label="Tytuł przelewu" value={p.transferTitle} copy={p.transferTitle} />
            <InfoRow label="Kwota raty" value={formatMoney(inst.monthlyPayment)} copy={(inst.monthlyPayment / 100).toFixed(2).replace('.', ',')} mono />
          </RowGroup>
        </Section>
      )}

      <Section
        title="Harmonogram"
        action={
          schedule.length > visible.length || showAll ? (
            <button type="button" className="text-sm font-semibold text-accent hover:underline" onClick={() => setShowAll((v) => !v)}>
              {showAll ? 'Pokaż mniej' : `Pokaż wszystkie (${schedule.length})`}
            </button>
          ) : undefined
        }
      >
        <RowGroup>
          {visible.map((row) => {
            const paid = row.status === 'paid' || row.status === 'paid_before';
            return (
              <li key={row.index} className="flex min-h-16 items-center gap-3 py-2 pr-2 pl-4">
                <StatusMark status={paid ? 'paid' : row.status === 'overdue' ? 'overdue' : 'due'} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    <span className="num mr-1.5 text-faint">{row.index}.</span>
                    <span className="capitalize">{formatMonth(row.month)}</span>
                  </p>
                  <p className={cx('num text-[13px] text-muted', row.status === 'overdue' && 'text-expense')}>
                    {row.status === 'paid_before'
                      ? 'przed dodaniem do aplikacji'
                      : row.record
                        ? `zapłacono ${formatShortDate(row.record.paidAt)}`
                        : row.status === 'overdue'
                          ? `po terminie, ${formatShortDate(row.dueDate)}`
                          : `termin ${formatShortDate(row.dueDate)}`}
                  </p>
                </div>
                <Amount value={row.amount} className={cx('font-semibold', !paid && 'text-muted')} />
                {row.status === 'paid' ? (
                  <IconButton label={`Cofnij zapłatę raty ${row.index}`} onClick={() => unpay(row.month)} className="text-muted">
                    <Undo2 size={18} />
                  </IconButton>
                ) : row.status === 'overdue' || row.index === next?.index ? (
                  <Button variant="secondary" className="min-h-10 px-3.5 text-sm" onClick={() => setPayMonth(row.month)}>
                    Zapłać
                  </Button>
                ) : (
                  <span className="w-11 shrink-0" />
                )}
              </li>
            );
          })}
        </RowGroup>
      </Section>

      {inst.notes && (
        <Section title="Notatki">
          <p className="px-1 whitespace-pre-wrap text-muted">{inst.notes}</p>
        </Section>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        {!stats.completed && (
          <Button
            variant="ghost"
            onClick={async () => {
              await repos.installments.update(inst.id, { paused: !inst.paused });
              toast(inst.paused ? 'Wznowiono ratę' : 'Wstrzymano ratę');
            }}
          >
            {inst.paused ? 'Wznów ratę' : 'Wstrzymaj ratę'}
          </Button>
        )}
        <Button variant="ghost-danger" onClick={() => setConfirmDelete(true)}>
          Usuń ratę
        </Button>
      </div>

      <PayDialog
        open={!!payMonth}
        onClose={() => setPayMonth(null)}
        title={payMonth ? `${inst.name}, ${formatMonth(payMonth, false)}` : ''}
        defaultAmount={inst.monthlyPayment}
        confirmLabel="Oznacz jako zapłaconą"
        onConfirm={async (amount, date) => {
          await markInstallmentPaid(inst, payMonth!, amount, date);
          toast('Oznaczono ratę jako zapłaconą');
        }}
      />
      <ConfirmSheet
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Usunąć ratę?"
        text="Rata zniknie z listy i terminów. Zapłacone kwoty zostaną w historii jako zwykłe wydatki."
        confirmLabel="Usuń ratę"
        danger
        onConfirm={async () => {
          await deleteInstallment(inst);
          toast('Usunięto ratę');
          navigate('/wydatki/raty', { replace: true });
        }}
      />
    </div>
  );
}
