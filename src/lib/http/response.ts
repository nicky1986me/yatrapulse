import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AppError } from './errors';
import { RateLimitError } from './rate-limit';
import { getProviderMode } from '@/lib/env';

export function ok<T>(
  data: T,
  meta: Record<string, unknown> = {},
  headers: HeadersInit = {}
): NextResponse {
  return NextResponse.json(
    {
      data,
      meta: {
        providerMode: getProviderMode(),
        ...meta,
      },
    },
    { status: 200, headers }
  );
}

export function created<T>(
  data: T,
  meta: Record<string, unknown> = {},
  headers: HeadersInit = {}
): NextResponse {
  return NextResponse.json(
    {
      data,
      meta: {
        providerMode: getProviderMode(),
        ...meta,
      },
    },
    { status: 201, headers }
  );
}

export function handleApiError(error: unknown): NextResponse {
  const requestId = randomUUID();
  const baseHeaders: Record<string, string> = { 'Cache-Control': 'no-store' };

  if (error instanceof RateLimitError) {
    baseHeaders['Retry-After'] = String(error.retryAfterSeconds);
  }

  if (error instanceof AppError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          requestId,
          ...(error.details ? { details: error.details } : {}),
        },
      },
      { status: error.statusCode, headers: baseHeaders }
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed',
          requestId,
          details: error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        },
      },
      { status: 422, headers: baseHeaders }
    );
  }

  console.error(`[API Error ${requestId}]`, error instanceof Error ? error.message : 'Unknown error');

  return NextResponse.json(
    {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred while processing the request',
        requestId,
      },
    },
    { status: 500, headers: baseHeaders }
  );
}
