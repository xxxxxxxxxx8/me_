import { NextResponse } from 'next/server';

export const config = { matcher: ['/', '/about'] };

export function middleware(request) {
  if (request.nextUrl.pathname === '/about') {
    // Correct: headers for the page go inside `request`.
    return NextResponse.next({ request: { headers: request.headers } });
  }
  // The mistake: these become *response* headers, and the visitor chose them.
  return NextResponse.next({ headers: request.headers });
}
