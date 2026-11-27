import type { NextRequest } from 'next/server';
import { AppError } from './errors';

export class RateLimitError extends AppError {
  readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number) {
    super(429, 'RATE_LIMITED', 'Too many requests. Please wait and try again.');
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

const buckets = new Map<string, number[]>();
const MAX_BUCKETS = 5000;

export function checkRateLimit(
  req: NextRequest,
  scope: string,
  maxRequests = 60,
  windowMs = 60_000
): void {
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const clientKey = forwarded || req.headers.get('x-real-ip') || 'local';
  const bucketKey = `${scope}:${clientKey}`;
  const now = Date.now();
  const cutoff = now - windowMs;

  if (!buckets.has(bucketKey) && buckets.size >= MAX_BUCKETS) {
    const oldestKey = buckets.keys().next().value;
    if (oldestKey) buckets.delete(oldestKey);
  }

  const timestamps = (buckets.get(bucketKey) ?? []).filter((ts) => ts > cutoff);
  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] ?? now;
    const retryAfter = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    throw new RateLimitError(retryAfter);
  }

  timestamps.push(now);
  buckets.set(bucketKey, timestamps);
}
