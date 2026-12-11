import {
  Banknote,
  BookOpen,
  Briefcase,
  Car,
  CircleEllipsis,
  Cloud,
  CreditCard,
  Dumbbell,
  Droplet,
  Flame,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  type LucideIcon,
  Music,
  Newspaper,
  Palette,
  PiggyBank,
  Popcorn,
  Receipt,
  Repeat,
  ShoppingBag,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Tv,
  Wifi,
  Zap,
} from 'lucide-react';
import type {
  BillCategory,
  ExpenseCategory,
  IncomeCategory,
  InstallmentType,
  SubscriptionCategory,
} from '../types';

export type Hue =
  | 'green' | 'emerald' | 'teal' | 'sky' | 'blue' | 'indigo' | 'violet'
  | 'pink' | 'rose' | 'orange' | 'amber' | 'lime' | 'slate';

export interface CategoryMeta {
  label: string;
  icon: LucideIcon;
  hue: Hue;
}

/** Styl ikony w kolorze kategorii: jasne tło + mocny kolor znaku. */
export function hueStyle(hue: Hue): { color: string; backgroundColor: string } {
  return { color: `var(--c-${hue})`, backgroundColor: `var(--c-${hue}-soft)` };
}

export const BILL_CATEGORIES: Record<BillCategory, CategoryMeta> = {
  rent: { label: 'Czynsz', icon: Home, hue: 'emerald' },
  electricity: { label: 'Prąd', icon: Zap, hue: 'amber' },
  gas: { label: 'Gaz', icon: Flame, hue: 'orange' },
  water: { label: 'Woda', icon: Droplet, hue: 'sky' },
  internet: { label: 'Internet', icon: Wifi, hue: 'teal' },
  phone: { label: 'Telefon', icon: Smartphone, hue: 'violet' },
  other: { label: 'Inny rachunek', icon: Receipt, hue: 'slate' },
};

export const INSTALLMENT_TYPES: Record<InstallmentType, CategoryMeta> = {
  mortgage: { label: 'Kredyt hipoteczny', icon: Home, hue: 'green' },
  cash_loan: { label: 'Kredyt gotówkowy', icon: Landmark, hue: 'indigo' },
  equipment: { label: 'Raty za sprzęt', icon: Laptop, hue: 'blue' },
  leasing: { label: 'Leasing', icon: Car, hue: 'teal' },
  credit_card: { label: 'Karta kredytowa', icon: CreditCard, hue: 'rose' },
  bnpl: { label: 'Kup teraz, zapłać później', icon: ShoppingBag, hue: 'pink' },
};

export const SUBSCRIPTION_CATEGORIES: Record<SubscriptionCategory, CategoryMeta> = {
  streaming: { label: 'Filmy i seriale', icon: Tv, hue: 'rose' },
  music: { label: 'Muzyka', icon: Music, hue: 'pink' },
  software: { label: 'Aplikacje i programy', icon: Sparkles, hue: 'violet' },
  cloud: { label: 'Chmura', icon: Cloud, hue: 'sky' },
  classes: { label: 'Zajęcia', icon: Palette, hue: 'orange' },
  sport: { label: 'Sport', icon: Dumbbell, hue: 'lime' },
  press: { label: 'Prasa i książki', icon: Newspaper, hue: 'amber' },
  other: { label: 'Inne', icon: Repeat, hue: 'slate' },
};

export const EXPENSE_CATEGORIES: Record<ExpenseCategory, CategoryMeta> = {
  food: { label: 'Jedzenie', icon: ShoppingBasket, hue: 'orange' },
  transport: { label: 'Transport', icon: Car, hue: 'blue' },
  clothes: { label: 'Ubrania', icon: ShoppingBag, hue: 'pink' },
  health: { label: 'Zdrowie', icon: HeartPulse, hue: 'rose' },
  entertainment: { label: 'Rozrywka', icon: Popcorn, hue: 'lime' },
  gifts: { label: 'Prezenty', icon: Gift, hue: 'amber' },
  savings: { label: 'Oszczędności', icon: PiggyBank, hue: 'teal' },
  education: { label: 'Edukacja', icon: GraduationCap, hue: 'sky' },
  housing: { label: 'Rachunki', icon: Home, hue: 'emerald' },
  installments: { label: 'Raty', icon: CreditCard, hue: 'indigo' },
  subscriptions: { label: 'Subskrypcje', icon: Repeat, hue: 'violet' },
  other: { label: 'Inne', icon: CircleEllipsis, hue: 'slate' },
};

/** Kategorie do ręcznego wyboru przy wydatku (rachunki i raty powstają z „Oznacz jako zapłacony”). */
export const PICKABLE_EXPENSE: ExpenseCategory[] = [
  'food', 'transport', 'clothes', 'health', 'entertainment', 'gifts', 'savings', 'education',
  'subscriptions', 'housing', 'installments', 'other',
];

export const INCOME_CATEGORIES: Record<IncomeCategory, CategoryMeta> = {
  salary: { label: 'Pensja', icon: Briefcase, hue: 'green' },
  freelance: { label: 'Freelance', icon: BookOpen, hue: 'teal' },
  bonus: { label: 'Bonus', icon: Sparkles, hue: 'amber' },
  other_income: { label: 'Inne', icon: Banknote, hue: 'slate' },
};

export function transactionCategoryMeta(kind: 'expense' | 'income', category: string): CategoryMeta {
  if (kind === 'income') return INCOME_CATEGORIES[category as IncomeCategory] ?? INCOME_CATEGORIES.other_income;
  return EXPENSE_CATEGORIES[category as ExpenseCategory] ?? EXPENSE_CATEGORIES.other;
}

export const INTERVAL_LABELS: Record<1 | 2 | 3 | 6 | 12, string> = {
  1: 'co miesiąc',
  2: 'co 2 miesiące',
  3: 'co kwartał',
  6: 'co pół roku',
  12: 'raz w roku',
};
