import { NextRequest, NextResponse } from 'next/server';
import { toKebabCase } from './utilities/format';

const USER_BASE_URL = '/user';
const LOGIN_URL = '/login';

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const serverURL = process.env.NEXT_PUBLIC_SERVER_URL;
  if (!serverURL) {
    console.error('CRITICAL: NEXT_PUBLIC_SERVER_URL is not defined.');
    // In a real app, you might want to redirect to a generic error page
    return NextResponse.next();
  }

  const payloadToken = req.cookies.get('payload-token')?.value;

  if (!payloadToken && pathname.startsWith(USER_BASE_URL)) {
    return NextResponse.redirect(new URL(LOGIN_URL, req.url));
  }

  if (payloadToken) {
    try {
      const meResponse = await fetch(`${serverURL}/api/customers/me`, {
        headers: {
          Authorization: `JWT ${payloadToken}`,
        },
      });

      if (!meResponse.ok) {
        // If the token is invalid, meResponse will not be ok
        if (pathname.startsWith(USER_BASE_URL)) {
            const response = NextResponse.redirect(new URL(LOGIN_URL, req.url));
            response.cookies.delete('payload-token');
            return response;
        }
      } else {
          const meData = await meResponse.json();
          if (meData.user) {
            const customer = meData.user;
            const customerRole = customer.role;
            const accountStatus = customer.accountStatus;

            if (pathname === LOGIN_URL) {
              return NextResponse.redirect(new URL(`${USER_BASE_URL}/${toKebabCase(customerRole)}/dashboard`, req.url));
            }

            if (accountStatus === 'pending') {
              if (pathname !== '/account/pending-review') {
                  return NextResponse.redirect(new URL('/account/pending-review', req.url));
              }
            } else if (accountStatus === 'suspended') {
              if (pathname !== '/account/suspended') {
                  return NextResponse.redirect(new URL('/account/suspended', req.url));
              }
            } else if (accountStatus === 'active') {
                if (pathname.startsWith(USER_BASE_URL)) {
                  const urlRole = pathname.split('/')[2];
                  if (urlRole !== toKebabCase(customerRole)) {
                    return NextResponse.redirect(new URL(`${USER_BASE_URL}/${toKebabCase(customerRole)}/dashboard`, req.url));
                  }
                }
            }
          }
      }
    } catch (error) {
      console.error('Middleware fetch error:', error);
      const response = NextResponse.redirect(new URL(`${LOGIN_URL}?error=server_error`, req.url));
      response.cookies.delete('payload-token');
      return response;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/user/:path*',
    '/login',
    '/register',
    '/account/pending-review',
    '/account/suspended',
  ],
};
