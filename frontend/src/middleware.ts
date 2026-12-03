import { NextRequest, NextResponse } from 'next/server';

const STAFF_SUBDOMAIN_PREFIXES = ['staff.', 'portal.', 'admin.'];

export function middleware(request: NextRequest) {
  const host = (request.headers.get('host') || '').toLowerCase();
  const { pathname } = request.nextUrl;

  const isStaffSubdomain = STAFF_SUBDOMAIN_PREFIXES.some((prefix) =>
    host.startsWith(prefix)
  );

  // On staff/portal/admin subdomains, land directly on the Staff Login portal
  if (isStaffSubdomain && pathname === '/') {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  // Convenience alias: /portal or /staff redirects to /login
  if (pathname === '/portal' || pathname === '/staff') {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/portal', '/staff'],
};
