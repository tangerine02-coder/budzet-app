import { Database, Download, FileSpreadsheet, KeyRound, Lock, Upload } from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';
import { PinPad } from '../components/PinPad';
import { ConfirmSheet, Sheet } from '../components/Sheet';
import { toast } from '../components/toast';
import { Button, MoneyInput, RowGroup, Section, Segmented, TextInput, cx } from '../components/ui';
import { wipeAllData } from '../data/actions';
import { exportBackup, exportCsv, importBackup } from '../data/backup';
import { loadDemoData } from '../data/demo';
import { PIN_MAX, PIN_MIN, hashPin, verifyPin } from '../lib/pin';
import { moneyToInput, parseMoney } from '../lib/money';
import { type ThemeChoice, useLock, useSettings } from '../stores/settings';

export function Settings() {
  const s = useSettings();
  const lock = useLock((x) => x.lock);
  const [budget, setBudget] = useState(moneyToInput(s.monthlyBudget ?? undefined));
  const [pinOpen, setPinOpen] = useState(false);
  const [confirm, setConfirm] = useState<null | 'demo' | 'wipe' | { file: File }>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const saveBudget = () => {
    const v = budget.trim() ? parseMoney(budget) : null;
    if (budget.trim() && (v === null || v <= 0)) {
      toast('Nieprawidłowa kwota budżetu');
      return;
    }
    if (v !== s.monthlyBudget) {
      s.setMonthlyBudget(v);
      toast(v ? 'Zapisano budżet' : 'Usunięto budżet');
    }
  };

  return (
    <div className="flex flex-col gap-9">
      <h1 className="display pt-2 text-[28px] font-bold tracking-tight">Więcej</h1>

      <Section title="Profil i budżet">
        <div className="flex flex-col gap-4 rounded-[20px] bg-surface p-4 shadow-lift">
          <TextInput label="Imię" value={s.name} onChange={(e) => s.setName(e.target.value)} placeholder="Jak mam się do Ciebie zwracać?" />
          <MoneyInput
            label="Miesięczny budżet na wydatki"
            value={budget}
            onChange={setBudget}
            onBlur={saveBudget}
            onKeyDown={(e) => e.key === 'Enter' && saveBudget()}
            hint="Na ekranie głównym zobaczysz, jaką część już wydano. Puste pole wyłącza pasek."
          />
        </div>
      </Section>

      <Section title="Wygląd">
        <div className="rounded-[20px] bg-surface p-4 shadow-lift">
          <Segmented<ThemeChoice>
            label="Motyw"
            value={s.theme}
            onChange={s.setTheme}
            options={[
              { value: 'light', label: 'Jasny' },
              { value: 'dark', label: 'Ciemny' },
              { value: 'system', label: 'Systemowy' },
            ]}
          />
        </div>
      </Section>

      <Section title="Bezpieczeństwo">
        <div className="flex flex-col gap-4 rounded-[20px] bg-surface p-4 shadow-lift">
          <Segmented<string>
            label="Blokuj po wyjściu z aplikacji"
            value={String(s.autoLockMinutes)}
            onChange={(v) => s.setAutoLock(Number(v))}
            options={[
              { value: '0', label: 'od razu' },
              { value: '2', label: '2 min' },
              { value: '5', label: '5 min' },
              { value: '15', label: '15 min' },
            ]}
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="secondary" onClick={() => setPinOpen(true)}>
              <KeyRound size={18} /> Zmień PIN
            </Button>
            <Button variant="ghost" onClick={lock}>
              <Lock size={18} /> Zablokuj teraz
            </Button>
          </div>
        </div>
      </Section>

      <Section title="Dane">
        <p className="px-1 text-[15px] text-muted">
          Dane są zapisane tylko w tej przeglądarce. Rób kopię zapasową — po wyczyszczeniu danych przeglądarki zniknęłyby.
        </p>
        <RowGroup>
          {!__PREVIEW__ && (
            <ActionRow icon={<Download size={19} />} title="Zapisz kopię zapasową" text="Plik .json ze wszystkimi danymi" onClick={exportBackup} />
          )}
          <ActionRow icon={<Upload size={19} />} title="Wczytaj kopię zapasową" text="Zastępuje obecne dane" onClick={() => fileRef.current?.click()} />
          {!__PREVIEW__ && (
            <ActionRow icon={<FileSpreadsheet size={19} />} title="Pobierz historię jako CSV" text="Do otwarcia w Excelu lub Arkuszach" onClick={exportCsv} />
          )}
          <ActionRow icon={<Database size={19} />} title="Wczytaj dane przykładowe" text="Żeby przetestować aplikację; zastępuje obecne dane" onClick={() => setConfirm('demo')} />
        </RowGroup>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) setConfirm({ file: f });
            e.target.value = '';
          }}
        />
        <Button variant="ghost-danger" className="self-start" onClick={() => setConfirm('wipe')}>
          Usuń wszystkie dane
        </Button>
      </Section>

      <Section title="O aplikacji">
        <p className="px-1 text-[15px] text-muted">
          Budżet, wersja {__APP_VERSION__}. Działa offline i można ją zainstalować na ekranie głównym telefonu.
        </p>
      </Section>

      <ChangePinSheet open={pinOpen} onClose={() => setPinOpen(false)} />

      <ConfirmSheet
        open={confirm === 'demo'}
        onClose={() => setConfirm(null)}
        title="Wczytać dane przykładowe?"
        text="Obecne rachunki, raty, subskrypcje i historia zostaną zastąpione przykładowymi. Jeśli masz już swoje dane, najpierw zapisz kopię zapasową."
        confirmLabel="Wczytaj dane przykładowe"
        onConfirm={async () => {
          await loadDemoData();
          toast('Wczytano dane przykładowe');
        }}
      />
      <ConfirmSheet
        open={confirm === 'wipe'}
        onClose={() => setConfirm(null)}
        title="Usunąć wszystkie dane?"
        text="Rachunki, raty, subskrypcje i cała historia znikną z tego urządzenia. Ustawienia i PIN zostaną."
        confirmLabel="Usuń wszystkie dane"
        danger
        onConfirm={async () => {
          await wipeAllData();
          toast('Usunięto wszystkie dane');
        }}
      />
      <ConfirmSheet
        open={typeof confirm === 'object' && confirm !== null}
        onClose={() => setConfirm(null)}
        title="Wczytać kopię zapasową?"
        text="Obecne dane zostaną zastąpione zawartością pliku."
        confirmLabel="Wczytaj kopię"
        onConfirm={async () => {
          if (typeof confirm !== 'object' || !confirm) return;
          const r = await importBackup(confirm.file);
          toast(r.ok ? `Wczytano: ${r.counts}` : r.error);
        }}
      />
    </div>
  );
}

function ActionRow({ icon, title, text, onClick }: { icon: ReactNode; title: string; text: string; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left hover:bg-sunken/60">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sunken">{icon}</span>
        <span>
          <span className="block font-semibold">{title}</span>
          <span className="block text-[13.5px] text-muted">{text}</span>
        </span>
      </button>
    </li>
  );
}

function ChangePinSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { pinHash, pinSalt, pinLength, setPin: store } = useSettings();
  const [step, setStep] = useState<'current' | 'new' | 'confirm'>('current');
  const [value, setValue] = useState('');
  const [fresh, setFresh] = useState('');
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setStep('current');
    setValue('');
    setFresh('');
    setError(null);
  };
  const close = () => {
    reset();
    onClose();
  };

  const onChange = async (v: string) => {
    setError(null);
    setValue(v);
    if (step === 'current' && v.length === pinLength) {
      if (await verifyPin(v, pinHash!, pinSalt!)) {
        setStep('new');
        setValue('');
      } else {
        setError('Nieprawidłowy PIN.');
        setValue('');
      }
    } else if (step === 'confirm' && v.length === fresh.length) {
      if (v === fresh) {
        const { hash, salt } = await hashPin(v);
        store(hash, salt, v.length);
        toast('Zmieniono PIN');
        close();
      } else {
        setError('PIN-y się różnią. Wpisz nowy PIN jeszcze raz.');
        setStep('new');
        setValue('');
        setFresh('');
      }
    }
  };

  const titles = { current: 'Wpisz obecny PIN', new: `Nowy PIN (${PIN_MIN}–${PIN_MAX} cyfr)`, confirm: 'Powtórz nowy PIN' };
  const slots = step === 'current' ? pinLength : step === 'confirm' ? fresh.length : Math.max(PIN_MIN, Math.min(PIN_MAX, value.length + 1));

  return (
    <Sheet open={open} onClose={close} title="Zmień PIN">
      <div className="flex flex-col items-center gap-6 pb-2">
        <p className={cx('text-center', error ? 'text-expense' : 'text-muted')}>{error ?? titles[step]}</p>
        {open && (
          <PinPad
            value={value}
            onChange={onChange}
            slots={slots}
            max={step === 'current' ? pinLength : step === 'confirm' ? fresh.length : PIN_MAX}
            onEnter={() => {
              if (step === 'new' && value.length >= PIN_MIN) {
                setFresh(value);
                setValue('');
                setStep('confirm');
              }
            }}
          />
        )}
        {step === 'new' && (
          <Button
            disabled={value.length < PIN_MIN}
            onClick={() => {
              setFresh(value);
              setValue('');
              setStep('confirm');
            }}
            className="min-w-48"
          >
            Dalej
          </Button>
        )}
      </div>
    </Sheet>
  );
}
