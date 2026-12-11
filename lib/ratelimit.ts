import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

let ratelimitInstance: Ratelimit | null = null;

function getRatelimit(): Ratelimit {
  if (!ratelimitInstance) {
    const redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL || "",
      token: process.env.UPSTASH_REDIS_REST_TOKEN || "",
    });

    ratelimitInstance = new Ratelimit({
      redis,
      limiter: Ratelimit.tokenBucket(20, "1 m", 20),
      analytics: true,
    });
  }
  return ratelimitInstance;
}

export const ratelimit = {
  limit: async (identifier: string) => {
    try {
      return await getRatelimit().limit(identifier);
    } catch (error) {
      console.error("Rate limit check failed; allowing request", error);
      return {
        success: true,
        limit: 20,
        remaining: 20,
        reset: Date.now(),
        pending: Promise.resolve(),
      };
    }
  },
};
