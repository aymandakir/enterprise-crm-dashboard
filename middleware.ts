import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  // Skip middleware if Supabase env vars are not set
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value)
            );
            response = NextResponse.next({
              request,
            });
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options)
            );
          },
        },
      }
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();

    // Redirect to login if accessing dashboard without auth
    if (request.nextUrl.pathname.startsWith("/dashboard") && !user) {
      const loginUrl = new URL("/login", request.url);
      // Preserve the original path as a query param for redirect after login
      if (request.nextUrl.pathname !== "/dashboard") {
        loginUrl.searchParams.set("redirect", request.nextUrl.pathname);
      }
      return NextResponse.redirect(loginUrl);
    }

    // Redirect to dashboard if accessing login with auth
    // BUT: Don't redirect if there's an error query param (prevents infinite loop)
    // Also allow login page to handle its own redirects (e.g., after signup)
    if (request.nextUrl.pathname === "/login" && user) {
      const errorParam = request.nextUrl.searchParams.get("error");
      const migrationParam = request.nextUrl.searchParams.get("migration");
      
      // Only redirect if there's no error and no migration param
      // This allows the login page to handle error states
      if (!errorParam && !migrationParam) {
        const redirectPath = request.nextUrl.searchParams.get("redirect") || "/dashboard";
        console.log("[Middleware] Redirecting authenticated user from /login to:", redirectPath);
        return NextResponse.redirect(new URL(redirectPath, request.url));
      } else {
        console.log("[Middleware] Allowing login page to handle error/migration state");
      }
    }
  } catch (error) {
    // If there's an error, just continue without redirects
    console.error("Middleware error:", error);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};

