"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClientSupabaseClient } from "@/lib/supabase/client";
import { SetupRequired } from "@/components/setup-required";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [setupRequired, setSetupRequired] = useState(false);

  // Check for error query param
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("error") === "no_org") {
      setError("No organization found. Creating demo organization...");
      // Auto-create demo org
      const createDemoOrg = async () => {
        try {
          const response = await fetch("/api/demo/seed", { method: "POST" });
          if (response.ok) {
            window.location.href = "/dashboard";
          }
        } catch (err) {
          setError("Failed to create organization. Please contact support.");
        }
      };
      createDemoOrg();
    }
  }, []);

  // Check if Supabase is configured on mount
  useEffect(() => {
    try {
      createClientSupabaseClient();
    } catch {
      setSetupRequired(true);
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    let supabase;
    try {
      supabase = createClientSupabaseClient();
    } catch (err) {
      setSetupRequired(true);
      setLoading(false);
      return;
    }

    // Try to sign in
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      console.error("Sign in error:", signInError);
      
      // If user doesn't exist, try to sign up
      if (
        signInError.message.includes("Invalid login credentials") ||
        signInError.message.includes("Email not confirmed") ||
        signInError.message.includes("User not found")
      ) {
        console.log("Attempting to sign up new user...");
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/dashboard`,
            data: {
              // Additional metadata can go here
            },
          },
        });

        if (signUpError) {
          console.error("Sign up error:", signUpError);
          // Check if it's an email validation error
          if (
            signUpError.message.includes("invalid") ||
            signUpError.message.includes("Email")
          ) {
            setError("Please enter a valid email address");
          } else {
            setError(signUpError.message);
          }
          setLoading(false);
          return;
        }

        // If email confirmation is required, show message
        if (signUpData.user && !signUpData.session) {
          setError(
            "Please check your email to confirm your account before signing in."
          );
          setLoading(false);
          return;
        }

        // After signup, create demo organization and redirect
        if (signUpData.session && signUpData.user) {
          console.log("Sign up successful, creating demo organization...");
          
          // Create demo organization for new user
          try {
            const seedResponse = await fetch("/api/demo/seed", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
            });
            
            if (seedResponse.ok) {
              const seedData = await seedResponse.json();
              console.log("Demo organization created:", seedData.organizationId);
            } else {
              console.warn("Failed to create demo org, but continuing...");
            }
          } catch (err) {
            console.error("Error creating demo org:", err);
            // Continue anyway - user can create org manually
          }
          
          // Wait a bit for cookies to be set
          await new Promise((resolve) => setTimeout(resolve, 200));
          window.location.href = "/dashboard";
          return;
        }
      } else {
        setError(signInError.message);
        setLoading(false);
        return;
      }
    }

    if (data?.user && data?.session) {
      console.log("Sign in successful, user:", data.user.id, "session:", data.session.access_token ? "present" : "missing");
      
      // Verify session is set by checking auth state
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      if (!currentSession) {
        console.error("Session not set after sign in");
        setError("Failed to establish session. Please try again.");
        setLoading(false);
        return;
      }
      
      console.log("Session verified, redirecting...");
      // Use window.location.href to ensure full page reload and cookie transmission
      window.location.href = "/dashboard";
    } else {
      console.error("Sign in failed: no user or session", { user: data?.user, session: data?.session });
      setError("Failed to sign in. Please check your credentials and try again.");
      setLoading(false);
    }
  };

  if (setupRequired) {
    return <SetupRequired />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-background to-accent-soft/5 p-4">
      <div className="w-full max-w-md space-y-8 rounded-xl border border-border/50 bg-card/80 p-8 shadow-xl backdrop-blur-xl">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tighter text-card-foreground">
            Enterprise CRM Dashboard
          </h1>
          <p className="mt-2 text-muted-foreground leading-relaxed">
            Sign in to your account
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-card-foreground"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-border/50 bg-background/50 px-3 py-2 text-sm text-foreground backdrop-blur-sm placeholder:text-muted-foreground transition-all duration-150 focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/20"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-card-foreground"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-border/50 bg-background/50 px-3 py-2 text-sm text-foreground backdrop-blur-sm placeholder:text-muted-foreground transition-all duration-150 focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/20"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-all duration-150 hover:bg-primary/90 hover:shadow-md hover:-translate-y-0.5 disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="text-center text-xs text-muted-foreground">
          Demo: Use any email/password. First-time users will be auto-registered.
        </p>
      </div>
    </div>
  );
}

