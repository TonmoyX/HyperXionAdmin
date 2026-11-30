import { NextResponse, type NextRequest } from 'next/server';

/**
 * Fast redirect for visitors without a session cookie. This is a UX convenience only —
 * every admin API call is authenticated and authorized by the backend.
 */
export function middleware(req: NextRequest) {
  const has = req.cookies.has('__Host-hx_admin_session') || req.cookies.has('hx_admin_session');
  const { pathname } = req.nextUrl;
  if (!has && pathname !== '/login') {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.search = '';
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next|favicon.ico|login|api).*)'] };
