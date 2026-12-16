import NodeCache from 'node-cache';
import { config } from '../config.js';

// In-memory cache: avoids repeat AI/search calls. Entries never expire (TTL 0) and vanish only on restart.
const cache = new NodeCache({
  stdTTL: config.cacheTtlSeconds,
  checkperiod: 120,
  useClones: false,
});

// Requests for the same tablet that arrive while one is already being
// fetched share a single upstream call instead of each making their own.
const inflight = new Map();

const stats = { hits: 0, misses: 0, refreshes: 0, coalesced: 0 };

export function normalizeKey(name) {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * @param {string} key normalized tablet name
 * @param {() => Promise<object>} fetcher does the real (slow, quota-limited) lookup
 * @param {{ refresh?: boolean }} opts refresh=true bypasses the cache
 */
export async function getOrFetch(key, fetcher, { refresh = false } = {}) {
  if (!refresh) {
    const hit = cache.get(key);
    if (hit) {
      stats.hits += 1;
      return { ...hit, cached: true, expiresAt: expiryOf(key) };
    }
  } else {
    stats.refreshes += 1;
  }

  if (inflight.has(key)) {
    stats.coalesced += 1;
    const shared = await inflight.get(key);
    return { ...shared, cached: false, expiresAt: expiryOf(key) };
  }

  stats.misses += 1;
  const promise = (async () => {
    const data = await fetcher();
    const entry = { data, fetchedAt: new Date().toISOString() };
    const ttl = data?.found ? config.cacheTtlSeconds : config.notFoundCacheTtlSeconds;
    cache.set(key, entry, ttl);
    return entry;
  })();

  inflight.set(key, promise);
  try {
    const entry = await promise;
    return { ...entry, cached: false, expiresAt: expiryOf(key) };
  } finally {
    inflight.delete(key);
  }
}

function expiryOf(key) {
  const ts = cache.getTtl(key);
  return ts ? new Date(ts).toISOString() : null;
}

export function cacheStats() {
  return { ...stats, entries: cache.keys().length };
}
