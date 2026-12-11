import { useCallback, useEffect, useState } from 'react';
import { PinPad } from '../components/PinPad';
import { ConfirmSheet } from '../components/Sheet';
import { Button } from '../components/ui';
import { wipeAllData } from '../data/actions';
import { PIN_MAX, PIN_MIN, hashPin, verifyPin } from '../lib/pin';
import { useLock, useSettings } from '../stores/settings';

const MAX_TRIES = 5;
const COOLDOWN_S = 30;

/** Ekran PIN: ustawienie przy pierwszym uruchomieniu albo odblokowanie. */
export function LockScreen() {
  const hasPin = useSettings((s) => !!s.pinHash);
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-10 px-6 pt-[env(safe-area-inset-top)] pb-[max(24px,env(safe-area-inset-bottom))]">
      {hasPin ? <Unlock /> : <SetupPin />}
    </div>
  );
}

function Unlock() {
  const { pinHash, pinSalt, pinLength } = useSettings();
  const unlock = useLock((s) => s.unlock);
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [tries, setTries] = useState(0);
  const [cooldown, setCooldown] = useState(0);
  const [forgot, setForgot] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const check = useCallback(
    async (value: string) => {
      setChecking(true);
      const ok = await verifyPin(value, pinHash!, pinSalt!);
      setChecking(false);
      if (ok) {
        unlock();
        return;
      }
      setError(true);
      const n = tries + 1;
      setTries(n);
      if (n >= MAX_TRIES) {
        setCooldown(COOLDOWN_S);
        setTries(0);
      }
      setTimeout(() => {
        setError(false);
        setPin('');
      }, 450);
    },
    [pinHash, pinSalt, tries, unlock],
  );

  const onChange = (v: string) => {
    if (error) return;
    setPin(v);
    if (v.length === pinLength) check(v);
  };

  return (
    <>
      <Header title="Wpisz PIN" text={cooldown > 0 ? `Za dużo prób. Spróbuj ponownie za ${cooldown} s.` : error ? 'Nieprawidłowy PIN.' : 'Twoje dane są zablokowane.'} warn={error || cooldown > 0} />
      <PinPad value={pin} onChange={onChange} slots={pinLength} max={pinLength} error={error} disabled={cooldown > 0 || checking} />
      <button type="button" className="text-sm font-semibold text-muted hover:text-ink" onClick={() => setForgot(true)}>
        Nie pamiętam PIN-u
      </button>
      <ConfirmSheet
        open={forgot}
        onClose={() => setForgot(false)}
        title="Nie pamiętasz PIN-u?"
        text={
          <p>
            PIN nie jest nigdzie wysyłany, więc nie da się go odzyskać. Możesz usunąć wszystkie dane z tego urządzenia i ustawić
            nowy PIN. Jeśli masz kopię zapasową, wczytasz ją potem w zakładce Więcej.
          </p>
        }
        confirmLabel="Usuń dane i ustaw nowy PIN"
        danger
        onConfirm={async () => {
          await wipeAllData();
          useSettings.getState().clearPin();
        }}
      />
    </>
  );
}

function SetupPin() {
  const setStoredPin = useSettings((s) => s.setPin);
  const unlock = useLock((s) => s.unlock);
  const [step, setStep] = useState<'choose' | 'confirm'>('choose');
  const [first, setFirst] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const next = () => {
    if (pin.length < PIN_MIN) return;
    setFirst(pin);
    setPin('');
    setStep('confirm');
  };

  const onConfirmChange = async (v: string) => {
    if (error) return;
    setPin(v);
    if (v.length !== first.length) return;
    if (v === first) {
      const { hash, salt } = await hashPin(v);
      setStoredPin(hash, salt, v.length);
      unlock();
    } else {
      setError(true);
      setTimeout(() => {
        setError(false);
        setPin('');
        setFirst('');
        setStep('choose');
      }, 700);
    }
  };

  if (step === 'choose')
    return (
      <>
        <Header
          title="Ustaw PIN"
          text={`${PIN_MIN}–${PIN_MAX} cyfr. Aplikacja zapyta o niego przy każdym otwarciu.`}
          brand
        />
        <PinPad value={pin} onChange={setPin} slots={Math.max(PIN_MIN, Math.min(PIN_MAX, pin.length + (pin.length < PIN_MAX ? 1 : 0)))} max={PIN_MAX} onEnter={next} />
        <Button onClick={next} disabled={pin.length < PIN_MIN} className="min-w-48">
          Dalej
        </Button>
      </>
    );

  return (
    <>
      <Header title="Powtórz PIN" text={error ? 'PIN-y się różnią. Zacznij od nowa.' : 'Wpisz ten sam PIN jeszcze raz.'} warn={error} />
      <PinPad value={pin} onChange={onConfirmChange} slots={first.length} max={first.length} error={error} />
      <button type="button" className="text-sm font-semibold text-muted hover:text-ink" onClick={() => { setStep('choose'); setPin(''); }}>
        Wróć
      </button>
    </>
  );
}

function Header({ title, text, warn, brand }: { title: string; text: string; warn?: boolean; brand?: boolean }) {
  return (
    <div className="flex max-w-xs flex-col items-center gap-2 text-center">
      {brand && <p className="display mb-4 text-[34px] font-bold tracking-tight">Budżet</p>}
      <h1 className="display text-2xl font-semibold tracking-tight">{title}</h1>
      <p className={warn ? 'text-expense' : 'text-muted'}>{text}</p>
    </div>
  );
}
