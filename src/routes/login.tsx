import { createFileRoute, Link, redirect } from "@tanstack/react-router";

import { SignInControl, SignUpControl } from "@/components/site/AuthControls";
import { Logo } from "@/components/site/Logo";

export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>): { error?: string; error_description?: string } => {
    const error = s["error"];
    const description = s["error_description"];
    return {
      ...(typeof error === "string" ? { error } : {}),
      ...(typeof description === "string" ? { error_description: description } : {}),
    };
  },
  beforeLoad: ({ context, search }) => {
    if (context.session && !search.error) throw redirect({ to: "/dashboard" });
  },
  head: () => ({
    meta: [
      { title: "Sign in — BuildWeb Solutions" },
      { name: "description", content: "Sign in to your BuildWeb Solutions customer, staff or admin dashboard." },
      { property: "og:title", content: "Sign in — BuildWeb Solutions" },
      { property: "og:description", content: "Sign in to your BuildWeb Solutions dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const search = Route.useSearch();
  return (
    <main className="page-glow flex min-h-screen items-center justify-center px-4 py-16">
      <div className="glass w-full max-w-md rounded-3xl p-8 text-center shadow-glow">
        <Logo priority className="mx-auto size-20" />
        <h1 className="mt-6 text-2xl font-semibold">Welcome to BuildWeb Solutions</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Customers, staff and admins sign in here to open their dashboard.
        </p>
        {search.error ? (
          <div role="alert" className="mt-6 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
            <p className="font-medium">Sign-in did not complete.</p>
            {search.error_description ? <p className="mt-1 text-muted-foreground">{search.error_description}</p> : null}
          </div>
        ) : null}
        <div className="mt-8 flex flex-col items-stretch gap-3">
          <SignInControl className="w-full" label={search.error ? "Try signing in again" : "Sign in"} />
          <SignUpControl className="w-full" />
        </div>
        <Link to="/" className="mt-6 inline-block text-sm text-muted-foreground underline-offset-4 hover:underline">
          Back to the website
        </Link>
      </div>
    </main>
  );
}
