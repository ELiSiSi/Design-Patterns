import type { Cache } from "./contracts/cache.js";

export class MemoryCache implements Cache {
  private readonly store = new Map<string, unknown>();

  async get<T>(key: string): Promise<T | null> {
    return (this.store.get(key) as T | undefined) ?? null;
  }

  async set<T>(
    key: string,
    value: T,
    _ttlSeconds: number,
  ): Promise<void> {
    this.store.set(key, value);
  }
}