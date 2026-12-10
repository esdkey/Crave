"use client";

import { useState } from "react";

type Listener = () => void;

export type CartStore<T> = {
  subscribe: (listener: Listener) => () => void;
  get: () => T;
  set: (next: T) => void;
  update: (fn: (prev: T) => T) => void;
  load: () => void;
};

export function useStore<T>(reader: () => T, storageKey: string): CartStore<T> {
  // Create the store exactly once (lazy state initializer). Depending on
  // `reader` identity is a trap: callers pass inline arrows (new identity
  // every render), which would recreate the store — resetting its in-memory
  // state to the reader's empty value on every render and effectively
  // wiping the persisted cart from the UI. Later reader/storageKey changes
  // are intentionally ignored: this hook backs a single app-wide store.
  const [store] = useState(() => createStore(reader, storageKey));
  return store;
}

function createStore<T>(reader: () => T, storageKey: string): CartStore<T> {
  let current: T = reader();
  let hydrated = typeof window === "undefined";
  const listeners = new Set<Listener>();

  function emit() {
    for (const l of listeners) l();
  }

  function persist() {
    if (typeof window === "undefined" || !hydrated) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(current));
    } catch {
      // ignore quota / private mode errors
    }
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    get() {
      return current;
    },
    load() {
      if (typeof window === "undefined") return;
      try {
        const raw = window.localStorage.getItem(storageKey);
        current = raw ? (JSON.parse(raw) as T) : (reader() as T);
      } catch {
        current = reader() as T;
      }
      hydrated = true;
      emit();
    },
    set(next) {
      current = next;
      persist();
      emit();
    },
    update(fn) {
      current = fn(current);
      persist();
      emit();
    },
  };
}
