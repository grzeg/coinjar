// Node's experimental global `localStorage` shadows jsdom's and is unusable
// without a file, so zustand's `persist` would crash or silently turn itself
// off. An in-memory Storage keeps persistence tests honest.
// Listed in `setupFiles` of every project whose tests touch the UI store.
const data = new Map<string, string>();

Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
    clear: () => data.clear(),
    key: (index: number) => [...data.keys()][index] ?? null,
    get length() {
      return data.size;
    },
  } satisfies Storage,
});
