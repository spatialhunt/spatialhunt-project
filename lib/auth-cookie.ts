import type { NextResponse } from 'next/server';

export const AUTH_COOKIE = 'sh_token';

const base = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};

export function setAuthCookie(res: NextResponse, token: string): void {
  res.cookies.set(AUTH_COOKIE, token, { ...base, maxAge: 60 * 60 * 24 * 7 }); // matches the 7-day token
}

export function clearAuthCookie(res: NextResponse): void {
  res.cookies.set(AUTH_COOKIE, '', { ...base, maxAge: 0 });
}