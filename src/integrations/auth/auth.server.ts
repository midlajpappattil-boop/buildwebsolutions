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
            // Runs on every sign-in: keeps the profile, gives invited people their role and links a customer
            // record that an admin created with this person's email.
            before: async ({ user }) => {
              try {
                const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
                const email = user.email?.toLowerCase() ?? null;
                const { error } = await supabaseAdmin.from("profiles").upsert(
                  { user_id: user.id, display_name: user.name ?? null, email, avatar_url: user.image ?? null },
                  { onConflict: "user_id", ignoreDuplicates: true },
                );
                if (error) console.error("Could not save the profile", error);
                if (!email) return;
                const { data: invites } = await supabaseAdmin
                  .from("invitations")
                  .select("id, role")
                  .eq("email", email)
                  .is("used_at", null);
                for (const invite of invites ?? []) {
                  await supabaseAdmin
                    .from("user_roles")
                    .upsert({ user_id: user.id, role: invite.role }, { onConflict: "user_id,role", ignoreDuplicates: true });
                  await supabaseAdmin.from("invitations").update({ used_at: new Date().toISOString() }).eq("id", invite.id);
                }
                await supabaseAdmin.from("customers").update({ user_id: user.id }).eq("email", email).is("user_id", null);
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
