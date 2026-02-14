import { updateSession } from '@/lib/supabase/middleware'
import { type NextRequest, NextResponse } from 'next/server'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Public routes that don't require authentication
  const publicRoutes = ['/login', '/signup', '/'];
  const isPublicRoute = publicRoutes.some(route => pathname === route);
  
  // Update session and get user
  const { response, user } = await updateSession(request);
  
  // Redirect to login if accessing protected route without session
  if (!isPublicRoute && !user) {
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }
  
  // Redirect to dashboard if accessing auth pages with active session
  if (isPublicRoute && user && pathname !== '/') {
    const dashboardUrl = new URL('/leads', request.url);
    return NextResponse.redirect(dashboardUrl);
  }
  
  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
