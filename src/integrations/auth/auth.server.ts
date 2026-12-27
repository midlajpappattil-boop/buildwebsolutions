// Created by the Lovable Auth integration. Edit to tune SDK options; it is
// only re-created when deleted.
import { createAuthServer, type AuthServer } from "@lovable.dev/lovable-auth-js/server";

import { AUTH_SETUP } from "@/integrations/auth/setup";

let instance: AuthServer | null = null;

export function getAuth(): AuthServer {
  if (!instance) {
    instance = createAuthServer({
      setup: AUTH_SETUP,
      trustRequestOrigin: true,
      errorURL: "/login",
      hooks: {
        session: {
          create: {
            // Runs on every website sign-in; the phone runs the same setup from its first API call.
            before: async ({ user }) => {
              try {
                const { setupAccount } = await import("@/lib/account.server");
                await setupAccount({
                  id: user.id,
                  email: user.email,
                  name: user.name,
                  image: user.image,
                  emailVerified: user.emailVerified,
                });
              } catch (error) {
                console.error("Sign-in setup failed", error);
              }
            },
          },
        },
      },
    });
  }
  return instance;
}
