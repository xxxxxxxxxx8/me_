import { NextResponse } from 'next/server';

export const config = { matcher: ['/admin/:path*'] };

export function middleware(req) {
  const signedIn = req.cookies.get('session')?.value === 'valid';
  const res = signedIn ? NextResponse.next() : NextResponse.redirect(new URL('/login', req.url));
  res.headers.set('x-gate', 'middleware-ran');
  return res;
}
