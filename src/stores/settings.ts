import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Grosze } from '../types';

export type ThemeChoice = 'light' | 'dark' | 'system';

interface SettingsState {
  name: string;
  theme: ThemeChoice;
  monthlyBudget: Grosze | null; // limit wydatków na miesiąc (do paska postępu)
  pinHash: string | null;
  pinSalt: string | null;
  pinLength: number;
  autoLockMinutes: number; // po ilu minutach w tle wymagać PIN-u
  setName: (name: string) => void;
  setTheme: (t: ThemeChoice) => void;
  setMonthlyBudget: (v: Grosze | null) => void;
  setPin: (hash: string, salt: string, length: number) => void;
  clearPin: () => void;
  setAutoLock: (m: number) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      name: '',
      theme: 'system',
      monthlyBudget: null,
      pinHash: null,
      pinSalt: null,
      pinLength: 4,
      autoLockMinutes: 2,
      setName: (name) => set({ name }),
      setTheme: (theme) => set({ theme }),
      setMonthlyBudget: (monthlyBudget) => set({ monthlyBudget }),
      setPin: (pinHash, pinSalt, pinLength) => set({ pinHash, pinSalt, pinLength }),
      clearPin: () => set({ pinHash: null, pinSalt: null }),
      setAutoLock: (autoLockMinutes) => set({ autoLockMinutes }),
    }),
    { name: 'budzet:v1:settings' },
  ),
);

export function applyTheme(theme: ThemeChoice) {
  const root = document.documentElement;
  if (theme === 'system') delete root.dataset.theme;
  else root.dataset.theme = theme;
  const dark =
    theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    (m as HTMLMetaElement).content = dark ? '#0D1512' : '#EEF3EF';
    m.removeAttribute('media');
  });
}

/** Stan blokady trzymany tylko w pamięci — po przeładowaniu aplikacja zawsze pyta o PIN. */
interface LockState {
  unlocked: boolean;
  unlock: () => void;
  lock: () => void;
}

export const useLock = create<LockState>()((set) => ({
  unlocked: __PREVIEW__,
  unlock: () => set({ unlocked: true }),
  lock: () => set({ unlocked: false }),
}));
