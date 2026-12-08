export interface PersistentSnapshot<T> {
  value: T;
  error: string | null;
  hydrated: boolean;
}

export interface PersistentStore<T> {
  getSnapshot: () => PersistentSnapshot<T>;
  getServerSnapshot: () => PersistentSnapshot<T>;
  subscribe: (listener: () => void) => () => void;
  set: (value: T) => void;
}

export function createPersistentStore<T>({
  key,
  initialValue,
  isValid,
  invalidMessage,
  storageErrorMessage,
}: {
  key: string;
  initialValue: T;
  isValid: (value: unknown) => value is T;
  invalidMessage: string;
  storageErrorMessage: string;
}): PersistentStore<T> {
  const serverSnapshot: PersistentSnapshot<T> = {
    value: initialValue,
    error: null,
    hydrated: false,
  };
  let snapshot = serverSnapshot;
  let hasReadStorage = false;
  const listeners = new Set<() => void>();

  function notifyListeners() {
    listeners.forEach((listener) => listener());
  }

  function getSnapshot(): PersistentSnapshot<T> {
    return snapshot;
  }

  function readStorage() {
    if (typeof window === "undefined" || hasReadStorage) return;
    hasReadStorage = true;

    try {
      const serialized = window.localStorage.getItem(key);
      if (!serialized) {
        snapshot = { value: initialValue, error: null, hydrated: true };
        notifyListeners();
        return;
      }

      const parsed: unknown = JSON.parse(serialized);
      if (!isValid(parsed)) {
        snapshot = {
          value: initialValue,
          error: invalidMessage,
          hydrated: true,
        };
        notifyListeners();
        return;
      }

      snapshot = { value: parsed, error: null, hydrated: true };
    } catch {
      snapshot = {
        value: initialValue,
        error: storageErrorMessage,
        hydrated: true,
      };
    }

    notifyListeners();
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    window.addEventListener("storage", handleStorageChange);
    readStorage();
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", handleStorageChange);
    };
  }

  function handleStorageChange(event: StorageEvent) {
    if (event.key !== key && event.key !== null) return;
    hasReadStorage = false;
    readStorage();
  }

  function set(value: T) {
    let error: string | null = null;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      error = storageErrorMessage;
    }
    snapshot = { value, error, hydrated: true };
    hasReadStorage = true;
    notifyListeners();
  }

  return {
    getSnapshot,
    getServerSnapshot: () => serverSnapshot,
    subscribe,
    set,
  };
}
