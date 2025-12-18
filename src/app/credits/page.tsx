export default function CreditsPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-background to-accent-soft/5 p-4">
      <div className="space-y-3 text-center">
        <h1 className="text-2xl font-bold tracking-tighter text-card-foreground">
          Enterprise CRM Dashboard
        </h1>
        <p className="text-muted-foreground leading-relaxed">
          Designed & built by Ayman Dakir (@aymandakir), 2025.
        </p>
        <p className="mt-4">
          <a
            href="https://github.com/aymandakir"
            className="text-primary transition-all duration-150 hover:text-primary/80 hover:underline"
          >
            github.com/aymandakir
          </a>
        </p>
      </div>
    </main>
  );
}

