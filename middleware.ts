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

    // Allow root path (landing page) for everyone - no auth required
    if (request.nextUrl.pathname === "/") {
      return response;
    }

    // Allow public access to /dashboard and demo routes - no auth required
    if (
      request.nextUrl.pathname === "/dashboard" ||
      request.nextUrl.pathname.startsWith("/dashboard/demo") ||
      request.nextUrl.pathname === "/dashboard/deals" ||
      request.nextUrl.pathname === "/dashboard/analytics" ||
      request.nextUrl.pathname === "/dashboard/contacts"
    ) {
      return response;
    }

    // For org-scoped routes, still require auth (unless it's demo)
    if (request.nextUrl.pathname.startsWith("/dashboard/") && !request.nextUrl.pathname.startsWith("/dashboard/demo") && !user) {
      // Redirect to public demo dashboard instead of login
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    // Redirect login page to dashboard (login page removed)
    if (request.nextUrl.pathname === "/login") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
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

