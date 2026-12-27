import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { RoleSchema } from "@/lib/api-schemas/core";
import { apiGet, apiHandlers } from "@/lib/api-route";
import { getProfile, getRole } from "@/lib/data.server";

export const Route = createFileRoute("/api/public/me")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMe",
        output: z.object({ role: RoleSchema, name: z.string().nullable(), email: z.string().nullable() }),
        handler: async ({ supabase, userId }) => {
          const [role, profile] = await Promise.all([getRole(supabase, userId), getProfile(supabase, userId)]);
          return { role, name: profile.name, email: profile.email };
        },
      }),
    ),
  },
});
