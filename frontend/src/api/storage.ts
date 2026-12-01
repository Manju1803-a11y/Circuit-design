const memoryStore = new Map<string, string>();

function getStore(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage && typeof window.localStorage.getItem === 'function') {
      return window.localStorage;
    }
  } catch {
    // ignore storage access errors
  }
  return null;
}

export const safeStorage = {
  getItem(key: string): string | null {
    const s = getStore();
    return s ? s.getItem(key) : (memoryStore.get(key) ?? null);
  },
  setItem(key: string, value: string): void {
    const s = getStore();
    if (s) s.setItem(key, value);
    else memoryStore.set(key, value);
  },
  removeItem(key: string): void {
    const s = getStore();
    if (s) s.removeItem(key);
    else memoryStore.delete(key);
  },
};
