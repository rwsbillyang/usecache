import { useEffect, useRef } from 'react';

/**
 * Generic refresh signal for cached resources.
 *
 * The cache layer only knows about a resource key (usually a list API URL) and
 * optional metadata; it does not depend on any UI library or event bus.
 */
export interface CacheRefreshPayload {
  /** The cache key that was patched, if any. */
  cacheKey?: string
  /** What happened: add, edit, del, refresh, etc. */
  action?: string
  /** Field used to identify the changed record. */
  idKey?: string
  record?: unknown
  id?: string | number
}

export type CacheRefreshListener = (payload: CacheRefreshPayload) => void;

const listeners = new Map<string, Set<CacheRefreshListener>>();

export function subscribeCacheRefresh(key: string, listener: CacheRefreshListener): () => void {
  let set = listeners.get(key);
  if (!set) {
    set = new Set();
    listeners.set(key, set);
  }
  set.add(listener);

  return () => {
    const current = listeners.get(key);
    if (!current) return;
    current.delete(listener);
    if (current.size === 0) listeners.delete(key);
  };
}

export function dispatchCacheRefresh(key: string, payload: CacheRefreshPayload = {}): void {
  const set = listeners.get(key);
  if (!set || set.size === 0) return;

  // Copy before iterating so listeners can unsubscribe safely.
  [...set].forEach((listener) => listener(payload));
}

/** React binding for subscribeCacheRefresh. */
export function useCacheRefresh(key: string, listener: CacheRefreshListener): void {
  const listenerRef = useRef(listener);

  useEffect(() => {
    listenerRef.current = listener;
  }, [listener]);

  useEffect(() => {
    const wrapped: CacheRefreshListener = (payload) => listenerRef.current(payload);
    return subscribeCacheRefresh(key, wrapped);
  }, [key]);
}
