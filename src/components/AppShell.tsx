import {
  ArrowDownLeft,
  ArrowUpRight,
  ChartPie,
  ChevronLeft,
  CreditCard,
  LayoutDashboard,
  Plus,
  Receipt,
  Repeat,
  Settings2,
  Wallet,
} from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Sheet } from './Sheet';
import { IconButton, cx } from './ui';

const NAV = [
  { to: '/', label: 'Start', icon: LayoutDashboard, end: true },
  { to: '/wydatki', label: 'Wydatki', icon: Wallet },
  { to: '/analizy', label: 'Analizy', icon: ChartPie },
  { to: '/wiecej', label: 'Więcej', icon: Settings2 },
];

const isTopLevel = (path: string) =>
  path === '/' || path.startsWith('/wydatki') || path === '/analizy' || path === '/wiecej';

export function AppShell() {
  const { pathname } = useLocation();
  const [addOpen, setAddOpen] = useState(false);
  const top = isTopLevel(pathname);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[232px_1fr]">
      {/* Panel boczny na komputerze */}
      <aside className="sticky top-0 hidden h-dvh flex-col gap-1 border-r border-line px-4 py-6 lg:flex">
        <p className="display px-3 pb-6 text-2xl font-bold tracking-tight">Budżet</p>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="mb-4 flex min-h-12 items-center gap-2 rounded-full bg-accent px-4 font-semibold text-accent-ink hover:brightness-110"
        >
          <Plus size={20} /> Dodaj
        </button>
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cx(
                'flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium',
                isActive ? 'bg-surface text-ink shadow-lift' : 'text-muted hover:text-ink',
              )
            }
          >
            <Icon size={20} /> {label}
          </NavLink>
        ))}
      </aside>

      <main
        className={cx(
          'mx-auto w-full max-w-[760px] px-4 pt-[max(16px,env(safe-area-inset-top))] lg:px-10 lg:pt-8',
          top ? 'pb-[calc(112px+env(safe-area-inset-bottom))]' : 'pb-[calc(120px+env(safe-area-inset-bottom))]',
          'lg:pb-16',
        )}
      >
        <Outlet />
      </main>

      {/* Dolny pasek na telefonie */}
      {top && (
        <nav
          aria-label="Główna nawigacja"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
        >
          <div className="mx-auto grid max-w-[560px] grid-cols-5 items-center px-2">
            {NAV.slice(0, 2).map((item) => (
              <TabLink key={item.to} {...item} />
            ))}
            <div className="flex justify-center">
              <button
                type="button"
                aria-label="Dodaj"
                onClick={() => setAddOpen(true)}
                className="-mt-5 grid size-14 place-items-center rounded-full bg-accent text-accent-ink shadow-lift ring-4 ring-paper active:scale-95"
              >
                <Plus size={26} strokeWidth={2.4} />
              </button>
            </div>
            {NAV.slice(2).map((item) => (
              <TabLink key={item.to} {...item} />
            ))}
          </div>
        </nav>
      )}

      <AddSheet open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  );
}

function TabLink({ to, label, icon: Icon, end }: (typeof NAV)[number]) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cx(
          'flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold',
          isActive ? 'text-accent' : 'text-muted',
        )
      }
    >
      <Icon size={22} />
      {label}
    </NavLink>
  );
}

const ADD_OPTIONS = [
  { to: '/transakcje/nowa?rodzaj=wydatek', label: 'Wydatek', text: 'Zakupy, jedzenie, transport', icon: ArrowUpRight, tone: 'text-expense bg-expense-soft' },
  { to: '/transakcje/nowa?rodzaj=przychod', label: 'Przychód', text: 'Pensja, zlecenie, bonus', icon: ArrowDownLeft, tone: 'text-income bg-income-soft' },
  { to: '/rachunki/nowy', label: 'Rachunek', text: 'Czynsz, prąd, internet', icon: Receipt, tone: 'text-accent bg-accent-soft' },
  { to: '/raty/nowa', label: 'Rata', text: 'Kredyt, sprzęt, leasing', icon: CreditCard, tone: 'text-accent bg-accent-soft' },
  { to: '/subskrypcje/nowa', label: 'Subskrypcja', text: 'Serwisy, zajęcia, programy', icon: Repeat, tone: 'text-accent bg-accent-soft' },
];

function AddSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  return (
    <Sheet open={open} onClose={onClose} title="Dodaj">
      <ul className="flex flex-col gap-1">
        {ADD_OPTIONS.map(({ to, label, text, icon: Icon, tone }) => (
          <li key={to}>
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate(to);
              }}
              className="flex w-full items-center gap-4 rounded-2xl px-2 py-2.5 text-left hover:bg-sunken"
            >
              <span className={cx('grid size-11 shrink-0 place-items-center rounded-full', tone)}>
                <Icon size={21} />
              </span>
              <span>
                <span className="block font-semibold">{label}</span>
                <span className="block text-sm text-muted">{text}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

/** Wstecz w historii, a gdy strona była otwarta bezpośrednio — na `fallback`. */
export function useGoBack(fallback: string) {
  const navigate = useNavigate();
  const location = useLocation();
  return () => {
    if (location.key !== 'default' && window.history.length > 1) navigate(-1);
    else navigate(fallback, { replace: true });
  };
}

/** Nagłówek podstrony: wstecz, tytuł, akcje. */
export function PageHeader({
  title,
  back = '/',
  actions,
}: {
  title: string;
  back?: string;
  actions?: ReactNode;
}) {
  const goBack = useGoBack(back);
  return (
    <header className="mb-5 flex items-center gap-1">
      <IconButton label="Wstecz" onClick={goBack} className="-ml-2.5">
        <ChevronLeft size={24} />
      </IconButton>
      <h1 className="display min-w-0 flex-1 truncate text-[22px] font-semibold tracking-tight">{title}</h1>
      {actions}
    </header>
  );
}

/** Przyklejony pasek z głównym przyciskiem na dole formularza. */
export function StickyActions({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur-md lg:static lg:mt-8 lg:border-0 lg:bg-transparent lg:p-0">
      <div className="mx-auto flex max-w-[728px] gap-2">{children}</div>
    </div>
  );
}
