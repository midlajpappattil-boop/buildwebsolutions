import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { RoleSchema } from "@/lib/api-schemas/core";
import { ensureAccountForRequest } from "@/lib/account.server";
import { apiGet, apiHandlers, apiPatch } from "@/lib/api-route";
import { countUnread, getProfile, getRole } from "@/lib/data.server";

const MeSchema = z.object({
  role: RoleSchema,
  name: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable().optional(),
  unreadNotifications: z.number().int().optional(),
});

export const Route = createFileRoute("/api/public/me")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMe",
        output: MeSchema,
        handler: async ({ supabase, userId, request }) => {
          await ensureAccountForRequest(request, userId);
          const [role, profile, unreadNotifications] = await Promise.all([
            getRole(supabase, userId),
            getProfile(supabase, userId),
            countUnread(supabase, userId),
          ]);
          return { role, name: profile.name, email: profile.email, phone: profile.phone, unreadNotifications };
        },
      }),
      apiPatch({
        name: "updateProfile",
        input: z.object({ name: z.string().trim().min(2).max(120), phone: z.string().trim().max(30) }),
        output: MeSchema,
        handler: async ({ input, supabase, userId }) => {
          // An upsert, because an account that has not passed the sign-in setup yet has no profile row.
          const { error } = await supabase
            .from("profiles")
            .upsert(
              { user_id: userId, display_name: input.name, phone: input.phone || null, updated_at: new Date().toISOString() },
              { onConflict: "user_id" },
            );
          if (error) throw error;
          // The customer record carries the same name and phone the team sees.
          await supabase.rpc("sync_own_customer", { _name: input.name, _phone: input.phone });
          const [role, profile] = await Promise.all([getRole(supabase, userId), getProfile(supabase, userId)]);
          return { role, name: profile.name, email: profile.email, phone: profile.phone };
        },
      }),
    ),
  },
});
