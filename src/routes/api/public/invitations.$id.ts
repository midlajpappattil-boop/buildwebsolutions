import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers } from "@/lib/api-route";
import { requireAdmin } from "@/lib/data.server";

export const Route = createFileRoute("/api/public/invitations/$id")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "revokeInvitation",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const { error } = await supabase.from("invitations").delete().eq("id", input.id).is("used_at", null);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
