import { useEffect } from 'react';
import { HashRouter, MemoryRouter, Navigate, Route, Routes } from 'react-router-dom';
import { repos } from './data';
import { loadDemoData } from './data/demo';
import { AppShell } from './components/AppShell';
import { Toaster } from './components/toast';
import { Analytics } from './screens/Analytics';
import { BillDetail } from './screens/BillDetail';
import { BillForm } from './screens/BillForm';
import { Dashboard } from './screens/Dashboard';
import { Expenses } from './screens/Expenses';
import { InstallmentDetail } from './screens/InstallmentDetail';
import { InstallmentForm } from './screens/InstallmentForm';
import { LockScreen } from './screens/Lock';
import { Settings } from './screens/Settings';
import { SubscriptionDetail } from './screens/SubscriptionDetail';
import { SubscriptionForm } from './screens/SubscriptionForm';
import { TransactionForm } from './screens/TransactionForm';
import { applyTheme, useLock, useSettings } from './stores/settings';

export default function App() {
  const theme = useSettings((s) => s.theme);
  const unlocked = useLock((s) => s.unlocked);

  useEffect(() => {
    applyTheme(theme);
    if (theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);

  useAutoLock();

  // Podgląd startuje od razu z danymi przykładowymi.
  useEffect(() => {
    if (__PREVIEW__ && !repos.transactions.getSnapshot().length && !repos.bills.getSnapshot().length) loadDemoData();
  }, []);

  return (
    <>
      {unlocked ? (
        <Router>
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<Dashboard />} />
              <Route path="wydatki" element={<Navigate to="/wydatki/rachunki" replace />} />
              <Route path="wydatki/:tab" element={<Expenses />} />
              <Route path="analizy" element={<Analytics />} />
              <Route path="wiecej" element={<Settings />} />
              <Route path="rachunki/nowy" element={<BillForm />} />
              <Route path="rachunki/:id" element={<BillDetail />} />
              <Route path="rachunki/:id/edytuj" element={<BillForm />} />
              <Route path="raty/nowa" element={<InstallmentForm />} />
              <Route path="raty/:id" element={<InstallmentDetail />} />
              <Route path="raty/:id/edytuj" element={<InstallmentForm />} />
              <Route path="subskrypcje/nowa" element={<SubscriptionForm />} />
              <Route path="subskrypcje/:id" element={<SubscriptionDetail />} />
              <Route path="subskrypcje/:id/edytuj" element={<SubscriptionForm />} />
              <Route path="transakcje/nowa" element={<TransactionForm />} />
              <Route path="transakcje/:id" element={<TransactionForm />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Router>
      ) : (
        <LockScreen />
      )}
      <Toaster />
    </>
  );
}

// W podglądzie (strona w ramce) adres strony nie jest dostępny, więc trasy trzymamy w pamięci.
const Router = __PREVIEW__ ? MemoryRouter : HashRouter;

/** Blokada po powrocie do aplikacji, jeśli była w tle dłużej niż ustawiony czas. */
function useAutoLock() {
  useEffect(() => {
    if (__PREVIEW__) return;
    let hiddenAt: number | null = null;
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now();
        if (useSettings.getState().autoLockMinutes === 0) useLock.getState().lock();
      } else if (hiddenAt !== null) {
        const minutes = useSettings.getState().autoLockMinutes;
        if (Date.now() - hiddenAt >= minutes * 60_000) useLock.getState().lock();
        hiddenAt = null;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);
}
