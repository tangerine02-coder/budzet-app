# Budżet

Osobista aplikacja do kontroli budżetu: rachunki za mieszkanie, raty, subskrypcje, wydatki i przychody.
PWA — jedna aplikacja na telefon i komputer, instalowana z przeglądarki, działa offline.

## Uruchomienie lokalnie

```bash
npm install
npm run dev        # serwer deweloperski: http://localhost:5173
npm test           # testy obliczeń (raty, terminy, kwoty)
npm run build      # typecheck + build produkcyjny do dist/
```

Przy pierwszym otwarciu aplikacja prosi o ustawienie PIN-u (4–6 cyfr). Żeby szybko ją obejrzeć:
**Więcej → Wczytaj dane przykładowe**.

## Wdrożenie (GitHub Pages)

Każdy push na `main` uruchamia testy, buduje aplikację (`.github/workflows/deploy.yml`) i wypycha ją
na gałąź `gh-pages`, z której GitHub Pages serwuje stronę. Ustawienie w repozytorium:
**Settings → Pages → Source: Deploy from a branch → `gh-pages` / (root)**.

Adres: `https://tangerine02-coder.github.io/budzet-app/`. Na telefonie: otwórz adres w przeglądarce →
menu → „Dodaj do ekranu głównego”.

## Gdzie są dane

Na tym etapie dane zapisują się **tylko w przeglądarce** (localStorage) na danym urządzeniu.
Telefon i komputer nie widzą jeszcze nawzajem swoich danych — to zrobi Firebase (następny krok).
Do tego czasu: **Więcej → Zapisz kopię zapasową** (plik `.json`), a na drugim urządzeniu „Wczytaj kopię”.

PIN jest przechowywany jako skrót PBKDF2 (SHA-256, sól, 150 000 iteracji). To zamek na interfejs,
a nie szyfrowanie danych.

## Struktura

```
src/
  types/index.ts        model danych (kwoty w groszach, daty jako 'YYYY-MM-DD')
  lib/calc.ts           logika: terminy rachunków, harmonogram rat, subskrypcje, sumy miesiąca
  lib/calc.test.ts      testy logiki
  lib/dates.ts, money.ts, categories.ts, pin.ts
  data/repository.ts    interfejs kolekcji — wspólny dla localStorage i (później) Firestore
  data/localRepository.ts
  data/index.ts         wybór źródła danych + hooki useCollection / useBudgetData
  data/actions.ts       operacje na kilku kolekcjach (zapłata rachunku ↔ wpis w historii)
  data/backup.ts        kopia zapasowa JSON i eksport CSV
  data/demo.ts          dane przykładowe
  stores/settings.ts    ustawienia (motyw, budżet, PIN) i stan blokady
  components/           UI: AppShell, MonthStrip (pasek miesiąca), Sheet, PinPad, formularze
  screens/              ekrany
```

### Decyzje w modelu danych

- **Kwoty w groszach** (liczby całkowite) — bez błędów zaokrągleń.
- **Zapłaty zapisywane per miesiąc** (`payments['2026-10']`), zamiast flagi `isPaidThisMonth`,
  która wymagałaby resetu co miesiąc i nie dawałaby historii.
- **Wartości pochodne są liczone**, nie przechowywane: pozostało do spłaty, liczba zapłaconych rat,
  data końca, następna płatność subskrypcji. Nie mogą się rozjechać z danymi.
- **Zapłata rachunku lub raty tworzy wpis w historii** (wydatek powiązany). Cofnięcie zapłaty
  albo usunięcie wpisu działa w obie strony.
- Raty rozpoczęte przed używaniem aplikacji: pole „ile rat już zapłacono”.
- Rachunki mogą być co 1, 2, 3, 6 lub 12 miesięcy.

## Plan

- [x] **Faza 1 — fundament:** PWA, PIN, motyw jasny/ciemny, nawigacja, dashboard z paskiem miesiąca,
  rachunki, raty z harmonogramem, subskrypcje, szybkie dodawanie wydatku/przychodu, historia
  z wyszukiwarką, kopia zapasowa, eksport CSV
- [ ] **Firebase:** logowanie e-mail, Firestore z trybem offline, synchronizacja telefon ↔ komputer
  (`FirestoreRepository` z tym samym interfejsem co `LocalRepository`)
- [ ] **Faza 2:** płatności cykliczne generowane automatycznie (subskrypcje, „powtarzaj co miesiąc”),
  filtry historii po dacie i kategorii
- [ ] **Faza 3:** wykresy — kołowy, słupkowy, liniowy (6–12 miesięcy), prognozy
- [ ] **Faza 4:** przesuwanie wiersza = zapłacone, odblokowanie Windows Hello / odciskiem (WebAuthn),
  dopracowanie animacji
