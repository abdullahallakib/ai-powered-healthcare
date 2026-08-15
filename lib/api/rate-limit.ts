/**
 * In-memory sliding-window rate limiter.
 *
 * NOTE: this state lives in the Node.js process memory and is therefore
 * per-instance. In a multi-instance / serverless deployment this should be
 * replaced with a shared store (e.g. Redis) so limits are enforced globally
 * rather than per-instance.
 */
const hits = new Map<string, number[]>();

// Periodically prune stale keys so this map doesn't grow unbounded.
const MAX_TRACKED_KEYS = 5000;

export function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const windowStart = now - windowMs;

  const existing = hits.get(key) ?? [];
  const recent = existing.filter((t) => t > windowStart);

  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }

  recent.push(now);
  hits.set(key, recent);

  if (hits.size > MAX_TRACKED_KEYS) {
    for (const [k, timestamps] of hits) {
      if (timestamps.every((t) => t <= windowStart)) {
        hits.delete(k);
      }
    }
  }

  return true;
}
