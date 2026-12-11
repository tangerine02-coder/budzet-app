import { useSyncExternalStore } from 'react';
import type { BaseEntity, Bill, Installment, Subscription, Transaction } from '../types';
import { LocalRepository } from './localRepository';
import type { Repository } from './repository';

/** Jedyne miejsce, w którym wybieramy źródło danych. Firebase podepniemy tutaj. */
export const repos = {
  bills: new LocalRepository<Bill>('bills') as Repository<Bill>,
  installments: new LocalRepository<Installment>('installments') as Repository<Installment>,
  subscriptions: new LocalRepository<Subscription>('subscriptions') as Repository<Subscription>,
  transactions: new LocalRepository<Transaction>('transactions') as Repository<Transaction>,
};

export function useCollection<T extends BaseEntity>(repo: Repository<T>): T[] {
  return useSyncExternalStore(repo.subscribe, repo.getSnapshot, repo.getSnapshot);
}

export function useEntity<T extends BaseEntity>(repo: Repository<T>, id: string | undefined): T | undefined {
  const items = useCollection(repo);
  return id ? items.find((i) => i.id === id) : undefined;
}

export function useBudgetData() {
  return {
    bills: useCollection(repos.bills),
    installments: useCollection(repos.installments),
    subscriptions: useCollection(repos.subscriptions),
    transactions: useCollection(repos.transactions),
  };
}
