import "server-only";
import { headers } from "next/headers";

const globalForRateLimit = globalThis as unknown as {
  rateLimitBuckets: Map<string, number[]> | undefined;
};

const buckets = globalForRateLimit.rateLimitBuckets ?? new Map<string, number[]>();
if (process.env.NODE_ENV !== "production") {
  globalForRateLimit.rateLimitBuckets = buckets;
}

/**
 * Giới hạn trong bộ nhớ tiến trình (không dùng Redis) — đủ dùng cho quy mô
 * DNSN chạy 1 instance. Trả về false nếu vượt quá `limit` lần gọi trong `windowMs`.
 */
export function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const timestamps = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (timestamps.length >= limit) {
    buckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  buckets.set(key, timestamps);
  return true;
}

export async function getClientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return h.get("x-real-ip") ?? "unknown";
}
