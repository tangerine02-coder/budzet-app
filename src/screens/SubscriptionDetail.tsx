import { ExternalLink, Pencil } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../components/AppShell';
import { ConfirmSheet } from '../components/Sheet';
import { toast } from '../components/toast';
import { Button, ExternalButton, IconButton, RowGroup, Section } from '../components/ui';
import { repos, useEntity } from '../data';
import { nextSubscriptionDate, subscriptionMonthlyCost } from '../lib/calc';
import { SUBSCRIPTION_CATEGORIES, hueStyle } from '../lib/categories';
import { addDays, formatDate, relativeDay, today } from '../lib/dates';
import { formatMoney } from '../lib/money';

export function SubscriptionDetail() {
  const { id } = useParams();
  const sub = useEntity(repos.subscriptions, id);
  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!sub) return <Navigate to="/wydatki/subskrypcje" replace />;

  const todayDate = today();
  const meta = SUBSCRIPTION_CATEGORIES[sub.category];
  const Icon = meta.icon;
  const next = nextSubscriptionDate(sub, todayDate);
  const following: string[] = [];
  if (next) {
    let d = next;
    for (let i = 0; i < 3; i++) {
      following.push(d);
      const n = nextSubscriptionDate(sub, addDays(d, 1));
      if (!n) break;
      d = n;
    }
  }
  const yearly = sub.cycle === 'monthly' ? sub.amount * 12 : sub.amount;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={sub.name}
        back="/wydatki/subskrypcje"
        actions={
          <IconButton label="Edytuj" onClick={() => navigate(`/subskrypcje/${sub.id}/edytuj`)}>
            <Pencil size={20} />
          </IconButton>
        }
      />

      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-3 text-muted">
          <span className="grid size-10 place-items-center rounded-full" style={hueStyle(meta.hue)}>
            <Icon size={19} />
          </span>
          <span>{meta.label}</span>
        </div>
        <div>
          <p className="display num text-[40px] leading-tight font-bold tracking-tight">
            {formatMoney(sub.amount)}
            <span className="ml-2 text-lg font-medium text-muted">{sub.cycle === 'monthly' ? '/ mies.' : '/ rok'}</span>
          </p>
          <p className="text-muted">
            {sub.cancelled
              ? 'Anulowana — nie liczy się do kosztów.'
              : sub.cycle === 'monthly'
                ? `${formatMoney(yearly)} rocznie`
                : `${formatMoney(subscriptionMonthlyCost(sub))} miesięcznie`}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          {sub.paymentUrl && (
            <ExternalButton href={sub.paymentUrl} block>
              <ExternalLink size={18} /> Otwórz stronę płatności
            </ExternalButton>
          )}
          {sub.cancelUrl && !sub.cancelled && (
            <ExternalButton href={sub.cancelUrl} variant="ghost" block>
              <ExternalLink size={18} /> Strona anulowania
            </ExternalButton>
          )}
        </div>
      </section>

      {following.length > 0 && (
        <Section title="Najbliższe płatności">
          <RowGroup>
            {following.map((d) => (
              <li key={d} className="flex items-center justify-between px-4 py-3">
                <span>
                  <span className="font-medium">{formatDate(d)}</span>
                  <span className="text-muted">, {relativeDay(d, todayDate)}</span>
                </span>
                <span className="num font-semibold">{formatMoney(sub.amount)}</span>
              </li>
            ))}
          </RowGroup>
        </Section>
      )}

      {sub.notes && (
        <Section title="Notatki">
          <p className="px-1 whitespace-pre-wrap text-muted">{sub.notes}</p>
        </Section>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          variant="ghost"
          onClick={async () => {
            await repos.subscriptions.update(sub.id, { cancelled: !sub.cancelled });
            toast(sub.cancelled ? 'Przywrócono subskrypcję' : 'Oznaczono jako anulowaną');
          }}
        >
          {sub.cancelled ? 'Przywróć subskrypcję' : 'Oznacz jako anulowaną'}
        </Button>
        <Button variant="ghost-danger" onClick={() => setConfirmDelete(true)}>
          Usuń subskrypcję
        </Button>
      </div>

      <ConfirmSheet
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Usunąć subskrypcję?"
        text="Subskrypcja zniknie z listy. Jeśli tylko z niej rezygnujesz, lepiej oznaczyć ją jako anulowaną — zostanie ślad."
        confirmLabel="Usuń subskrypcję"
        danger
        onConfirm={async () => {
          await repos.subscriptions.remove(sub.id);
          toast('Usunięto subskrypcję');
          navigate('/wydatki/subskrypcje', { replace: true });
        }}
      />
    </div>
  );
}
