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

export interface CategoryMeta {
  label: string;
  icon: LucideIcon;
}

export const BILL_CATEGORIES: Record<BillCategory, CategoryMeta> = {
  rent: { label: 'Czynsz', icon: Home },
  electricity: { label: 'Prąd', icon: Zap },
  gas: { label: 'Gaz', icon: Flame },
  water: { label: 'Woda', icon: Droplet },
  internet: { label: 'Internet', icon: Wifi },
  phone: { label: 'Telefon', icon: Smartphone },
  other: { label: 'Inny rachunek', icon: Receipt },
};

export const INSTALLMENT_TYPES: Record<InstallmentType, CategoryMeta> = {
  mortgage: { label: 'Kredyt hipoteczny', icon: Home },
  cash_loan: { label: 'Kredyt gotówkowy', icon: Landmark },
  equipment: { label: 'Raty za sprzęt', icon: Laptop },
  leasing: { label: 'Leasing', icon: Car },
  credit_card: { label: 'Karta kredytowa', icon: CreditCard },
  bnpl: { label: 'Kup teraz, zapłać później', icon: ShoppingBag },
};

export const SUBSCRIPTION_CATEGORIES: Record<SubscriptionCategory, CategoryMeta> = {
  streaming: { label: 'Filmy i seriale', icon: Tv },
  music: { label: 'Muzyka', icon: Music },
  software: { label: 'Aplikacje i programy', icon: Sparkles },
  cloud: { label: 'Chmura', icon: Cloud },
  classes: { label: 'Zajęcia', icon: Palette },
  sport: { label: 'Sport', icon: Dumbbell },
  press: { label: 'Prasa i książki', icon: Newspaper },
  other: { label: 'Inne', icon: Repeat },
};

export const EXPENSE_CATEGORIES: Record<ExpenseCategory, CategoryMeta> = {
  food: { label: 'Jedzenie', icon: ShoppingBasket },
  transport: { label: 'Transport', icon: Car },
  clothes: { label: 'Ubrania', icon: ShoppingBag },
  health: { label: 'Zdrowie', icon: HeartPulse },
  entertainment: { label: 'Rozrywka', icon: Popcorn },
  gifts: { label: 'Prezenty', icon: Gift },
  savings: { label: 'Oszczędności', icon: PiggyBank },
  education: { label: 'Edukacja', icon: GraduationCap },
  housing: { label: 'Rachunki', icon: Home },
  installments: { label: 'Raty', icon: CreditCard },
  subscriptions: { label: 'Subskrypcje', icon: Repeat },
  other: { label: 'Inne', icon: CircleEllipsis },
};

/** Kategorie do ręcznego wyboru przy wydatku (rachunki i raty powstają z „Oznacz jako zapłacony”). */
export const PICKABLE_EXPENSE: ExpenseCategory[] = [
  'food', 'transport', 'clothes', 'health', 'entertainment', 'gifts', 'savings', 'education',
  'subscriptions', 'housing', 'installments', 'other',
];

export const INCOME_CATEGORIES: Record<IncomeCategory, CategoryMeta> = {
  salary: { label: 'Pensja', icon: Briefcase },
  freelance: { label: 'Freelance', icon: BookOpen },
  bonus: { label: 'Bonus', icon: Sparkles },
  other_income: { label: 'Inne', icon: Banknote },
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
