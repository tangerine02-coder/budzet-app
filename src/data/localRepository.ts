import type { BaseEntity, NewEntity } from '../types';
import { newId, type Repository } from './repository';

const PREFIX = 'budzet:v1:';

/**
 * Kolekcja zapisywana w localStorage. Zmiany z innej karty przeglądarki
 * przychodzą przez zdarzenie `storage`, więc dwie otwarte karty widzą to samo.
 */
export class LocalRepository<T extends BaseEntity> implements Repository<T> {
  private items: T[];
  private listeners = new Set<() => void>();
  private readonly key: string;

  constructor(readonly name: string) {
    this.key = PREFIX + name;
    this.items = this.read();
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (e.key === this.key) {
          this.items = this.read();
          this.emit();
        }
      });
    }
  }

  private read(): T[] {
    try {
      const raw = localStorage.getItem(this.key);
      return raw ? (JSON.parse(raw) as T[]) : [];
    } catch {
      return [];
    }
  }

  private commit(next: T[]) {
    this.items = next;
    try {
      localStorage.setItem(this.key, JSON.stringify(next));
    } catch {
      // pamięć przeglądarki niedostępna (tryb prywatny, blokada) — dane zostają w pamięci do zamknięcia
    }
    this.emit();
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }

  getSnapshot = (): T[] => this.items;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  get(id: string) {
    return this.items.find((i) => i.id === id);
  }

  async create(data: NewEntity<T>): Promise<T> {
    const now = new Date().toISOString();
    const item = { ...data, id: newId(), createdAt: now, updatedAt: now } as T;
    this.commit([...this.items, item]);
    return item;
  }

  async update(id: string, patch: Partial<NewEntity<T>>) {
    const now = new Date().toISOString();
    this.commit(this.items.map((i) => (i.id === id ? { ...i, ...patch, updatedAt: now } : i)));
  }

  async remove(id: string) {
    this.commit(this.items.filter((i) => i.id !== id));
  }

  async replaceAll(items: T[]) {
    this.commit(items);
  }
}
