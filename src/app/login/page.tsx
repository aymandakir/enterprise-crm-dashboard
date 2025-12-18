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
      // If user doesn't exist, try to sign up
      if (signInError.message.includes("Invalid login credentials") || signInError.message.includes("Email not confirmed")) {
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
          // Check if it's an email validation error
          if (signUpError.message.includes("invalid") || signUpError.message.includes("Email")) {
            setError("Please enter a valid email address");
          } else {
            setError(signUpError.message);
          }
          setLoading(false);
          return;
        }

        // If email confirmation is required, show message
        if (signUpData.user && !signUpData.session) {
          setError("Please check your email to confirm your account before signing in.");
          setLoading(false);
          return;
        }

        // After signup, redirect to dashboard (profile will be created via trigger or manually)
        if (signUpData.session) {
          router.push("/dashboard");
          router.refresh();
          return;
        }
      }

      setError(signInError.message);
      setLoading(false);
      return;
    }

    if (data.user) {
      router.push("/dashboard");
      router.refresh();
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

