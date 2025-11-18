import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { routeAccessMap } from "./lib/settings";
import { NextResponse } from "next/server";

// Create route matchers with proper string patterns
const matchers = Object.keys(routeAccessMap).map((route) => ({
  route,
  allowedRoles: routeAccessMap[route],
}));

export default clerkMiddleware(async (auth, req) => {
  // Check if the user is authenticated for protected routes
  const path = req.nextUrl.pathname;
  const { userId, sessionClaims } = auth();
  
  // Skip middleware for sign-in, debug pages, well-known routes, and root path
  if (
    path === '/' || 
    path.startsWith('/sign-in') || 
    path.startsWith('/debug-auth') || 
    path.startsWith('/_next') || 
    path.startsWith('/api/clerk') ||
    path.startsWith('/.well-known') || 
    path.startsWith('/admin-register') ||
    path.startsWith('/api/messages') ||
    path.startsWith('/api/announcements') ||
    path.startsWith('/api/auth') ||
    path.startsWith('/api/dashboard') ||
    path.startsWith('/api/settings') ||
    path.startsWith('/api/account') ||
    path.startsWith('/user-profile')
  ) {
    return NextResponse.next();
  }
  
  // Get role from session claims metadata
  let userRole = (sessionClaims?.metadata as { role?: string })?.role;
  
  console.log('Middleware Check:', {
    path,
    userId: userId || 'NOT SET',
    userRole: userRole || 'NOT SET',
    hasSessionClaims: !!sessionClaims,
    sessionClaimsMetadata: sessionClaims?.metadata
  });
  
  // Find if the current path matches any protected route
  for (const { route, allowedRoles } of matchers) {
    // Check if path starts with the route (for nested routes like /admin, /admin/settings, etc.)
    const isMatch = path === route || path.startsWith(route + '/');
    
    if (isMatch) {
      // If route requires authentication
      if (!userId) {
        console.log('❌ No userId, redirecting to root');
        return NextResponse.redirect(new URL('/', req.url));
      }
      
      // Check role from session claims
      console.log('🔍 Role check:', { 
        path,
        route, 
        allowedRoles, 
        userRole,
        isAllowed: userRole ? allowedRoles.includes(userRole) : false
      });
      
      if (allowedRoles.length > 0 && (!userRole || !allowedRoles.includes(userRole))) {
        console.log('❌ Role not allowed. Role:', userRole, 'Allowed:', allowedRoles);
        console.log('💡 TIP: Make sure to set session claims in Clerk Dashboard: Sessions → Customize session token → Add {"metadata": "{{user.public_metadata}}"}');
        return NextResponse.redirect(new URL('/', req.url));
      }
      
      console.log('✅ Access granted to:', path);
      return NextResponse.next();
    }
  }
  
  console.log('⏭️  No route match, allowing access to:', path);
  return NextResponse.next();
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
