import { type NextRequest, NextResponse } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

/**
 * Next.js middleware — runs on every matched request.
 *
 * Responsibilities:
 * 1. Refresh Supabase session tokens (keeps users logged in)
 * 2. Protect /dashboard/** — redirect unauthenticated users to /login
 * 3. Redirect authenticated users away from /login and /signup to /dashboard
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { supabaseResponse, user } = await updateSession(request);

  const isAuthPage = pathname.startsWith('/login') || pathname.startsWith('/signup');
  const isProtectedPage = 
    pathname.startsWith('/dashboard') || 
    pathname.startsWith('/profile') ||
    pathname.startsWith('/interview') ||
    pathname.startsWith('/roadmap') ||
    pathname.startsWith('/job-match') ||
    pathname.startsWith('/optimized-resume') ||
    pathname.startsWith('/analysis') ||
    pathname.startsWith('/analytics') ||
    pathname.startsWith('/applications') ||
    pathname.startsWith('/copilot') ||
    pathname.startsWith('/resume');

  // Unauthenticated user trying to access protected route → /login
  if (isProtectedPage && !user) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirectTo', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Authenticated user visiting auth pages → /dashboard
  if (isAuthPage && user) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all routes EXCEPT:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico, sitemap.xml, robots.txt
     * - public assets
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
