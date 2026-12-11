const LIMIT = 20;
const WINDOW_MS = 60_000;

type Bucket = {
  tokens: number;
  updatedAt: number;
};

const buckets = new Map<string, Bucket>();

function prune(now: number) {
  if (buckets.size < 5000) return;
  for (const [key, bucket] of buckets) {
    if (now - bucket.updatedAt > WINDOW_MS * 2) buckets.delete(key);
  }
}

export const ratelimit = {
  limit: async (identifier: string) => {
    const now = Date.now();
    prune(now);

    const bucket = buckets.get(identifier) ?? {
      tokens: LIMIT,
      updatedAt: now,
    };
    const elapsed = Math.max(0, now - bucket.updatedAt);
    bucket.tokens = Math.min(
      LIMIT,
      bucket.tokens + (elapsed / WINDOW_MS) * LIMIT
    );
    bucket.updatedAt = now;

    const success = bucket.tokens >= 1;
    if (success) bucket.tokens -= 1;
    buckets.set(identifier, bucket);

    const msUntilToken = success
      ? 0
      : Math.ceil(((1 - bucket.tokens) * WINDOW_MS) / LIMIT);

    return {
      success,
      limit: LIMIT,
      remaining: Math.max(0, Math.floor(bucket.tokens)),
      reset: now + msUntilToken,
      pending: Promise.resolve(),
    };
  },
};
