import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type { NextRequest, NextResponse } from 'next/server';
import { getSessionSecret } from '@/lib/env';

export const SESSION_COOKIE_NAME = 'yatrapulse_sid';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;

function signPayload(payload: string): string {
  return createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
}

function signSessionId(sessionId: string, expUnixSeconds: number): string {
  const payload = `${sessionId}.${expUnixSeconds}`;
  return `${payload}.${signPayload(payload)}`;
}

function verifySignedToken(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [sessionId, expStr, sig] = parts;
  if (!sessionId || !expStr || !sig) return null;
  if (!/^[0-9a-f-]{36}$/i.test(sessionId)) return null;
  const exp = Number(expStr);
  if (!Number.isInteger(exp) || exp <= Math.floor(Date.now() / 1000)) return null;

  const expected = signPayload(`${sessionId}.${expStr}`);
  const actualBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (actualBuf.length !== expectedBuf.length) return null;
  return timingSafeEqual(actualBuf, expectedBuf) ? sessionId : null;
}

export function resolveSession(req: NextRequest): {
  sessionId: string;
  isNew: boolean;
} {
  const existing = verifySignedToken(req.cookies.get(SESSION_COOKIE_NAME)?.value);
  if (existing) {
    return { sessionId: existing, isNew: false };
  }
  return { sessionId: randomUUID(), isNew: true };
}

export function attachSessionCookie(
  res: NextResponse,
  sessionId: string
): void {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: signSessionId(sessionId, exp),
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}
