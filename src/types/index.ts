/**
 * Model danych BudżetApp.
 *
 * Konwencje:
 * - Kwoty są liczbami całkowitymi w GROSZACH (12,34 zł → 1234). Unikamy błędów zaokrągleń floatów.
 * - Daty to łańcuchy 'YYYY-MM-DD' (czas lokalny), miesiące to 'YYYY-MM'. Sortują się alfabetycznie.
 * - Wartości pochodne (pozostało do spłaty, liczba zapłaconych rat, data końca, następna płatność
 *   subskrypcji) są LICZONE z danych, a nie przechowywane — nie mogą się rozjechać.
 * - Zapłacenie rachunku lub raty zapisuje się per miesiąc w `payments`, zamiast flagi
 *   `isPaidThisMonth`, która wymagałaby resetu co miesiąc i nie dawałaby historii.
 */

export type ISODate = string; // 'YYYY-MM-DD'
export type MonthKey = string; // 'YYYY-MM'
export type Grosze = number;

export interface BaseEntity {
  id: string;
  createdAt: string; // ISO timestamp
  updatedAt: string;
}

/** Dane do przelewu i płatności online — wspólne dla rachunków i rat. */
export interface PaymentDetails {
  url?: string; // link do strony płatności
  accountNumber?: string; // nr konta (NRB/IBAN)
  recipientName?: string;
  recipientAddress?: string;
  transferTitle?: string;
}

/** Zapis zapłaty za dany miesiąc. */
export interface PaymentRecord {
  paidAt: ISODate;
  amount: Grosze;
  transactionId?: string; // powiązana transakcja w historii
}

// ---------- Rachunki za mieszkanie ----------

export type BillCategory = 'rent' | 'electricity' | 'gas' | 'water' | 'internet' | 'phone' | 'other';

export interface Bill extends BaseEntity {
  name: string;
  category: BillCategory;
  amount: Grosze; // kwota typowa (przy zapłacie można wpisać faktyczną)
  dueDay: number; // dzień miesiąca 1–31
  intervalMonths: 1 | 2 | 3 | 6 | 12; // co ile miesięcy
  firstMonth: MonthKey; // od którego miesiąca obowiązuje (kotwica cyklu)
  payment: PaymentDetails;
  active: boolean;
  payments: Record<MonthKey, PaymentRecord>;
  notes?: string;
}

// ---------- Raty i zobowiązania ----------

export type InstallmentType = 'mortgage' | 'cash_loan' | 'equipment' | 'leasing' | 'credit_card' | 'bnpl';

export interface Installment extends BaseEntity {
  name: string;
  type: InstallmentType;
  totalAmount: Grosze; // całkowita kwota zobowiązania
  monthlyPayment: Grosze;
  firstPaymentMonth: MonthKey; // miesiąc pierwszej raty
  totalInstallments: number;
  paidBefore: number; // ile pierwszych rat zapłacono przed dodaniem do aplikacji
  dueDay: number;
  payment: PaymentDetails;
  paused: boolean;
  payments: Record<MonthKey, PaymentRecord>;
  notes?: string;
}

// ---------- Subskrypcje i zajęcia ----------

export type SubscriptionCategory = 'streaming' | 'music' | 'software' | 'cloud' | 'classes' | 'sport' | 'press' | 'other';

export interface Subscription extends BaseEntity {
  name: string;
  category: SubscriptionCategory;
  amount: Grosze;
  cycle: 'monthly' | 'yearly';
  anchorDate: ISODate; // dowolna data płatności, od niej liczymy kolejne
  paymentUrl?: string;
  cancelUrl?: string;
  cancelled: boolean;
  notes?: string;
}

// ---------- Transakcje ----------

export type ExpenseCategory =
  | 'food'
  | 'transport'
  | 'clothes'
  | 'health'
  | 'entertainment'
  | 'gifts'
  | 'savings'
  | 'education'
  | 'housing' // rachunki za mieszkanie
  | 'installments'
  | 'subscriptions'
  | 'other';

export type IncomeCategory = 'salary' | 'freelance' | 'bonus' | 'other_income';

export interface TransactionLink {
  type: 'bill' | 'installment';
  id: string;
  month: MonthKey;
}

export interface Transaction extends BaseEntity {
  kind: 'expense' | 'income';
  amount: Grosze;
  category: ExpenseCategory | IncomeCategory;
  description?: string; // opis albo źródło przychodu
  date: ISODate;
  link?: TransactionLink; // gdy transakcja powstała z oznaczenia rachunku/raty jako zapłaconych
}

// ---------- Pomocnicze ----------

export type NewEntity<T extends BaseEntity> = Omit<T, 'id' | 'createdAt' | 'updatedAt'>;

/** Pozycja do zapłaty w danym dniu — używana na dashboardzie i w pasku miesiąca. */
export interface Obligation {
  key: string;
  kind: 'bill' | 'installment' | 'subscription';
  id: string;
  name: string;
  amount: Grosze;
  date: ISODate;
  month: MonthKey;
  status: 'paid' | 'due' | 'overdue' | 'scheduled'; // scheduled = subskrypcja (bez ręcznego oznaczania)
}
