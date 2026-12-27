import { ManageAccountButton, SignInButton, SignOutButton, SignUpButton } from "@lovable.dev/lovable-auth-js";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable-client";
import { cn } from "@/lib/utils";

const brand = "bg-brand text-primary-foreground shadow-glow hover:opacity-90";

function ErrorNote({ message }: { message: string | null }) {
  return message ? (
    <p role="alert" className="mt-2 text-sm text-destructive">
      {message}
    </p>
  ) : null;
}

export function SignInControl({ label = "Sign in", className }: { label?: string; className?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  return (
    <span>
      <SignInButton
        client={lovable.auth}
        callbackURL="/dashboard"
        errorCallbackURL="/login"
        locale="en"
        onError={(e) => setError(e.message)}
        onSignedIn={() => {
          void router.invalidate();
        }}
      >
        <Button className={cn(brand, className)}>{label}</Button>
      </SignInButton>
      <ErrorNote message={error} />
    </span>
  );
}

export function SignUpControl({ className }: { className?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  return (
    <span>
      <SignUpButton
        client={lovable.auth}
        callbackURL="/dashboard"
        errorCallbackURL="/login"
        locale="en"
        onError={(e) => setError(e.message)}
        onSignedIn={() => {
          void router.invalidate();
        }}
      >
        <Button variant="outline" className={className}>
          Create account
        </Button>
      </SignUpButton>
      <ErrorNote message={error} />
    </span>
  );
}

export function SignOutControl() {
  const router = useRouter();
  return (
    <SignOutButton
      client={lovable.auth}
      callbackURL="/"
      onSignedOut={() => {
        void router.invalidate();
      }}
    >
      <Button variant="outline" size="sm">
        Sign out
      </Button>
    </SignOutButton>
  );
}

export function ManageAccountControl() {
  return (
    <ManageAccountButton client={lovable.auth} locale="en">
      <Button variant="ghost" size="sm">
        Manage account
      </Button>
    </ManageAccountButton>
  );
}
