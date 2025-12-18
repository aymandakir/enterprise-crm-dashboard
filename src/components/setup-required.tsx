export function SetupRequired() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-2xl space-y-6 rounded-lg border border-border bg-card p-8 shadow-sm">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-card-foreground">
            Setup Required
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Please configure your environment variables to continue.
          </p>
        </div>

        <div className="space-y-4 rounded-lg border border-border bg-muted/50 p-4">
          <h2 className="font-semibold text-card-foreground">
            Required Environment Variables
          </h2>
          <div className="space-y-2 text-sm">
            <div>
              <code className="rounded bg-background px-2 py-1 text-xs">
                NEXT_PUBLIC_SUPABASE_URL
              </code>
              <p className="mt-1 text-muted-foreground">
                Your Supabase project URL
              </p>
            </div>
            <div>
              <code className="rounded bg-background px-2 py-1 text-xs">
                NEXT_PUBLIC_SUPABASE_ANON_KEY
              </code>
              <p className="mt-1 text-muted-foreground">
                Your Supabase anonymous key
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-2 text-sm">
          <h3 className="font-semibold text-card-foreground">Setup Steps:</h3>
          <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
            <li>Create a Supabase project at{" "}
              <a
                href="https://supabase.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                supabase.com
              </a>
            </li>
            <li>Get your project URL and anon key from the Supabase dashboard</li>
            <li>Create a <code className="rounded bg-background px-1 text-xs">.env.local</code> file in the project root</li>
            <li>Add the environment variables to <code className="rounded bg-background px-1 text-xs">.env.local</code></li>
            <li>Restart your development server</li>
          </ol>
        </div>

        <div className="rounded-lg border border-border bg-muted/50 p-4">
          <h3 className="mb-2 font-semibold text-card-foreground">
            Example .env.local file:
          </h3>
          <pre className="overflow-x-auto rounded bg-background p-3 text-xs">
            <code>
{`NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here`}
            </code>
          </pre>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          See the README.md for complete setup instructions including database schema.
        </p>
      </div>
    </div>
  );
}

