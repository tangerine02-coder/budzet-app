import type { BaseEntity, NewEntity } from '../types';

/**
 * Wspólny interfejs dla każdej kolekcji danych.
 *
 * Dziś implementuje go `LocalRepository` (pamięć przeglądarki). W kolejnym kroku dojdzie
 * `FirestoreRepository` z tym samym interfejsem: `subscribe` → `onSnapshot`,
 * `create/update/remove` → `addDoc/updateDoc/deleteDoc` w users/{uid}/{kolekcja}.
 * Ekrany korzystają wyłącznie z tego interfejsu, więc podmiana nie dotknie UI.
 */
export interface Repository<T extends BaseEntity> {
  readonly name: string;
  /** Bieżący stan — ta sama referencja tablicy, dopóki dane się nie zmienią. */
  getSnapshot(): T[];
  subscribe(listener: () => void): () => void;
  get(id: string): T | undefined;
  create(data: NewEntity<T>): Promise<T>;
  update(id: string, patch: Partial<NewEntity<T>>): Promise<void>;
  remove(id: string): Promise<void>;
  /** Zastępuje całą kolekcję (import, dane przykładowe, czyszczenie). */
  replaceAll(items: T[]): Promise<void>;
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
